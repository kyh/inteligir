import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after } from "node:test";

import { FAKE_CLIENT } from "@repo/vault-engine/test-support/vault-dirs.test-utils";

import { setSuiteEnv } from "./env.ts";

const dir = await mkdtemp(path.join(tmpdir(), "vault-"));

setSuiteEnv(dir, FAKE_CLIENT);

after(async () => {
  await rm(dir, { force: true, recursive: true });
});
