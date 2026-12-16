import { z } from "zod";

type PageSearch = Readonly<Record<string, string | readonly string[] | undefined>>;

const claudeHintSchema = z.object({ idp_hint: z.literal("claude") });

const errorSchema = z.object({ error: z.string() });

/**
 * Whether the sign-in page opens on Claude alone: Claude's connector dialog sent the person here
 * with `idp_hint=claude` and the app has a Claude client. The hint only picks the page; the
 * permission screen still names the assistant asking.
 */
export const opensOnClaude = (search: PageSearch, claude: boolean) =>
  claude && claudeHintSchema.safeParse(search).success;

/** The line to show when a sign-in with Claude came back without signing the person in, else null. */
export const claudeFailureOf = (search: PageSearch) => {
  const failed = errorSchema.safeParse(search);

  if (!failed.success) {
    return null;
  }

  if (failed.data.error === "signup_disabled") {
    return "No Inteligir account uses your Claude email yet. Sign up with an invite code first, then sign in with Claude.";
  }

  return failed.data.error === "access_denied"
    ? "Claude didn't sign you in. Try again, or sign in by email."
    : "Signing in with Claude didn't finish. Try again, or sign in by email.";
};
