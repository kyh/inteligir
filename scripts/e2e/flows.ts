import { SIGN_IN_CODE_REFUSED } from "@repo/contract/account/account-schema";
import { COMMAND_CLIENT_ID } from "@repo/contract/command-sign-in";
import type { Locator, Page } from "playwright-core";
import { z } from "zod";

import { mintedCode } from "../app-session.ts";
import type { SurfaceName } from "./surfaces.ts";

/** What a flow gets: a page on its route, signed in unless the flow signs in itself. */
interface FlowContext {
  readonly page: Page;
  readonly baseUrl: string;
  /** The address the flow's browsers send, for a request it makes outside them. */
  readonly clientIp: string;
  /** The run's own account, which the runner deletes with everything in it. */
  readonly email: string;
  /** An address no account holds, deleted with the run's when a flow signs it up. */
  readonly newEmail: string;
  readonly inviteCode: string;
  /** A second browser that shares nothing with `page` but, when asked, the account. */
  readonly openDevice: (who: "account" | "stranger") => Promise<Page>;
}

/** One feature an agent can reach directly, and the words on screen that show it worked. */
export interface Flow {
  readonly summary: string;
  /** Where `page` opens; the browsers `openDevice` adds are always Chromium. */
  readonly surface: SurfaceName;
  readonly route: string;
  readonly files: readonly string[];
  readonly signsInItself: boolean;
  readonly run: (context: FlowContext) => Promise<readonly string[]>;
}

// a dev server compiles a route on its first visit
const SEEN_WITHIN_MS = 60_000;

const ANSWERED_WITHIN_MS = 15_000;

const see = async (within: Page | Locator, text: string) => {
  await within
    .getByText(text)
    .filter({ visible: true })
    .first()
    .waitFor({ timeout: SEEN_WITHIN_MS });

  return text;
};

const WORKSPACE = "/workspace";
const TREE = "apps/web/src/workspace/sidebar/workspace-tree.tsx";
const COMMANDS = "apps/web/src/workspace/listing/workspace-commands.ts";
const SIGN_IN_CODE = "apps/web/src/components/sign-in-code.tsx";
const EMPTY_WORKSPACE = "Your workspace is empty";

const enterCode = async (page: Page, code: string) => {
  await page.getByLabel("Sign-in code").fill(code);
  await page.waitForURL(`**${WORKSPACE}`, { timeout: SEEN_WITHIN_MS });
};

const seeCodeSent = async (page: Page) => await see(page, "We sent a 6-digit code to");

const updateStateSchema = z.object({ status: z.string() });

// returning to a window asks what moved; without live notices it would wait out the minute's beat
const comeBack = async (page: Page) => {
  await page.evaluate("window.dispatchEvent(new Event('visibilitychange'))");
};

const treeRow = (page: Page, title: string) =>
  page.getByRole("list", { name: "Folders" }).getByRole("button", { exact: true, name: title });

const noteBody = (page: Page) => page.locator("[data-slate-editor]");

const writeNote = async (page: Page, title: string, text: string) => {
  await page.getByRole("button", { name: "Add to the workspace" }).click();
  await page.getByRole("menuitem", { exact: true, name: "New note" }).click();
  const field = page.getByRole("textbox", { name: "Title" });
  await field.fill(title);
  await field.press("Enter");
  await treeRow(page, title).waitFor({ timeout: SEEN_WITHIN_MS });
  await noteBody(page).click();
  await page.keyboard.type(text);

  // opening the note syncs it too, so only a sync asked for after the typing holds the text
  const sync = await page.waitForRequest((request) => request.url().endsWith("/files/syncBody"));
  const answer = await sync.response();

  if (answer?.ok() !== true) {
    throw new Error("the note's text never reached the server");
  }

  await see(noteBody(page), text);
};

/** Every flow `pnpm e2e` can drive, by name. `pnpm e2e --list` prints this map. */
export const FLOWS = {
  "agent-ask": {
    files: [
      "apps/web/src/workspace/agent/agent-panel.tsx",
      "packages/service/src/agent/mock-directives.ts",
    ],
    route: WORKSPACE,
    run: async ({ page }) => {
      await page.getByRole("button", { name: "Search" }).click();
      await page.getByRole("option", { name: "Ask the agent" }).click();
      const message = page.getByRole("textbox", { name: "Message the agent" });
      await message.fill('call create_note {"title":"Harbour list","markdown":"Two spare oars"}');
      await message.press("Enter");
      const answered = await see(page, "Done: create_note");
      await treeRow(page, "Harbour list").click();

      return [answered, await see(noteBody(page), "Two spare oars")];
    },
    signsInItself: false,
    summary: "Ask the built-in agent for a note, then open the one it made (needs the mock model)",
    surface: "web",
  },
  "ai-reading": {
    files: [
      "apps/web/src/workspace/settings/account-section.tsx",
      "packages/service/src/workspace/ai-reading.ts",
    ],
    route: WORKSPACE,
    run: async ({ openDevice, page }) => {
      const openSettings = async (at: Page) => {
        await at.getByRole("button", { exact: true, name: "Settings" }).click();
        await see(at, "AI models read what you save");
      };

      const elsewhere = await openDevice("account");
      await openSettings(elsewhere);
      await openSettings(page);
      await page.getByRole("switch", { name: "AI reading" }).click();
      const off = "Off: search matches words only";
      await see(page, off);
      await comeBack(elsewhere);

      return [`here: ${off}`, `in a second browser left open: ${await see(elsewhere, off)}`];
    },
    signsInItself: false,
    summary: "Turn AI reading off, and see Settings open in a second browser follow",
    surface: "web",
  },
  "chart-below-zero": {
    files: ["packages/views/src/view-chart.tsx", "packages/views/src/chart-marks.ts"],
    route: WORKSPACE,
    run: async ({ page }) => {
      const main = page.getByRole("main").first();
      const chart = '"layout":"chart","groupBy":{"field":"title"},"source":{"kind":"all"}';
      await page.getByRole("button", { name: "Search" }).click();
      await page.getByRole("option", { name: "Ask the agent" }).click();
      const message = page.getByRole("textbox", { name: "Message the agent" });
      await message.fill(
        [
          'call save_property {"name":"Amount","property":{"name":"Amount","type":"number","format":"number"}}',
          'call create_note {"title":"Market stall","markdown":"Sold out by noon"}',
          'call create_note {"title":"New shears","markdown":"Worth it"}',
          'call save_view {"view":{"name":"Ledger","layout":"table","source":{"kind":"all"},"columns":[{"property":"Amount"}]}}',
          `call save_view {"view":{"name":"Balance",${chart},"chart":{"kind":"bar","value":{"kind":"sum","property":"Amount"}}}}`,
        ].join("\n"),
      );
      await message.press("Enter");
      await see(page, "Done: save_property, create_note, create_note, save_view, save_view");
      await page.getByRole("link", { name: "Ledger" }).click();

      for (const [title, amount] of [
        ["Market stall", "30"],
        ["New shears", "-12"],
      ] as const) {
        const field = main.getByRole("row", { name: title }).getByLabel("Amount");
        await field.fill(amount);
        await field.press("Enter");
      }

      await page.getByRole("link", { name: "Balance" }).click();
      const measure = await see(main, "Total Amount");
      const under = main.locator('[data-chart-bar="New shears"]');
      const over = main.locator('[data-chart-bar="Market stall"]');
      const [low, high] = [await under.boundingBox(), await over.boundingBox()];

      if (low === null || high === null || low.height < 1 || low.y < high.y + high.height - 1) {
        throw new Error("the bar for -12 doesn't hang below the bar for 30");
      }

      return [measure, `-12 hangs ${String(Math.round(low.height))}px below zero`];
    },
    signsInItself: false,
    summary: "Chart a total below zero, and see its bar hang under the line (needs the mock model)",
    surface: "web",
  },
  "conversation-delete": {
    files: [
      "apps/web/src/workspace/agent/agent-panel.tsx",
      "packages/client/src/agent-undo.ts",
      "packages/client/src/thread-entries.ts",
    ],
    route: WORKSPACE,
    run: async ({ page }) => {
      await page.getByRole("button", { name: "Search" }).click();
      await page.getByRole("option", { name: "Ask the agent" }).click();
      const message = page.getByRole("textbox", { name: "Message the agent" });
      await message.fill('call create_note {"title":"Harbour list","markdown":"Two spare oars"}');
      await message.press("Enter");
      await see(page, "Done: create_note");
      await treeRow(page, "Harbour list").waitFor({ timeout: SEEN_WITHIN_MS });
      await page.getByRole("button", { name: "Undo this conversation" }).click();
      const undone = await see(page, "Undone.");
      await treeRow(page, "Harbour list").waitFor({ state: "detached" });
      await page.getByRole("button", { name: "Delete conversation" }).click();
      const asked = await see(page, "Delete this conversation?");
      await page.getByRole("button", { exact: true, name: "Delete" }).click();

      const deleted = await see(page, "Ask the agent to file, find or summarize");
      await page.locator("textarea:focus").waitFor();

      return [undone, asked, deleted];
    },
    signsInItself: false,
    summary:
      "Undo what a conversation with the agent did, then delete it for good (needs the mock model)",
    surface: "web",
  },
  "date-end": {
    files: ["packages/views/src/properties/date-editor.tsx", "packages/views/src/view-dates.ts"],
    route: WORKSPACE,
    run: async ({ page }) => {
      const main = page.getByRole("main").first();
      await page.getByRole("button", { name: "Search" }).click();
      await page.getByRole("option", { name: "Ask the agent" }).click();
      const message = page.getByRole("textbox", { name: "Message the agent" });
      await message.fill(
        [
          'call save_property {"name":"When","property":{"name":"When","type":"date"}}',
          'call create_note {"title":"Orchard week","markdown":"Bring boots"}',
          'call save_view {"view":{"name":"Trips","layout":"table","source":{"kind":"all"},"columns":[{"property":"When"}]}}',
        ].join("\n"),
      );
      await message.press("Enter");
      await see(page, "Done: save_property, create_note, save_view");
      await page.getByRole("link", { name: "Trips" }).click();
      const when = main.getByRole("button", { name: /^When: /u });
      await when.click();
      await page.getByLabel("Start", { exact: true }).fill("2026-12-22");
      const end = page.getByLabel("End", { exact: true });
      await end.fill("2026-12-20");
      const refused = await see(page, "The end is before the start");
      await end.fill("2026-12-24");
      await end.press("Enter");
      const lasts = await see(when, "Dec 22 – 24, 2026");
      await when.click();
      await page.getByRole("button", { name: "Remove end" }).click();
      await main.click({ position: { x: 5, y: 5 } });
      await when.getByText("Dec 22, 2026", { exact: true }).waitFor();
      await when.click();
      await page.getByLabel("End", { exact: true }).fill("2026-12-26");
      await page.keyboard.press("Enter");

      return [refused, lasts, await see(when, "Dec 22 – 26, 2026")];
    },
    signsInItself: false,
    summary:
      "Give a date in a table an end, take it off by pressing away, and give it another (needs the mock model)",
    surface: "web",
  },
  "device-approve": {
    files: [
      "apps/web/src/app/(auth)/connect/device/device-form.tsx",
      "apps/cli/src/device-sign-in.ts",
    ],
    route: WORKSPACE,
    run: async ({ baseUrl, clientIp, email, page }) => {
      const asked = await fetch(`${baseUrl}/api/auth/device/code`, {
        // the scope names the run, so its cleanup finds a code nobody allowed
        body: new URLSearchParams({ client_id: COMMAND_CLIENT_ID, scope: email }),
        headers: { "x-forwarded-for": clientIp },
        method: "POST",
        signal: AbortSignal.timeout(ANSWERED_WITHIN_MS),
      });

      const { verification_uri_complete: address } = z
        .object({ verification_uri_complete: z.url() })
        .parse(await asked.json());

      if (new URL(address).origin !== new URL(baseUrl).origin) {
        throw new Error(`the sign-in link leaves ${baseUrl} for ${address}: unset APP_URL`);
      }

      await page.goto(address);
      const asks = await see(page, "Sign in the inteligir command?");
      await page.getByRole("button", { exact: true, name: "Allow" }).click();

      return [asks, await see(page, "Go back to the command.")];
    },
    signsInItself: false,
    summary: "Allow the command line's sign-in code on the site",
    surface: "web",
  },
  "desktop-shell": {
    files: ["apps/desktop/src/main/index.ts", "apps/desktop/src/preload/index.ts"],
    route: WORKSPACE,
    run: async ({ page }) => {
      const seen = await see(page, "All files");
      const answer = await page.evaluate("window.desktopBridge.checkForUpdates()");

      return [seen, `checkForUpdates: ${updateStateSchema.parse(answer).status}`];
    },
    signsInItself: false,
    summary: "The Mac app's window shows the workspace, and its shell answers the page",
    surface: "desktop",
  },
  "folder-delete": {
    files: [
      TREE,
      "apps/web/src/workspace/listing/file-menu.tsx",
      "packages/service/src/workspace/workspace-files.ts",
      COMMANDS,
    ],
    route: WORKSPACE,
    run: async ({ page }) => {
      const main = page.getByRole("main").first();
      await page.getByRole("button", { exact: true, name: "New folder" }).click();
      await page.getByRole("textbox", { name: "Folder name" }).fill("Boat shed");
      await page.getByRole("button", { name: "Create" }).click();
      await page.getByRole("button", { name: "More for Boat shed" }).click();
      await page.getByRole("menuitem", { name: "New note inside" }).click();
      const field = page.getByRole("textbox", { name: "Title" });
      await field.fill("Varnish");
      await field.press("Enter");
      await page.getByRole("button", { name: "More for Boat shed" }).click();
      await page.getByRole("menuitem", { name: "Delete folder…" }).click();
      const warned = await see(page, "Everything in it goes to Deleted with it.");
      await page.getByRole("button", { exact: true, name: "Delete folder" }).click();
      await page.getByRole("link", { name: "Deleted" }).click();
      await main.getByText("Varnish").first().waitFor({ timeout: SEEN_WITHIN_MS });
      await main.getByText("Boat shed").first().click({ button: "right" });
      await page.getByRole("menuitem", { exact: true, name: "Restore" }).click();
      await page.getByRole("link", { name: "Boat shed" }).click();
      await main.getByText("Varnish").first().waitFor({ timeout: SEEN_WITHIN_MS });

      await page.getByRole("button", { name: "More for Boat shed" }).click();
      await page.getByRole("menuitem", { name: "Delete folder…" }).click();
      await page.getByRole("button", { exact: true, name: "Delete folder" }).click();
      await page.getByRole("link", { name: "Deleted" }).click();
      await main.getByText("Boat shed").first().click({ button: "right" });
      await page.getByRole("menuitem", { name: "Delete forever…" }).click();
      const forever = await see(page, "A folder takes everything deleted with it");
      await page.getByRole("button", { exact: true, name: "Delete forever" }).click();
      await main
        .getByText("Varnish")
        .first()
        .waitFor({ state: "detached", timeout: SEEN_WITHIN_MS });

      return [warned, "Varnish", forever];
    },
    signsInItself: false,
    summary: "Delete a folder with a note in it, restore both, then delete both forever",
    surface: "web",
  },
  "folder-view": {
    files: [TREE, "apps/web/src/workspace/views/view-tabs.tsx", COMMANDS],
    route: WORKSPACE,
    run: async ({ page }) => {
      const main = page.getByRole("main").first();
      await page.getByRole("button", { exact: true, name: "New folder" }).click();
      await page.getByRole("textbox", { name: "Folder name" }).fill("Field trips");
      await page.getByRole("button", { name: "Create" }).click();
      await page.getByRole("link", { name: "Field trips" }).click();
      const empty = await see(page, "This folder is empty");
      await main.getByRole("button", { name: "Add a view" }).click();
      await main.getByRole("button", { exact: true, name: "New" }).click();
      const field = page.getByRole("textbox", { name: "Title" });
      await field.fill("Tide pools");
      await field.press("Enter");
      await page.getByRole("link", { name: "Field trips" }).click();
      await main.getByRole("link", { exact: true, name: "Table" }).click();
      await main.getByRole("button", { name: "Layout" }).waitFor({ timeout: SEEN_WITHIN_MS });
      await main.getByText("Tide pools").waitFor({ timeout: SEEN_WITHIN_MS });

      return [empty, "Tide pools"];
    },
    signsInItself: false,
    summary: "Make a folder, give it a table view and see a new note as its row",
    surface: "web",
  },
  "note-write": {
    files: [
      "packages/editor/src/file/file-editor.tsx",
      "packages/editor/src/file/note-doc.ts",
      "packages/service/src/body/sync-body.ts",
    ],
    route: WORKSPACE,
    run: async ({ openDevice, page }) => {
      const text = "The kettle whistles at four";
      await writeNote(page, "Morning log", text);
      const elsewhere = await openDevice("account");
      await treeRow(elsewhere, "Morning log").click();

      return ["Morning log", await see(noteBody(elsewhere), text)];
    },
    signsInItself: false,
    summary: "Write a note, then read it in a second browser that has only the server's copy",
    surface: "web",
  },
  "property-delete": {
    files: [
      "packages/views/src/view-toolbar.tsx",
      "packages/views/src/view-rows.ts",
      "packages/service/src/workspace/workspace-properties.ts",
      "packages/contract/src/workspace/automations.ts",
    ],
    route: WORKSPACE,
    run: async ({ page }) => {
      const main = page.getByRole("main").first();
      await page.getByRole("button", { name: "Search" }).click();
      await page.getByRole("option", { name: "Ask the agent" }).click();
      const message = page.getByRole("textbox", { name: "Message the agent" });
      await message.fill(
        [
          'call save_property {"name":"Owner","property":{"name":"Owner","type":"text"}}',
          'call create_note {"title":"Mend the gate","markdown":"Two hinges"}',
          'call save_automation {"automation":{"name":"Hand over","folderId":null,"when":{"property":"Phase"},"set":[{"property":"Owner","value":"Ana"}],"moveTo":null,"paused":false}}',
          'call save_view {"view":{"name":"Chores","layout":"table","source":{"kind":"all"}}}',
        ].join("\n"),
      );
      await message.press("Enter");
      await see(page, "Done: save_property, create_note, save_automation, save_view");
      await page.getByRole("link", { name: "Chores" }).click();
      const owner = main.getByRole("columnheader", { name: "Owner" });
      const properties = main.getByRole("button", { name: "Properties the view shows" });
      const shown = page.getByRole("checkbox", { name: "Show Owner" });

      await properties.click();
      await shown.click();
      await page.keyboard.press("Escape");
      const field = main.getByRole("row", { name: "Mend the gate" }).getByLabel("Owner");
      await field.fill("Ben");
      await field.press("Enter");
      await properties.click();
      await shown.click();
      await owner.waitFor({ state: "detached" });
      await page.reload();
      await see(main, "Mend the gate");

      if ((await owner.count()) > 0) {
        throw new Error("hiding the view's last property brought it back");
      }

      await properties.click();
      await page.getByRole("button", { name: "Owner settings" }).click();
      await page.getByRole("menuitem", { name: "Delete property…" }).click();
      const warned = await see(page, "Automations stop setting it");
      await page.getByRole("button", { exact: true, name: "Delete property" }).click();
      await shown.waitFor({ state: "detached" });
      await page.getByRole("button", { exact: true, name: "Settings" }).click();
      await page.getByRole("button", { name: "Automations" }).click();
      await page.getByText("Hand over").waitFor({ state: "detached" });

      return ["Owner stays hidden after a reload", warned, "Hand over is gone with Owner"];
    },
    signsInItself: false,
    summary:
      "Hide a view's last property, then delete it and the automation that sets it (needs the mock model)",
    surface: "web",
  },
  "property-rename": {
    files: [
      "packages/views/src/view-toolbar.tsx",
      "packages/service/src/workspace/workspace-properties.ts",
      "packages/contract/src/workspace/view-mentions.ts",
    ],
    route: WORKSPACE,
    run: async ({ page }) => {
      const main = page.getByRole("main").first();
      await page.getByRole("button", { name: "Search" }).click();
      await page.getByRole("option", { name: "Ask the agent" }).click();
      const message = page.getByRole("textbox", { name: "Message the agent" });
      await message.fill(
        [
          'call save_property {"name":"Phase","property":{"name":"Phase","type":"select","options":[{"name":"Growing","color":"green"}]}}',
          'call create_note {"title":"Oil the shears","markdown":"Before frost"}',
          'call save_view {"view":{"name":"Orchard","layout":"board","source":{"kind":"all"},"groupBy":{"property":"Phase"}}}',
        ].join("\n"),
      );
      await message.press("Enter");
      await see(page, "Done: save_property, create_note, save_view");
      await page.getByRole("link", { name: "Orchard" }).click();
      const loose = main.getByRole("region", { exact: true, name: "No Phase" });
      const growing = main.getByRole("region", { exact: true, name: "Growing" });
      await loose.getByText("Oil the shears").dragTo(growing);
      await see(growing, "Oil the shears");

      await main.getByRole("button", { name: "Properties the view shows" }).click();
      await page.getByRole("button", { name: "Phase settings" }).click();
      await page.getByRole("menuitem", { name: "Rename…" }).click();
      const field = page.getByRole("dialog").getByRole("textbox").last();
      await field.fill("Stage");
      await field.press("Enter");
      const follows = await see(main, "No Stage");

      return [follows, `in Growing: ${await see(growing, "Oil the shears")}`];
    },
    signsInItself: false,
    summary:
      "Drag a card on a board, rename the property the board groups by, and see it keep its columns (needs the mock model)",
    surface: "web",
  },
  publish: {
    files: [
      "apps/web/src/workspace/panel/info-tab.tsx",
      "apps/web/src/app/(published)/p/[slug]/page.tsx",
      "packages/service/src/publish/publication.ts",
    ],
    route: WORKSPACE,
    run: async ({ baseUrl, openDevice, page }) => {
      const text = "Soup is served on the lawn";
      await writeNote(page, "Open day", text);
      await page.getByRole("button", { name: "Info and the agent" }).click();
      await page.getByRole("button", { name: "Publish to the web" }).click();
      const told = await see(page, "Anyone with the link can read it");
      const link = page.getByRole("link", { name: `${baseUrl}/p/` });
      const address = z.url().parse(await link.getAttribute("href"));
      const stranger = await openDevice("stranger");
      await stranger.goto(address);
      const read = await see(stranger, text);
      await page.getByRole("button", { name: "Stop publishing" }).click();
      await page.getByRole("button", { name: "Publish to the web" }).waitFor();
      await stranger.reload();

      return [told, read, await see(stranger, "This page could not be found")];
    },
    signsInItself: false,
    summary: "Publish a note, read it signed out, then stop and see its link close",
    surface: "web",
  },
  routine: {
    files: [
      "apps/web/src/workspace/settings/routines-section.tsx",
      "packages/client/src/routine-draft.ts",
      "packages/service/src/agent/routine-runs.ts",
    ],
    route: WORKSPACE,
    run: async ({ page }) => {
      await page.getByRole("button", { exact: true, name: "Settings" }).click();
      await page.getByRole("button", { name: "New routine" }).click();
      const editor = page.getByRole("dialog");
      await editor.getByRole("textbox", { name: "Name" }).fill("Tide table");
      await editor
        .getByRole("textbox", { name: "What the agent does" })
        .fill('call create_note {"title":"Tides today","markdown":"High water at noon"}');
      await editor.getByRole("button", { name: "Save routine" }).click();
      await page.getByRole("button", { name: "Run now" }).click();
      const started = await see(page, "Started. Its conversation is in the agent panel.");
      await page.getByRole("button", { name: "More for Tide table" }).click();
      await page.getByRole("menuitem", { name: "Open last run" }).click();
      const answered = await see(page, "Done: create_note");
      await comeBack(page);
      await treeRow(page, "Tides today").click();

      return [started, answered, await see(noteBody(page), "High water at noon")];
    },
    signsInItself: false,
    summary: "Make a routine, run it now and open the note it wrote (needs the mock model)",
    surface: "web",
  },
  search: {
    files: [
      "apps/web/src/workspace/palette/command-palette.tsx",
      "packages/service/src/search",
      COMMANDS,
    ],
    route: WORKSPACE,
    run: async ({ page }) => {
      const text = "A marmalade cat guards the ferry";
      await writeNote(page, "Crossing", text);
      await page.getByRole("button", { name: "Back to the workspace" }).click();
      await page.getByRole("button", { name: "Search" }).click();
      await page.getByRole("combobox", { name: "Search the workspace" }).fill("marmalade");
      await page
        .getByRole("option", { name: "Crossing" })
        .first()
        .waitFor({ timeout: SEEN_WITHIN_MS });
      await page.getByRole("option", { name: "Crossing" }).first().click();

      return ["Crossing", await see(noteBody(page), text)];
    },
    signsInItself: false,
    summary: "Find a note by a word in its text and open it from the results",
    surface: "web",
  },
  "sign-in": {
    files: [
      "apps/web/src/app/(auth)/app/sign-in/sign-in-form.tsx",
      SIGN_IN_CODE,
      "apps/web/src/lib/auth-client.ts",
    ],
    route: "/app/sign-in",
    run: async ({ email, page }) => {
      await page.getByRole("textbox", { name: "Email" }).fill(email);
      await page.getByRole("button", { name: "Email me a code" }).click();
      const sent = await seeCodeSent(page);
      const code = mintedCode(email);
      await page.getByLabel("Sign-in code").fill(code === "000000" ? "111111" : "000000");
      const refused = await see(page, SIGN_IN_CODE_REFUSED);
      await enterCode(page, code);

      return [sent, refused, await see(page, "All files")];
    },
    signsInItself: true,
    summary: "Sign in by mailed code: a wrong one is refused in the page, the right one signs in",
    surface: "web",
  },
  "sign-out-unsaved": {
    files: [
      "apps/web/src/workspace/settings/account-section.tsx",
      "apps/web/src/workspace/cloud/unsynced-notes.ts",
      "packages/client/src/waiting-work.ts",
    ],
    route: WORKSPACE,
    run: async ({ page }) => {
      await writeNote(page, "Morning log", "The kettle whistles at four");
      await page.context().setOffline(true);
      await noteBody(page).press("End");
      await page.keyboard.type(" and again at five");
      await page.getByRole("link", { name: "All files" }).click();
      const leaving = await see(page, "Leave before it saves?");
      await page.getByRole("button", { exact: true, name: "Leave" }).click();
      await page.context().setOffline(false);

      await page.getByRole("button", { exact: true, name: "Settings" }).click();
      const signOut = page.getByRole("button", { exact: true, name: "Sign out" }).first();
      await signOut.click();
      const asked = await see(page, "Typing in “Morning log” hasn't reached your workspace yet");
      await page.getByRole("button", { exact: true, name: "Cancel" }).click();
      await page.getByRole("button", { exact: true, name: "Workspace" }).click();
      await treeRow(page, "Morning log").click();
      const kept = await see(noteBody(page), "and again at five");
      await page.waitForFunction(
        "!Object.keys(localStorage).some((key) => key.startsWith('inteligir:unsynced-note:'))",
      );

      await page.getByRole("button", { exact: true, name: "Settings" }).click();
      await signOut.click();
      await page.getByRole("button", { name: "Email me a code" }).waitFor();

      return [leaving, asked, `after opening it online: ${kept}`, "signed out without asking"];
    },
    signsInItself: false,
    summary: "Leave typing unsaved, see Sign out ask about it, then save it and sign out",
    surface: "web",
  },
  "sign-up": {
    files: [
      "apps/web/src/app/(auth)/app/sign-up/sign-up-form.tsx",
      SIGN_IN_CODE,
      "packages/service/src/auth/invite.ts",
    ],
    route: "/app/sign-up",
    run: async ({ inviteCode, newEmail, page }) => {
      await page.getByRole("textbox", { name: "Name" }).fill("Newcomer");
      await page.getByRole("textbox", { name: "Email" }).fill(newEmail);
      await page.getByRole("textbox", { name: "Invite code" }).fill(inviteCode);
      await page.getByRole("button", { name: "Email me a code" }).click();
      const sent = await seeCodeSent(page);
      await enterCode(page, mintedCode(newEmail));

      return [sent, await see(page, EMPTY_WORKSPACE)];
    },
    signsInItself: true,
    summary: "Create an account with an invite code and land in its empty workspace",
    surface: "web",
  },
} satisfies Record<string, Flow>;

export type FlowName = keyof typeof FLOWS;
