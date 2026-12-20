import { z } from "zod";

import { remindTimeSchema } from "@repo/contract/workspace/workspace-nodes";

import { isPillName } from "@repo/editor/headless/formulas/expression";

export const containerDirectiveSchema = z.enum([
  "article",
  "column",
  "columns",
  "tab",
  "tabs",
  "toggle",
]);

export type ContainerDirectiveName = z.infer<typeof containerDirectiveSchema>;

// A leaf directive is a whole block on its own line, such as `::toc`.
export const leafDirectiveSchema = z.enum(["breadcrumb", "button", "synced", "toc", "view"]);

export type LeafDirectiveName = z.infer<typeof leafDirectiveSchema>;

export const textDirectiveSchema = z.enum(["date", "formula", "highlight"]);

export type TextDirectiveName = z.infer<typeof textDirectiveSchema>;

export const dateAttributesSchema = z.strictObject({ remind: remindTimeSchema.optional() });

export const formulaAttributesSchema = z.strictObject({
  name: z.string().refine(isPillName).optional(),
  source: z.string().min(1),
});
