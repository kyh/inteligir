import { createHash, randomBytes } from "node:crypto";
import {
  AGENTS_PATH,
  BOOKMARKS_PATH,
  DASHBOARD_PATH,
  LOGIN_PATH,
  MCP_PATH,
  SAVE_PATH,
  SHARE_PATH,
} from "@repo/contract/paths";
import { FAKE_X_APP, startFakeX } from "@repo/service/test-support/fake-x.test-utils";
import type { Page } from "playwright-core";
import { z } from "zod";

import { ownerPassword, xStandIn } from "../env.ts";
import type { PageSurfaceName } from "./surfaces.ts";

/** What a flow in a browser page gets: the page, signed in unless the flow does that itself. */
interface PageFlowContext {
  readonly page: Page;
  readonly baseUrl: string;
  readonly origin: string;
  readonly stamp: string;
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

const UP_TO_DATE = "Up to date with Obsidian";

const check = (holds: boolean, broken: string) => {
  if (!holds) {
    throw new Error(broken);
  }
};

const enterPassword = async (page: Page, password: string) => {
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
};

const signInToObsidian = async (page: Page, password: string) => {
  await page.getByLabel("Obsidian email").fill("two-factor@example.com");
  await page.getByLabel("Obsidian password").fill(password);
  await page.getByRole("button", { name: "Sign in to Obsidian" }).click();
};

const heading = (page: Page, name: string) => page.getByRole("heading", { exact: true, name });

const signInHeading = (page: Page) => heading(page, "Sign in to Obsidian");

const removeVault = async (page: Page) => {
  await page.getByRole("button", { name: "Remove the vault" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Remove the vault" }).click();
  await signInHeading(page).waitFor({ timeout: SEEN_WITHIN_MS });
};

const leaveObsidian = async (page: Page) => {
  const stillChoosing = await heading(page, "Choose a vault").isVisible();

  if (stillChoosing) {
    await page.getByRole("button", { name: "Sign out of Obsidian" }).click();
    await signInHeading(page).waitFor({ timeout: SEEN_WITHIN_MS });
  } else {
    await removeVault(page);
  }
};

const setUpVault = async (page: Page) => {
  await signInToObsidian(page, "right password");
  const asked = await see(page, "Obsidian asks for the code");
  await page.getByLabel("Two-factor code").fill("123456");
  await page.getByRole("button", { name: "Sign in to Obsidian" }).click();
  await page.getByRole("button", { name: "Use this vault" }).click();

  return [asked, await see(page, UP_TO_DATE)];
};

const openDashboard = async (page: Page, baseUrl: string) => {
  await openHydrated(page, `${baseUrl}${DASHBOARD_PATH}`);
  await signInHeading(page)
    .or(heading(page, "Choose a vault"))
    .or(page.getByText(UP_TO_DATE))
    .first()
    .waitFor({ timeout: SEEN_WITHIN_MS });
};

const openWithVault = async (page: Page, baseUrl: string) => {
  await openDashboard(page, baseUrl);

  if (await heading(page, "Choose a vault").isVisible()) {
    await leaveObsidian(page);
  }

  if (await signInHeading(page).isVisible()) {
    await setUpVault(page);
  }
};

const turnOnTwoWay = async (page: Page) => {
  const twoWay = page.getByRole("switch", { name: "Two-way sync" });

  if (!(await twoWay.isChecked())) {
    await twoWay.click();
    await page.getByRole("button", { name: "Turn on" }).click();
  }

  const on = await see(page, "reach all your devices");
  await see(page, UP_TO_DATE);

  return on;
};

const goTo = async (page: Page, name: "Agents" | "Bookmarks" | "Vault") => {
  await page.getByRole("link", { exact: true, name }).click();
  await page
    .getByRole("heading", { exact: true, level: 1, name })
    .waitFor({ timeout: SEEN_WITHIN_MS });
};

const KEYS = {
  agent: { field: "Name of the agent", page: "Agents" },
  save: { field: "Name of the app", page: "Bookmarks" },
} as const;

const makeKey = async (page: Page, kind: keyof typeof KEYS, name: string) => {
  const { field: label, page: where } = KEYS[kind];
  await goTo(page, where);

  const field = page.getByLabel(label, { exact: true });
  const form = page.locator("form").filter({ has: field });

  await field.fill(name);
  await form.getByRole("button", { name: "Make a key" }).click();
  await see(page, "It isn't shown again");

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

const disconnectX = async (page: Page) => {
  await page.getByRole("button", { name: "Disconnect X" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Disconnect" }).click();
  await page.getByRole("button", { name: "Set up X" }).waitFor({ timeout: SEEN_WITHIN_MS });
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
  args: Record<string, string>,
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

/** Every flow `pnpm e2e` can drive, by name. `pnpm e2e --list` prints this map. */
export const FLOWS = {
  connect: {
    files: [`${AUTH}/consent-form.tsx`, `${AUTH}/auth-form.tsx`, `${DASHBOARD}/agents.tsx`],
    route: LOGIN_PATH,
    run: async ({ baseUrl, page, stamp }) => {
      const name = `Assistant ${stamp}`;

      await page.route("https://assistant.example/**", async (route) => {
        await route.fulfill({ body: "Connected" });
      });
      await openHydrated(page, authorizeUrl(baseUrl, await registerAssistant(baseUrl, name)));
      await enterPassword(page, ownerPassword());
      const asked = await see(page, `Allow ${name} to read and change your vault?`);
      await page.getByRole("checkbox", { name: "Only let it read" }).check();
      await page.getByRole("button", { exact: true, name: "Allow" }).click();
      await page.waitForURL(/^https:\/\/assistant\.example/u, { timeout: SEEN_WITHIN_MS });
      const back = new URL(page.url()).searchParams;
      check(back.has("code") && back.get("state") === "a-state", `Sent back with ${page.url()}`);

      await openWithVault(page, baseUrl);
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
  connections: {
    files: [
      `${DASHBOARD}/connections-section.tsx`,
      `${DASHBOARD}/x-connection.tsx`,
      `${DASHBOARD}/tiktok-import.tsx`,
      "packages/service/src/connections/sync-bookmarks.ts",
    ],
    route: BOOKMARKS_PATH,
    run: async ({ baseUrl, page, stamp }) => {
      const standIn = xStandIn();

      if (standIn === undefined) {
        throw new Error("Set X_STAND_IN, as .env.example does: this flow never asks X itself");
      }

      const x = await startFakeX({ port: Number(new URL(standIn).port) });

      try {
        await openWithVault(page, baseUrl);
        await turnOnTwoWay(page);
        await goTo(page, "Bookmarks");
        await heading(page, "Connections").waitFor({ timeout: SEEN_WITHIN_MS });

        if (await page.getByRole("button", { name: "Disconnect X" }).isVisible()) {
          await disconnectX(page);
        }

        x.setBookmarks([{ id: String(Date.now()), text: `Worms ${stamp}\nDig` }]);
        await page.getByRole("button", { name: "Set up X" }).click();
        await page.getByLabel("Client ID").fill(FAKE_X_APP.clientId);
        await page.getByLabel("Client secret").fill(FAKE_X_APP.clientSecret);
        await page.getByRole("button", { name: "Continue to X" }).click();
        const connected = await see(page, "Connected as @ada");
        const saved = await see(page, "Everything found is saved");

        const key = await makeKey(page, "agent", `Agent ${stamp}`);
        const path = `Bookmarks/Worms ${stamp}.md`;
        const note = await callTool(baseUrl, key, "read_note", { path });
        check(note.text.includes("Dig"), note.text);
        await goTo(page, "Bookmarks");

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

        await disconnectX(page);

        return [connected, saved, "a post read back as a note", none, added, "disconnected"];
      } finally {
        await x.close();
      }
    },
    signsInItself: false,
    surface: "web",
    summary: "Connect X, find a bookmark in the vault, bring in TikTok favorites, disconnect X",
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
      await openWithVault(site, baseUrl);
      await turnOnTwoWay(site);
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
      await openWithVault(page, baseUrl);
      await turnOnTwoWay(page);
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
  remove: {
    files: [`${DASHBOARD}/remove-section.tsx`],
    route: DASHBOARD_PATH,
    run: async ({ baseUrl, page }) => {
      await openWithVault(page, baseUrl);
      await removeVault(page);

      return [await see(page, "You need an Obsidian Sync subscription")];
    },
    signsInItself: false,
    surface: "web",
    summary: "Remove the vault and land back on Obsidian's sign-in",
  },
  "set-up": {
    files: [
      `${DASHBOARD}/obsidian-sign-in-section.tsx`,
      `${DASHBOARD}/choose-vault-section.tsx`,
      `${DASHBOARD}/sync-section.tsx`,
    ],
    route: DASHBOARD_PATH,
    run: async ({ baseUrl, page, stamp }) => {
      await openDashboard(page, baseUrl);

      if (!(await signInHeading(page).isVisible())) {
        await leaveObsidian(page);
      }

      await signInToObsidian(page, "wrong password");
      const refused = await see(page, "double check your email and password");
      const seen = await setUpVault(page);

      const key = await makeKey(page, "agent", `Agent ${stamp}`);
      const plan = { path: `Plan ${stamp}.md`, text: "# Plan" };
      const early = await callTool(baseUrl, key, "create_note", plan);
      check(early.refused, "An agent wrote to a read-only vault");

      await goTo(page, "Vault");
      const on = await turnOnTwoWay(page);
      const made = await callTool(baseUrl, key, "create_note", plan);
      check(!made.refused, made.text);
      const read = await callTool(baseUrl, key, "read_note", { path: plan.path });
      check(read.text.includes(plan.text), read.text);

      return [refused, ...seen, on, "a note written and read back"];
    },
    signsInItself: false,
    surface: "web",
    summary: "Sign in to Obsidian with a code, choose a vault, turn on two-way sync, write a note",
  },
  share: {
    files: [
      "apps/web/src/app/(auth)/share/page.tsx",
      `${AUTH}/save-link.tsx`,
      "apps/web/src/app/manifest.ts",
      "apps/web/src/lib/shared-link.ts",
    ],
    route: SHARE_PATH,
    run: async ({ baseUrl, page, stamp }) => {
      const shared = new URLSearchParams({ text: `Worth a look http://localhost/${stamp}` });

      await openHydrated(page, `${baseUrl}${SHARE_PATH}?${shared.toString()}`);
      await enterPassword(page, ownerPassword());
      const asked = await see(page, "Save this page?");
      const link = await see(page, `http://localhost/${stamp}`);

      const owner = await page.context().newPage();
      await openWithVault(owner, baseUrl);
      await turnOnTwoWay(owner);
      await owner.close();

      await page.getByRole("button", { exact: true, name: "Save" }).click();
      const saved = await see(page, `Bookmarks/localhost ${stamp}.md`);

      return [asked, link, saved];
    },
    signsInItself: true,
    surface: "web",
    summary: "Share a link from a phone while signed out, sign in, save it",
  },
  "sign-in": {
    files: [
      "apps/web/src/app/(marketing)/page.tsx",
      `${AUTH}/auth-form.tsx`,
      "apps/web/src/app/(dashboard)/_components/app-sidebar.tsx",
    ],
    route: "/",
    run: async ({ baseUrl, page }) => {
      await openHydrated(page, baseUrl);
      await page.getByRole("link", { name: "Open your vault" }).click();
      await page.waitForURL(/\/auth\/login/u, { timeout: SEEN_WITHIN_MS });
      await enterPassword(page, "not the password");
      const refused = await see(page, "That isn't the password.");
      await enterPassword(page, ownerPassword());
      await page.waitForURL(/\/dashboard$/u, { timeout: SEEN_WITHIN_MS });
      await page.getByRole("button", { name: "Sign out" }).click();
      await page.waitForURL(/\/auth\/login/u, { timeout: SEEN_WITHIN_MS });
      await page.getByLabel("Password").waitFor({ timeout: SEEN_WITHIN_MS });

      return [refused, "signed out to an empty sign-in form"];
    },
    signsInItself: true,
    surface: "web",
    summary: "From the home page, get the password wrong, sign in, then sign out",
  },
} satisfies Record<string, Flow>;

export type FlowName = keyof typeof FLOWS;
