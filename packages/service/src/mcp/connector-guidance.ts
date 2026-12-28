import { COMMON_ERROR_STATUSES, ORPCError } from "@orpc/server";
import { z } from "zod";

const propertyKey = z.union([z.string(), z.number()]);

const pathSegment = z.union([
  propertyKey,
  z.object({ key: propertyKey }).transform(({ key }) => key),
]);

const errorData = z.looseObject({
  issues: z
    .array(z.object({ message: z.string(), path: z.array(pathSegment).optional() }))
    .optional(),
});

type Issue = NonNullable<z.infer<typeof errorData>["issues"]>[number];

const FAULT =
  "This failed on the server, not because of the call. Retry once; if it fails again, tell the person and carry on without it.";

const ADVICE: ReadonlyMap<string, string> = new Map([
  ["BAD_REQUEST", "Check the arguments against this tool's input schema, fix them and call again."],
  ["PAYLOAD_TOO_LARGE", "Send less in one call: split it into several notes, or trim it."],
  [
    "UNPROCESSABLE_CONTENT",
    "The message says what to change. If the note moved on or a passage didn't match, call read_note and copy from what it answers.",
  ],
  [
    "SERVICE_UNAVAILABLE",
    "The message says why. If it says to try again, wait a minute and retry once; otherwise tell the person what it says.",
  ],
]);

const fieldOf = ({ path }: Issue) =>
  path === undefined || path.length === 0 ? "the arguments" : path.join(".");

const fixIssues = (issues: readonly Issue[]) => {
  const fixes = issues.map((issue) => `${fieldOf(issue)} (${issue.message})`);

  return `Fix ${fixes.join("; ")}, then call again.`;
};

const guidanceFor = (code: string, issues: readonly Issue[] | undefined) => {
  if (code === "BAD_REQUEST" && issues !== undefined && issues.length > 0) {
    return fixIssues(issues);
  }

  const status = new Map<string, number>(Object.entries(COMMON_ERROR_STATUSES)).get(code) ?? 500;

  return ADVICE.get(code) ?? (status >= 500 ? FAULT : "Change the call and try again.");
};

/**
 * An oRPC client interceptor for `McpRegistrar` that gives every tool error a `data.guidance`: what
 * to do about it, naming each field to fix when the input failed validation. Anything not an
 * `ORPCError` becomes a bare internal error, its message unsent. List it first in
 * `clientInterceptors`, so it sees what the others throw.
 */
export const guideErrors = async <T>({ next }: { next: () => Promise<T> }) => {
  try {
    return await next();
  } catch (error) {
    if (!(error instanceof ORPCError)) {
      throw new ORPCError("INTERNAL_SERVER_ERROR", { cause: error, data: { guidance: FAULT } });
    }

    const code = z.string().parse(error.code);
    const { data = {} } = errorData.safeParse(error.data ?? {});

    throw new ORPCError(code, {
      cause: error,
      data: { ...data, guidance: guidanceFor(code, data.issues) },
      message: error.message,
    });
  }
};
