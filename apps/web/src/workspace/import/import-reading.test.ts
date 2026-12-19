import { setTimeout as delay } from "node:timers/promises";

import { urlKey } from "@repo/contract/files/file-url";
import { fileSha } from "@repo/contract/workspace/file-sha";
import { FILE_FIELD_CAPS } from "@repo/contract/files/file-field-caps";
import { BlobWriter, Uint8ArrayReader, ZipWriter } from "@zip.js/zip.js/lib/zip-core-native.js";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { RAINDROP_EXPORT } from "../test-support/raindrop-export.test-utils.ts";
import { ImportStoppedError, WORKSPACE_FULL } from "./import-landing.ts";
import type { ImportCell, ImportedFile } from "./import-landing.ts";
import type { ImportNews } from "./import-news.ts";
import { readImport } from "./import-reading.ts";
import { NOT_A_ZIP, PATHS_AT_ONCE } from "./markdown-import.ts";

const encoder = new TextEncoder();

type NewFile = Extract<ImportedFile, { kind: "new" }>;

const fakeCell = (options: { readonly roomFor?: number } = {}) => {
  const files = new Map<string, NewFile>();
  const kept = new Set<string>();
  const batches: number[] = [];

  const holder = (url: string | null) => {
    const key = url === null ? null : urlKey(url);

    return [...files.values()].find(
      (file) => key !== null && file.fields.url !== null && urlKey(file.fields.url) === key,
    );
  };

  const cell: ImportCell = {
    keep: async (bytes) => {
      kept.add(fileSha(bytes));

      return await Promise.resolve(fileSha(bytes));
    },
    land: async (batch) => {
      batches.push(batch.length);
      const counts = { added: 0, alreadySaved: 0, unreadable: 0 };

      for (const file of batch) {
        if (file.kind === "restore") {
          counts.alreadySaved += 1;
        } else if (files.has(file.id) || holder(file.fields.url) !== undefined) {
          counts.alreadySaved += 1;
        } else if (files.size >= (options.roomFor ?? Number.POSITIVE_INFINITY)) {
          throw new ImportStoppedError(WORKSPACE_FULL);
        } else {
          files.set(file.id, file);
          counts.added += 1;
        }
      }

      return await Promise.resolve(counts);
    },
    named: async (shas) => {
      const texts = [...files.values()].map((file) => JSON.stringify(file));

      return await Promise.resolve({
        named: shas.filter((sha) => texts.some((text) => text.includes(sha))),
        originals: shas.filter((sha) =>
          [...files.values()].some((file) => file.fields.originalSha === sha),
        ),
      });
    },
    settle: async (notes) =>
      await Promise.resolve(
        notes.map((note) => {
          const held = files.get(note.id) ?? holder(note.url);

          return held === undefined
            ? { id: note.id, standing: "new" as const }
            : { id: held.id, standing: "held" as const };
        }),
      ),
  };

  return { batches, cell, kept, files };
};

const zipOf = async (entries: Readonly<Record<string, Uint8Array>>) => {
  const writer = new ZipWriter(new BlobWriter("application/zip"));

  for (const [path, bytes] of Object.entries(entries)) {
    await writer.add(path, new Uint8ArrayReader(bytes));
  }

  return await writer.close();
};

const read = async (cell: ImportCell, file: Blob, source: "markdown" | "raindrop") => {
  const news: ImportNews[] = [];
  await readImport({ file, source }, cell, (heard) => {
    news.push(heard);
  });

  return news.at(-1);
};

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);

const VAULT = {
  ".obsidian/app.json": encoder.encode("{}"),
  "Attachments/lone.pdf": encoder.encode("%PDF-1.7\n% a file no note embeds\n"),
  "Beta.md": encoder.encode("Beta's own words.\n"),
  "Notes/Alpha.md": encoder.encode(
    "---\ntags: [project]\n---\n# Alpha\n\nSee [[Beta]] and ![[pic.png]].\n",
  ),
  "pic.png": PNG,
};

const PAST_A_LINE = "a".repeat(FILE_FIELD_CAPS.line + 1);

const LONG_ALIASES = Array.from(
  { length: FILE_FIELD_CAPS.listEntries },
  (_, index) => `- ${String(index).padStart(3, "0")}${"a".repeat(FILE_FIELD_CAPS.line - 3)}`,
);

const ODD_NOTES = {
  "Aliases.md": encoder.encode(`---\naliases:\n${LONG_ALIASES.join("\n")}\n---\nBody.\n`),
  "Key.md": encoder.encode(`---\n${PAST_A_LINE}: value\n---\nBody.\n`),
  "Old.md": encoder.encode("---\nsaved: 1965-01-01\n---\nBody.\n"),
  "Tag.md": encoder.encode(`---\ntags: [${PAST_A_LINE}]\n---\nBody.\n`),
};

const titled = (files: ReadonlyMap<string, NewFile>, title: string) => {
  const file = [...files.values()].find((candidate) => candidate.fields.title === title);

  if (file === undefined) {
    throw new Error(`no file titled ${title}`);
  }

  return file;
};

const slowKeeps = (cell: ImportCell, roomFor = Number.POSITIVE_INFINITY) => {
  const seen = { afterRefusal: 0, calls: 0, mostAtOnce: 0 };
  let underWay = 0;
  let refused = false;

  const slow: ImportCell = {
    ...cell,
    keep: async (bytes, mime) => {
      seen.calls += 1;
      const call = seen.calls;

      if (refused) {
        seen.afterRefusal += 1;
      }

      if (call > roomFor) {
        refused = true;
        throw new ImportStoppedError(WORKSPACE_FULL);
      }

      underWay += 1;
      seen.mostAtOnce = Math.max(seen.mostAtOnce, underWay);
      await delay(Math.max(1, 30 - call * 2));
      underWay -= 1;

      return await cell.keep(bytes, mime);
    },
  };

  return { cell: slow, seen };
};

const lonePdfs = (count: number) =>
  Object.fromEntries(
    Array.from({ length: count }, (_, index) => [
      `Files/f${String(index).padStart(2, "0")}.pdf`,
      encoder.encode(`%PDF-1.7\n% file ${String(index)}\n`),
    ]),
  );

describe("a zip of notes read on the device", () => {
  it("lands a vault's notes, their links and attachments, and its folders", async () => {
    const workspace = fakeCell();
    const ended = await read(workspace.cell, await zipOf(VAULT), "markdown");
    assert.deepStrictEqual(ended, {
      counts: { added: 3, alreadySaved: 0, unreadable: 0 },
      kind: "done",
    });
    const alpha = titled(workspace.files, "Alpha");
    const beta = titled(workspace.files, "Beta");
    assert.partialDeepStrictEqual(alpha, {
      fields: { properties: { tags: ["project"] } },
      folder: "Notes",
    });
    const alphaText = JSON.stringify(alpha.blocks);
    assert.ok(alphaText.includes(beta.id));
    assert.ok(alphaText.includes(fileSha(PNG)));
    assert.partialDeepStrictEqual(titled(workspace.files, "lone"), {
      fields: { kind: "pdf" },
      folder: "Attachments",
    });
    assert.strictEqual(workspace.kept.size, 2);
  });

  it("lands nothing twice when the same zip is read again", async () => {
    const workspace = fakeCell();
    const zip = await zipOf(VAULT);
    await read(workspace.cell, zip, "markdown");
    const ids = [...workspace.files.keys()];
    assert.deepStrictEqual(await read(workspace.cell, zip, "markdown"), {
      counts: { added: 0, alreadySaved: 2, unreadable: 0 },
      kind: "done",
    });
    assert.deepStrictEqual([...workspace.files.keys()], ids);
  });

  it("sends up no file again that an file holds when the same zip is read again", async () => {
    const workspace = fakeCell();
    const kept: string[] = [];

    const counting: ImportCell = {
      ...workspace.cell,
      keep: async (bytes, mime) => {
        kept.push(fileSha(bytes));

        return await workspace.cell.keep(bytes, mime);
      },
    };

    const zip = await zipOf(VAULT);
    await read(counting, zip, "markdown");
    assert.strictEqual(kept.length, 2);
    kept.length = 0;

    assert.partialDeepStrictEqual(await read(counting, zip, "markdown"), { kind: "done" });
    assert.deepStrictEqual(kept, []);
  });

  it("counts a note too long to read, and lands the rest", async () => {
    const workspace = fakeCell();
    const long = `# Long\n\n${"A line of plain words in a long note.\n\n".repeat(30_000)}`;

    const ended = await read(
      workspace.cell,
      await zipOf({ "Long.md": encoder.encode(long), "Short.md": encoder.encode("Short.\n") }),
      "markdown",
    );

    assert.deepStrictEqual(ended, {
      counts: { added: 1, alreadySaved: 0, unreadable: 1 },
      kind: "done",
    });
  });

  it("lands a note whose frontmatter holds what no field takes as written", async () => {
    const workspace = fakeCell();
    assert.deepStrictEqual(await read(workspace.cell, await zipOf(ODD_NOTES), "markdown"), {
      counts: { added: 4, alreadySaved: 0, unreadable: 0 },
      kind: "done",
    });
  });

  it("keeps a few kept at once, and lands them in the zip's order", async () => {
    const workspace = fakeCell();
    const slow = slowKeeps(workspace.cell);
    assert.deepStrictEqual(await read(slow.cell, await zipOf(lonePdfs(10)), "markdown"), {
      counts: { added: 10, alreadySaved: 0, unreadable: 0 },
      kind: "done",
    });
    assert.strictEqual(slow.seen.mostAtOnce, PATHS_AT_ONCE);
    assert.deepStrictEqual(
      [...workspace.files.values()].map((file) => file.fields.title),
      Array.from({ length: 10 }, (_, index) => `f${String(index).padStart(2, "0")}`),
    );
  });

  it("tells how many kept it has sent up, then how many it has added", async () => {
    const workspace = fakeCell();
    const news: ImportNews[] = [];
    await readImport(
      { file: await zipOf(lonePdfs(3)), source: "markdown" },
      workspace.cell,
      (heard) => {
        news.push(heard);
      },
    );
    assert.deepStrictEqual(
      news.flatMap((heard) => (heard.kind === "reading" ? [] : [heard.kind])),
      ["keeping", "keeping", "keeping", "keeping", "landing", "landing", "landing", "done"],
    );
    assert.deepStrictEqual(news.at(4), { kind: "keeping", kept: 3, total: 3 });
  });

  it("sends up nothing again, and tells no kept sent, when the same zip is read again", async () => {
    const workspace = fakeCell();
    const zip = await zipOf(lonePdfs(3));
    await read(workspace.cell, zip, "markdown");
    const news: ImportNews[] = [];
    await readImport({ file: zip, source: "markdown" }, workspace.cell, (heard) => {
      news.push(heard);
    });
    assert.ok(news.every((heard) => heard.kind !== "keeping"));
  });

  it("keeps no file after the workspace refuses one as full, and lands nothing", async () => {
    const workspace = fakeCell();
    const slow = slowKeeps(workspace.cell, 2);
    assert.partialDeepStrictEqual(await read(slow.cell, await zipOf(lonePdfs(10)), "markdown"), {
      kind: "failed",
      message: WORKSPACE_FULL,
    });
    assert.strictEqual(slow.seen.afterRefusal, 0);
    assert.ok(slow.seen.calls <= 2 + PATHS_AT_ONCE);
    assert.strictEqual(workspace.files.size, 0);
  });

  it("stops on a file that is no zip, saying how", async () => {
    const ended = await read(fakeCell().cell, new Blob(["not a zip"]), "markdown");
    assert.deepStrictEqual(ended, {
      counts: { added: 0, alreadySaved: 0, unreadable: 0 },
      kind: "failed",
      message: NOT_A_ZIP,
    });
  });
});

describe("a Raindrop export read on the device", () => {
  it("lands every bookmark as an unread link, filed as Raindrop filed it", async () => {
    const workspace = fakeCell();
    const ended = await read(workspace.cell, new Blob([RAINDROP_EXPORT]), "raindrop");
    assert.deepStrictEqual(ended, {
      counts: { added: 6, alreadySaved: 1, unreadable: 0 },
      kind: "done",
    });
    assert.partialDeepStrictEqual(titled(workspace.files, "Pasta al limone"), {
      fields: {
        properties: { Tags: ["recipes", "Quick Meals"] },
        reading: { at: null, state: "pending" },
      },
      folder: "Cooking/Weeknight",
    });
  });

  it("lands a hundred bookmarks a call at most", async () => {
    const workspace = fakeCell();
    const rows = Array.from({ length: 250 }, (_, index) => `https://a.example/${String(index)}`);
    await read(workspace.cell, new Blob([["url", ...rows].join("\n")]), "raindrop");
    assert.deepStrictEqual(workspace.batches, [100, 100, 50]);
  });

  it("stops once the workspace is full, keeping what it added", async () => {
    const workspace = fakeCell({ roomFor: 2 });
    const ended = await read(workspace.cell, new Blob([RAINDROP_EXPORT]), "raindrop");
    assert.partialDeepStrictEqual(ended, { kind: "failed", message: WORKSPACE_FULL });
    assert.strictEqual(workspace.files.size, 2);
  });
});
