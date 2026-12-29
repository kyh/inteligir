import { env } from "../env.ts";

const { ACCOUNTS_EMAIL_FROM, OWNER_PASSWORD, RESEND_API_KEY } = env;

/** What sends the emails that sign people in, or null on a site with one owner and a password. */
export const EMAIL_SENDER =
  OWNER_PASSWORD === undefined && ACCOUNTS_EMAIL_FROM !== undefined && RESEND_API_KEY !== undefined
    ? { from: ACCOUNTS_EMAIL_FROM, resendKey: RESEND_API_KEY }
    : null;

/** Whether everyone gets an account of their own here, by a code sent to their address. */
export const HAS_ACCOUNTS = EMAIL_SENDER !== null;
