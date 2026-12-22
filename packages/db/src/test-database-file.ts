import { after } from "node:test";
import postgres from "postgres";
import { withDatabase } from "./run-databases.ts";
import { cloneName, runDatabases } from "./test-database.ts";
import { pointAppAt } from "./env.ts";

const databases = runDatabases();

if (databases === null) {
  pointAppAt("postgresql://nobody@127.0.0.1:1/none");
} else {
  const clone = cloneName(databases);
  const admin = postgres(databases.adminUrl, { max: 1 });
  await admin`create database ${admin(clone)} template ${admin(databases.template)}`;
  pointAppAt(withDatabase(databases.adminUrl, clone));

  after(async () => {
    await admin`drop database if exists ${admin(clone)} with (force)`;
    await admin.end();
  });
}
