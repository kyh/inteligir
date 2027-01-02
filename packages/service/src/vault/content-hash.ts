import { createHash } from "node:crypto";

/** What names a version of a file: SHA-256 in hex. */
export const hashOf = (content: Buffer | string) =>
  createHash("sha256").update(content).digest("hex");
