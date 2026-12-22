import { createHash } from "node:crypto";

import { V1_BLOBS_PATH } from "@repo/contract/workspace/workspace-blobs";
import { DRAWING_DIRECTIVES } from "@repo/editor/drawing-policy";

import { noFlashThemeScript } from "../workspace/no-flash-theme.ts";
import { isDevelopment } from "./env.ts";

const NONCE_BYTES = 16;

export const mintNonce = () => {
  const bytes = crypto.getRandomValues(new Uint8Array(NONCE_BYTES));

  return btoa(String.fromCodePoint(...bytes)) satisfies string;
};

const DEV_EVAL = isDevelopment ? ["'unsafe-eval'"] : [];

const THEME_SCRIPT_HASH = `'sha256-${createHash("sha256").update(noFlashThemeScript).digest("base64")}'`;

const IPC = "ipc:";

const BLOB_UPLOADS = "https://vercel.com/api/blob/";

const FIXED_TAIL = ["base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'"];

export const workspacePolicy = (url: URL, nonce: string, liveSocket: string | null = null) =>
  [
    ...DRAWING_DIRECTIVES,
    ["script-src 'self'", `'nonce-${nonce}'`, THEME_SCRIPT_HASH, ...DEV_EVAL].join(" "),
    ["connect-src 'self'", BLOB_UPLOADS, IPC, ...(liveSocket === null ? [] : [liveSocket])].join(
      " ",
    ),
    "object-src 'self'",
    ...FIXED_TAIL,
    `frame-src ${url.origin}${V1_BLOBS_PATH}/`,
    "worker-src 'self'",
  ].join("; ") satisfies string;

export const SITE_POLICY = [
  ...DRAWING_DIRECTIVES,
  ["script-src 'self' 'unsafe-inline'", ...DEV_EVAL].join(" "),
  `connect-src 'self' ${BLOB_UPLOADS} ${IPC}`,
  "object-src 'none'",
  ...FIXED_TAIL,
  "frame-src 'self'",
  "worker-src 'self'",
].join("; ");
