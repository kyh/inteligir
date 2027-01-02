import { z } from "zod";

const xAppSchema = z.strictObject({
  clientId: z.string().trim().min(1, "Paste the app's client ID").max(200),
  clientSecret: z.string().trim().min(1, "Paste the app's client secret").max(200),
});

export type XApp = z.infer<typeof xAppSchema>;

/** The owner's own X developer app, or null for the one given before. */
export const connectXInput = z.strictObject({ app: xAppSchema.nullable() });

export const xAppInput = xAppSchema;

/** The test token of an app the owner made at Raindrop, which opens their account alone. */
export const raindropTokenInput = z.strictObject({
  token: z.string().trim().min(1, "Paste the test token").max(200),
});

/** The most links one call brings. */
export const IMPORT_MAX = 5000;

export const VIDEO_LINK =
  /^https:\/\/(?:[\w-]+\.)*tiktokv?\.com\/(?:[^?#]*\/)?(?:video|photo)\/(?<id>\d{5,25})(?:[/?#]|$)/u;

export const importTikTokInput = z.strictObject({
  links: z
    .array(
      z.strictObject({
        bookmarkedAt: z.iso.datetime().nullable(),
        url: z.url().max(1000).regex(VIDEO_LINK, "That isn't a link to a TikTok video"),
      }),
    )
    .min(1)
    .max(IMPORT_MAX),
});

export type TikTokLink = z.infer<typeof importTikTokInput>["links"][number];

const connectionSchema = z.object({
  account: z.string().nullable(),
  checkedAt: z.date().nullable(),
  problem: z.string().nullable(),
});

/** An account elsewhere. `account` is null until its owner has let this site in. */
export type PluginConnection = z.infer<typeof connectionSchema>;

/** `waiting` counts what is still to be saved, and `failed` what was tried too often. */
export const pluginsOverviewSchema = z.object({
  failed: z.number(),
  raindrop: connectionSchema.nullable(),
  running: z.boolean(),
  waiting: z.number(),
  x: connectionSchema.nullable(),
  xCallbackUrl: z.string(),
});

export type PluginsOverview = z.infer<typeof pluginsOverviewSchema>;
