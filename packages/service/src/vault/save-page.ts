import { COMMON_ERROR_STATUSES } from "@orpc/client";
import { savePageInput } from "@repo/contract/vault/vault-schema";
import { isORPCError } from "@repo/contract/client/orpc-error";
import { z } from "zod";

import { spendAccessKey } from "./access-keys.ts";
import { errorFields } from "../log.ts";
import { saveWebPage } from "../pages/save-web-page.ts";
import { REQUEST_MAX_BYTES } from "../request-limit.ts";

const STATUSES: ReadonlyMap<string, number> = new Map(Object.entries(COMMON_ERROR_STATUSES));

const refusal = (status: number, error: string) =>
  Response.json({ error }, { headers: { "cache-control": "no-store" }, status });

const pageOf = (text: string) => {
  try {
    return savePageInput.safeParse(JSON.parse(text));
  } catch {
    return null;
  }
};

/** Saves one page as a note, for whatever holds a save key. */
export const handleSavePage = async (request: Request) => {
  const bearer = /^Bearer (?<key>\S+)$/u.exec(request.headers.get("authorization") ?? "");

  if (!(await spendAccessKey("save", bearer?.groups?.key ?? ""))) {
    return refusal(401, "Send a save key from the dashboard as a bearer token.");
  }

  const body = await request.arrayBuffer();

  if (body.byteLength > REQUEST_MAX_BYTES) {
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
    const saved = await saveWebPage(page.data);

    return Response.json(saved, {
      headers: { "cache-control": "no-store" },
      status: saved.created ? 201 : 200,
    });
  } catch (error) {
    if (isORPCError(error) && error.defined) {
      return refusal(STATUSES.get(error.code) ?? 500, error.message);
    }

    console.error({ event: "vault-save-failed", ...errorFields(error) });

    return refusal(500, "The page couldn't be saved. Try again in a minute.");
  }
};
