import type { PropertyType } from "@repo/contract/workspace/properties";
import type { editRefusalSchema } from "@repo/contract/workspace/workspace-wire";
import type { z } from "zod";

type EditRefusal = z.infer<typeof editRefusalSchema>;

export type WorkspaceRefusal =
  | { readonly kind: "not-found" }
  | { readonly kind: "conflict" }
  | { readonly kind: "too-large" }
  | { readonly kind: "quota"; readonly bytesUsed: number; readonly bytesCap: number }
  | { readonly kind: "blob-missing"; readonly shas: readonly string[] }
  | { readonly kind: "blob-mismatch" }
  | { readonly kind: "blob-too-large" }
  | { readonly kind: "gone" }
  | { readonly kind: "url-held" }
  | { readonly kind: "property-type"; readonly name: string; readonly type: PropertyType }
  | { readonly kind: "edit-refused"; readonly refusal: EditRefusal }
  | {
      readonly kind: "markdown-refused";
      readonly fault: Extract<EditRefusal["kind"], "too-deep" | "unstorable">;
    }
  | { readonly kind: "ai-reading-off" }
  | { readonly kind: "turn-ended" }
  | { readonly kind: "busy" };

export type WorkspaceResult<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly refusal: WorkspaceRefusal };

export class RefusedWriteError extends Error {
  readonly refusal: WorkspaceRefusal;

  constructor(refusal: WorkspaceRefusal) {
    super(`the workspace refused the write: ${refusal.kind}`);
    this.name = "RefusedWriteError";
    this.refusal = refusal;
  }
}

export const refuse = (refusal: WorkspaceRefusal): never => {
  throw new RefusedWriteError(refusal);
};
