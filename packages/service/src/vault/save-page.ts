import { savePageInput } from "@repo/contract/vault/vault-schema";
import { z } from "zod";

import { spendAccessKey } from "./access-keys.ts";
import { errorFields } from "../log.ts";
import { saveWebPage } from "../pages/save-web-page.ts";
import { REQUEST_MAX_BYTES } from "../request-limit.ts";
import { RefusalError } from "./refusal-error.ts";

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

  const holder = await spendAccessKey("save", bearer?.groups?.key ?? "");

  if (holder === null) {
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
    const saved = await saveWebPage(holder.userId, page.data);

    return Response.json(saved, {
      headers: { "cache-control": "no-store" },
      status: saved.created ? 201 : 200,
    });
  } catch (error) {
    if (error instanceof RefusalError) {
      return refusal(422, error.message);
    }

    console.error({ event: "vault-save-failed", ...errorFields(error) });

    return refusal(500, "The page couldn't be saved. Try again in a minute.");
  }
};
