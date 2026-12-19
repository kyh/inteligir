import { setTimeout as delay } from "node:timers/promises";

import { urlKey } from "@repo/contract/items/item-url";
import { fileSha } from "@repo/contract/library/file-sha";
import { ITEM_FIELD_CAPS } from "@repo/contract/items/item-field-caps";
import { BlobWriter, Uint8ArrayReader, ZipWriter } from "@zip.js/zip.js/lib/zip-core-native.js";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { RAINDROP_EXPORT } from "../test-support/raindrop-export.test-utils.ts";
import { ImportStoppedError, LIBRARY_FULL } from "./import-landing.ts";
import type { ImportCell, ImportedItem } from "./import-landing.ts";
import type { ImportNews } from "./import-news.ts";
import { readImport } from "./import-reading.ts";
import { NOT_A_ZIP, PATHS_AT_ONCE } from "./markdown-import.ts";

const encoder = new TextEncoder();

type NewItem = Extract<ImportedItem, { kind: "new" }>;

const fakeCell = (options: { readonly roomFor?: number } = {}) => {
  const items = new Map<string, NewItem>();
  const files = new Set<string>();
  const batches: number[] = [];

  const holder = (url: string | null) => {
    const key = url === null ? null : urlKey(url);

    return [...items.values()].find(
      (item) => key !== null && item.fields.url !== null && urlKey(item.fields.url) === key,
    );
  };

  const cell: ImportCell = {
    keep: async (bytes) => {
      files.add(fileSha(bytes));

      return await Promise.resolve(fileSha(bytes));
    },
    land: async (batch) => {
      batches.push(batch.length);
      const counts = { added: 0, alreadySaved: 0, unreadable: 0 };

      for (const item of batch) {
        if (item.kind === "restore") {
          counts.alreadySaved += 1;
        } else if (items.has(item.id) || holder(item.fields.url) !== undefined) {
          counts.alreadySaved += 1;
        } else if (items.size >= (options.roomFor ?? Number.POSITIVE_INFINITY)) {
          throw new ImportStoppedError(LIBRARY_FULL);
        } else {
          items.set(item.id, item);
          counts.added += 1;
        }
      }

      return await Promise.resolve(counts);
    },
    named: async (shas) => {
      const texts = [...items.values()].map((item) => JSON.stringify(item));

      return await Promise.resolve({
        named: shas.filter((sha) => texts.some((text) => text.includes(sha))),
        originals: shas.filter((sha) =>
          [...items.values()].some((item) => item.fields.originalSha === sha),
        ),
      });
    },
    settle: async (notes) =>
      await Promise.resolve(
        notes.map((note) => {
          const held = items.get(note.id) ?? holder(note.url);

          return held === undefined
            ? { id: note.id, standing: "new" as const }
            : { id: held.id, standing: "held" as const };
        }),
      ),
  };

  return { batches, cell, files, items };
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

const PAST_A_LINE = "a".repeat(ITEM_FIELD_CAPS.line + 1);

const LONG_ALIASES = Array.from(
  { length: ITEM_FIELD_CAPS.listEntries },
  (_, index) => `- ${String(index).padStart(3, "0")}${"a".repeat(ITEM_FIELD_CAPS.line - 3)}`,
);

const ODD_NOTES = {
  "Aliases.md": encoder.encode(`---\naliases:\n${LONG_ALIASES.join("\n")}\n---\nBody.\n`),
  "Key.md": encoder.encode(`---\n${PAST_A_LINE}: value\n---\nBody.\n`),
  "Old.md": encoder.encode("---\nsaved: 1965-01-01\n---\nBody.\n"),
  "Tag.md": encoder.encode(`---\ntags: [${PAST_A_LINE}]\n---\nBody.\n`),
};

const titled = (items: ReadonlyMap<string, NewItem>, title: string) => {
  const item = [...items.values()].find((candidate) => candidate.fields.title === title);

  if (item === undefined) {
    throw new Error(`no item titled ${title}`);
  }

  return item;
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
        throw new ImportStoppedError(LIBRARY_FULL);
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
  it("lands a vault's notes, their links and files, and its folders", async () => {
    const library = fakeCell();
    const ended = await read(library.cell, await zipOf(VAULT), "markdown");
    assert.deepStrictEqual(ended, {
      counts: { added: 3, alreadySaved: 0, unreadable: 0 },
      kind: "done",
    });
    const alpha = titled(library.items, "Alpha");
    const beta = titled(library.items, "Beta");
    assert.partialDeepStrictEqual(alpha, {
      fields: { properties: { tags: ["project"] } },
      folder: "Notes",
    });
    const alphaText = JSON.stringify(alpha.blocks);
    assert.ok(alphaText.includes(beta.id));
    assert.ok(alphaText.includes(fileSha(PNG)));
    assert.partialDeepStrictEqual(titled(library.items, "lone"), {
      fields: { kind: "pdf" },
      folder: "Attachments",
    });
    assert.strictEqual(library.files.size, 2);
  });

  it("lands nothing twice when the same zip is read again", async () => {
    const library = fakeCell();
    const zip = await zipOf(VAULT);
    await read(library.cell, zip, "markdown");
    const ids = [...library.items.keys()];
    assert.deepStrictEqual(await read(library.cell, zip, "markdown"), {
      counts: { added: 0, alreadySaved: 2, unreadable: 0 },
      kind: "done",
    });
    assert.deepStrictEqual([...library.items.keys()], ids);
  });

  it("sends up no file again that an item holds when the same zip is read again", async () => {
    const library = fakeCell();
    const kept: string[] = [];

    const counting: ImportCell = {
      ...library.cell,
      keep: async (bytes, mime) => {
        kept.push(fileSha(bytes));

        return await library.cell.keep(bytes, mime);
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
    const library = fakeCell();
    const long = `# Long\n\n${"A line of plain words in a long note.\n\n".repeat(30_000)}`;

    const ended = await read(
      library.cell,
      await zipOf({ "Long.md": encoder.encode(long), "Short.md": encoder.encode("Short.\n") }),
      "markdown",
    );

    assert.deepStrictEqual(ended, {
      counts: { added: 1, alreadySaved: 0, unreadable: 1 },
      kind: "done",
    });
  });

  it("lands a note whose frontmatter holds what no field takes as written", async () => {
    const library = fakeCell();
    assert.deepStrictEqual(await read(library.cell, await zipOf(ODD_NOTES), "markdown"), {
      counts: { added: 4, alreadySaved: 0, unreadable: 0 },
      kind: "done",
    });
  });

  it("keeps a few files at once, and lands them in the zip's order", async () => {
    const library = fakeCell();
    const slow = slowKeeps(library.cell);
    assert.deepStrictEqual(await read(slow.cell, await zipOf(lonePdfs(10)), "markdown"), {
      counts: { added: 10, alreadySaved: 0, unreadable: 0 },
      kind: "done",
    });
    assert.strictEqual(slow.seen.mostAtOnce, PATHS_AT_ONCE);
    assert.deepStrictEqual(
      [...library.items.values()].map((item) => item.fields.title),
      Array.from({ length: 10 }, (_, index) => `f${String(index).padStart(2, "0")}`),
    );
  });

  it("tells how many files it has sent up, then how many it has added", async () => {
    const library = fakeCell();
    const news: ImportNews[] = [];
    await readImport(
      { file: await zipOf(lonePdfs(3)), source: "markdown" },
      library.cell,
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

  it("sends up nothing again, and tells no files sent, when the same zip is read again", async () => {
    const library = fakeCell();
    const zip = await zipOf(lonePdfs(3));
    await read(library.cell, zip, "markdown");
    const news: ImportNews[] = [];
    await readImport({ file: zip, source: "markdown" }, library.cell, (heard) => {
      news.push(heard);
    });
    assert.ok(news.every((heard) => heard.kind !== "keeping"));
  });

  it("keeps no file after the library refuses one as full, and lands nothing", async () => {
    const library = fakeCell();
    const slow = slowKeeps(library.cell, 2);
    assert.partialDeepStrictEqual(await read(slow.cell, await zipOf(lonePdfs(10)), "markdown"), {
      kind: "failed",
      message: LIBRARY_FULL,
    });
    assert.strictEqual(slow.seen.afterRefusal, 0);
    assert.ok(slow.seen.calls <= 2 + PATHS_AT_ONCE);
    assert.strictEqual(library.items.size, 0);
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
    const library = fakeCell();
    const ended = await read(library.cell, new Blob([RAINDROP_EXPORT]), "raindrop");
    assert.deepStrictEqual(ended, {
      counts: { added: 6, alreadySaved: 1, unreadable: 0 },
      kind: "done",
    });
    assert.partialDeepStrictEqual(titled(library.items, "Pasta al limone"), {
      fields: {
        properties: { Tags: ["recipes", "Quick Meals"] },
        reading: { at: null, state: "pending" },
      },
      folder: "Cooking/Weeknight",
    });
  });

  it("lands a hundred bookmarks a call at most", async () => {
    const library = fakeCell();
    const rows = Array.from({ length: 250 }, (_, index) => `https://a.example/${String(index)}`);
    await read(library.cell, new Blob([["url", ...rows].join("\n")]), "raindrop");
    assert.deepStrictEqual(library.batches, [100, 100, 50]);
  });

  it("stops once the library is full, keeping what it added", async () => {
    const library = fakeCell({ roomFor: 2 });
    const ended = await read(library.cell, new Blob([RAINDROP_EXPORT]), "raindrop");
    assert.partialDeepStrictEqual(ended, { kind: "failed", message: LIBRARY_FULL });
    assert.strictEqual(library.items.size, 2);
  });
});
