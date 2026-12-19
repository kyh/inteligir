import { db } from "@repo/db/drizzle-client";
import { job } from "@repo/db/workspace-schema";
import { dbSuite } from "@repo/db/test-database";
import { and, eq } from "drizzle-orm";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { drainJobs } from "../jobs/drain-jobs.ts";
import { JOB_RUNS } from "../jobs/job-kinds.ts";
import { mintWorkspaceId } from "../workspace/workspace-ids.ts";
import { readItemWhole } from "../workspace/workspace-rows.ts";
import { personalWorkspace } from "../test-support/workspace.fixture.ts";
import { keepBlob } from "../blobs/keep-blob.ts";
import { transcriptParagraphs } from "./image-text.ts";
import { pdfParagraphs } from "./pdf-text.ts";
import { notSettling } from "../test-support/settling-jobs.test-utils.ts";

const pageOf = (lines: readonly string[]) =>
  lines.map((line, at) => `BT /F1 12 Tf 20 ${String(700 - at * 40)} Td (${line}) Tj ET`).join("\n");

const pdfOf = (pages: readonly (readonly string[])[]) => {
  const kids = pages.map((_, at) => `${String(3 + at * 2)} 0 R`).join(" ");
  const font = 3 + pages.length * 2;

  const objects = [
    "<</Type/Catalog/Pages 2 0 R>>",
    `<</Type/Pages/Kids[${kids}]/Count ${String(pages.length)}>>`,
    ...pages.flatMap((lines, at) => {
      const stream = pageOf(lines);

      return [
        `<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Contents ${String(4 + at * 2)} 0 R/Resources<</Font<</F1 ${String(font)} 0 R>>>>>>`,
        `<</Length ${String(stream.length)}>>stream\n${stream}\nendstream`,
      ];
    }),
    "<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>",
  ];

  let text = "%PDF-1.4\n";
  const offsets: number[] = [];

  for (const [at, body] of objects.entries()) {
    offsets.push(text.length);
    text += `${String(at + 1)} 0 obj${body}endobj\n`;
  }

  const xref = text.length;
  const entries = offsets.map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`);
  text += `xref\n0 ${String(objects.length + 1)}\n0000000000 65535 f \n${entries.join("")}`;
  text += `trailer<</Size ${String(objects.length + 1)}/Root 1 0 R>>\nstartxref\n${String(xref)}\n%%EOF`;

  return new TextEncoder().encode(text);
};

const PAPER = pdfOf([["Herons wade the marsh at dawn"], ["Tidal flats feed the colony"]]);

const PNG = Uint8Array.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0x0d, 0x49, 0x48, 0x44, 0x52, 0, 0, 0, 1,
  0, 0, 0, 1, 8, 6, 0, 0, 0,
]);

const savedFile = async (bytes: Uint8Array, mime: string, name: string) => {
  const { accountId, workspace } = await personalWorkspace();
  const kept = await keepBlob({ accountId, actor: { kind: "fill" } }, bytes, mime);

  if (!kept.ok) {
    throw new Error("the PDF was not kept");
  }

  const savedAt = Date.now();
  const id = mintWorkspaceId(savedAt);
  await workspace.items.createFile({
    id,
    name,
    parentId: null,
    savedAt,
    sha: kept.value,
  });

  return { accountId, id, workspace };
};

const savedPdf = async (bytes: Uint8Array) =>
  await savedFile(bytes, "application/pdf", "field-notes.pdf");

const drained = async (accountId: string) =>
  await drainJobs({ accountId, budgetMs: 10_000, runs: JOB_RUNS });

const articleOf = async (accountId: string, id: string) => {
  const whole = await readItemWhole(db, accountId, id);

  return whole?.blocks.filter(({ section }) => section === "article").length;
};

describe("a picture's transcript", () => {
  it("keeps each paragraph on one line, and none for a picture with no words", () => {
    assert.deepStrictEqual(
      transcriptParagraphs("Quarterly plan\n\nShip the\nexport  by Friday\n"),
      ["Quarterly plan", "Ship the export by Friday"],
    );
    assert.deepStrictEqual(transcriptParagraphs(" NO TEXT\n"), []);
  });
});

dbSuite("a PDF's text", () => {
  it("reads each page's words as paragraphs", async () => {
    assert.deepStrictEqual(await pdfParagraphs(PAPER), [
      "Herons wade the marsh at dawn",
      "Tidal flats feed the colony",
    ]);
  });

  it("leaves the bytes it reads as they were", async () => {
    const bytes = Uint8Array.from(PAPER);
    await pdfParagraphs(bytes);
    assert.deepStrictEqual(bytes, PAPER);
  });

  it("reads nothing from bytes that aren't a PDF", async () => {
    assert.deepStrictEqual(await pdfParagraphs(new TextEncoder().encode("%PDF-1.7\nnot one")), []);
  });

  it("lands an added PDF's words as its article, so search finds words inside it", async () => {
    const { accountId, id, workspace } = await savedPdf(PAPER);
    assert.partialDeepStrictEqual(await drained(accountId), { failed: 0, ran: 1 });

    const whole = await readItemWhole(db, accountId, id);
    assert.strictEqual(whole?.blocks.filter(({ section }) => section === "article").length, 2);
    assert.partialDeepStrictEqual(
      whole?.blocks.filter(({ section }) => section === "article"),
      [
        { block: { children: [{ text: "Herons wade the marsh at dawn" }], type: "p" } },
        { block: { children: [{ text: "Tidal flats feed the colony" }], type: "p" } },
      ],
    );
    assert.partialDeepStrictEqual(await workspace.search({ query: "tidal colony" }), {
      hits: [{ id, kind: "pdf" }],
    });
    assert.deepStrictEqual(
      await db
        .select()
        .from(job)
        .where(and(eq(job.accountId, accountId), notSettling)),
      [],
    );
  });

  it("leaves a PDF with no words as it was", async () => {
    const { accountId, id } = await savedPdf(pdfOf([[]]));
    const before = await readItemWhole(db, accountId, id);
    assert.partialDeepStrictEqual(await drained(accountId), { failed: 0, ran: 1 });
    assert.deepStrictEqual(await readItemWhole(db, accountId, id), before);
  });

  it("reads a PDF once, never over an article it already has", async () => {
    const { accountId, id, workspace } = await savedPdf(PAPER);
    await drained(accountId);
    const read = await readItemWhole(db, accountId, id);
    await workspace.items.organize({ ids: [id], pinned: true });
    assert.partialDeepStrictEqual(await drained(accountId), { ran: 0 });
    assert.partialDeepStrictEqual(await readItemWhole(db, accountId, id), {
      bodyVersion: read?.bodyVersion,
    });
  });

  it("reads a PDF deleted before its words landed once it is back, restored alone or in a sweep", async () => {
    const alone = await savedPdf(PAPER);
    await alone.workspace.items.delete({ ids: [alone.id] });
    assert.partialDeepStrictEqual(await drained(alone.accountId), { failed: 0, ran: 1 });
    assert.strictEqual(await articleOf(alone.accountId, alone.id), 0);
    await alone.workspace.items.restore({ ids: [alone.id] });
    assert.partialDeepStrictEqual(await drained(alone.accountId), { failed: 0, ran: 1 });
    assert.strictEqual(await articleOf(alone.accountId, alone.id), 2);

    const read = await readItemWhole(db, alone.accountId, alone.id);
    await alone.workspace.items.delete({ ids: [alone.id] });
    await alone.workspace.items.restore({ ids: [alone.id] });
    await drained(alone.accountId);
    assert.partialDeepStrictEqual(await readItemWhole(db, alone.accountId, alone.id), {
      bodyVersion: read?.bodyVersion,
    });

    const swept = await savedPdf(PAPER);
    await swept.workspace.items.delete({ ids: [swept.id] });
    await drained(swept.accountId);
    await swept.workspace.items.sweep({
      except: [],
      scope: { kind: "deleted" },
      verb: { kind: "restore" },
    });
    assert.partialDeepStrictEqual(await drained(swept.accountId), { failed: 0, ran: 1 });
    assert.strictEqual(await articleOf(swept.accountId, swept.id), 2);
  });

  it("reads a PDF's text again on asking, over the article as it was edited", async () => {
    const { accountId, id, workspace } = await savedPdf(PAPER);
    await drained(accountId);
    const read = await readItemWhole(db, accountId, id);

    await workspace.items.saveBody({
      baseVersion: read?.bodyVersion ?? 0,
      blocks: [
        {
          block: { children: [{ text: "Herons wade the marsh" }], id: "edited", type: "p" },
          section: "article",
        },
      ],
      id,
    });

    await workspace.items.refresh({ id });
    assert.partialDeepStrictEqual(await drained(accountId), { failed: 0, ran: 1 });

    const again = await readItemWhole(db, accountId, id);
    assert.strictEqual(again?.blocks.filter(({ section }) => section === "article").length, 2);
    assert.partialDeepStrictEqual(
      again?.blocks.filter(({ section }) => section === "article"),
      [
        { block: { children: [{ text: "Herons wade the marsh at dawn" }] } },
        { block: { children: [{ text: "Tidal flats feed the colony" }] } },
      ],
    );
  });

  it("reads no picture's words without a model to read them, and leaves it as it was", async () => {
    const { accountId, id } = await savedFile(PNG, "image/png", "screenshot.png");
    const before = await readItemWhole(db, accountId, id);

    assert.strictEqual(before?.item.fields.kind, "image");
    assert.partialDeepStrictEqual(await drained(accountId), { failed: 0, ran: 1 });
    assert.deepStrictEqual(await readItemWhole(db, accountId, id), before);
  });
});
