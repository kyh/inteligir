import assert from "node:assert/strict";
import { before, describe, it } from "node:test";

import { SAVE_PATH } from "@repo/contract/paths";
import { user } from "@repo/db/drizzle-schema-auth";
import { db } from "@repo/db/drizzle-client";
import { createRouterClient } from "@orpc/server";
import { z } from "zod";

import { CONNECTOR } from "../auth/connector-token.ts";
import { createORPCContext } from "../orpc.ts";
import { appRouter } from "../root-router.ts";
import { ORIGIN, ownerCookie, ownerId } from "../test-support/auth-requests.test-utils.ts";
import {
  connectAssistant,
  connectorFetch,
  dpopKey,
  refreshTokens,
  rpc,
} from "../test-support/connector-grants.test-utils.ts";
import { handleSavePage } from "./save-page.ts";
import { createAccessKey } from "./access-keys.ts";
import { createNote, listNotes, readNote } from "./notes.ts";
import { dbSuiteSkip, startFromEmptyDatabase } from "../test-support/db-suite.test-utils.ts";

const FULL = "vault:read vault offline_access";

const READING = [
  "find_related_notes",
  "list_notes",
  "read_note",
  "read_sync_status",
  "search_notes",
];

const CHANGING = ["create_note", "delete_note", "edit_note", "move_note", "save_page"];

const answeredSchema = z.object({
  result: z.object({
    content: z.array(z.object({ text: z.string() })),
    isError: z.boolean().optional(),
    structuredContent: z.json().optional(),
  }),
});

const listedSchema = z.object({
  result: z.object({ tools: z.array(z.object({ name: z.string() })) }),
});

const callTool = async (bearer: string, name: string, args: Record<string, string> = {}) => {
  const response = await connectorFetch({
    bearer,
    body: rpc("tools/call", { arguments: args, name }),
  });

  assert.strictEqual(response.status, 200);

  return answeredSchema.parse(await response.json()).result;
};

const toolNames = async (bearer: string) => {
  const response = await connectorFetch({ bearer, body: rpc("tools/list") });
  const { result } = listedSchema.parse(await response.json());

  return result.tools.map(({ name }) => name).toSorted();
};

const connectorStatus = async (init: Parameters<typeof connectorFetch>[0]) => {
  const response = await connectorFetch({ body: rpc("tools/list"), ...init });

  return response.status;
};

const save = async (key: string, body: string) =>
  await handleSavePage(
    new Request(`${ORIGIN}${SAVE_PATH}`, {
      body,
      headers: { authorization: `Bearer ${key}` },
      method: "POST",
    }),
  );

const saveStatus = async (key: string, body: string) => {
  const { status } = await save(key, body);

  return status;
};

const dashboardOf = (headers: Record<string, string>) =>
  createRouterClient(appRouter, {
    context: async () => await createORPCContext({ headers: new Headers(headers) }),
  }).vault;

const ownersDashboard = async () => dashboardOf({ cookie: await ownerCookie() });

const SIGNED_OUT = { code: "UNAUTHORIZED", defined: true };

describe("the vault", { skip: dbSuiteSkip }, () => {
  startFromEmptyDatabase();

  let owner = "";

  before(async () => {
    owner = await ownerId();
  });

  const textOf = async (path: string) => {
    const { text } = await readNote(owner, path, 0);

    return text;
  };

  it("answers its dashboard to its owner alone", async () => {
    await assert.rejects(dashboardOf({}).overview(), SIGNED_OUT);
  });

  it("takes a page only from a save key, and once", async () => {
    const page = await ownersDashboard();
    const { key } = await page.keys.create({ kind: "save", name: "Phone" });
    const { key: whole } = await page.keys.create({ kind: "vault", name: "Script" });
    const body = JSON.stringify({ article: "Words.", title: "A page", url: "https://a.example/" });

    assert.strictEqual(await saveStatus("save_wrong", body), 401);
    assert.strictEqual(await saveStatus(whole, body), 401);
    assert.strictEqual(await saveStatus(key, "not json"), 400);
    assert.strictEqual(await saveStatus(key, JSON.stringify({ title: "No link" })), 400);

    const saved = await save(key, body);
    assert.strictEqual(saved.status, 201);
    assert.deepStrictEqual(await saved.json(), { created: true, path: "Bookmarks/A page.md" });
    assert.match(await textOf("Bookmarks/A page.md"), /Words\./u);
    assert.strictEqual(await saveStatus(key, body), 200);

    const html = "<title>Loam</title><article><h1>Loam</h1><p>It holds water.</p></article>";
    await save(key, JSON.stringify({ html, url: "https://a.example/loam" }));
    assert.match(await textOf("Bookmarks/Loam.md"), /\n---\n\nIt holds water\.\n$/u);

    const { keys } = await page.overview();
    const used = keys.find(({ kind }) => kind === "save");
    assert.ok(Date.now() - (used?.usedAt?.getTime() ?? 0) < 60_000);
    await page.keys.delete({ id: used?.id ?? "" });
    assert.strictEqual(await saveStatus(key, body), 401);
  });

  it("is an assistant's to read and change once its owner lets it, until it is disconnected", async () => {
    const page = await ownersDashboard();

    const { clientId, tokens } = await connectAssistant("Claude", {
      allowed: FULL,
      cookie: await ownerCookie(),
      scope: FULL,
    });

    const bearer = tokens.access_token;
    assert.deepStrictEqual(await toolNames(bearer), [...READING, ...CHANGING].toSorted());

    const created = await callTool(bearer, "create_note", { path: "Garden", text: "soil" });
    assert.partialDeepStrictEqual(created.structuredContent, { path: "Garden.md" });
    assert.strictEqual(await textOf("Garden.md"), "soil");

    const refused = await callTool(bearer, "create_note", { path: "Garden", text: "again" });
    assert.strictEqual(refused.isError, true);
    assert.match(refused.content[0]?.text ?? "", /call read_note/u);

    const onThisMachine = await callTool(bearer, "save_page", { url: "http://localhost/plans" });
    assert.deepStrictEqual(onThisMachine.structuredContent, {
      created: true,
      path: "Bookmarks/localhost plans.md",
    });

    const { assistants } = await page.overview();
    const claude = assistants.find(({ name }) => name === "Claude");
    assert.strictEqual(claude?.canChange, true);
    await page.assistants.disconnect({ id: claude.id });
    assert.strictEqual(await connectorStatus({ bearer }), 401);
    const refreshed = await refreshTokens(clientId, tokens.refresh_token);
    assert.notStrictEqual(refreshed.status, 200);
  });

  it("gives an assistant that may only read the tools that read", async () => {
    const { tokens } = await connectAssistant("ChatGPT", {
      allowed: "vault:read offline_access",
      cookie: await ownerCookie(),
      scope: FULL,
    });

    assert.deepStrictEqual(await toolNames(tokens.access_token), READING);
  });

  it("opens to an agent that holds a vault key, until the key is deleted", async () => {
    const page = await ownersDashboard();
    const { key } = await page.keys.create({ kind: "vault", name: "Nightly" });
    const { key: saving } = await page.keys.create({ kind: "save", name: "Shortcut" });

    const found = await callTool(key, "search_notes", { query: "soil" });
    assert.partialDeepStrictEqual(found.structuredContent, { hits: [{ path: "Garden.md" }] });
    assert.strictEqual(await connectorStatus({ bearer: saving }), 401);
    assert.strictEqual(await connectorStatus({ bearer: "vault_wrong" }), 401);
    assert.strictEqual(await connectorStatus({}), 401);

    const { keys } = await page.overview();
    await page.keys.delete({ id: keys.find(({ name }) => name === "Nightly")?.id ?? "" });
    assert.strictEqual(await connectorStatus({ bearer: key }), 401);
  });

  it("takes a token bound to a key only with that key's proof", async () => {
    const dpop = dpopKey();

    const { tokens } = await connectAssistant("Bound", {
      allowed: FULL,
      cookie: await ownerCookie(),
      dpop,
      scope: FULL,
    });

    const bearer = tokens.access_token;
    assert.strictEqual(await connectorStatus({ bearer }), 401);

    const proven = (key: typeof dpop) => ({
      headers: { authorization: `DPoP ${bearer}` },
      proof: key.proof("POST", CONNECTOR.url, bearer),
    });

    assert.strictEqual(await connectorStatus(proven(dpopKey())), 401);
    assert.strictEqual(await connectorStatus(proven(dpop)), 200);
  });

  it("is each person's own", async () => {
    const [other] = await db
      .insert(user)
      .values({ email: "other@example.com", id: "other", name: "Other" })
      .returning({ id: user.id });

    assert.ok(other);
    await createNote(other.id, "Secret", "theirs");
    const theirs = await createAccessKey(other.id, "vault", "Theirs");
    const page = await ownersDashboard();
    const { keys } = await page.overview();
    assert.ok(keys.every(({ name }) => name !== "Theirs"));

    const found = await callTool(theirs, "list_notes");
    assert.partialDeepStrictEqual(found.structuredContent, {
      files: [{ path: "Secret.md" }],
      total: 1,
    });

    const { key: mine } = await page.keys.create({ kind: "vault", name: "Mine" });
    const missing = await callTool(mine, "read_note", { path: "Secret.md" });
    assert.strictEqual(missing.isError, true);
  });

  it("is deleted here once removed, with the keys of the devices that kept it level", async () => {
    const page = await ownersDashboard();
    await page.keys.create({ kind: "sync", name: "Laptop" });
    await page.remove();

    const { files, keys } = await page.overview();
    assert.strictEqual(files, 0);
    assert.ok(keys.length > 0 && keys.every(({ kind }) => kind !== "sync"));
    const { total } = await listNotes("other", "", 10);
    assert.strictEqual(total, 1);
  });
});
