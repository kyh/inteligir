import {
  AccountGoneError,
  BlobMismatchError,
  BlobMissingError,
  ConflictError,
  EditRefusedError,
  NotFoundError,
  PayloadTooLargeError,
  QuotaError,
  TooManyRequestsError,
} from "@repo/contract/rpc/v1-errors";
import { implement, ORPCError, os } from "@orpc/server";
import type { z } from "zod";
import { wrongTypeMessage } from "@repo/contract/workspace/properties";

import { changesWorkspace, workspaceActorOf } from "./workspace-principal.ts";
import type { WorkspacePrincipal } from "./workspace-principal.ts";
import type { WorkspaceRefusal, WorkspaceResult } from "./workspace-refusal.ts";
import { writeWorkspace } from "./workspace-store.ts";
import type { JobKick, WorkspaceWriter, WorkspaceWork } from "./workspace-store.ts";
import { workspaceTools } from "./workspace-tools.ts";

export interface WorkspaceContext {
  readonly principal: WorkspacePrincipal;
  readonly kickJobs?: JobKick;
}

type EditRefusal = Extract<WorkspaceRefusal, { kind: "edit-refused" }>["refusal"];

type MarkdownFault = Extract<WorkspaceRefusal, { kind: "markdown-refused" }>["fault"];

const MARKDOWN_REFUSED: Record<MarkdownFault, string> = {
  "too-deep":
    "That new text nests deeper than a file holds. Nest its lists and quotes fewer levels deep.",
  unstorable:
    "That new text holds a block the workspace can't keep. Split that part up or write it more plainly.",
};

const EDIT_REFUSED: Record<EditRefusal["kind"], string> = {
  ambiguous:
    "That old text stands more than once in the note. Quote more of the passage, so it stands once.",
  missing:
    "That old text isn't in the file's note. Read the file again and quote the passage exactly.",
  section:
    "That passage is in the article, the page as it was read, which no edit changes. Write in the note: an empty old text adds its new text after the note.",
  ...MARKDOWN_REFUSED,
};

const refusalError = (refusal: WorkspaceRefusal) => {
  switch (refusal.kind) {
    case "not-found": {
      return new NotFoundError() satisfies Error;
    }

    case "conflict": {
      return new ConflictError() satisfies Error;
    }

    case "url-held": {
      return new ConflictError({
        message: "Another file in your workspace already holds this link.",
      }) satisfies Error;
    }

    case "property-type": {
      return new ORPCError("BAD_REQUEST", {
        message: wrongTypeMessage(refusal.name, refusal.type),
      }) satisfies Error;
    }

    case "too-large": {
      return new PayloadTooLargeError() satisfies Error;
    }

    case "quota": {
      return new QuotaError({
        data: { bytesCap: refusal.bytesCap, bytesUsed: refusal.bytesUsed },
      }) satisfies Error;
    }

    case "blob-missing": {
      return new BlobMissingError({ data: { shas: [...refusal.shas] } }) satisfies Error;
    }

    case "blob-mismatch": {
      return new BlobMismatchError() satisfies Error;
    }

    case "blob-too-large": {
      return new PayloadTooLargeError({
        message: "This file is larger than your workspace keeps.",
      }) satisfies Error;
    }

    case "gone": {
      return new AccountGoneError() satisfies Error;
    }

    case "markdown-refused": {
      return new PayloadTooLargeError({ message: MARKDOWN_REFUSED[refusal.fault] }) satisfies Error;
    }

    case "edit-refused": {
      return new EditRefusedError({
        data: refusal.refusal,
        message: EDIT_REFUSED[refusal.refusal.kind],
      }) satisfies Error;
    }

    case "ai-reading-off": {
      return new ORPCError("BAD_REQUEST", {
        message: "AI reading is off. Turn it on in Settings to read this again.",
      }) satisfies Error;
    }

    case "turn-ended": {
      return new ORPCError("FORBIDDEN", { message: "This turn has ended." }) satisfies Error;
    }

    case "busy": {
      return new TooManyRequestsError({
        data: { retryAfterSeconds: 1 },
        message: "Your workspace is busy with another change. Try again.",
      }) satisfies Error;
    }

    default: {
      throw new Error(`unexpected ${String(refusal satisfies never)}`);
    }
  }
};

export const answer = <T>(result: WorkspaceResult<T>) => {
  if (result.ok) {
    return result.value;
  }

  throw refusalError(result.refusal);
};

/** Makes one change to the workspace for a call: its answer, or its refusal as the wire's error. */
export const answerWrite = async <S extends z.ZodType>(
  writer: WorkspaceWriter,
  schema: S,
  opId: string | undefined,
  work: WorkspaceWork<S>,
) => answer(await writeWorkspace(writer, { answer: schema, opId }, work));

const requireWorkspace = (needs: "read" | "write") =>
  os.$context<WorkspaceContext>().middleware(async ({ context, next }) => {
    const { principal } = context;

    if (needs === "write" && !changesWorkspace(principal)) {
      throw new ORPCError("FORBIDDEN", {
        message: "This connection reads your workspace and changes nothing in it.",
      });
    }

    const workspace: WorkspaceWriter = {
      accountId: principal.accountId,
      actor: workspaceActorOf(principal),
      kickJobs: context.kickJobs,
    };

    return await next({ context: { workspace } });
  });

const workspace = implement(workspaceTools).$context<WorkspaceContext>();

export const reading = workspace.use(requireWorkspace("read"));
export const writing = workspace.use(requireWorkspace("write"));
