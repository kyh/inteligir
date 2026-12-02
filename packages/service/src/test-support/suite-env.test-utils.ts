import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after } from "node:test";

const folder = await mkdtemp(path.join(tmpdir(), "inteligir-files-"));

process.env.FILE_STORE_DIR = folder;

process.env.AI_GATEWAY_API_KEY = "";

process.env.BETTER_AUTH_SECRET = "suite-only-better-auth-secret-000000000000";

process.env.SUITE_BLOB_READ_WRITE_TOKEN = process.env.BLOB_READ_WRITE_TOKEN ?? "";

process.env.BLOB_READ_WRITE_TOKEN = "";

after(async () => {
  await rm(folder, { force: true, recursive: true });
});
