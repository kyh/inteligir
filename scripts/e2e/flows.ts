import { createHash, randomBytes } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import {
  AGENTS_PATH,
  DASHBOARD_PATH,
  LOGIN_PATH,
  MCP_PATH,
  PLUGINS_PATH,
  SAVE_PATH,
  SHARE_PATH,
  WORKFLOWS_PATH,
} from "@repo/contract/paths";
import {
  RAINDROP_TOKEN,
  startFakeRaindrop,
} from "@repo/service/test-support/fake-raindrop.test-utils";
import { FAKE_X_APP, startFakeX } from "@repo/service/test-support/fake-x.test-utils";
import { startFakeModel } from "@repo/service/test-support/fake-model.test-utils";
import type { Page } from "playwright-core";
import { z } from "zod";

import { signInCode } from "../app-session.ts";
import { modelStandIn, raindropStandIn, xStandIn } from "../env.ts";
import type { Device } from "./obsidian-device.ts";
import type { PageSurfaceName } from "./surfaces.ts";

/** What a flow in a browser page gets: the page, signed in unless the flow does that itself. */
interface PageFlowContext {
  readonly page: Page;
  readonly baseUrl: string;
  readonly origin: string;
  readonly stamp: string;
  /** Who the run signed up. */
  readonly email: string;
  readonly newDevice: (notes: Record<string, string>) => Promise<Device>;
}

interface FlowBase {
  readonly summary: string;
  readonly route: string;
  readonly files: readonly string[];
}

interface PageFlow extends FlowBase {
  readonly surface: PageSurfaceName;
  readonly signsInItself: boolean;
  readonly run: (context: PageFlowContext) => Promise<readonly string[]>;
}

/** One feature an agent can reach directly, and the words on screen that show it worked. */
export type Flow = PageFlow;

const SEEN_WITHIN_MS = 15_000;

const see = async (page: Page, text: string) => {
  await page.getByText(text, { exact: false }).first().waitFor({ timeout: SEEN_WITHIN_MS });

  return text;
};

const NOT_DEVTOOLS = ":not(.tsqd-parent-container *)";

const CONTROLS_HYDRATED = `(() => {
  const controls = [...document.querySelectorAll("button${NOT_DEVTOOLS}, input${NOT_DEVTOOLS}")];

  return controls.length > 0 && controls.every((control) =>
    Object.keys(control).some((key) => key.startsWith("__reactProps$")));
})()`;

const openHydrated = async (page: Page, url: string) => {
  await page.goto(url);
  await page.waitForFunction(CONTROLS_HYDRATED, undefined, { timeout: SEEN_WITHIN_MS });
};

const DASHBOARD = "apps/web/src/app/(dashboard)/dashboard/_components";

const AUTH = "apps/web/src/app/(auth)/_components";

const check = (holds: boolean, broken: string) => {
  if (!holds) {
    throw new Error(broken);
  }
};

const askForCode = async (page: Page, email: string) => {
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "a code" }).click();
  await page.getByLabel("Code").waitFor({ timeout: SEEN_WITHIN_MS });
};

const enterCode = async (page: Page, code: string) => {
  await page.getByLabel("Code").fill(code);
  await page.getByRole("button", { exact: true, name: "Sign in" }).click();
};

const signIn = async (page: Page, email: string) => {
  await askForCode(page, email);
  await enterCode(page, signInCode(email));
};

const heading = (page: Page, name: string) => page.getByRole("heading", { exact: true, name });

const openDashboard = async (page: Page, baseUrl: string) => {
  await openHydrated(page, `${baseUrl}${DASHBOARD_PATH}`);
  await heading(page, "Devices").waitFor({ timeout: SEEN_WITHIN_MS });
};

const removeVault = async (page: Page) => {
  const remove = page.getByRole("button", { name: "Delete this copy" });

  if (await remove.isVisible()) {
    await remove.click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Delete this copy" }).click();
    await heading(page, "This site’s copy").waitFor({
      state: "detached",
      timeout: SEEN_WITHIN_MS,
    });
  }
};

const connectDevice = async (page: Page, device: Device, name: string) => {
  const field = page.getByLabel("Name of this device");
  await field.fill(name);
  await page.getByRole("button", { exact: true, name: "Connect" }).click();
  const link = await page.getByRole("link", { name: "Open Obsidian" }).getAttribute("href");
  await device.openLink(link ?? "");
  await device.page.getByRole("button", { name: "Sync this vault" }).click();
  await device.page.getByText("Inteligir: Synced at").waitFor({ timeout: SEEN_WITHIN_MS });
  await page.getByRole("button", { name: "Hide the key" }).click();
  await see(page, "Last synced");
};

const onDevice = async (
  device: Device,
  path: string,
  holds: (text: string | null) => boolean,
  startedAt = performance.now(),
): Promise<string | null> => {
  const text = await device.read(path);

  if (holds(text)) {
    return text;
  }

  check(performance.now() - startedAt < SEEN_WITHIN_MS, `${path} on the device: ${String(text)}`);
  await device.page.getByRole("button", { name: "Sync now" }).first().click();
  await sleep(250);

  return await onDevice(device, path, holds, startedAt);
};

const goTo = async (page: Page, name: "Agents" | "Notes" | "Plugins" | "Vault" | "Workflows") => {
  await page.getByRole("list", { name: "Pages" }).getByRole("link", { exact: true, name }).click();
  await page
    .getByRole("heading", { exact: true, level: 1, name })
    .waitFor({ timeout: SEEN_WITHIN_MS });
};

const KEYS = {
  agent: { field: "Name of the agent", page: "Agents" },
  save: { field: "Name of the app", page: "Plugins" },
} as const;

const makeKey = async (page: Page, kind: keyof typeof KEYS, name: string) => {
  const { field: label, page: where } = KEYS[kind];
  await goTo(page, where);

  const field = page.getByLabel(label, { exact: true });
  const form = page.locator("form").filter({ has: field });

  await field.fill(name);
  await form.getByRole("button", { name: "Make a key" }).click();
  await see(page, "It isn’t shown again");

  const key = await page
    .getByRole("button", { name: `Copy Key for ${name}` })
    .locator("mark")
    .textContent();

  if (key === null) {
    throw new Error(`No key shown for ${name}`);
  }

  await page.getByRole("button", { name: "Done" }).click();
  await see(page, name);

  return key;
};

const deleteKey = async (page: Page, name: string) => {
  await page.getByRole("button", { name: `Delete ${name}` }).click();
  await page.getByText(name, { exact: true }).waitFor({ state: "detached" });
};

const disconnectPlugin = async (page: Page, name: "Raindrop" | "X") => {
  await page.getByRole("button", { name: `Disconnect ${name}` }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Disconnect" }).click();
  await page.getByRole("button", { name: `Set up ${name}` }).waitFor({ timeout: SEEN_WITHIN_MS });
};

const makeWebhook = async (page: Page, name: string) => {
  await goTo(page, "Plugins");
  await page.getByLabel("Name of what sends it", { exact: true }).fill(name);
  await page.getByRole("button", { name: "Make an address" }).click();

  const address = await page
    .getByRole("button", { name: "Copy Address to send to" })
    .locator("mark")
    .textContent({ timeout: SEEN_WITHIN_MS });

  await page.getByRole("button", { name: "Done" }).click();
  await see(page, name);

  return address ?? "";
};

const sendToWebhook = async (address: string, title: string) => {
  const { status } = await fetch(address, { body: JSON.stringify({ title }), method: "POST" });
  check(status === 202, `The webhook answered ${status}`);
};

const toolAnswerSchema = z.object({
  result: z.object({
    content: z.array(z.object({ text: z.string() })),
    isError: z.boolean().optional(),
  }),
});

const callTool = async (
  baseUrl: string,
  key: string,
  name: string,
  args: Record<string, string | readonly Record<string, string>[]>,
) => {
  const response = await fetch(`${baseUrl}${MCP_PATH}`, {
    body: JSON.stringify({
      id: 1,
      jsonrpc: "2.0",
      method: "tools/call",
      params: { arguments: args, name },
    }),
    headers: {
      accept: "application/json, text/event-stream",
      authorization: `Bearer ${key}`,
      "content-type": "application/json",
      "mcp-protocol-version": "2025-06-18",
    },
    method: "POST",
  });

  check(response.ok, `${name} answered ${response.status}`);
  const { result } = toolAnswerSchema.parse(await response.json());

  return {
    refused: result.isError === true,
    text: result.content.map(({ text }) => text).join("\n"),
  };
};

const statusOf = async (baseUrl: string, key: string) => {
  const { status } = await fetch(`${baseUrl}${MCP_PATH}`, {
    headers: { authorization: `Bearer ${key}` },
    method: "POST",
  });

  return status;
};

const clickToolbarButton = async (page: Page) => {
  const [worker] = page.context().serviceWorkers();

  if (worker === undefined) {
    throw new Error("The extension isn't running");
  }

  const title = await worker.evaluate(`(async () => {
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    const until = Date.now() + ${SEEN_WITHIN_MS};
    chrome.action.onClicked.dispatch(tab);

    for (;;) {
      const title = await chrome.action.getTitle({ tabId: tab.id });

      if (!["Save page", "Saving"].includes(title) || Date.now() > until) {
        return title;
      }

      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  })()`);

  check(title === "Saved", `The toolbar button says "${String(title)}"`);

  return "Saved";
};

const ASSISTANT_CALLBACK = "https://assistant.example/callback";

const registerAssistant = async (baseUrl: string, name: string) => {
  const response = await fetch(`${baseUrl}/api/auth/oauth2/register`, {
    body: JSON.stringify({
      client_name: name,
      grant_types: ["authorization_code", "refresh_token"],
      redirect_uris: [ASSISTANT_CALLBACK],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
    }),
    headers: { "content-type": "application/json" },
    method: "POST",
  });

  return z.object({ client_id: z.string() }).parse(await response.json()).client_id;
};

const authorizeUrl = (baseUrl: string, clientId: string) => {
  const query = new URLSearchParams({
    client_id: clientId,
    code_challenge: createHash("sha256").update(randomBytes(32)).digest("base64url"),
    code_challenge_method: "S256",
    redirect_uri: ASSISTANT_CALLBACK,
    resource: `${baseUrl}${MCP_PATH}`,
    response_type: "code",
    scope: "vault:read vault offline_access",
    state: "a-state",
  });

  return `${baseUrl}/api/auth/oauth2/authorize?${query.toString()}`;
};

const hasBothEdits = (text: string | null) => text === "Dig deep\n\nWater\n\nWait a week\n";

/** Every flow `pnpm e2e` can drive, by name. `pnpm e2e --list` prints this map. */
export const FLOWS = {
  account: {
    files: [
      "apps/web/src/app/(marketing)/page.tsx",
      `${AUTH}/email-form.tsx`,
      `${DASHBOARD}/account-section.tsx`,
      "packages/service/src/auth/new-person.ts",
    ],
    route: "/",
    run: async ({ baseUrl, page, stamp }) => {
      const username = `ada-${stamp}`;
      const email = `${username}@example.com`;

      await page.goto(baseUrl);
      await page.getByRole("link", { name: "Get started" }).click();
      await page.waitForURL(/\/auth\/login/u, { timeout: SEEN_WITHIN_MS });
      await askForCode(page, email);
      await enterCode(page, "00000000");
      const wrong = await see(page, "That isn't the code");
      await enterCode(page, signInCode(email));
      await see(page, "Pick a username");

      await page.getByLabel("Username").fill("no");
      await page.getByRole("button", { name: "Make my account" }).click();
      const short = await see(page, "Use 3 characters or more");
      await page.getByLabel("Username").fill(username);
      await page.getByRole("button", { name: "Make my account" }).click();
      await heading(page, "Account").waitFor({ timeout: SEEN_WITHIN_MS });
      const own = await see(page, username);

      await page.getByRole("button", { name: "Sign out" }).click();
      await page.waitForURL(/\/auth\/login/u, { timeout: SEEN_WITHIN_MS });
      await signIn(page, email);
      await heading(page, "Account").waitFor({ timeout: SEEN_WITHIN_MS });

      await page.getByRole("button", { name: "Delete my account" }).click();
      await page
        .getByRole("alertdialog")
        .getByRole("button", { name: "Delete my account" })
        .click();
      await page.getByRole("link", { name: "Get started" }).waitFor({ timeout: SEEN_WITHIN_MS });
      await page.goto(`${baseUrl}${DASHBOARD_PATH}`);
      const out = await see(page, "Sign in or sign up");

      return [wrong, short, own, "signed out and in again", "account deleted", out];
    },
    signsInItself: true,
    surface: "web",
    summary: "From the home page, sign up with a code, sign out and in again, delete the account",
  },
  connect: {
    files: [`${AUTH}/consent-form.tsx`, `${AUTH}/email-form.tsx`, `${DASHBOARD}/agents.tsx`],
    route: LOGIN_PATH,
    run: async ({ baseUrl, email, page, stamp }) => {
      const name = `Assistant ${stamp}`;

      await page.route("https://assistant.example/**", async (route) => {
        await route.fulfill({ body: "Connected" });
      });
      await openHydrated(page, authorizeUrl(baseUrl, await registerAssistant(baseUrl, name)));
      await signIn(page, email);
      const asked = await see(page, `Allow ${name} to read and change your vault?`);
      await page.getByRole("checkbox", { name: "Only let it read" }).check();
      await page.getByRole("button", { exact: true, name: "Allow" }).click();
      await page.waitForURL(/^https:\/\/assistant\.example/u, { timeout: SEEN_WITHIN_MS });
      const back = new URL(page.url()).searchParams;
      check(back.has("code") && back.get("state") === "a-state", `Sent back with ${page.url()}`);

      await openDashboard(page, baseUrl);
      await goTo(page, "Agents");
      const listed = await see(page, name);
      const scope = await see(page, "Only reads");
      await page.getByRole("button", { name: `Disconnect ${name}` }).click();
      await page.getByText(name).waitFor({ state: "detached" });

      return [asked, listed, scope, "disconnected"];
    },
    signsInItself: true,
    surface: "web",
    summary: "Let an assistant in to read through sign-in, find it listed, disconnect it",
  },
  extension: {
    files: [
      "apps/extension/src/entrypoints/options/app.tsx",
      "apps/extension/src/entrypoints/background/index.ts",
      "apps/extension/src/entrypoints/capture/index.ts",
      "apps/extension/src/lib/save-queue.ts",
    ],
    route: "/options.html",
    run: async ({ baseUrl, page, stamp }) => {
      const site = await page.context().newPage();
      await openDashboard(site, baseUrl);
      const vaultKey = await makeKey(site, "agent", `Agent ${stamp}`);
      const saveKey = await makeKey(site, "save", `Extension ${stamp}`);

      await page.bringToFront();
      await page.getByLabel("Your site").fill(baseUrl);
      await page.getByLabel("Save key").fill(saveKey);
      await page.getByRole("button", { name: "Connect" }).click();
      const connected = await see(page, "Connected to localhost");

      await site.goto(`${baseUrl}/?${stamp}`);
      await site.bringToFront();
      const title = await clickToolbarButton(site);
      const found = await callTool(baseUrl, vaultKey, "search_notes", { query: stamp });
      check(found.text.includes("Bookmarks/"), found.text);

      await page.bringToFront();

      return [connected, title, "the page's note found in the vault"];
    },
    signsInItself: false,
    surface: "extension",
    summary: "Connect the extension with a save key, save the page in the tab, find its note",
  },
  keys: {
    files: [`${DASHBOARD}/keys.tsx`, `${DASHBOARD}/bookmarks.tsx`, `${DASHBOARD}/agents.tsx`],
    route: AGENTS_PATH,
    run: async ({ baseUrl, page, stamp }) => {
      await openDashboard(page, baseUrl);
      const vaultKey = await makeKey(page, "agent", `Agent ${stamp}`);
      const saveKey = await makeKey(page, "save", `Shortcut ${stamp}`);

      const saved = await fetch(`${baseUrl}${SAVE_PATH}`, {
        body: JSON.stringify({
          article: "Loam holds water.",
          title: `Soil ${stamp}`,
          url: `https://example.com/${stamp}`,
        }),
        headers: { authorization: `Bearer ${saveKey}`, "content-type": "application/json" },
        method: "POST",
      });

      check(saved.status === 201, `Saving answered ${saved.status}`);

      const note = await callTool(baseUrl, vaultKey, "read_note", {
        path: `Bookmarks/Soil ${stamp}.md`,
      });

      check(note.text.includes("Loam holds water"), note.text);
      check((await statusOf(baseUrl, saveKey)) === 401, "A save key opened the vault");

      await deleteKey(page, `Shortcut ${stamp}`);
      await goTo(page, "Agents");
      await deleteKey(page, `Agent ${stamp}`);
      check((await statusOf(baseUrl, vaultKey)) === 401, "A deleted key still opens the vault");

      return ["a page saved and read back", "a deleted key refused"];
    },
    signsInItself: false,
    surface: "web",
    summary: "Make an agent's key and a save key, save a page, read it back, delete both",
  },
  meaning: {
    files: [
      "apps/obsidian/src/settings-tab.ts",
      "apps/obsidian/src/related-view.ts",
      "apps/obsidian/src/search-modal.ts",
      "apps/obsidian/src/topic-modal.ts",
      "packages/service/src/meaning/read-notes.ts",
      "packages/service/src/meaning/search-meaning.ts",
      "packages/service/src/topics/write-topic.ts",
    ],
    route: DASHBOARD_PATH,
    run: async ({ baseUrl, newDevice, page, stamp }) => {
      const standIn = modelStandIn();

      if (standIn === undefined) {
        throw new Error("Set AI_GATEWAY_STAND_IN, as .env.example does: this flow asks no model");
      }

      const model = await startFakeModel({ port: Number(new URL(standIn).port) });

      try {
        await openDashboard(page, baseUrl);
        await removeVault(page);

        const mac = await newDevice({
          "Baking.md": "Feed the sourdough",
          "Garden/Soil.md": "Loam holds water",
          "Garden/Worms.md": "Worms turn the earth",
          "Pets.md": "The puppy sleeps",
        });

        await connectDevice(page, mac, `Mac ${stamp}`);
        await mac.runCommand("Search by meaning");
        const off = await see(mac.page, "Search by meaning is off.");
        await mac.page.getByRole("button", { name: "Close" }).click();
        check(model.asked.length === 0, "The model was sent notes while search by meaning is off");

        await mac.openSettings();

        const meaning = mac.page
          .locator("div:has(> h3)")
          .filter({
            has: mac.page.getByRole("heading", { exact: true, name: "Search by meaning" }),
          })
          .getByRole("checkbox");

        await meaning.check();
        const read = await see(mac.page, "Every note is read.");

        await mac.openNote("Garden/Soil.md");
        await mac.page.getByRole("button", { name: "Show in the sidebar" }).click();
        await mac.page.getByRole("navigation").getByText("Worms", { exact: true }).click();
        check((await mac.openedNote()) === "Garden/Worms.md", "The related note didn't open");

        await mac.runCommand("Search by meaning");
        await mac.page.getByPlaceholder("What is the note about?").fill("dog");
        await mac.page.getByRole("option", { name: "Pets" }).click();
        check((await mac.openedNote()) === "Pets.md", "The note found didn't open");

        const key = await makeKey(page, "agent", `Agent ${stamp}`);
        const found = await callTool(baseUrl, key, "search_notes", { query: "bread" });
        check(found.text.includes("Baking.md"), found.text);
        const related = { path: "Garden/Soil.md" };
        const near = await callTool(baseUrl, key, "find_related_notes", related);
        check(near.text.includes("Garden/Worms.md"), near.text);

        const writeTopic = async () => {
          await mac.runCommand("Write topic page");
          const asking = mac.page.getByRole("dialog");
          await asking.getByRole("textbox").fill("Dog");
          await asking.getByRole("button", { name: "Write the page" }).click();

          return asking;
        };

        await writeTopic();
        await onDevice(mac, "Topics/Dog.md", (text) => text?.includes("[[Pets|Pets]]") === true);
        await mac.page.getByRole("dialog").waitFor({ state: "detached", timeout: SEEN_WITHIN_MS });
        check((await mac.openedNote()) === "Topics/Dog.md", "The topic page didn't open");

        const asking = await writeTopic();
        const there = await see(mac.page, "There is a page called “Dog” already.");
        await asking.getByRole("button", { name: "Open it" }).click();

        await meaning.uncheck();
        await mac.page
          .getByRole("button", { name: "Show in the sidebar" })
          .waitFor({ state: "detached", timeout: SEEN_WITHIN_MS });
        const refused = await callTool(baseUrl, key, "find_related_notes", related);
        check(refused.refused, "Related notes were found after search by meaning was turned off");

        return [
          off,
          read,
          "a related note opened from the sidebar",
          "a note about a puppy found by asking for a dog",
          "an agent's search and related notes",
          "a topic page that links its note, open on the device",
          there,
          "refused once off",
        ];
      } finally {
        await model.close();
      }
    },
    signsInItself: false,
    surface: "web",
    summary:
      "Turn on search by meaning in the plugin, open a related note, search, write a topic page, turn it off",
  },
  share: {
    files: [
      "apps/web/src/app/(auth)/share/page.tsx",
      `${AUTH}/save-link.tsx`,
      "apps/web/src/app/manifest.ts",
      "apps/web/src/lib/shared-link.ts",
    ],
    route: SHARE_PATH,
    run: async ({ baseUrl, email, page, stamp }) => {
      const shared = new URLSearchParams({ text: `Worth a look http://localhost/${stamp}` });

      await openHydrated(page, `${baseUrl}${SHARE_PATH}?${shared.toString()}`);
      await signIn(page, email);
      const asked = await see(page, "Save this page?");
      const link = await see(page, `http://localhost/${stamp}`);

      await page.getByRole("button", { exact: true, name: "Save" }).click();
      const saved = await see(page, `Bookmarks/localhost ${stamp}.md`);

      return [asked, link, saved];
    },
    signsInItself: true,
    surface: "web",
    summary: "Share a link from a phone while signed out, sign in, save it",
  },
  notes: {
    files: [
      `${DASHBOARD}/notes.tsx`,
      `${DASHBOARD}/note.tsx`,
      `${DASHBOARD}/note-text.tsx`,
      "packages/vault-sync/src/save-edit.ts",
    ],
    route: "/dashboard/notes",
    run: async ({ baseUrl, page, stamp }) => {
      const key = await makeKey(page, "agent", `Agent ${stamp}`);

      const text =
        "---\ntags: [garden]\n---\n## Beds\n\n- soil\n- seeds\n\n![Map](https://a.example/map.png)\n";

      const note = { path: "Projects/Garden plan.md", text };
      const made = await callTool(baseUrl, key, "create_note", note);
      check(!made.refused, made.text);

      await goTo(page, "Notes");
      await page.getByLabel("Search your notes").fill("seeds");
      await page.getByRole("button", { name: "Search" }).click();
      const found = await see(page, "Projects · - seeds");
      await page.getByRole("link", { name: "Garden plan" }).click();
      await heading(page, "Beds").waitFor({ timeout: SEEN_WITHIN_MS });
      check((await page.locator("main img").count()) === 0, "A note's image was asked for");

      await page.getByRole("button", { name: "Edit" }).click();
      await page.getByLabel("Text of the note").fill(text.replace("- seeds", "- tomato seeds"));
      const read = await callTool(baseUrl, key, "read_note", { path: note.path });
      const { version } = z.object({ version: z.string() }).parse(JSON.parse(read.text));
      const edits = [{ newText: "- good soil", oldText: "- soil" }];
      const edited = await callTool(baseUrl, key, "edit_note", { edits, path: note.path, version });
      check(!edited.refused, edited.text);
      await page.getByRole("button", { name: "Save" }).click();
      const mine = await see(page, "tomato seeds");
      const agents = await see(page, "good soil");

      await goTo(page, "Notes");
      await page.getByLabel("Name, with its folder").fill("Projects/Shed");
      await page.getByRole("button", { name: "Create" }).click();
      await heading(page, "Shed").waitFor({ timeout: SEEN_WITHIN_MS });
      await page.getByLabel("Text of the note").fill("# Wood");
      await page.getByRole("button", { name: "Save" }).click();
      await heading(page, "Wood").waitFor({ timeout: SEEN_WITHIN_MS });

      return [found, "the note as it reads", mine, agents, "a new note"];
    },
    signsInItself: false,
    surface: "web",
    summary: "Search the notes, edit one an agent edits meanwhile, make another",
  },
  sync: {
    files: [
      `${DASHBOARD}/vault.tsx`,
      `${DASHBOARD}/remove-section.tsx`,
      "apps/obsidian/src/main.ts",
      "apps/obsidian/src/sync-runner.ts",
      "packages/vault-sync/src/device-sync.ts",
      "packages/service/src/vault/device-sync.ts",
    ],
    route: DASHBOARD_PATH,
    run: async ({ baseUrl, newDevice, page, stamp }) => {
      await openDashboard(page, baseUrl);
      await removeVault(page);

      const mac = await newDevice({ "Garden/Soil.md": "Dig\n\nWater\n\nWait\n" });
      await connectDevice(page, mac, `Mac ${stamp}`);
      const files = await see(page, "1 file");

      const phone = await newDevice({});
      await connectDevice(page, phone, `Phone ${stamp}`);
      check(
        (await phone.read("Garden/Soil.md")) === "Dig\n\nWater\n\nWait\n",
        "The phone is empty",
      );

      const key = await makeKey(page, "agent", `Agent ${stamp}`);
      const plan = { path: "Plan.md", text: "# Plan" };
      const made = await callTool(baseUrl, key, "create_note", plan);
      check(!made.refused, made.text);
      await onDevice(mac, plan.path, (text) => text === plan.text);

      await phone.write("Garden/Soil.md", "Dig deep\n\nWater\n\nWait\n");
      await mac.write("Garden/Soil.md", "Dig\n\nWater\n\nWait a week\n");
      await onDevice(mac, "Garden/Soil.md", hasBothEdits);
      await onDevice(phone, "Garden/Soil.md", hasBothEdits);

      await mac.attach("Files/Scan.pdf", 4_000_000);
      const scan = await mac.hashOf("Files/Scan.pdf");
      await onDevice(phone, "Files/Scan.pdf", (text) => text !== null);
      check((await phone.hashOf("Files/Scan.pdf")) === scan, "The PDF changed on its way");
      await mac.remove("Files/Scan.pdf");
      await onDevice(phone, "Files/Scan.pdf", (text) => text === null);

      await mac.remove(plan.path);
      await onDevice(phone, plan.path, (text) => text === null);
      const gone = await callTool(baseUrl, key, "read_note", { path: plan.path });
      check(gone.refused, "A note deleted on a device is still on the site");

      await goTo(page, "Vault");
      await removeVault(page);
      await mac.page.getByRole("button", { name: "Sync now" }).first().click();
      const letGo = await see(mac.page, "This device was disconnected");
      check((await mac.read("Garden/Soil.md")) !== null, "Removing the vault emptied a device");

      await connectDevice(page, mac, `Mac again ${stamp}`);
      await see(page, "1 file");

      return [
        files,
        "an agent's note on a device",
        "two devices' edits to one note, both kept",
        "a 4 MB PDF on both devices, then on neither",
        "a note deleted everywhere",
        "the site's copy deleted",
        letGo,
        "the device connected again from the dashboard",
      ];
    },
    signsInItself: false,
    surface: "web",
    summary:
      "Connect two devices, sync edits, a PDF and a deletion with an agent, remove the vault, connect again",
  },
  plugins: {
    files: [
      `${DASHBOARD}/plugins.tsx`,
      `${DASHBOARD}/plugins-section.tsx`,
      `${DASHBOARD}/x-plugin.tsx`,
      `${DASHBOARD}/raindrop-plugin.tsx`,
      `${DASHBOARD}/tiktok-plugin.tsx`,
      "packages/service/src/plugins/bring-in.ts",
    ],
    route: PLUGINS_PATH,
    run: async ({ baseUrl, page, stamp }) => {
      const xPlace = xStandIn();
      const raindropPlace = raindropStandIn();

      if (xPlace === undefined || raindropPlace === undefined) {
        throw new Error(
          "Set X_STAND_IN and RAINDROP_STAND_IN, as .env.example does: this flow never asks the real ones",
        );
      }

      const x = await startFakeX({ port: Number(new URL(xPlace).port) });
      const raindrop = await startFakeRaindrop({ port: Number(new URL(raindropPlace).port) });

      try {
        await openDashboard(page, baseUrl);
        await goTo(page, "Plugins");
        x.setBookmarks([{ id: String(Date.now()), text: `Worms ${stamp}\nDig` }]);
        await page.getByRole("button", { name: "Set up X" }).click();
        await page.getByLabel("Client ID").fill(FAKE_X_APP.clientId);
        await page.getByLabel("Client secret").fill(FAKE_X_APP.clientSecret);
        await page.getByRole("button", { name: "Continue to X" }).click();
        const connected = await see(page, "Connected as @ada");
        await page
          .getByText(/Everything found is saved|waiting to be saved|couldn't be saved/u)
          .waitFor({ timeout: SEEN_WITHIN_MS });

        const key = await makeKey(page, "agent", `Agent ${stamp}`);
        const path = `Bookmarks/Worms ${stamp}.md`;
        const note = await callTool(baseUrl, key, "read_note", { path });
        check(note.text.includes("Dig"), note.text);
        await goTo(page, "Plugins");

        await page.getByLabel("Your TikTok data").setInputFiles({
          buffer: Buffer.from(JSON.stringify({ "Like List": [] })),
          mimeType: "application/json",
          name: "user_data_tiktok.json",
        });
        const none = await see(page, "There are no favorite videos in that file");
        await page.getByLabel("Your TikTok data").setInputFiles({
          buffer: Buffer.from(
            JSON.stringify({
              "Favorite Videos": {
                FavoriteVideoList: [
                  { Date: "", Link: `https://www.tiktokv.com/share/video/${String(Date.now())}/` },
                ],
              },
            }),
          ),
          mimeType: "application/json",
          name: "user_data_tiktok.json",
        });
        const added = await see(page, "1 video added");

        await disconnectPlugin(page, "X");

        raindrop.setItems([
          {
            id: 1,
            link: `${baseUrl}/?${stamp}`,
            note: "For the spring",
            tags: ["garden"],
            title: `Compost ${stamp}`,
          },
        ]);

        await page.getByRole("button", { name: "Set up Raindrop" }).click();
        await page.getByLabel("Test token").fill(RAINDROP_TOKEN);
        await page.getByRole("button", { name: "Connect Raindrop" }).click();
        const signedIn = await see(page, "Connected as Ada Lovelace");
        const list = { folder: "Bookmarks" };

        for (let tries = 0; tries < 30; tries += 1) {
          // oxlint-disable-next-line no-await-in-loop -- asks again until the bookmark is saved
          const { text } = await callTool(baseUrl, key, "list_notes", list);

          if (text.includes("Compost")) {
            break;
          }

          // oxlint-disable-next-line no-await-in-loop -- as above
          await sleep(500);
        }

        const kept = await callTool(baseUrl, key, "search_notes", { query: "spring" });
        check(kept.text.includes("Compost"), kept.text);
        await disconnectPlugin(page, "Raindrop");

        return [connected, "a post read back as a note", none, added, signedIn, "disconnected"];
      } finally {
        await x.close();
        await raindrop.close();
      }
    },
    signsInItself: false,
    surface: "web",
    summary:
      "Connect X and Raindrop, find a bookmark of each in the vault, bring in TikTok favorites",
  },
  workflows: {
    files: [
      `${DASHBOARD}/workflows.tsx`,
      `${DASHBOARD}/workflow.tsx`,
      `${DASHBOARD}/workflow-canvas.tsx`,
      `${DASHBOARD}/workflow-step.tsx`,
      `${DASHBOARD}/workflow-runs.tsx`,
      "apps/web/src/lib/workflow-canvas.ts",
      "packages/service/src/workflows/run-workflow.ts",
      "packages/service/src/workflows/run-steps.ts",
      "packages/service/src/plugins/webhook/receive-webhook.ts",
    ],
    route: WORKFLOWS_PATH,
    run: async ({ baseUrl, page, stamp }) => {
      const standIn = modelStandIn();

      if (standIn === undefined) {
        throw new Error("Set AI_GATEWAY_STAND_IN, as .env.example does: this flow asks no model");
      }

      const model = await startFakeModel({ port: Number(new URL(standIn).port) });
      const path = `Inbox/Log ${stamp}.md`;
      const makesNote = { input: { path, text: `- Worms ${stamp}\n` }, tool: "create_note" };

      try {
        await openDashboard(page, baseUrl);
        const key = await makeKey(page, "agent", `Agent ${stamp}`);
        const address = await makeWebhook(page, `Form ${stamp}`);
        await sendToWebhook(address, `Worms ${stamp}`);

        await goTo(page, "Workflows");
        await page.getByRole("button", { name: "Use Log what webhooks send" }).click();
        await page.getByLabel("Name", { exact: true }).fill(`Log ${stamp}`);
        const steps = page.getByLabel("Steps of the workflow");
        await steps.getByText("Something a webhook sends").click();

        await page.getByRole("button", { name: "Look for words" }).click();
        await page.getByRole("textbox", { name: "Words to look for" }).fill("worms");
        await page.getByLabel("If yes").click();
        await page.getByRole("option", { name: "Stop" }).click();
        await page.getByLabel("If yes").click();
        await page.getByRole("option", { name: /^Do:/u }).click();

        model.writeNext("I added it to your log.");
        model.callNext(makesNote);
        await page.getByRole("button", { exact: true, name: "Try it" }).click();
        const tried = await see(page, `Would make ${path}`);
        const absent = await callTool(baseUrl, key, "read_note", { path });
        check(absent.refused, "A trial changed the vault");

        await page.getByRole("switch", { name: "Off" }).click();
        await page.getByRole("switch", { name: "On" }).waitFor({ timeout: SEEN_WITHIN_MS });
        model.callNext(makesNote);
        await sendToWebhook(address, `More worms ${stamp}`);
        await page.reload();
        const made = await see(page, `Made ${path}`);
        const note = await callTool(baseUrl, key, "read_note", { path });
        check(note.text.includes("Worms"), note.text);

        await sendToWebhook(address, `Slugs ${stamp}`);
        await page.reload();
        await see(page, `Slugs ${stamp}`);

        await page.getByRole("button", { name: `Undo the run on More worms ${stamp}` }).click();
        await page.getByRole("alertdialog").getByRole("button", { name: "Undo" }).click();
        const undone = await see(page, "Undone");
        const gone = await callTool(baseUrl, key, "read_note", { path });
        check(gone.refused, "The undone note is still there");

        await page.getByRole("link", { exact: true, name: "Workflows" }).first().click();
        await see(page, `Log ${stamp}`);

        return [tried, made, undone];
      } finally {
        await model.close();
      }
    },
    signsInItself: false,
    surface: "web",
    summary: "Build a workflow on a webhook, try it, turn it on, see what it did, undo it",
  },
} satisfies Record<string, Flow>;

export type FlowName = keyof typeof FLOWS;
