import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import path from "node:path";
import { after, before, it } from "node:test";

import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import { V1_RPC_PATH, VAULT_SAVE_PATH } from "@repo/contract/paths";
import type { V1Client } from "@repo/contract/rpc/v1-contract";
import { waitFor } from "@repo/contract/test-support/timers.test-utils";
import { dbSuite } from "@repo/db/test-database";
import { z } from "zod";

import { CONNECTOR } from "../auth/oauth-auth.ts";
import { env } from "../env.ts";
import { handleV1Rpc } from "../rpc/v1-rpc.ts";
import { ORIGIN, ownerCookie } from "../test-support/auth-requests.test-utils.ts";
import {
  connectAssistant,
  connectorFetch,
  dpopKey,
  refreshTokens,
  rpc,
} from "../test-support/connector-grants.test-utils.ts";
import { handleVaultSave } from "./save-route.ts";
import { stopLocalVault } from "./vault.ts";

const PATIENT = { interval: 50, timeout: 20_000 };

const FULL = "vault:read vault offline_access";
const READING = ["list_notes", "read_note", "read_sync_status", "search_notes"];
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
  const { status } = await connectorFetch({ body: rpc("tools/list"), ...init });

  return status;
};

const save = async (key: string, body: string) =>
  await handleVaultSave(
    new Request(`${ORIGIN}${VAULT_SAVE_PATH}`, {
      body,
      headers: { authorization: `Bearer ${key}` },
      method: "POST",
    }),
  );

const saveStatus = async (key: string, body: string) => {
  const { status } = await save(key, body);

  return status;
};

/** The page's calls, as a browser on this site with these headers makes them. */
const pageOf = (headers: Record<string, string>) =>
  createORPCClient<V1Client>(
    new RPCLink({
      fetch: async (url, init) => await handleV1Rpc(new Request(url, init)),
      headers,
      origin: ORIGIN,
      url: V1_RPC_PATH,
    }),
  ).vault;

const ownersPage = async () =>
  pageOf({ cookie: await ownerCookie(), "sec-fetch-site": "same-origin" });

const synced = async () => {
  const page = await ownersPage();

  await waitFor(async () => {
    assert.partialDeepStrictEqual(await page.status(), { sync: { kind: "synced" } });
  }, PATIENT);

  return page;
};

const noteOf = async (note: string) =>
  await readFile(path.join(env.VAULT_DIR, "data/vault", note), "utf-8");

const SIGNED_OUT = { code: "UNAUTHORIZED", defined: true };

dbSuite("the vault", () => {
  before(async () => {
    const page = await ownersPage();
    assert.partialDeepStrictEqual(await page.status(), { signedIn: false });
    await page.obsidian.signIn({ code: "", email: "me@example.com", password: "right password" });
    const { vaults } = await page.obsidian.listVaults();
    await page.obsidian.chooseVault({ encryptionPassword: "", vaultId: vaults[0]?.id ?? "" });
    await synced();
    assert.partialDeepStrictEqual(await page.status(), {
      mode: "read-only",
      vaultName: "Notes",
    });
  });

  after(async () => {
    await stopLocalVault();
  });

  it("answers its page to its owner alone, and to no other site", async () => {
    const cookie = await ownerCookie();

    await assert.rejects(pageOf({ "sec-fetch-site": "same-origin" }).overview(), SIGNED_OUT);
    await assert.rejects(pageOf({ cookie }).overview(), SIGNED_OUT);
    await assert.rejects(pageOf({ cookie, "sec-fetch-site": "cross-site" }).overview(), SIGNED_OUT);
  });

  it("takes a page only from a save key, only while it syncs both ways, and once", async () => {
    const page = await synced();
    const { key } = await page.keys.create({ kind: "save", name: "Phone" });
    const { key: whole } = await page.keys.create({ kind: "vault", name: "Script" });
    const body = JSON.stringify({ article: "Words.", title: "A page", url: "https://a.example/" });

    assert.strictEqual(await saveStatus("save_wrong", body), 401);
    assert.strictEqual(await saveStatus(whole, body), 401);
    assert.strictEqual(await saveStatus(key, "not json"), 400);
    assert.strictEqual(await saveStatus(key, JSON.stringify({ title: "No link" })), 400);
    assert.strictEqual(await saveStatus(key, body), 503);

    await page.sync.setMode({ mode: "two-way" });
    await synced();

    const saved = await save(key, body);
    assert.strictEqual(saved.status, 201);
    assert.deepStrictEqual(await saved.json(), { created: true, path: "Bookmarks/A page.md" });
    assert.match(await noteOf("Bookmarks/A page.md"), /Words\./u);
    assert.strictEqual(await saveStatus(key, body), 200);

    const html = "<title>Loam</title><article><h1>Loam</h1><p>It holds water.</p></article>";
    await save(key, JSON.stringify({ html, url: "https://a.example/loam" }));
    assert.match(await noteOf("Bookmarks/Loam.md"), /\n---\n\nIt holds water\.\n$/u);

    const { keys } = await page.overview();
    const used = keys.find(({ kind }) => kind === "save");
    assert.ok(Date.now() - (used?.usedAt ?? 0) < 60_000);
    await page.keys.delete({ id: used?.id ?? "" });
    assert.strictEqual(await saveStatus(key, body), 401);
  });

  it("is an assistant's to read and change once its owner lets it, until it is disconnected", async () => {
    const page = await synced();

    const { clientId, tokens } = await connectAssistant("Claude", {
      allowed: FULL,
      cookie: await ownerCookie(),
      scope: FULL,
    });

    const bearer = tokens.access_token;
    assert.deepStrictEqual(await toolNames(bearer), [...READING, ...CHANGING].toSorted());

    const created = await callTool(bearer, "create_note", { path: "Garden", text: "soil" });
    assert.partialDeepStrictEqual(created.structuredContent, { path: "Garden.md" });
    assert.strictEqual(await noteOf("Garden.md"), "soil");

    const refused = await callTool(bearer, "create_note", { path: "Garden", text: "again" });
    assert.strictEqual(refused.isError, true);
    assert.match(refused.content[0]?.text ?? "", /call read_note/u);

    // An address on this machine, which the site never reads: what is saved is the link.
    const saved = await callTool(bearer, "save_page", { url: "http://localhost/plans" });
    assert.deepStrictEqual(saved.structuredContent, {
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
    const page = await synced();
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

  it("is deleted here once removed, and set up again from nothing", async () => {
    const page = await synced();
    await page.remove();
    await assert.rejects(access(env.VAULT_DIR));
    assert.partialDeepStrictEqual(await page.status(), { signedIn: false, vaultName: null });
  });
});
