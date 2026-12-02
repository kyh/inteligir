import { z } from "zod";

import { ITEM_FIELD_CAPS } from "../items/item-field-caps.ts";
import { isWebUrl } from "../items/item-url.ts";
import { count, idSchema } from "./library-wire.ts";

export const FEED_KINDS = ["rss", "youtube", "arena"] as const;

export type FeedKind = (typeof FEED_KINDS)[number];

export const FEEDS_MAX = 200;

export const FEED_REFUSALS = ["unreachable", "not-a-feed", "full"] as const;

export type FeedRefusal = (typeof FEED_REFUSALS)[number];

export const feedAddressSchema = z
  .string()
  .trim()
  .min(1)
  .max(ITEM_FIELD_CAPS.url)
  .refine(isWebUrl, { error: "is not a web address" });

const instant = z.number().int().nonnegative();

export const feedRowSchema = z.object({
  addedAt: instant,
  address: z.string(),
  checkedAt: instant.nullable(),
  failure: z.string().nullable(),
  id: idSchema,
  kind: z.enum(FEED_KINDS),
  landed: count,
  parentId: idSchema.nullable(),
  title: z.string(),
});

export type FeedRow = z.infer<typeof feedRowSchema>;

export const FEED_REFUSAL_TEXT: Readonly<Record<FeedRefusal, string>> = {
  full: `You follow ${FEEDS_MAX} feeds, the most there can be. Unfollow one first.`,
  "not-a-feed":
    "No feed was found at that address. Try the site's home page, a YouTube channel or playlist, or an Are.na channel.",
  unreachable: "That address couldn't be reached. Check it and try again.",
};

const KIND_NAMES: Readonly<Record<FeedKind, string>> = {
  arena: "Are.na channel",
  rss: "Feed",
  youtube: "YouTube",
};

export const feedKindName = (kind: FeedKind) => KIND_NAMES[kind];
