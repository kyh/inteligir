import { env } from "../env.ts";
import { EMAIL_SENDER } from "./sign-in-method.ts";

const STAND_IN = env.VERCEL === undefined ? env.RESEND_STAND_IN : undefined;

const EMAILS_URL = `${STAND_IN ?? "https://api.resend.com"}/emails`;

const DEADLINE_MS = 15_000;

export const CODE_MINUTES = 10;

/** Emails somebody the code that signs them in. */
export const sendCode = async (to: string, code: string) => {
  if (EMAIL_SENDER === null) {
    throw new Error("This site sends no email.");
  }

  const response = await fetch(EMAILS_URL, {
    body: JSON.stringify({
      from: EMAIL_SENDER.from,
      subject: `${code} is your Inteligir code`,
      text: `Enter ${code} to sign in to Inteligir. It works once, for ${String(CODE_MINUTES)} minutes.\n\nIf you didn't ask for it, ignore this email.`,
      to,
    }),
    headers: {
      authorization: `Bearer ${EMAIL_SENDER.resendKey}`,
      "content-type": "application/json",
    },
    method: "POST",
    signal: AbortSignal.timeout(DEADLINE_MS),
  });

  if (!response.ok) {
    throw new Error(`Resend answered ${String(response.status)}`);
  }
};
