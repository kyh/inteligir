import { hkdfSync, randomBytes } from "node:crypto";

import { getDb } from "@repo/db/drizzle-client";
import { site } from "@repo/db/drizzle-schema";

const readOrMake = async () => {
  await getDb()
    .insert(site)
    .values({ secret: randomBytes(32).toString("base64url") })
    .onConflictDoNothing();

  const [row] = await getDb().select({ secret: site.secret }).from(site);

  if (row === undefined) {
    throw new Error("The site's row is missing.");
  }

  return row.secret;
};

let reading: Promise<string> | null = null;

const siteSecret = async () => {
  reading ??= readOrMake();

  try {
    return await reading;
  } catch (error) {
    reading = null;
    throw error;
  }
};

/** A secret for one purpose, the same each time. Another `salt` gives another. */
export const deriveSecret = async (purpose: string, salt = "") =>
  Buffer.from(hkdfSync("sha256", await siteSecret(), salt, `inteligir/${purpose}/v1`, 32)).toString(
    "base64url",
  );
