// The whole site in a browser, as its owner sets it up: `pnpm e2e` against a site already running
// with VAULT_CLIENT_COMMAND set to the stand-in for Obsidian's client, and no vault set up yet.

import { createHash, randomBytes } from "node:crypto";
import fs from "node:fs";

import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import type { Page } from "playwright-core";
import { z } from "zod";

import { chromiumPath, ownerPassword, siteUrl } from "./env.ts";

const EVIDENCE = ".evidence";
const ASSISTANT_CALLBACK = "https://assistant.example/callback";

const site = siteUrl();
const password = ownerPassword();

assert.ok(password !== undefined, "Set OWNER_PASSWORD, as the site has it.");

const toolAnswerSchema = z.object({
  result: z.object({
    content: z.array(z.object({ text: z.string() })),
    isError: z.boolean().optional(),
  }),
});

const step = async (name: string, run: () => Promise<void>) => {
  await run();
  console.log(`✓ ${name}`);
};

const seen = async (page: Page, words: RegExp | string) => {
  await page.getByText(words).first().waitFor();
};

const picture = async (page: Page, name: string) => {
  await page.screenshot({ fullPage: true, path: `${EVIDENCE}/${name}.png` });
};

/** Answers with the server's one event, or its plain JSON. */
const callTool = async (bearer: string, name: string, args: Record<string, string>) => {
  const response = await fetch(`${site}/mcp`, {
    body: JSON.stringify({
      id: 1,
      jsonrpc: "2.0",
      method: "tools/call",
      params: { arguments: args, name },
    }),
    headers: {
      accept: "application/json, text/event-stream",
      authorization: `Bearer ${bearer}`,
      "content-type": "application/json",
      "mcp-protocol-version": "2025-06-18",
    },
    method: "POST",
  });

  assert.strictEqual(response.status, 200, `${name} answered ${String(response.status)}`);
  const body = await response.text();
  const event = /^data: (?<json>.+)$/mu.exec(body)?.groups?.json;
  const { result } = toolAnswerSchema.parse(JSON.parse(event ?? body));

  return {
    refused: result.isError === true,
    text: result.content.map((part) => part.text).join("\n"),
  };
};

const makeKey = async (page: Page, placeholder: RegExp, name: string) => {
  const field = page.getByPlaceholder(placeholder);
  const form = page.locator("form").filter({ has: field });
  await field.fill(name);
  await form.getByRole("button", { name: "Make a key" }).click();
  await seen(page, "It isn't shown again");
  const key = await page.getByText(/^(?:save|vault)_\w/u).textContent();
  await page.getByRole("button", { name: "Done" }).click();
  await seen(page, /^(?:Save|Agent) key, never used$/u);
  assert.ok(key !== null);

  return key;
};

const registerAssistant = async () => {
  const response = await fetch(`${site}/api/auth/oauth2/register`, {
    body: JSON.stringify({
      client_name: "Test assistant",
      grant_types: ["authorization_code", "refresh_token"],
      redirect_uris: [ASSISTANT_CALLBACK],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
    }),
    headers: { "content-type": "application/json" },
    method: "POST",
  });

  assert.strictEqual(response.status, 201);

  return z.object({ client_id: z.string() }).parse(await response.json()).client_id;
};

fs.mkdirSync(EVIDENCE, { recursive: true });

const browser = await chromium.launch({ executablePath: chromiumPath() });

try {
  const context = await browser.newContext({ deviceScaleFactor: 2 });
  const page = await context.newPage();
  const crashes: string[] = [];

  page.on("pageerror", (error) => {
    crashes.push(error.message);
  });

  await step("a stranger is sent to sign in, and a wrong password is refused", async () => {
    await page.goto(site);
    await page.waitForURL(`${site}/sign-in`);
    await page.getByLabel("Password").fill("not the password");
    await page.getByRole("button", { name: "Sign in" }).click();
    await seen(page, "That isn't the password.");
    await picture(page, "sign-in");
  });

  await step("the owner signs in", async () => {
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await page.getByRole("heading", { name: "Sign in to Obsidian" }).waitFor();
    await picture(page, "obsidian-sign-in");
  });

  await step("Obsidian signs in, with a two-factor code", async () => {
    const submit = page.getByRole("button", { name: "Sign in" });
    await page.getByLabel("Obsidian email").fill("two-factor@example.com");
    await page.getByLabel("Obsidian password").fill("wrong password");
    await submit.click();
    await seen(page, "double check your email and password");
    await page.getByLabel("Obsidian password").fill("right password");
    await submit.click();
    await seen(page, "Obsidian asks for the two-factor code");
    await page.getByLabel("Two-factor code").fill("123456");
    await submit.click();
    await page.getByRole("heading", { name: "Choose a vault" }).waitFor();
    await picture(page, "choose-vault");
  });

  await step("a vault is chosen, and starts read-only", async () => {
    await page.getByRole("button", { name: "Use this vault" }).click();
    await page.getByRole("heading", { name: "Vault: Notes" }).waitFor();
    await seen(page, "Up to date with Obsidian");
    assert.ok(!(await page.getByRole("switch", { name: "Two-way sync" }).isChecked()));
    await picture(page, "vault-read-only");
  });

  let vaultKey = "";
  let saveKey = "";

  await step("an agent's key reads, and changes nothing yet", async () => {
    vaultKey = await makeKey(page, /Which agent/u, "Nightly script");

    const refused = await callTool(vaultKey, "create_note", { path: "Plan.md", text: "# Plan" });
    assert.ok(refused.refused, refused.text);
  });

  await step("two-way sync is turned on", async () => {
    await page.getByRole("switch", { name: "Two-way sync" }).click();
    await picture(page, "two-way-question");
    await page.getByRole("button", { name: "Turn on" }).click();
    await seen(page, "reach all your devices");
    await seen(page, "Up to date with Obsidian");
  });

  await step("the agent writes a note and reads it back", async () => {
    const made = await callTool(vaultKey, "create_note", { path: "Plan.md", text: "# Plan" });
    assert.ok(!made.refused, made.text);

    const read = await callTool(vaultKey, "read_note", { path: "Plan.md" });
    assert.match(read.text, /# Plan/u);
  });

  await step("a save key saves a page, and opens nothing else", async () => {
    saveKey = await makeKey(page, /What it's for/u, "Phone shortcut");

    const saved = await fetch(`${site}/v1/vault/save`, {
      body: JSON.stringify({
        article: "Loam holds water.",
        title: "Soil",
        url: "https://example.com/soil",
      }),
      headers: { authorization: `Bearer ${saveKey}`, "content-type": "application/json" },
      method: "POST",
    });

    assert.strictEqual(saved.status, 201, await saved.text());

    const note = await callTool(vaultKey, "read_note", { path: "Bookmarks/Soil.md" });
    assert.match(note.text, /Loam holds water/u);

    const stranger = await fetch(`${site}/mcp`, {
      headers: { authorization: `Bearer ${saveKey}` },
      method: "POST",
    });

    assert.strictEqual(stranger.status, 401);
  });

  await step("a link shared from a phone waits for sign-in, then for a yes", async () => {
    const phone = await browser.newContext({
      deviceScaleFactor: 2,
      viewport: { height: 844, width: 390 },
    });

    const shared = await phone.newPage();
    // An address on the site's own machine, which it never reads: what is saved is the link.
    const text = "Worth a look http://localhost/loam-and-clay";
    await shared.goto(`${site}/share?${new URLSearchParams({ text }).toString()}`);
    await shared.getByLabel("Password").fill(password);
    await shared.getByRole("button", { name: "Sign in" }).click();
    await shared.getByRole("heading", { name: "Save this page?" }).waitFor();
    await picture(shared, "share");
    await shared.getByRole("button", { name: "Save" }).click();
    await shared.getByRole("heading", { exact: true, name: "Saved" }).waitFor();
    await picture(shared, "share-saved");
    await phone.close();

    const note = await callTool(vaultKey, "read_note", {
      path: "Bookmarks/localhost loam-and-clay.md",
    });

    assert.match(note.text, /loam-and-clay/u);
  });

  await step("an assistant connects through sign-in and is let in to read", async () => {
    const authorize = new URL(`${site}/api/auth/oauth2/authorize`);

    authorize.search = new URLSearchParams({
      client_id: await registerAssistant(),
      code_challenge: createHash("sha256").update(randomBytes(32)).digest("base64url"),
      code_challenge_method: "S256",
      redirect_uri: ASSISTANT_CALLBACK,
      resource: `${site}/mcp`,
      response_type: "code",
      scope: "vault:read vault offline_access",
      state: "a-state",
    }).toString();

    const visitor = await browser.newContext({ deviceScaleFactor: 2 });

    await visitor.route("https://assistant.example/**", async (route) => {
      await route.fulfill({ body: "Connected" });
    });

    const consent = await visitor.newPage();
    await consent.goto(authorize.href);
    await consent.getByLabel("Password").fill(password);
    await consent.getByRole("button", { name: "Sign in" }).click();
    await consent.waitForURL(/\/connect\?/u);
    await consent.getByRole("checkbox", { name: "Only let it read" }).check();
    await picture(consent, "connect");
    await consent.getByRole("button", { exact: true, name: "Allow" }).click();
    await consent.waitForURL(/^https:\/\/assistant\.example/u);

    const back = new URL(consent.url()).searchParams;
    assert.strictEqual(back.get("state"), "a-state");
    assert.ok(back.has("code"));
    await visitor.close();
  });

  await step("the page lists the assistant and both keys, in the dark and on a phone", async () => {
    await page.reload();
    await seen(page, "Test assistant");
    await seen(page, "Only reads");
    await seen(page, "Nightly script");
    await seen(page, "Phone shortcut");
    await picture(page, "vault");
    await page.emulateMedia({ colorScheme: "dark" });
    await page.setViewportSize({ height: 844, width: 390 });
    await picture(page, "vault-phone-dark");

    const width = z.number().parse(await page.evaluate("document.documentElement.scrollWidth"));
    assert.ok(width <= 390, "The page scrolls sideways on a phone.");
  });

  await step("disconnecting and deleting a key take effect at once", async () => {
    await page.getByRole("button", { name: "Disconnect Test assistant" }).click();
    await page.getByText("Test assistant").waitFor({ state: "detached" });
    await page.getByRole("button", { name: "Delete Nightly script" }).click();
    await page.getByText("Nightly script", { exact: true }).waitFor({ state: "detached" });

    const response = await fetch(`${site}/mcp`, {
      headers: { authorization: `Bearer ${vaultKey}` },
      method: "POST",
    });

    assert.strictEqual(response.status, 401);
  });

  await step("the vault is removed", async () => {
    await page.getByRole("button", { name: "Remove…" }).click();
    await page.getByRole("button", { exact: true, name: "Remove" }).click();
    await page.getByRole("heading", { name: "Sign in to Obsidian" }).waitFor();
  });

  assert.deepStrictEqual(crashes, [], "The page threw.");
} finally {
  await browser.close();
}
