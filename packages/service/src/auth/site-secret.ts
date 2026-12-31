import { hkdfSync, randomBytes } from "node:crypto";

import { getSiteDb } from "@repo/db/drizzle-client";
import { site } from "@repo/db/drizzle-schema-site";

const readOrMake = async () => {
  await getSiteDb()
    .insert(site)
    .values({ secret: randomBytes(32).toString("base64url") })
    .onConflictDoNothing();

  const [row] = await getSiteDb().select({ secret: site.secret }).from(site);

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

/** A secret for one purpose, the same each time. */
export const deriveSecret = async (purpose: string) =>
  Buffer.from(hkdfSync("sha256", await siteSecret(), "", `inteligir/${purpose}/v1`, 32)).toString(
    "base64url",
  );
