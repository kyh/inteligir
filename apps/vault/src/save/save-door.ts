import { z } from "zod";

import { RefusalError } from "../refusal-error.ts";
import type { Settings } from "../settings.ts";
import type { VaultServer } from "../vault-server.ts";
import { savedPageSchema } from "./saved-page.ts";

const refuse = (status: number, message: string) =>
  Response.json({ error: message }, { headers: { "cache-control": "no-store" }, status });

/**
 * Where a page is saved from outside: the extension, an import, a phone shortcut. Each holds a key
 * the owner made, which saves pages and reaches nothing else.
 */
export const createSaveDoor =
  ({ settings, vault }: { settings: Settings; vault: VaultServer }) =>
  async (request: Request) => {
    const key = /^Bearer (?<key>\S+)$/u.exec(request.headers.get("authorization") ?? "")?.groups
      ?.key;

    const by = key === undefined ? null : settings.useSaveKey(key);

    if (by === null) {
      return refuse(401, "Send a save key: Authorization: Bearer save_…");
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return refuse(400, "Send the page as JSON.");
    }

    const page = savedPageSchema.safeParse(body);

    if (!page.success) {
      return refuse(400, z.prettifyError(page.error));
    }

    try {
      const saved = await vault.save(by, page.data);

      return Response.json(saved, { status: saved.created ? 201 : 200 });
    } catch (error) {
      if (error instanceof RefusalError) {
        // Nothing is wrong with the page: the vault takes no change just now, so try later.
        return refuse(503, error.message);
      }

      throw error;
    }
  };
