import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after } from "node:test";
import { setSuiteBlobToken, setSuiteEnv } from "./env.ts";

const folder = await mkdtemp(path.join(tmpdir(), "inteligir-files-"));

setSuiteEnv({
  AI_GATEWAY_API_KEY: "",
  BETTER_AUTH_SECRET: "suite-only-better-auth-secret-000000000000",
  FILE_STORE_DIR: folder,
});

setSuiteBlobToken();

after(async () => {
  await rm(folder, { force: true, recursive: true });
});
