import { randomUUID } from "node:crypto";

import { utf8ByteLength } from "@repo/contract/bytes";
import type { BodyBlock } from "@repo/contract/workspace/derive-file";
import { stubFields } from "@repo/contract/workspace/file-makes";
import { BODY_MAX_BYTES, bodyBytes } from "@repo/contract/workspace/workspace-wire";
import { paragraph } from "@repo/contract/test-support/workspace-files.test-utils";
import { db } from "@repo/db/drizzle-client";
import { blob, fileBlob, job } from "@repo/db/workspace-schema";
import { dbSuite } from "@repo/db/test-database";
import bareTitle from "@repo/page-reader/test-support/corpus/bare-title.html?raw";
import blogPost from "@repo/page-reader/test-support/corpus/blog-post.html?raw";
import complexTable from "@repo/page-reader/test-support/corpus/complex-table.html?raw";
import dialectHazards from "@repo/page-reader/test-support/corpus/dialect-hazards.html?raw";
import docsPage from "@repo/page-reader/test-support/corpus/docs-page.html?raw";
import newsArticle from "@repo/page-reader/test-support/corpus/news-article.html?raw";
import recipe from "@repo/page-reader/test-support/corpus/recipe.html?raw";
import scriptHeavy from "@repo/page-reader/test-support/corpus/script-heavy.html?raw";
import videoPage from "@repo/page-reader/test-support/corpus/video-page.html?raw";
import { and, eq } from "drizzle-orm";
import assert from "node:assert/strict";
import { it, mock } from "node:test";

import { fileOf } from "../workspace/file-names.ts";
import { FILE_STORE } from "../blobs/blob-store-of.ts";
import { releaseUnnamedBlobs } from "../blobs/blob-release.ts";
import { drainJobs } from "../jobs/drain-jobs.ts";
import { JOB_RUNS, leasedRun } from "../jobs/job-kinds.ts";
import { sealTurnSet } from "../workspace/turn-sets.ts";
import { heldArticleId } from "../workspace/article-body.ts";
import { readFileWhole } from "../workspace/workspace-rows.ts";
import {
  filePage,
  htmlPage,
  pngOf,
  redirect,
  serveWeb,
} from "../test-support/fill-web.test-utils.ts";
import {
  workspaceAs,
  makeAccount,
  personalWorkspace,
  seedFile,
  sessionPrincipal,
} from "../test-support/workspace.fixture.ts";
import type { FillJob } from "../workspace/fill-job.ts";
import { fillRun } from "./fill-run.ts";
import { oembedEndpoint } from "./oembed.ts";
import { pageFetch } from "./page-fetch.ts";
import { notSettling } from "../test-support/settling-jobs.test-utils.ts";

const CORPUS = {
  "bare-title": bareTitle,
  "blog-post": blogPost,
  "complex-table": complexTable,
  "dialect-hazards": dialectHazards,
  "docs-page": docsPage,
  "news-article": newsArticle,
  recipe,
  "script-heavy": scriptHeavy,
  "video-page": videoPage,
} as const;

const PDF = new TextEncoder().encode("%PDF-1.7\n% a blob a link answered with\n");

const SHELL = "<html><head><title>X</title></head><body><div id=root></div></body></html>";

const hostsWords = () =>
  Response.json({
    author_name: "A Poster",
    html: `<blockquote><p>${"Words only the host's answer holds. ".repeat(6)}</p></blockquote>`,
    provider_name: "X",
  });

const thousandWs = () =>
  ({
    block: paragraph(randomUUID(), "w".repeat(1000)),
    section: "note",
  }) satisfies BodyBlock;

const fillerOf = (length: number) =>
  ({ block: paragraph(randomUUID(), "w".repeat(length)), section: "note" }) satisfies BodyBlock;

const pageDiscovering = (endpoint: string) =>
  `<html><head><title>A post</title><link rel="alternate" type="application/json+oembed" href="${endpoint}"></head><body><article><p>${"Words worth keeping. ".repeat(40)}</p></article></body></html>`;

interface SavedLink {
  readonly accountId: string;
  readonly fileId: string;
  readonly job: FillJob;
}

const savedLink = async (url: string) => {
  const { accountId, workspace } = await personalWorkspace();
  const saved = await workspace.files.saveLink({ url });

  return {
    accountId,
    fileId: saved.file.id,
    job: { coverHint: null, fileId: saved.file.id, url: saved.file.fields.url ?? url },
  } satisfies SavedLink;
};

type Web = ReturnType<typeof serveWeb>;

const runOver = (web: Web) =>
  leasedRun(fillRun(pageFetch({ deadlineMs: 20_000, fetch: web.fetch })));

/** Runs the file's job as the drain does: on the lease its row holds. */
const deliver = async (
  { accountId, job: payload }: Pick<SavedLink, "accountId" | "job">,
  web: Web,
  attempts = 1,
) => {
  const lease = {
    accountId,
    attempts,
    id: `fill:${payload.fileId}`,
    kind: "fill",
    payload,
    runAt: 0,
  } as const;

  await db
    .insert(job)
    .values({ ...lease, createdAt: 0 })
    .onConflictDoUpdate({ set: { attempts, runAt: 0 }, target: [job.accountId, job.id] });

  return await runOver(web)(lease);
};

const fileIn = async (accountId: string, fileId: string) => {
  const whole = await readFileWhole(db, accountId, fileId);

  return whole === null ? null : { blocks: whole.blocks, fields: whole.file.fields };
};

const fieldsIn = async (accountId: string, fileId: string) => {
  const file = await fileIn(accountId, fileId);

  return file?.fields ?? null;
};

const textOfSection = (file: Awaited<ReturnType<typeof fileIn>>, section: "note" | "article") =>
  JSON.stringify(
    (file?.blocks ?? []).filter((held) => held.section === section).map((held) => held.block),
  );

// A saved web page keeps its article as the note it owns; a video keeps its text inside.
const articleIn = async (accountId: string, fileId: string) => {
  const articleId = await heldArticleId(db, accountId, fileId);
  const file = await fileIn(accountId, articleId ?? fileId);

  return textOfSection(file, articleId === null ? "article" : "note");
};

const keptBytes = async (accountId: string, sha: string) => {
  const held = await fileOf(db, accountId, sha);
  const read = held === null ? null : await FILE_STORE.read(held.pathname, null);

  return (
    read === null ? null : new Uint8Array(await new Response(read.body).arrayBuffer())
  ) satisfies Uint8Array | null;
};

const namedBy = async (accountId: string, fileId: string) =>
  await db
    .select({ sha: fileBlob.sha256 })
    .from(fileBlob)
    .where(and(eq(fileBlob.accountId, accountId), eq(fileBlob.fileId, fileId)));

dbSuite("a saved link's reading", () => {
  it("reads the page into the file: its article, its facts, a title for the address, its cover kept and named", async () => {
    const url = "https://pages.example/posts/file";
    const saved = await savedLink(url);
    const cover = pngOf(1200, 630);

    const web = serveWeb({
      "https://cdn.fieldnotes.example/cover@2x.jpg": filePage(cover, "image/png"),
      [url]: htmlPage(blogPost),
    });

    assert.strictEqual(await deliver(saved, web), "done");
    const file = await fileIn(saved.accountId, saved.fileId);
    assert.partialDeepStrictEqual(file?.fields, {
      author: "Ada Lindqvist",
      description: "A short argument for plain files over databases.",
      lang: "en",
      published: "2024-03-04",
      reading: { state: "read" },
      site: "Field Notes",
      title: "Keep your notes in files",
    });
    const article = await articleIn(saved.accountId, saved.fileId);
    assert.ok(article.includes("contract with the future"));
    assert.strictEqual(textOfSection(file, "note"), "[]");
    assert.strictEqual(textOfSection(file, "article"), "[]");
    assert.deepStrictEqual(
      web.asked.map((hop) => hop.url),
      [url, "https://cdn.fieldnotes.example/cover@2x.jpg"],
    );
    assert.ok((web.asked[0]?.headers.get("user-agent") ?? "").includes("inteligir"));
    const coverSha = file?.fields.coverSha ?? "";
    assert.deepStrictEqual(await keptBytes(saved.accountId, coverSha), cover);
    assert.deepStrictEqual(await namedBy(saved.accountId, saved.fileId), [{ sha: coverSha }]);
  });

  for (const [name, html] of Object.entries(CORPUS)) {
    it(`lands the corpus page ${name} as the reader reads it`, async () => {
      const url = `https://pages.example/corpus/${name}`;
      const saved = await savedLink(url);
      assert.strictEqual(await deliver(saved, serveWeb({ [url]: htmlPage(html) })), "done");
      const file = await fileIn(saved.accountId, saved.fileId);
      assert.partialDeepStrictEqual(file?.fields, { reading: { state: "read" } });
      const article = await articleIn(saved.accountId, saved.fileId);
      assert.strictEqual(article !== "[]" || file?.fields.description !== null, true);
    });
  }

  it("fills a file whose redirects end at an address longer than a file holds", async () => {
    const url = "https://pages.example/long-redirect";
    const longer = `https://pages.example/${"a".repeat(9000)}`;
    const saved = await savedLink(url);
    await deliver(saved, serveWeb({ [longer]: htmlPage(blogPost), [url]: redirect(longer) }));
    assert.partialDeepStrictEqual(await fieldsIn(saved.accountId, saved.fileId), {
      reading: { state: "read" },
      url,
    });
  });

  it("reads a video host's page as the video's, its description the article", async () => {
    const url = "https://www.youtube.com/watch?v=abc123";
    const saved = await savedLink(url);
    const endpoint = oembedEndpoint(url, null) ?? "";

    const web = serveWeb({
      [endpoint]: () =>
        Response.json({ author_name: "The Baker", provider_name: "YouTube", title: "Sourdough" }),
      [url]: htmlPage(
        videoPage.replace("<head>", '<head><meta name="author" content="Crumb Kitchen">'),
      ),
    });

    await deliver(saved, web);
    assert.ok(web.asked.map((hop) => hop.url).includes(endpoint));
    const file = await fileIn(saved.accountId, saved.fileId);
    assert.partialDeepStrictEqual(file?.fields, {
      author: "Crumb Kitchen",
      kind: "video",
      reading: { state: "read" },
    });
    assert.notStrictEqual(textOfSection(file, "article"), "[]");
  });

  it("reads a short link to a video as the video it became, its description the article", async () => {
    const url = "https://bit.ly/x";
    const video = "https://www.youtube.com/watch?v=abc123";
    const saved = await savedLink(url);
    await deliver(saved, serveWeb({ [url]: redirect(video, 301), [video]: htmlPage(videoPage) }));
    const file = await fileIn(saved.accountId, saved.fileId);
    assert.partialDeepStrictEqual(file?.fields, { kind: "video", reading: { state: "read" } });
    const article = textOfSection(file, "article");
    assert.ok(article.includes("A quick guide to a first loaf"));
    assert.ok(!article.includes("Great video"));
  });

  it("keeps a song's text its description when its page moves to an address that names none", async () => {
    const url = "https://open.spotify.com/track/abc123";
    const moved = "https://open.spotify.com/intl-de/track/abc123";
    const saved = await savedLink(url);
    await deliver(saved, serveWeb({ [moved]: htmlPage(videoPage), [url]: redirect(moved, 301) }));
    const file = await fileIn(saved.accountId, saved.fileId);
    assert.partialDeepStrictEqual(file?.fields, { kind: "audio", reading: { state: "read" } });
    assert.ok(textOfSection(file, "article").includes("A quick guide to a first loaf"));
  });

  it("reads a post an app shell hides from what the host's oEmbed says of it", async () => {
    const url = "https://x.com/kyh/status/1";
    const saved = await savedLink(url);
    await deliver(
      saved,
      serveWeb({ [oembedEndpoint(url, null) ?? ""]: hostsWords, [url]: htmlPage(SHELL) }),
    );
    const file = await fileIn(saved.accountId, saved.fileId);
    assert.partialDeepStrictEqual(file?.fields, {
      author: "A Poster",
      reading: { state: "read" },
      site: "X",
    });
    const article = await articleIn(saved.accountId, saved.fileId);
    assert.ok(article.includes("Words only the host's answer holds."));
  });

  it("asks the host a short link landed on for what an app shell hides", async () => {
    const url = "https://t.co/abc";
    const post = "https://x.com/kyh/status/1";
    const saved = await savedLink(url);
    await deliver(
      saved,
      serveWeb({
        [oembedEndpoint(post, null) ?? ""]: hostsWords,
        [post]: htmlPage(SHELL),
        [url]: redirect(post, 301),
      }),
    );
    const article = await articleIn(saved.accountId, saved.fileId);
    assert.ok(article.includes("Words only the host's answer holds."));
  });

  it("asks the saved address's host when the page landed on a sign-in", async () => {
    const url = "https://x.com/kyh/status/1";
    const login = "https://x.com/i/flow/login";
    const saved = await savedLink(url);
    await deliver(
      saved,
      serveWeb({
        [login]: htmlPage(SHELL),
        [oembedEndpoint(url, null) ?? ""]: hostsWords,
        [url]: redirect(login),
      }),
    );
    const article = await articleIn(saved.accountId, saved.fileId);
    assert.ok(article.includes("Words only the host's answer holds."));
  });

  for (const endpoint of [
    "http://10.0.0.5/oembed?url=post",
    "http://127.0.0.1:8080/oembed?url=post",
    "http://169.254.169.254/latest/meta-data/",
  ]) {
    it(`never asks ${endpoint}, a discovery link into private space`, async () => {
      const url = "https://pages.example/posts/discovering";
      const saved = await savedLink(url);

      const web = serveWeb({
        [endpoint]: () => Response.json({ author_name: "Inside the network" }),
        [url]: htmlPage(pageDiscovering(endpoint)),
      });

      assert.strictEqual(await deliver(saved, web), "done");
      assert.deepStrictEqual(
        web.asked.map((hop) => hop.url),
        [url],
      );
      const file = await fileIn(saved.accountId, saved.fileId);
      assert.partialDeepStrictEqual(file?.fields, {
        author: null,
        reading: { state: "read" },
        title: "A post",
      });
      const article = await articleIn(saved.accountId, saved.fileId);
      assert.ok(article.includes("Words worth keeping."));
    });
  }

  it("reads the page alone when its discovery link answers no JSON", async () => {
    const url = "https://pages.example/posts/discovering";
    const endpoint = "https://pages.example/oembed?url=post";
    const saved = await savedLink(url);

    const web = serveWeb({
      [endpoint]: htmlPage("<html><body>Not an answer</body></html>"),
      [url]: htmlPage(pageDiscovering(endpoint)),
    });

    assert.strictEqual(await deliver(saved, web), "done");
    assert.ok(web.asked.map((hop) => hop.url).includes(endpoint));
    assert.partialDeepStrictEqual(await fieldsIn(saved.accountId, saved.fileId), {
      author: null,
      reading: { state: "read" },
      title: "A post",
    });
  });

  it("keeps a PDF the address answered with as the file's original", async () => {
    const url = "https://papers.example/files-over-apps.pdf";
    const saved = await savedLink(url);
    await deliver(saved, serveWeb({ [url]: filePage(PDF, "application/pdf") }));
    const fields = await fieldsIn(saved.accountId, saved.fileId);
    assert.partialDeepStrictEqual(fields, { kind: "pdf", reading: { state: "read" } });
    const held = await fileOf(db, saved.accountId, fields?.originalSha ?? "");
    assert.partialDeepStrictEqual(held, { bytes: PDF.length, mime: "application/pdf" });
  });

  it("keeps a picture the address answered with as the file and its cover", async () => {
    const url = "https://photos.example/harbour";
    const saved = await savedLink(url);
    await deliver(saved, serveWeb({ [url]: filePage(pngOf(800, 600), "image/png") }));
    const fields = await fieldsIn(saved.accountId, saved.fileId);
    assert.strictEqual(fields?.kind, "image");
    assert.strictEqual(fields?.coverSha, fields?.originalSha);
  });

  it("is run by the drain the save asked it of", async () => {
    const url = "https://pages.example/drained";
    const saved = await savedLink(url);
    const web = serveWeb({ [url]: htmlPage(blogPost) });
    const runs = { ...JOB_RUNS, fill: runOver(web) };
    assert.deepStrictEqual(
      await drainJobs({ accountId: saved.accountId, budgetMs: 10_000, runs }),
      { dropped: 0, failed: 0, ran: 1 },
    );
    assert.partialDeepStrictEqual(await fieldsIn(saved.accountId, saved.fileId), {
      reading: { state: "read" },
    });
    assert.deepStrictEqual(
      await db
        .select()
        .from(job)
        .where(and(eq(job.accountId, saved.accountId), notSettling)),
      [],
    );
  });
});

dbSuite("a reading that did not land a page", () => {
  it("asks a busy site again until its last try, which says so in the file", async () => {
    const url = "https://busy.example/post";
    const saved = await savedLink(url);
    const web = serveWeb({ [url]: htmlPage("<p>busy</p>", 503) });

    for (const attempts of [1, 2, 3]) {
      assert.strictEqual(await deliver(saved, web, attempts), "retry");
    }

    assert.partialDeepStrictEqual(await fieldsIn(saved.accountId, saved.fileId), {
      reading: { state: "pending" },
    });
    assert.strictEqual(await deliver(saved, web, 4), "done");
    assert.partialDeepStrictEqual(await fieldsIn(saved.accountId, saved.fileId), {
      reading: { error: "The site answered 503 (service unavailable).", state: "failed" },
    });
  });

  it("reads the page a Refresh asked for while the last try was out, and says nothing of that try", async () => {
    const url = "https://recovering.example/post";
    const { accountId, workspace } = await personalWorkspace();
    const { file } = await workspace.files.saveLink({ url });
    let up = false;

    const web = serveWeb({
      [url]: async () => {
        if (up) {
          return htmlPage(blogPost)();
        }

        up = true;
        await workspace.files.refresh({ id: file.id });

        return htmlPage("<p>busy</p>", 503)();
      },
    });

    await db
      .update(job)
      .set({ attempts: 3, runAt: 0 })
      .where(and(eq(job.accountId, accountId), eq(job.id, `fill:${file.id}`)));

    await drainJobs({ accountId, budgetMs: 10_000, runs: { ...JOB_RUNS, fill: runOver(web) } });
    assert.partialDeepStrictEqual(await fieldsIn(accountId, file.id), {
      reading: { state: "read" },
    });
  });

  it("says a page that is not there at once, with no try again", async () => {
    const saved = await savedLink("https://gone.example/post");
    assert.strictEqual(await deliver(saved, serveWeb({})), "done");
    assert.partialDeepStrictEqual(await fieldsIn(saved.accountId, saved.fileId), {
      reading: { error: "The site answered 404 (not found).", state: "failed" },
    });
  });

  for (const [url, error] of [
    [
      "http://nas.local/admin",
      "This address is on a private network, which the cloud can't reach, so its page isn't read.",
    ],
    [
      "http://192.168.1.20/admin",
      "The cloud opens pages by name, so an address written as numbers isn't read.",
    ],
  ] as const) {
    it(`asks nothing of ${url}, and says why at once`, async () => {
      const saved = await savedLink(url);
      const web = serveWeb({});
      assert.strictEqual(await deliver(saved, web), "done");
      assert.deepStrictEqual(web.asked, []);
      assert.partialDeepStrictEqual(await fieldsIn(saved.accountId, saved.fileId), {
        reading: { error, state: "failed" },
      });
    });
  }

  it("follows no redirect to a name on a private network", async () => {
    const url = "https://short.example/x";
    const saved = await savedLink(url);
    const web = serveWeb({ [url]: redirect("http://router.lan/") });
    await deliver(saved, web);
    assert.deepStrictEqual(
      web.asked.map((hop) => hop.url),
      [url],
    );
    assert.partialDeepStrictEqual(await fieldsIn(saved.accountId, saved.fileId), {
      reading: {
        error: "The page pointed at an address on your own network, so it isn't read.",
        state: "failed",
      },
    });
  });

  it("says the page couldn't be reached once every try threw, reading nothing more", async () => {
    const saved = await savedLink("https://never.example/post");
    const web = serveWeb({});
    assert.strictEqual(await deliver(saved, web, 5), "done");
    assert.deepStrictEqual(web.asked, []);
    assert.partialDeepStrictEqual(await fieldsIn(saved.accountId, saved.fileId), {
      reading: { error: "The page couldn't be reached.", state: "failed" },
    });
  });

  // A saved web page's article is a note of its own, so only a page kept inside, a video's, can overflow.
  it("says a video page whose text the file can't hold as text that couldn't be saved", async () => {
    const accountId = await makeAccount();
    const url = "https://www.youtube.com/watch?v=too-much";
    const size = utf8ByteLength(JSON.stringify(thousandWs()));

    const full = Array.from({ length: Math.floor((BODY_MAX_BYTES - 1000) / (size + 1)) }, () =>
      thousandWs(),
    );

    // A video's article is its short description: the note leaves it less room than that.
    const room = BODY_MAX_BYTES - bodyBytes([...full, fillerOf(0)]) - 20;
    const blocks = [...full, fillerOf(room)];

    const seeded = await seedFile(accountId, {
      blocks,
      fields: stubFields({ parentId: null, savedAt: Date.now(), url }),
    });

    const warned = mock.method(console, "warn");
    await deliver(
      { accountId, job: { coverHint: null, fileId: seeded.id, url } },
      serveWeb({ [url]: htmlPage(blogPost) }),
    );
    assert.deepStrictEqual(
      warned.mock.calls.map((call) => call.arguments),
      [[{ event: "fill-write-refused", refusal: "too-large" }]],
    );
    warned.mock.restore();
    const file = await fileIn(accountId, seeded.id);
    assert.partialDeepStrictEqual(file?.fields.reading, {
      error: "The page's text couldn't be saved.",
      state: "failed",
    });
    assert.strictEqual(file?.blocks.length, blocks.length);
  });
});

dbSuite("a job the run meets", () => {
  it("drops a payload no build asks, and reads nothing for it", async () => {
    const accountId = await makeAccount();
    const web = serveWeb({});
    assert.strictEqual(
      await runOver(web)({
        accountId,
        attempts: 1,
        id: "fill:x",
        kind: "fill",
        payload: { fileId: "x", url: "ftp://nowhere" },
        runAt: 0,
      }),
      "unreadable",
    );
    assert.deepStrictEqual(web.asked, []);
  });

  it("reads nothing for a file that no longer waits, and lands a job met twice once", async () => {
    const url = "https://pages.example/twice";
    const saved = await savedLink(url);
    const web = serveWeb({ [url]: htmlPage(blogPost) });
    await deliver(saved, web);
    const first = await fileIn(saved.accountId, saved.fileId);
    const asked = web.asked.length;
    assert.strictEqual(await deliver(saved, web), "done");
    assert.strictEqual(web.asked.length, asked);
    assert.deepStrictEqual(await fileIn(saved.accountId, saved.fileId), first);

    const deleted = await savedLink("https://pages.example/deleted");
    await workspaceAs(sessionPrincipal(deleted.accountId)).files.delete({ ids: [deleted.fileId] });
    assert.strictEqual(await deliver(deleted, web), "done");
    assert.strictEqual(web.asked.length, asked);
  });

  it("lets go a cover the file stopped waiting for while its page was read, by housekeeping", async () => {
    const url = "https://pages.example/deleted-meanwhile";
    const saved = await savedLink(url);
    const cover = pngOf(1200, 630);
    const workspace = workspaceAs(sessionPrincipal(saved.accountId));

    const web = serveWeb({
      "https://cdn.fieldnotes.example/cover@2x.jpg": async () => {
        await workspace.files.delete({ ids: [saved.fileId] });

        return filePage(cover, "image/png")();
      },
      [url]: htmlPage(blogPost),
    });

    await deliver(saved, web);
    assert.partialDeepStrictEqual(await fieldsIn(saved.accountId, saved.fileId), {
      reading: { state: "pending" },
    });

    const kept = await db
      .select({ sha: blob.sha256 })
      .from(blob)
      .where(eq(blob.accountId, saved.accountId));

    assert.strictEqual(kept.length, 1);
    assert.deepStrictEqual(await namedBy(saved.accountId, saved.fileId), []);
    const dayOn = Date.now() + 25 * 60 * 60_000;
    assert.strictEqual(await db.transaction(async (tx) => await releaseUnnamedBlobs(tx, dayOn)), 1);
    assert.deepStrictEqual(
      await db.select().from(blob).where(eq(blob.accountId, saved.accountId)),
      [],
    );
  });
});

dbSuite("a link the built-in agent saved", () => {
  it("is read at once, its turn still open, and the turn's Undo still takes it back", async () => {
    const accountId = await makeAccount();
    const threadId = randomUUID();
    const turn = workspaceAs({ accountId, actor: { kind: "agent", threadId, turn: 1 } });
    const url = "https://pages.example/agent-saved";
    const saved = await turn.files.saveLink({ url });
    await deliver(
      { accountId, job: { coverHint: null, fileId: saved.file.id, url } },
      serveWeb({ [url]: htmlPage(blogPost) }),
    );
    assert.partialDeepStrictEqual(await fieldsIn(accountId, saved.file.id), {
      reading: { state: "read" },
    });
    await sealTurnSet(db, accountId, { threadId, turn: 1 }, Date.now());
    const person = workspaceAs(sessionPrincipal(accountId));
    assert.partialDeepStrictEqual(await person.agent.undo({ threadId, turn: 1 }), {
      kept: [],
      reverted: [saved.file.id],
    });
    const undone = await fieldsIn(accountId, saved.file.id);
    assert.notStrictEqual(undone?.deletedAt, null);
  });
});
