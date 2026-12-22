import { z } from "zod";

import { urlKey } from "../files/file-url.ts";

const DAY_MS = 86_400_000;

export const SAVED_WITHIN = ["day", "week", "month", "year"] as const;

export type SavedWithin = (typeof SAVED_WITHIN)[number];

const WITHIN_MS = {
  day: DAY_MS,
  month: 30 * DAY_MS,
  week: 7 * DAY_MS,
  year: 365 * DAY_MS,
} as const satisfies Record<SavedWithin, number>;

const SITE_RE = /^[a-z0-9-]+(?:\.[a-z0-9-]+)*$/u;

export const siteSchema = z.string().min(1).max(253).regex(SITE_RE);

export const listingFilterSchema = z.strictObject({
  savedWithin: z.enum(SAVED_WITHIN).optional(),
  site: siteSchema.optional(),
});

export type ListingFilter = z.infer<typeof listingFilterSchema>;

export const SITE_OF_KEY = "^[^/:?#]+";

const SITE_OF_KEY_RE = new RegExp(SITE_OF_KEY, "u");

const siteOfKey = (key: string) => SITE_OF_KEY_RE.exec(key)?.[0] ?? null;

export const siteKeyOf = (typed: string) => {
  const trimmed = typed.trim().toLowerCase();
  const key = urlKey(/^https?:\/\//u.test(trimmed) ? trimmed : `https://${trimmed}`);
  const site = key === null ? null : siteOfKey(key);

  return site !== null && siteSchema.safeParse(site).success ? site : null;
};

/** The site an address is on, as the filter and a view's rules name it, or null without one. */
export const siteOf = (url: string | null) => {
  const key = url === null ? null : urlKey(url);

  return key === null ? null : siteOfKey(key);
};

/** Whether an address is on a site or one of its subdomains. */
export const onSite = (url: string | null, site: string) => {
  const host = siteOf(url);

  return host !== null && (host === site || host.endsWith(`.${site}`));
};

export const savedSince = (within: SavedWithin | undefined, now: number) =>
  within === undefined ? undefined : now - WITHIN_MS[within];

export const isFiltered = (filter: ListingFilter | undefined) =>
  filter !== undefined && (filter.savedWithin !== undefined || filter.site !== undefined);
