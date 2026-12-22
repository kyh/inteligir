import { execFileSync } from "node:child_process";

type HeaderMap = Readonly<Record<string, string>>;

const SIGN_IN_WITHIN_MS = 15_000;

/** What a failed response said, for an error that names the step that broke. */
export const describeResponse = async (response: Response) => {
  const body = await response.text().catch(() => "<unreadable body>");
  const trimmed = body.replaceAll(/\s+/gu, " ").trim();

  return `HTTP ${String(response.status)} — ${trimmed.slice(0, 400) || "<empty body>"}`;
};

/** A fresh sign-in code for `email`, minted in the local database without mail. */
export const mintedCode = (email: string) =>
  execFileSync("pnpm", ["--silent", "sign-in-code", email], { encoding: "utf-8" }).trim();

/** Signs `email` in at the site's own endpoint and returns its cookies as a `cookie` header. */
export const signIn = async (baseUrl: string, email: string, headers: HeaderMap) => {
  const response = await fetch(`${baseUrl}/api/auth/sign-in/email-otp`, {
    body: JSON.stringify({ email, otp: mintedCode(email) }),
    headers: { ...headers, "content-type": "application/json" },
    method: "POST",
    redirect: "manual",
    signal: AbortSignal.timeout(SIGN_IN_WITHIN_MS),
  });

  if (response.status !== 200) {
    throw new Error(`sign-in as ${email}: expected 200, got ${await describeResponse(response)}`);
  }

  return response.headers
    .getSetCookie()
    .map((cookie) => cookie.split(";")[0] ?? "")
    .join("; ");
};
