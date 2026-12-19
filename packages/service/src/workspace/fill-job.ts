import { isWebUrl } from "@repo/contract/files/file-url";
import { FILE_FIELD_CAPS } from "@repo/contract/files/file-field-caps";
import { z } from "zod";

const webUrl = z
  .string()
  .max(FILE_FIELD_CAPS.url)
  .refine(isWebUrl, { error: "is not a web address" });

export const fillJobSchema = z.strictObject({
  fileId: z.string().min(1).max(128),
  url: webUrl,
  coverHint: webUrl.nullable(),
});

export type FillJob = z.infer<typeof fillJobSchema>;
