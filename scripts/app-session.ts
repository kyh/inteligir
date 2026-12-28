import { ownerPassword } from "./env.ts";

const deadline = () => AbortSignal.timeout(15_000);

/** What a failed response said, for an error that names the step that broke. */
export const describeResponse = async (response: Response) => {
  const body = await response.text().catch(() => "<unreadable body>");
  const trimmed = body.replaceAll(/\s+/gu, " ").trim();

  return `HTTP ${response.status} — ${trimmed.slice(0, 400) || "<empty body>"}`;
};

/** Signs the owner in through the real endpoint and returns the session cookie header. */
export const signIn = async (baseUrl: string) => {
  const response = await fetch(`${baseUrl}/api/auth/sign-in/owner`, {
    body: JSON.stringify({ password: ownerPassword() }),
    headers: { "content-type": "application/json", origin: baseUrl },
    method: "POST",
    signal: deadline(),
  });

  if (!response.ok) {
    throw new Error(
      `sign-in failed: ${await describeResponse(response)}. ` +
        "Does this shell's OWNER_PASSWORD match the server's?",
    );
  }

  const cookies = response.headers.getSetCookie();

  if (cookies.length === 0) {
    throw new Error("sign-in succeeded but set no session cookie");
  }

  return cookies.map((value) => value.split(";")[0]).join("; ");
};
