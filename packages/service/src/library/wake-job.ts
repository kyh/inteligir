import { sameJson } from "@repo/contract/library/canonical-json";
import type { LibraryItemFields } from "@repo/contract/library/library-item";
import { z } from "zod";

export const wakeJobSchema = z.strictObject({
  itemId: z.string().min(1).max(128),
  until: z.number().int().nonnegative(),
});

export type WakeJob = z.infer<typeof wakeJobSchema>;

type Snoozable = Pick<LibraryItemFields, "inbox">;

interface Landed {
  readonly id: string;
  readonly before: Snoozable | null;
  readonly fields: Snoozable;
}

/** The wake a landing owes: one for an item it leaves snoozed at a time it did not wait on before. */
export const wakeAsksOf = ({ before, fields, id }: Landed, now: number) => {
  const { inbox } = fields;

  if (inbox.state !== "snoozed" || (before !== null && sameJson(before.inbox, inbox))) {
    return [];
  }

  const payload: WakeJob = { itemId: id, until: inbox.until };

  return [
    { afterMs: Math.max(0, inbox.until - now), id: `wake:${id}`, kind: "wake" as const, payload },
  ];
};
