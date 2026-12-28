import { createHash } from "node:crypto";

import { isDevelopment } from "./env.ts";
import { noFlashThemeScript } from "./no-flash-theme.ts";

const NONCE_BYTES = 16;

export const mintNonce = () => {
  const bytes = crypto.getRandomValues(new Uint8Array(NONCE_BYTES));

  return btoa(String.fromCodePoint(...bytes));
};

const DEV_EVAL = isDevelopment ? ["'unsafe-eval'"] : [];

const THEME_SCRIPT_HASH = `'sha256-${createHash("sha256").update(noFlashThemeScript).digest("base64")}'`;

const policyOf = (scripts: readonly string[]) =>
  [
    "default-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self' data:",
    ["script-src 'self'", ...scripts, ...DEV_EVAL].join(" "),
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");

/** A page rendered for one request runs only the scripts that carry its nonce. */
export const pagePolicy = (nonce: string) => policyOf([`'nonce-${nonce}'`, THEME_SCRIPT_HASH]);

/** The not-found page is built once, so its inline scripts can't carry a request's nonce. */
export const SITE_POLICY = policyOf(["'unsafe-inline'"]);
