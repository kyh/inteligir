import { execFileSync } from "node:child_process";

/** The account `pnpm db:seed` creates. */
export const SEEDED_EMAIL = "dev@inteligir.local";

const deadline = () => AbortSignal.timeout(30_000);

const describeResponse = async (response: Response) => {
  const body = await response.text().catch(() => "<unreadable body>");
  const trimmed = body.replaceAll(/\s+/gu, " ").trim();

  return `HTTP ${response.status}: ${trimmed.slice(0, 400) || "<empty body>"}`;
};

/** A fresh sign-in code for `email`, minted straight into the database. */
export const mintSignInCode = (email: string) =>
  execFileSync("pnpm", ["--silent", "sign-in-code", email], { encoding: "utf-8" }).trim();

/** Signs the seeded account in through the real email-code endpoint, as `clientIp`: the session's cookie header. */
export const signIn = async (baseUrl: string, clientIp: string) => {
  const response = await fetch(`${baseUrl}/api/auth/sign-in/email-otp`, {
    body: JSON.stringify({ email: SEEDED_EMAIL, otp: mintSignInCode(SEEDED_EMAIL) }),
    headers: {
      "content-type": "application/json",
      origin: baseUrl,
      "x-forwarded-for": clientIp,
    },
    method: "POST",
    signal: deadline(),
  });

  if (!response.ok) {
    throw new Error(
      `sign-in as ${SEEDED_EMAIL} failed: ${await describeResponse(response)}. ` +
        "Is the database seeded? (pnpm db:seed)",
    );
  }

  const cookies = response.headers.getSetCookie();

  if (cookies.length === 0) {
    throw new Error("sign-in succeeded but set no session cookie");
  }

  return cookies.map((value) => value.split(";")[0]).join("; ");
};
