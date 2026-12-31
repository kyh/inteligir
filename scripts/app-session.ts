import { execFileSync } from "node:child_process";
import path from "node:path";

const SERVICE_DIR = path.resolve(import.meta.dirname, "../packages/service");

/** What a failed response said, for an error that names the step that broke. */
export const describeResponse = async (response: Response) => {
  const body = await response.text().catch(() => "<unreadable body>");
  const trimmed = body.replaceAll(/\s+/gu, " ").trim();

  return `HTTP ${response.status} — ${trimmed.slice(0, 400) || "<empty body>"}`;
};

/** A code that signs `email` in, made in the database this process and the app both use. */
export const signInCode = (email: string) =>
  // WARNING: the database's path counts from a workspace's folder.
  execFileSync(process.execPath, ["src/auth/print-code.ts", email], {
    cwd: SERVICE_DIR,
    encoding: "utf-8",
  }).trim();

const post = async (baseUrl: string, route: string, body: Record<string, string>, cookie = "") => {
  const response = await fetch(`${baseUrl}/api/auth${route}`, {
    body: JSON.stringify(body),
    headers: { "content-type": "application/json", cookie, origin: baseUrl },
    method: "POST",
    signal: AbortSignal.timeout(15_000),
  });

  if (!response.ok) {
    throw new Error(`${route} failed: ${await describeResponse(response)}`);
  }

  return response;
};

/** Signs somebody new up through the real endpoint, for one run: their email and their `cookie` header. */
export const signUp = async (baseUrl: string) => {
  const username = `run-${Date.now().toString(36)}`;
  const email = `${username}@example.com`;
  const otp = signInCode(email);
  const response = await post(baseUrl, "/sign-in/email-otp", { email, otp, username });
  const cookies = response.headers.getSetCookie();

  if (cookies.length === 0) {
    throw new Error("sign-up succeeded but set no session cookie");
  }

  return { cookie: cookies.map((value) => value.split(";")[0]).join("; "), email };
};

/** Deletes the account a run signed up, and its database. */
export const deleteAccount = async (baseUrl: string, cookie: string) => {
  await post(baseUrl, "/delete-user", {}, cookie);
};
