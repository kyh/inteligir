import { COMMON_ERROR_STATUSES } from "@orpc/client";
import { savedPageSchema } from "@repo/contract/rpc/vault-contract";
import { isOrpcError } from "@repo/contract/rpc/v1-errors";
import { z } from "zod";

import { spendAccessKey } from "../access-keys.ts";
import { errorFields } from "../log.ts";
import { FUNCTION_MAX_BODY_BYTES } from "../request-body.ts";
import { vaultEngine } from "./vault.ts";

const STATUSES: ReadonlyMap<string, number> = new Map(Object.entries(COMMON_ERROR_STATUSES));

const refusal = (status: number, error: string) =>
  Response.json({ error }, { headers: { "cache-control": "no-store" }, status });

const pageOf = (text: string) => {
  try {
    return savedPageSchema.safeParse(JSON.parse(text));
  } catch {
    return null;
  }
};

/** Saves one page as a note, for whatever holds a save key. */
export const handleVaultSave = async (request: Request) => {
  const bearer = /^Bearer (?<key>\S+)$/u.exec(request.headers.get("authorization") ?? "");

  if (!(await spendAccessKey("save", bearer?.groups?.key ?? ""))) {
    return refusal(401, "Send a save key from the vault page as a bearer token.");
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
    const saved = await vaultEngine.savePage(page.data);

    return Response.json(saved, {
      headers: { "cache-control": "no-store" },
      status: saved.created ? 201 : 200,
    });
  } catch (error) {
    if (isOrpcError(error) && error.defined) {
      return refusal(STATUSES.get(error.code) ?? 500, error.message);
    }

    console.error({ event: "vault-save-failed", ...errorFields(error) });

    return refusal(500, "The page couldn't be saved. Try again in a minute.");
  }
};
