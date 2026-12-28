import type { Sql } from "postgres";

export const withDatabase = (url: string, database: string) => {
  const parsed = new URL(url);
  parsed.pathname = `/${encodeURIComponent(database)}`;

  return parsed.toString();
};

export const dropDatabases = async (admin: Sql, prefix: string) => {
  const left = await admin<{ datname: string }[]>`
    select datname from pg_database where starts_with(datname, ${prefix})
  `;

  for (const { datname } of left) {
    await admin`drop database if exists ${admin(datname)} with (force)`;
  }
};
