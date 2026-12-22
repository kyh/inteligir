import { SIGN_IN_CODE_REFUSED } from "@repo/contract/account/account-schema";
import type { Page } from "playwright-core";
import { z } from "zod";

import { mintSignInCode, SEEDED_EMAIL } from "../app-session.ts";
import type { SurfaceName } from "./surfaces.ts";

/** What a flow gets: a page already signed in, unless the flow signs in itself. */
interface FlowContext {
  readonly page: Page;
  readonly baseUrl: string;
  readonly stamp: string;
}

/** One feature an agent can reach directly, and the words on screen that prove it worked. */
export interface Flow {
  readonly summary: string;
  readonly surface: SurfaceName;
  readonly route: string;
  readonly files: readonly string[];
  readonly signsInItself: boolean;
  readonly run: (context: FlowContext) => Promise<readonly string[]>;
}

const SEEN_WITHIN_MS = 30_000;

const see = async (page: Page, text: string) => {
  await page
    .getByText(text, { exact: false })
    .filter({ visible: true })
    .first()
    .waitFor({ timeout: SEEN_WITHIN_MS });

  return text;
};

const seeHeading = async (page: Page, name: string) => {
  await page.getByRole("heading", { name }).first().waitFor({ timeout: SEEN_WITHIN_MS });

  return name;
};

const updateStateSchema = z.object({ status: z.string() });

/** Every flow `pnpm prove` can drive, by name. `pnpm prove --list` prints this map. */
export const FLOWS = {
  "desktop-shell": {
    files: ["apps/desktop/src/main/index.ts", "apps/desktop/src/preload/index.ts"],
    route: "/workspace",
    run: async ({ page }) => {
      const seen = await seeHeading(page, "All files");
      const answer = await page.evaluate("window.desktopBridge.checkForUpdates()");

      return [seen, `checkForUpdates: ${updateStateSchema.parse(answer).status}`];
    },
    signsInItself: false,
    summary: "The Mac app's window shows the workspace, and its shell answers the page",
    surface: "desktop",
  },
  "new-note": {
    files: ["apps/web/src/workspace/workspace/workspace-view.tsx", "packages/editor/src"],
    route: "/workspace",
    run: async ({ page, stamp }) => {
      await page.getByRole("button", { name: "Add to the workspace" }).click();
      await page.getByRole("menuitem", { name: "New note" }).click();

      await page
        .getByRole("textbox", { name: "Title" })
        .fill(`Proved ${stamp}`, { timeout: SEEN_WITHIN_MS });
      await page.locator("[data-slate-editor]").first().click();
      await page.keyboard.type("Written by pnpm prove");

      const written = await see(page, "Written by pnpm prove");

      await page.getByRole("button", { name: "Back to the workspace" }).click();
      await seeHeading(page, "All files");

      return [written, await see(page, `Proved ${stamp}`)];
    },
    signsInItself: false,
    summary: "Name and write a new note, and find it in the list",
    surface: "web",
  },
  "sign-in": {
    files: [
      "apps/web/src/app/(auth)/app/sign-in/sign-in-form.tsx",
      "apps/web/src/lib/auth-client.ts",
    ],
    route: "/app/sign-in",
    run: async ({ page }) => {
      await page.getByRole("textbox", { name: "Email" }).fill(SEEDED_EMAIL);
      await page.getByRole("button", { name: "Email me a code" }).click();

      const sent = await see(page, "We sent a 6-digit code");
      const code = mintSignInCode(SEEDED_EMAIL);
      const input = page.locator("#code");

      await input.fill(code === "000000" ? "111111" : "000000");

      const refused = await see(page, SIGN_IN_CODE_REFUSED);

      await input.fill(code);
      await page.waitForURL("**/workspace", { timeout: SEEN_WITHIN_MS });

      return [sent, refused, await seeHeading(page, "All files")];
    },
    signsInItself: true,
    summary: "Sign in by mailed code: a wrong one is refused in the page, the right one signs in",
    surface: "web",
  },
} as const satisfies Record<string, Flow>;

export type FlowName = keyof typeof FLOWS;
