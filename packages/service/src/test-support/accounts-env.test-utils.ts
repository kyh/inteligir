import { setAccountsEnv } from "./env.ts";

export const RESEND_PORT = 39_798;

setAccountsEnv(`http://127.0.0.1:${String(RESEND_PORT)}`);
