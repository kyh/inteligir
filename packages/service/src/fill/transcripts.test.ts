import type { BodyBlock } from "@repo/contract/workspace/derive-item";
import { db } from "@repo/db/drizzle-client";
import { dbSuite } from "@repo/db/test-database";
import videoPage from "@repo/page-reader/test-support/corpus/video-page.html?raw";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { fillRun } from "../fill/fill-run.ts";
import { pageFetch } from "../fill/page-fetch.ts";
import { drainJobs } from "../jobs/drain-jobs.ts";
import { JOB_RUNS, leasedRun } from "../jobs/job-kinds.ts";
import { mintWorkspaceId } from "../workspace/workspace-ids.ts";
import { readItemWhole } from "../workspace/workspace-rows.ts";
import { htmlPage, serveWeb } from "../test-support/fill-web.test-utils.ts";
import { personalWorkspace } from "../test-support/workspace.fixture.ts";
import { fileTextRun, TRANSCRIPT_BLOCK_ID, TRANSCRIPT_HEADING } from "./file-text-run.ts";
import type { TextReaders } from "./file-text-run.ts";
import { keepBlob } from "../blobs/keep-blob.ts";
import { spokenParagraphs, stampedParagraphs, timestampOf } from "./spoken-text.ts";

const MP3 = Uint8Array.from([0x49, 0x44, 0x33, 4, 0, 0, 0, 0, 0, 0, 0xff, 0xfb, 0x90, 0x64]);

const VIDEO_URL = "https://www.youtube.com/watch?v=abc123";

const readersOf = (said: { readonly file?: string[]; readonly video?: string[] }) => {
  const asked: string[] = [];

  const readers: TextReaders = {
    file: async (kind) => {
      asked.push(kind);

      return await Promise.resolve(said.file ?? []);
    },
    video: async (videoId) => {
      asked.push(videoId);

      return await Promise.resolve(said.video ?? []);
    },
  };

  return { asked, readers };
};

const drainedWith = async (accountId: string, readers: TextReaders) =>
  await drainJobs({
    accountId,
    budgetMs: 10_000,
    runs: {
      ...JOB_RUNS,
      "file-text": leasedRun(fileTextRun(readers)),
      fill: leasedRun(
        fillRun(
          pageFetch({
            deadlineMs: 20_000,
            fetch: serveWeb({ [VIDEO_URL]: htmlPage(videoPage) }).fetch,
          }),
        ),
      ),
    },
  });

const textOf = (block: BodyBlock["block"]) =>
  block.children.map((child) => ("text" in child ? child.text : "")).join("");

const articleTexts = (blocks: readonly BodyBlock[] | undefined) =>
  (blocks ?? []).filter(({ section }) => section === "article").map(({ block }) => textOf(block));

const savedRecording = async (mime: string, name: string) => {
  const { accountId, workspace } = await personalWorkspace();
  const kept = await keepBlob({ accountId, actor: { kind: "fill" } }, MP3, mime);

  if (!kept.ok) {
    throw new Error("the recording was not kept");
  }

  const savedAt = Date.now();
  const id = mintWorkspaceId(savedAt);
  await workspace.items.createFile({ id, name, parentId: null, savedAt, sha: kept.value });

  return { accountId, id, workspace };
};

describe("a transcript's paragraphs", () => {
  it("writes a time as m:ss, and h:mm:ss past an hour", () => {
    assert.strictEqual(timestampOf(0), "0:00");
    assert.strictEqual(timestampOf(75.6), "1:15");
    assert.strictEqual(timestampOf(3723), "1:02:03");
  });

  it("groups a recording's segments into paragraphs about 45 s long, each led by its start", () => {
    assert.deepStrictEqual(
      spokenParagraphs(
        [
          { startSecond: 0, text: " Herons wade the marsh." },
          { startSecond: 20, text: "They feed at dawn." },
          { startSecond: 50, text: "Tides  bring the fish." },
          { startSecond: 61, text: "  " },
        ],
        "ignored",
      ),
      ["0:00 Herons wade the marsh. They feed at dawn.", "0:50 Tides bring the fish."],
    );
  });

  it("splits a transcript with no timings into paragraphs by sentence", () => {
    const sentence = "Herons wade the marsh at dawn and feed on the tidal flats. ";
    const paragraphs = spokenParagraphs([], sentence.repeat(30));
    assert.ok(paragraphs.length > 1);
    assert.ok(paragraphs.every((paragraph) => paragraph.length <= 700));
    assert.ok(paragraphs.every((paragraph) => paragraph.endsWith("tidal flats.")));
  });

  it("reads a model's stamped paragraphs into the same shape, and none for no speech", () => {
    assert.deepStrictEqual(
      stampedParagraphs("[0:00] Welcome back.\n\n[1:02:03] - And\nthat's the loaf.\n", "NO SPEECH"),
      ["0:00 Welcome back.", "1:02:03 And that's the loaf."],
    );
    assert.deepStrictEqual(stampedParagraphs(" NO SPEECH\n", "NO SPEECH"), []);
  });
});

dbSuite("a recording's transcript", () => {
  it("lands an added audio file's words as its article, so search finds what was said", async () => {
    const { accountId, id, workspace } = await savedRecording("audio/mpeg", "standup.mp3");
    const { asked, readers } = readersOf({ file: ["0:00 Ship the heron tracker by Friday."] });

    assert.partialDeepStrictEqual(await drainedWith(accountId, readers), { failed: 0 });
    assert.deepStrictEqual(asked, ["audio"]);

    const whole = await readItemWhole(db, accountId, id);
    assert.strictEqual(whole?.item.fields.kind, "audio");
    assert.deepStrictEqual(articleTexts(whole?.blocks), ["0:00 Ship the heron tracker by Friday."]);
    assert.partialDeepStrictEqual(await workspace.search({ query: "heron tracker" }), {
      hits: [{ id, kind: "audio" }],
    });
  });

  it("transcribes a video file the same way", async () => {
    const { accountId, id } = await savedRecording("video/mp4", "demo.mp4");
    const { asked, readers } = readersOf({ file: ["0:00 This is the export button."] });
    await drainedWith(accountId, readers);

    assert.deepStrictEqual(asked, ["video"]);
    const whole = await readItemWhole(db, accountId, id);
    assert.deepStrictEqual(articleTexts(whole?.blocks), ["0:00 This is the export button."]);
  });

  it("leaves a recording as it was when nothing could be heard", async () => {
    const { accountId, id } = await savedRecording("audio/mpeg", "silence.mp3");
    const before = await readItemWhole(db, accountId, id);
    await drainedWith(accountId, readersOf({}).readers);
    assert.deepStrictEqual(await readItemWhole(db, accountId, id), before);
  });

  it("transcribes again on asking, over the words as they were edited", async () => {
    const { accountId, id, workspace } = await savedRecording("audio/mpeg", "standup.mp3");
    await drainedWith(accountId, readersOf({ file: ["0:00 Ship the heron tracker."] }).readers);
    await workspace.items.refresh({ id });
    await drainedWith(
      accountId,
      readersOf({ file: ["0:00 Ship the heron tracker today."] }).readers,
    );

    const whole = await readItemWhole(db, accountId, id);
    assert.deepStrictEqual(articleTexts(whole?.blocks), ["0:00 Ship the heron tracker today."]);
  });
});

dbSuite("a YouTube video's transcript", () => {
  it("closes the video's article once its page is read, so search finds what was said", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const saved = await workspace.items.saveLink({ url: VIDEO_URL });
    const { asked, readers } = readersOf({ video: ["0:00 Fold the dough every half hour."] });

    assert.partialDeepStrictEqual(await drainedWith(accountId, readers), { failed: 0 });
    assert.deepStrictEqual(asked, ["abc123"]);

    const whole = await readItemWhole(db, accountId, saved.item.id);
    assert.strictEqual(whole?.item.fields.kind, "video");
    const article = (whole?.blocks ?? []).filter(({ section }) => section === "article");
    const at = article.findIndex(({ block }) => block.id === TRANSCRIPT_BLOCK_ID);
    assert.ok(at > 0, "the page's description stays ahead of the transcript");
    assert.partialDeepStrictEqual(article.slice(at), [
      { block: { children: [{ text: TRANSCRIPT_HEADING }], type: "h2" } },
      { block: { children: [{ text: "0:00 Fold the dough every half hour." }], type: "p" } },
    ]);
    assert.partialDeepStrictEqual(await workspace.search({ query: "fold dough half hour" }), {
      hits: [{ id: saved.item.id, kind: "video" }],
    });
  });

  it("replaces the transcript when the page is read again, never doubling it", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const saved = await workspace.items.saveLink({ url: VIDEO_URL });
    await drainedWith(accountId, readersOf({ video: ["0:00 First take."] }).readers);
    await workspace.items.refresh({ id: saved.item.id });
    await drainedWith(accountId, readersOf({ video: ["0:00 Second take."] }).readers);

    const whole = await readItemWhole(db, accountId, saved.item.id);
    const texts = articleTexts(whole?.blocks);
    assert.strictEqual(texts.filter((text) => text === TRANSCRIPT_HEADING).length, 1);
    assert.ok(texts.includes("0:00 Second take."));
    assert.ok(!texts.includes("0:00 First take."));
  });

  it("asks nothing of a link to any other page", async () => {
    const { accountId, workspace } = await personalWorkspace();
    await workspace.items.saveLink({ url: "https://vimeo.com/1" });
    const { asked, readers } = readersOf({ video: ["never"] });
    await drainedWith(accountId, readers);
    assert.deepStrictEqual(asked, []);
  });
});
