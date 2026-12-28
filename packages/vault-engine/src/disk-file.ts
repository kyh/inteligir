import fs from "node:fs";
import path from "node:path";

/** Waits until the disk itself holds what was written, so a machine that stops short keeps it. */
const settle = (at: string) => {
  const handle = fs.openSync(at, "r");

  try {
    fs.fsyncSync(handle);
  } finally {
    fs.closeSync(handle);
  }
};

/** One small file the engine keeps for itself: whole or absent, and still there after a crash. */
export const diskFile = (file: string) => ({
  read: () => (fs.existsSync(file) ? fs.readFileSync(file, "utf-8") : null),

  remove() {
    fs.rmSync(file, { force: true });
    settle(path.dirname(file));
  },

  write(text: string) {
    const draft = `${file}.draft`;
    fs.writeFileSync(draft, text, { mode: 0o600 });
    settle(draft);
    fs.renameSync(draft, file);
    settle(path.dirname(file));
  },
});

export type DiskFile = ReturnType<typeof diskFile>;
