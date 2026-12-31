import { env } from "../env.ts";

const EMAILS_URL = "https://api.resend.com/emails";

const DEADLINE_MS = 15_000;

export const CODE_MINUTES = 10;

interface EmailService {
  readonly from: string;
  readonly key: string;
  readonly url: string;
}

const { ACCOUNTS_EMAIL_FROM, RESEND_API_KEY } = env;

const EMAIL_SERVICE: EmailService | null =
  ACCOUNTS_EMAIL_FROM === undefined || RESEND_API_KEY === undefined
    ? null
    : { from: ACCOUNTS_EMAIL_FROM, key: RESEND_API_KEY, url: EMAILS_URL };

/** Whether codes are emailed. Otherwise the site's logs have them, for whoever runs it to pass on. */
export const SENDS_EMAIL = EMAIL_SERVICE !== null;

/** Gives somebody the code that signs them in: by email or, with no email service, in the site's logs. */
export const sendCode = async (to: string, code: string, service = EMAIL_SERVICE) => {
  if (service === null) {
    console.log(`The code that signs ${to} in is ${code}`);

    return;
  }

  const response = await fetch(service.url, {
    body: JSON.stringify({
      from: service.from,
      subject: `${code} is your Inteligir code`,
      text: `Enter ${code} to sign in to Inteligir. It works once, for ${String(CODE_MINUTES)} minutes.\n\nIf you didn't ask for it, ignore this email.`,
      to,
    }),
    headers: { authorization: `Bearer ${service.key}`, "content-type": "application/json" },
    method: "POST",
    signal: AbortSignal.timeout(DEADLINE_MS),
  });

  if (!response.ok) {
    throw new Error(`Resend answered ${String(response.status)}`);
  }
};
