import { savePageAskSchema } from "@repo/contract/rpc/vault-contract";
import { isOrpcError, V1_ERROR_STATUS_MAP } from "@repo/contract/rpc/v1-errors";
import { z } from "zod";

import { env } from "../env.ts";
import { FUNCTION_MAX_BODY_BYTES } from "../function-limits.ts";
import { errorFields } from "../log.ts";
import { spendHolderBudget } from "../rate-limit.ts";
import { fetchPage } from "../pages/page-fetch.ts";
import { webPage } from "../pages/web-page.ts";
import { spendSaveKey } from "./save-keys.ts";
import { vaultEngine } from "./vault.ts";

const refusal = (status: number, error: string, headers: Record<string, string> = {}) =>
  Response.json({ error }, { headers: { "cache-control": "no-store", ...headers }, status });

const pageOf = (text: string) => {
  try {
    return savePageAskSchema.safeParse(JSON.parse(text));
  } catch {
    return null;
  }
};

/** Saves one page as a note, for whatever holds a save key: the extension, an import, a shortcut. */
export const handleVaultSave = async (request: Request) => {
  if (!env.VAULT_ENABLED) {
    return refusal(404, "Not found.");
  }

  const bearer = /^Bearer (?<key>\S+)$/u.exec(request.headers.get("authorization") ?? "");
  const key = bearer?.groups?.key ?? "";
  const holder = await spendSaveKey(key);

  if (holder === null) {
    return refusal(401, "Send a save key from the vault page as a bearer token.");
  }

  const spent = await spendHolderBudget("vaultSave", holder.id);

  if (spent.kind === "refused") {
    return refusal(429, "Too many saves. Try again in a minute.", {
      "retry-after": String(spent.retryAfterSeconds),
    });
  }

  const body = await request.arrayBuffer();

  if (body.byteLength > FUNCTION_MAX_BODY_BYTES) {
    return refusal(413, "That page is too large.");
  }

  const page = pageOf(new TextDecoder().decode(body));

  if (page === null) {
    return refusal(400, "Send the page as JSON.");
  }

  if (!page.success) {
    return refusal(400, z.prettifyError(page.error));
  }

  try {
    const saved = await vaultEngine.savePage(await webPage(fetchPage, page.data), {
      context: { accountId: holder.accountId, by: holder.name },
    });

    return Response.json(saved, {
      headers: { "cache-control": "no-store" },
      status: saved.created ? 201 : 200,
    });
  } catch (error) {
    if (isOrpcError(error) && error.defined) {
      const status = new Map<string, number>(Object.entries(V1_ERROR_STATUS_MAP)).get(error.code);

      return refusal(status ?? 500, error.message);
    }

    console.error({ event: "vault-save-failed", ...errorFields(error) });

    return refusal(500, "The page couldn't be saved. Try again in a minute.");
  }
};
