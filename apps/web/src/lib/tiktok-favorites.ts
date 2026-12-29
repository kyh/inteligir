import type { TikTokLink } from "@repo/contract/connections/connections-schema";
import { VIDEO_LINK } from "@repo/contract/connections/connections-schema";
import { z } from "zod";

const FAVORITES = /^favou?rite\s?videos$/iu;

const fileSchema = z.json();

type Json = z.infer<typeof fileSchema>;

const objectSchema = z.record(z.string(), fileSchema);

const entrySchema = z
  .record(z.string(), z.json())
  .transform((entry) =>
    Object.fromEntries(Object.entries(entry).map(([key, value]) => [key.toLowerCase(), value])),
  )
  .pipe(z.object({ date: z.string().optional(), link: z.string().regex(VIDEO_LINK) }));

const timeSchema = z.iso.datetime();

const timeOf = (date: string | undefined) => {
  const time = timeSchema.safeParse(`${(date ?? "").trim().replace(" ", "T")}Z`);

  return time.success ? time.data : null;
};

const linksIn = (value: Json): TikTokLink[] => {
  if (Array.isArray(value)) {
    return value.flatMap(linksIn);
  }

  const entry = entrySchema.safeParse(value);

  if (entry.success) {
    return [{ bookmarkedAt: timeOf(entry.data.date), url: entry.data.link }];
  }

  const object = objectSchema.safeParse(value);

  return object.success ? Object.values(object.data).flatMap(linksIn) : [];
};

const favoritesIn = (value: Json): TikTokLink[] => {
  const object = objectSchema.safeParse(value);

  return object.success
    ? Object.entries(object.data).flatMap(([key, inner]) =>
        FAVORITES.test(key) ? linksIn(inner) : favoritesIn(inner),
      )
    : [];
};

/**
 * The favorite videos in the JSON file of a person's TikTok data, or null when it isn't JSON. TikTok
 * writes down no layout for it, and has moved the list before, so it is looked for by name.
 */
export const tiktokFavorites = (text: string) => {
  try {
    return favoritesIn(fileSchema.parse(JSON.parse(text)));
  } catch {
    return null;
  }
};
