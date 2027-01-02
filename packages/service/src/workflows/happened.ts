import { getVaultDb } from "@repo/db/drizzle-client";
import { event } from "@repo/db/drizzle-schema-vault";
import { eq } from "drizzle-orm";

import { RefusalError } from "../vault/refusal-error.ts";
import { findFile } from "../vault/vault-store.ts";

const TEXT_MAX = 30_000;

/** What a run is about: the event, and the note it was kept as. All of it is strangers' words. */
export const findHappened = async (userId: string, position: number) => {
  const [happened] = await getVaultDb(userId)
    .select()
    .from(event)
    .where(eq(event.position, position));

  if (happened === undefined) {
    throw new RefusalError("What started this run is no longer here.");
  }

  const { body, path, source, title, url } = happened;
  const file = path === null ? null : await findFile(userId, path);
  const text = file?.text ?? null;

  return { body, note: path === null || text === null ? null : { path, text }, source, title, url };
};

export type Happened = Awaited<ReturnType<typeof findHappened>>;

/** What happened as a model is shown it, a long text cut short. */
export const shownToModel = ({ body, note, source, title, url }: Happened) => ({
  address: url,
  from: source,
  note: note === null ? null : { path: note.path, text: note.text.slice(0, TEXT_MAX) },
  sent: body?.slice(0, TEXT_MAX) ?? null,
  title,
});
