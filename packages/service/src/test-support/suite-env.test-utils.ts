import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after } from "node:test";

import { setSuiteEnv } from "./env.ts";

const folder = await mkdtemp(path.join(tmpdir(), "inteligir-files-"));

setSuiteEnv(folder);

after(async () => {
  await rm(folder, { force: true, recursive: true });
});
