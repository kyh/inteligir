import { onVercel } from "./env.ts";

/** Where a caller's address is read. Vercel sets both itself, whatever the caller sent. */
export const CLIENT_IP = onVercel()
  ? { ipAddressHeaders: ["x-vercel-forwarded-for", "x-forwarded-for"] }
  : {};
