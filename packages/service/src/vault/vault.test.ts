import assert from "node:assert/strict";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, it } from "node:test";

import { user } from "@repo/db/auth-schema";
import { db } from "@repo/db/drizzle-client";
import { dbSuite } from "@repo/db/test-database";
import { FAKE_CLIENT } from "@repo/vault-engine/test-support/vault-dirs.test-utils";
import { waitFor } from "@repo/contract/test-support/timers.test-utils";
import { eq } from "drizzle-orm";
import { z } from "zod";

import { turnVaultOn } from "../test-support/env.ts";

const dir = await mkdtemp(path.join(tmpdir(), "vaults-"));

turnVaultOn(dir, FAKE_CLIENT);

const { listAssistants, revokeAssistant } = await import("../auth/connected-assistants.ts");
const { VAULT_RESOURCE } = await import("../auth/oauth-auth.ts");
const { signUpUser, userIdOf } = await import("../test-support/auth-requests.test-utils.ts");

const { connectAssistant, connectorFetch, rpc } =
  await import("../test-support/connector-grants.test-utils.ts");

const { pageHeaders, v1Link } = await import("../test-support/v1-link.test-utils.ts");
const { handleVaultSave } = await import("./save-route.ts");
const { refreshVaults, removeOrphanVaults, stopLocalVaults } = await import("./vault.ts");

after(async () => {
  await stopLocalVaults();
  await rm(dir, { force: true, recursive: true });
});

const PATIENT = { interval: 50, timeout: 20_000 };

const WORKSPACE = "workspace:read workspace offline_access";
const VAULT = "vault:read vault offline_access";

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
    resource: VAULT_RESOURCE,
  });

  assert.strictEqual(response.status, 200);

  return answeredSchema.parse(await response.json()).result;
};

const toolNames = async (bearer: string) => {
  const response = await connectorFetch({
    bearer,
    body: rpc("tools/list"),
    resource: VAULT_RESOURCE,
  });

  return listedSchema.parse(await response.json()).result.tools.map(({ name }) => name);
};

const save = async (key: string, body: string) =>
  await handleVaultSave(
    new Request("https://site.example/v1/vault/save", {
      body,
      headers: { authorization: `Bearer ${key}` },
      method: "POST",
    }),
  );

const saveStatus = async (key: string, body: string) => {
  const { status } = await save(key, body);

  return status;
};

const owner = async (email: string) => {
  const { cookie } = await signUpUser(email);

  return { cookie, link: v1Link(pageHeaders(cookie)), userId: await userIdOf(cookie) };
};

/** An owner whose vault is on, signed in to Obsidian and up to date. */
const withVault = async (email: string) => {
  const made = await owner(email);
  const { vault } = made.link;
  await vault.turnOn();
  await vault.obsidian.signIn({ code: "", email: "me@example.com", password: "right password" });
  const { vaults } = await vault.obsidian.listVaults();
  await vault.obsidian.chooseVault({ encryptionPassword: "", vaultId: vaults[0]?.id ?? "" });

  await waitFor(async () => {
    assert.partialDeepStrictEqual(await vault.status(), { sync: { kind: "synced" } });
  }, PATIENT);

  return made;
};

const noteOf = async (userId: string, note: string) =>
  await readFile(path.join(dir, userId, "data/vault", note), "utf-8");

dbSuite("an account's vault", () => {
  it("is off until its owner turns it on, and starts read-only", async () => {
    const { link } = await owner("vault-off@example.test");
    assert.deepStrictEqual(await link.vault.overview(), { kind: "off" });
    assert.partialDeepStrictEqual(await link.refusalOf(link.vault.status()), {
      code: "SERVICE_UNAVAILABLE",
    });

    const { link: on } = await withVault("vault-on@example.test");
    assert.partialDeepStrictEqual(await on.vault.overview(), {
      connectorUrl: VAULT_RESOURCE.url,
      kind: "on",
      saveKeys: [],
    });
    assert.partialDeepStrictEqual(await on.vault.status(), {
      mode: "read-only",
      signedIn: true,
      vaultName: "Notes",
    });
  });

  it("is an assistant's to read and change, in its own name, under a consent of its own", async () => {
    const { cookie, link, userId } = await withVault("vault-claude@example.test");
    await link.vault.sync.setMode({ mode: "two-way" });

    // One assistant registered once, as claude.ai is, connected to both.
    const { clientId, tokens: workspace } = await connectAssistant("Claude", {
      allowed: WORKSPACE,
      cookie,
      scope: WORKSPACE,
    });

    const { tokens } = await connectAssistant("Claude", {
      allowed: VAULT,
      cookie,
      registered: clientId,
      resource: VAULT_RESOURCE,
      scope: VAULT,
    });

    const bearer = tokens.access_token;
    const names = await toolNames(bearer);
    assert.strictEqual(names.length, 12);

    const created = await callTool(bearer, "create_note", { path: "Garden", text: "soil" });
    assert.partialDeepStrictEqual(created.structuredContent, { path: "Garden.md" });
    assert.strictEqual(await noteOf(userId, "Garden.md"), "soil");
    const { structuredContent } = await callTool(bearer, "list_versions", { path: "Garden.md" });
    assert.partialDeepStrictEqual(structuredContent, { versions: [{ by: "Claude" }] });

    const refused = await callTool(bearer, "create_note", { path: "Garden", text: "again" });
    assert.strictEqual(refused.isError, true);
    assert.match(refused.content[0]?.text ?? "", /call read_note/u);

    // Each token opens its own door alone.
    const wrongDoor = await connectorFetch({ bearer, body: rpc("tools/list") });
    assert.strictEqual(wrongDoor.status, 401);

    const wrongToken = await connectorFetch({
      bearer: workspace.access_token,
      body: rpc("tools/list"),
      resource: VAULT_RESOURCE,
    });

    assert.strictEqual(wrongToken.status, 401);

    const assistants = await listAssistants(userId);
    assert.deepStrictEqual(
      assistants
        .map(({ mayChange, reaches }) => ({ mayChange, reaches }))
        .toSorted((a, b) => a.reaches.localeCompare(b.reaches)),
      [
        { mayChange: true, reaches: "vault" },
        { mayChange: true, reaches: "workspace" },
      ],
    );

    const vaultGrant = assistants.find(({ reaches }) => reaches === "vault");
    assert.ok(await revokeAssistant(userId, vaultGrant?.grantId ?? ""));

    const revoked = await connectorFetch({
      bearer,
      body: rpc("tools/list"),
      resource: VAULT_RESOURCE,
    });

    assert.strictEqual(revoked.status, 401);
    const kept = await connectorFetch({ bearer: workspace.access_token, body: rpc("tools/list") });
    assert.strictEqual(kept.status, 200);
  });

  it("gives an assistant that may only read the tools that read", async () => {
    const { cookie } = await withVault("vault-reader@example.test");

    const { tokens } = await connectAssistant("ChatGPT", {
      allowed: "vault:read offline_access",
      cookie,
      resource: VAULT_RESOURCE,
      scope: VAULT,
    });

    const names = await toolNames(tokens.access_token);

    assert.deepStrictEqual(names.toSorted(), [
      "list_notes",
      "list_versions",
      "read_note",
      "read_sync_status",
      "read_version",
      "search_notes",
    ]);
  });

  it("takes pages from whatever holds a save key, once each", async () => {
    const { link, userId } = await withVault("vault-save@example.test");
    const { key } = await link.vault.saveKeys.create({ name: "Extension" });
    const page = JSON.stringify({ article: "Words.", title: "A page", url: "https://a.example/" });

    assert.strictEqual(await saveStatus("save_wrong", page), 401);
    assert.strictEqual(await saveStatus(key, "not json"), 400);
    assert.strictEqual(await saveStatus(key, JSON.stringify({ title: "No link" })), 400);
    assert.strictEqual(await saveStatus(key, page), 503);

    await link.vault.sync.setMode({ mode: "two-way" });
    await waitFor(async () => {
      assert.partialDeepStrictEqual(await link.vault.status(), { sync: { kind: "synced" } });
    }, PATIENT);

    const saved = await save(key, page);
    assert.strictEqual(saved.status, 201);
    assert.deepStrictEqual(await saved.json(), { created: true, path: "Bookmarks/A page.md" });
    assert.match(await noteOf(userId, "Bookmarks/A page.md"), /Words\./u);
    assert.strictEqual(await saveStatus(key, page), 200);

    const overview = await link.vault.overview();
    assert.ok(overview.kind === "on");
    assert.notStrictEqual(overview.saveKeys[0]?.usedAt, null);
    await link.vault.saveKeys.delete({ id: overview.saveKeys[0]?.id ?? "" });
    assert.strictEqual(await saveStatus(key, page), 401);
  });

  it("is woken by the daily job, and deleted when its owner removes it or their account", async () => {
    const removed = await withVault("vault-removed@example.test");
    const deleted = await withVault("vault-deleted@example.test");
    assert.ok((await refreshVaults()) >= 2);

    await removed.link.vault.remove();
    assert.deepStrictEqual(await removed.link.vault.overview(), { kind: "off" });
    await db.delete(user).where(eq(user.id, deleted.userId));
    assert.strictEqual(await removeOrphanVaults(), 1);

    const left = await readdir(dir);
    assert.ok(!left.includes(removed.userId));
    assert.ok(!left.includes(deleted.userId));
  });
});
