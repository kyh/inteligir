import { z } from "zod";

/** What a save can carry; a longer page is read by the site from its link. */
export const CAPTURE_HTML_MAX_CHARS = 4_000_000;

export const capturedPageSchema = z.strictObject({
  html: z.string().max(CAPTURE_HTML_MAX_CHARS).nullable(),
  title: z.string(),
  url: z.string().min(1),
});

export type CapturedPage = z.infer<typeof capturedPageSchema>;
