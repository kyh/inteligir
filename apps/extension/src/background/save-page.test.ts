import { originalFileName } from "@repo/contract/files/file-name";
import { BLOB_MAX_BYTES } from "@repo/contract/workspace/workspace-blobs";
import { fileSha } from "@repo/contract/workspace/file-sha";
import { refusalResponse } from "@repo/contract/test-support/refusal-response.test-utils";
import {
  AccountGoneError,
  BlobMismatchError,
  ClientOutdatedError,
  PayloadTooLargeError,
  QuotaError,
  TooManyRequestsError,
  UnauthorizedError,
} from "@repo/contract/rpc/v1-errors";
import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import { advanceTimers } from "@repo/contract/test-support/timers.test-utils";
import { browser } from "wxt/browser";
import type { Browser } from "wxt/browser";
import { fakeBrowser } from "wxt/testing/fake-browser";

import type { CapturedPage } from "#/capture/captured-page.ts";
import type { Filing, Outcome, OutcomeReason } from "#/messages.ts";
import { CAPTURE_DEADLINE_MS } from "./capture-tab.ts";
import { keepConnection, readConnection } from "./connection.ts";
import { saveAddress, savePicture, saveTab } from "./save-page.ts";
import type { SaveDeps } from "./save-page.ts";
import { queuedSaves, SEND_ALARM } from "./save-queue.ts";
import type { SignIn } from "./sign-in.ts";
import {
  fakeCloud,
  KEPT,
  keptAs,
  OTHER_SESSION,
  refusal,
  savedAs,
  SESSION,
  SIGNED_IN,
  SIGNED_OUT,
} from "./test-support/fake-cloud.test-utils.ts";
import type { FakeCloud } from "./test-support/fake-cloud.test-utils.ts";
import { assertQueued } from "./test-support/queued.test-utils.ts";

beforeEach(async () => {
  fakeBrowser.reset();
  await keepConnection(KEPT);
});

afterEach(() => {
  mock.timers.reset();
});

const URL_SAVED = "https://example.test/essays/file-over-app";
const PASSAGE = "Apps are ephemeral, and the files they write outlast every one of them.";

const ARTICLE_HTML = [
  "<!doctype html>",
  '<html lang="en"><head><meta charset="utf-8">',
  "<title>File over app</title>",
  '<meta property="og:image" content="https://cdn.example.test/cover.png">',
  '<meta property="og:image" content="http://192.168.1.4/router.png">',
  '<meta name="author" content="Steph Ango">',
  "</head><body><article>",
  "<h1>File over app</h1>",
  "<p>If you want to create digital artifacts that last, they must be files you can control.</p>",
  `<p>${PASSAGE}</p>`,
  "<p>The file is the one thing every app agrees on, so it is the thing to keep.</p>",
  "</article></body></html>",
].join("\n");

const PNG = (() => {
  const head = new Uint8Array(24);
  head.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52]);
  const view = new DataView(head.buffer);
  view.setUint32(16, 1200);
  view.setUint32(20, 630);

  return head;
})();

const TAB = { id: 7, title: "File over app — Steph Ango", url: URL_SAVED };

const page = (overrides: Partial<CapturedPage> = {}) =>
  ({
    html: ARTICLE_HTML,
    title: "File over app",
    url: URL_SAVED,
    ...overrides,
  }) satisfies CapturedPage;

const answering = (status: number) => async () => new Response(null, { status });

const uploadRefused = (declared: Parameters<typeof refusalResponse>[0]) =>
  fakeCloud({ upload: async () => refusalResponse(declared) });

const FULL = new QuotaError({ data: { bytesCap: 1, bytesUsed: 1 } });

const OVERSIZE = new PayloadTooLargeError({
  message: "This file is larger than your workspace keeps.",
});

const refusedFor = (reason: OutcomeReason) => ({ kind: "refused", reason }) satisfies Outcome;

const refusedByWorkspace = (message: string) =>
  ({
    kind: "refused",
    message,
    reason: "workspace",
  }) satisfies Outcome;

const kept = (payload: { email?: string; filing?: Filing; title?: string; url: string }) => ({
  payload,
});

const NONE: SignIn = { kind: "none" };

const pictureOf = (bytes: Uint8Array<ArrayBuffer>) => ({
  bytes,
  name: (mediaType: Parameters<typeof originalFileName>[1]) =>
    originalFileName(URL_SAVED, mediaType),
});

const FOLDER = "01900000-0000-7000-8000-0000000000f0";

const FILED: Filing = { note: "Read before Tuesday.", parentId: FOLDER };

let seq = 0;

const depsWith = (
  cloud: FakeCloud,
  options: { captured?: CapturedPage | null; copied?: string | null; signIn?: SignIn } = {},
) => {
  const covers: string[] = [];
  const captures: number[] = [];

  const deps: SaveDeps = {
    capture: async (tabId) => {
      captures.push(tabId);

      return options.captured === undefined ? page() : options.captured;
    },
    copy: async () => options.copied ?? null,
    cloud: () => cloud.cloud,
    fetchCover: async (url) => {
      covers.push(url);

      return PNG;
    },
    newBlockId: () => {
      seq += 1;

      return `block-${String(seq)}`;
    },
    now: () => Date.UTC(2026, 10, 5, 12),
    randomBytes: (length) => crypto.getRandomValues(new Uint8Array(length)),
    signIn: async () => options.signIn ?? SIGNED_IN,
  };

  return { captures, covers, deps };
};

describe("a tab saved", () => {
  it("is read here and saved read: its article, its facts and its cover", async () => {
    const cloud = fakeCloud({});
    const run = depsWith(cloud);
    assert.deepStrictEqual(await saveTab(run.deps, { tab: TAB }), {
      created: true,
      kind: "saved",
      title: "File over app",
    });
    const [save] = cloud.saves;
    assert.partialDeepStrictEqual(save, {
      coverSha: fileSha(PNG),
      facts: { author: "Steph Ango" },
      parentId: null,
      title: "File over app",
      url: URL_SAVED,
    });
    assert.ok(JSON.stringify(save?.article).includes(PASSAGE));
    assert.deepStrictEqual(cloud.uploads, [{ bytes: PNG, mime: "image/png", sha: fileSha(PNG) }]);
    assert.deepStrictEqual(run.covers, ["https://cdn.example.test/cover.png"]);
    assert.deepStrictEqual(await queuedSaves(), []);
  });

  it("keeps a video's description as its article, as every device reads it", async () => {
    const url = "https://www.youtube.com/watch?v=abc123";

    const video = [
      "<!doctype html>",
      '<html lang="en"><head><title>A talk</title>',
      '<meta name="description" content="What the talk is about.">',
      "</head><body><article>",
      `<p>${"The words around the video. ".repeat(20)}</p>`,
      "</article></body></html>",
    ].join("\n");

    const cloud = fakeCloud({});
    await saveTab(depsWith(cloud, { captured: page({ html: video, url }) }).deps, {
      tab: { ...TAB, url },
    });
    const article = JSON.stringify(cloud.saves[0]?.article);
    assert.ok(article.includes("What the talk is about."));
    assert.ok(!article.includes("The words around the video."));
  });

  it("keeps the page as the browser drew it, as one HTML file its link owns", async () => {
    const copied = "<!doctype html><html><body><h1>File over app</h1></body></html>";
    const cloud = fakeCloud({});
    await saveTab(depsWith(cloud, { copied }).deps, { tab: TAB });
    const bytes = new TextEncoder().encode(copied);
    assert.partialDeepStrictEqual(cloud.uploads, [{ mime: "text/html", sha: fileSha(bytes) }]);
    assert.partialDeepStrictEqual(cloud.files, [
      {
        name: "page.html",
        ownerId: savedAs("File over app").file.id,
        parentId: null,
        sha: fileSha(bytes),
      },
    ]);
  });

  it("keeps no second copy of a page the workspace holds, nor a copy past the file cap", async () => {
    const held = fakeCloud({ save: async () => savedAs("File over app", false) });
    await saveTab(depsWith(held, { copied: "<p>again</p>" }).deps, { tab: TAB });
    assert.deepStrictEqual(held.files, []);
    const huge = fakeCloud({});
    const copied = "x".repeat(BLOB_MAX_BYTES + 1);
    assert.partialDeepStrictEqual(await saveTab(depsWith(huge, { copied }).deps, { tab: TAB }), {
      kind: "saved",
    });
    assert.deepStrictEqual(huge.files, []);
  });

  it("says a page the workspace holds is already in it", async () => {
    const cloud = fakeCloud({ save: async () => savedAs("File over app", false) });
    assert.partialDeepStrictEqual(await saveTab(depsWith(cloud).deps, { tab: TAB }), {
      created: false,
    });
  });

  it("is saved without a cover the cloud refuses, and waits with a cover whose session ended", async () => {
    const refused = uploadRefused(new PayloadTooLargeError());
    assert.partialDeepStrictEqual(await saveTab(depsWith(refused).deps, { tab: TAB }), {
      kind: "saved",
    });
    assert.strictEqual(refused.saves.length, 1);
    assert.partialDeepStrictEqual(refused.saves, [{ coverSha: null }]);
    const ended = uploadRefused(new UnauthorizedError());
    assert.deepStrictEqual(await saveTab(depsWith(ended).deps, { tab: TAB }), {
      kind: "queued",
      waitsFor: "sign-in",
    });
    assert.deepStrictEqual(ended.saves, []);
    await assertQueued(kept({ url: URL_SAVED }));
  });

  it("is saved as its link when it cannot be scripted", async () => {
    const cloud = fakeCloud({});
    const run = depsWith(cloud, { captured: null });
    await saveTab(run.deps, { tab: TAB });
    assert.deepStrictEqual(cloud.saves, []);
    assert.strictEqual(cloud.links.length, 1);
    assert.partialDeepStrictEqual(cloud.links, [{ title: TAB.title, url: URL_SAVED }]);
  });

  it("is saved as its link once a tab that never answers its capture is past the deadline", async () => {
    mock.timers.enable();
    const cloud = fakeCloud({});
    const run = depsWith(cloud);

    const stalled = {
      ...run.deps,
      // oxlint-disable-next-line promise/avoid-new -- a capture that never settles, as a page stuck loading answers
      capture: async () => await new Promise<CapturedPage | null>(() => {}),
    };

    const saved = saveTab(stalled, { tab: TAB });
    await advanceTimers(CAPTURE_DEADLINE_MS);
    assert.partialDeepStrictEqual(await saved, { kind: "saved" });
    assert.deepStrictEqual(cloud.saves, []);
    assert.strictEqual(cloud.links.length, 1);
    assert.partialDeepStrictEqual(cloud.links, [{ title: TAB.title, url: URL_SAVED }]);
  });

  it("is saved as its link, for the cloud to read, when its page is past the capture's cap", async () => {
    const cloud = fakeCloud({});
    await saveTab(depsWith(cloud, { captured: page({ html: null }) }).deps, { tab: TAB });
    assert.strictEqual(cloud.links.length, 1);
    assert.partialDeepStrictEqual(cloud.links, [{ url: URL_SAVED }]);
  });

  it("is saved as its link, for the cloud to read, when it held no text the reader could keep", async () => {
    const shell = [
      "<!doctype html>",
      '<html lang="en"><head><title>A shell</title>',
      '<meta name="description" content="A page its scripts have yet to draw.">',
      '</head><body><div id="root"></div></body></html>',
    ].join("\n");

    const cloud = fakeCloud({});
    await saveTab(depsWith(cloud, { captured: page({ html: shell, title: "A shell" }) }).deps, {
      tab: TAB,
    });
    assert.deepStrictEqual(cloud.saves, []);
    assert.strictEqual(cloud.links.length, 1);
    assert.partialDeepStrictEqual(cloud.links, [{ title: "A shell", url: URL_SAVED }]);
  });

  it("is saved as its link when the cloud will not take its reading as a call", async () => {
    for (const [code, defined] of [
      ["BAD_REQUEST", false],
      ["PAYLOAD_TOO_LARGE", true],
      ["CONFLICT", true],
    ] as const) {
      const cloud = fakeCloud({ save: refusal(code, defined) });
      assert.partialDeepStrictEqual(
        await saveTab(depsWith(cloud).deps, { tab: TAB }),
        {
          created: true,
          kind: "saved",
        },
        code,
      );
      const [save] = cloud.saves;
      assert.strictEqual(cloud.links.length, 1, code);
      assert.partialDeepStrictEqual(
        cloud.links,
        [
          {
            id: save?.id,
            opId: save?.opId,
            url: URL_SAVED,
          },
        ],
        code,
      );
      assert.deepStrictEqual(await queuedSaves(), []);
    }
  });

  it("sends no link past an answer the link would meet as well", async () => {
    for (const code of ["QUOTA", "CLIENT_OUTDATED", "UNAUTHORIZED", "GONE"]) {
      const cloud = fakeCloud({ save: refusal(code) });
      await saveTab(depsWith(cloud).deps, { tab: TAB });
      assert.deepStrictEqual(cloud.links, [], code);
    }
  });

  it("stays in the queue, with the workspace's words, when the workspace refuses it", async () => {
    const cloud = fakeCloud({ save: refusal("QUOTA", true, "Your workspace is full.") });
    assert.deepStrictEqual(
      await saveTab(depsWith(cloud).deps, { tab: TAB }),
      refusedByWorkspace("Your workspace is full."),
    );
    await assertQueued({
      payload: { email: SESSION.email, title: "File over app", url: URL_SAVED },
      refused: "Your workspace is full.",
    });
  });

  it("waits, as its address and title alone, when the cloud does not answer", async () => {
    const cloud = fakeCloud({
      save: async () => {
        throw new TypeError("Failed to fetch");
      },
    });

    assert.deepStrictEqual(await saveTab(depsWith(cloud).deps, { tab: TAB }), {
      kind: "queued",
      waitsFor: "connection",
    });
    const [queued] = await queuedSaves();
    assert.deepStrictEqual(queued?.payload, {
      email: SESSION.email,
      title: "File over app",
      url: URL_SAVED,
    });
    assert.notStrictEqual(await browser.alarms.get(SEND_ALARM), undefined);
  });

  it("is kept in the queue, the alarm standing, before its first call goes", async () => {
    let queuedAtCall: number | null = null;
    let alarmAtCall: Browser.alarms.Alarm | undefined;

    const cloud = fakeCloud({
      save: async () => {
        const queued = await queuedSaves();
        queuedAtCall = queued.length;
        alarmAtCall = await browser.alarms.get(SEND_ALARM);

        return savedAs("File over app");
      },
    });

    await saveTab(depsWith(cloud).deps, { tab: TAB });
    assert.strictEqual(queuedAtCall, 1);
    assert.notStrictEqual(alarmAtCall, undefined);
  });

  it("waits unread, as its address and title, while the browser is signed out of its account", async () => {
    const cloud = fakeCloud({});
    const run = depsWith(cloud, { signIn: SIGNED_OUT });
    assert.deepStrictEqual(await saveTab(run.deps, { tab: TAB }), {
      kind: "queued",
      waitsFor: "sign-in",
    });
    assert.deepStrictEqual(run.captures, []);
    assert.deepStrictEqual(cloud.saves, []);
    assert.deepStrictEqual(cloud.links, []);
    await assertQueued(kept({ email: SESSION.email, title: TAB.title, url: URL_SAVED }));
    await browser.alarms.get(SEND_ALARM);
  });

  it("keeps the account a sign-in as another replaced while its call was on its way", async () => {
    const replaced = keptAs(OTHER_SESSION.email, OTHER_SESSION.bearer);

    const cloud = fakeCloud({
      save: async () => {
        await keepConnection(replaced);

        return await refusal("GONE")();
      },
    });

    assert.deepStrictEqual(await saveTab(depsWith(cloud).deps, { tab: TAB }), {
      kind: "refused",
      reason: "not-connected",
    });
    assert.deepStrictEqual(await readConnection(), replaced);
    assert.deepStrictEqual(await queuedSaves(), []);
  });

  it("asks for a sign-in first, and saves nothing off the web", async () => {
    const cloud = fakeCloud({});

    for (const signIn of [SIGNED_IN, SIGNED_OUT]) {
      assert.deepStrictEqual(
        await saveTab(depsWith(cloud, { signIn }).deps, {
          tab: { ...TAB, url: "chrome://settings" },
        }),
        { kind: "refused", reason: "unsupported-page" },
      );
    }

    assert.deepStrictEqual(await saveTab(depsWith(cloud, { signIn: NONE }).deps, { tab: TAB }), {
      kind: "refused",
      reason: "not-connected",
    });
    assert.deepStrictEqual(cloud.saves, []);
    assert.deepStrictEqual(await queuedSaves(), []);
  });
});

describe("a save filed from the card", () => {
  it("lands where the card said, with its note, read here as ever", async () => {
    const cloud = fakeCloud({});
    await saveTab(depsWith(cloud).deps, { filing: FILED, tab: TAB });
    assert.partialDeepStrictEqual(cloud.saves, [{ note: FILED.note, parentId: FOLDER }]);
    assert.deepStrictEqual(cloud.organized, []);
  });

  it("files the link a page falls back to, and the address a right-click names", async () => {
    const cloud = fakeCloud({});
    await saveTab(depsWith(cloud, { captured: null }).deps, { filing: FILED, tab: TAB });
    await saveAddress(depsWith(cloud).deps, "https://example.test/a-link", FILED);

    const filed = { note: FILED.note, parent: { id: FOLDER } };

    assert.partialDeepStrictEqual(cloud.links, [
      { ...filed, url: URL_SAVED },
      { ...filed, url: "https://example.test/a-link" },
    ]);
  });

  it("keeps its filing while it waits, so the link it sends later lands filed", async () => {
    const cloud = fakeCloud({});
    await saveTab(depsWith(cloud, { signIn: SIGNED_OUT }).deps, { filing: FILED, tab: TAB });
    await assertQueued(kept({ filing: FILED, url: URL_SAVED }));
  });

  it("moves a page the workspace already holds as the card said, and leaves it be when it said nothing", async () => {
    const held = fakeCloud({ save: async () => savedAs("File over app", false) });
    assert.partialDeepStrictEqual(await saveTab(depsWith(held).deps, { filing: FILED, tab: TAB }), {
      created: false,
      filingMissed: false,
    });
    assert.deepStrictEqual(held.organized, [
      { ids: [savedAs("").file.id], parent: { id: FOLDER } },
    ]);
    const unfiled = fakeCloud({ save: async () => savedAs("File over app", false) });
    await saveTab(depsWith(unfiled).deps, { tab: TAB });
    assert.deepStrictEqual(unfiled.organized, []);
  });

  it("says so when a page the workspace already holds was not moved and tagged as the card said", async () => {
    const held = fakeCloud({
      organize: refusal("NOT_FOUND"),
      save: async () => savedAs("File over app", false),
    });

    assert.partialDeepStrictEqual(await saveTab(depsWith(held).deps, { filing: FILED, tab: TAB }), {
      created: false,
      filingMissed: true,
      kind: "saved",
    });

    const linked = fakeCloud({
      organize: refusal("NOT_FOUND"),
      saveLink: async () => savedAs("A link", false),
    });

    assert.partialDeepStrictEqual(
      await saveAddress(depsWith(linked).deps, "https://example.test/a-link", FILED),
      { filingMissed: true },
    );
  });

  it("files a picture with its folder, note and title", async () => {
    const cloud = fakeCloud({});
    await savePicture(depsWith(cloud).deps, {
      ...pictureOf(PNG),
      filing: FILED,
      title: "Screenshot of File over app",
    });
    assert.partialDeepStrictEqual(cloud.files, [
      {
        note: FILED.note,
        parentId: FOLDER,
        title: "Screenshot of File over app",
      },
    ]);
  });
});

describe("a right-click's address or picture", () => {
  it("saves a link or a web picture by its address, for the cloud to read", async () => {
    const cloud = fakeCloud({});
    await saveAddress(depsWith(cloud).deps, "https://example.test/a-picture.png");
    assert.strictEqual(cloud.links.length, 1);
    assert.partialDeepStrictEqual(cloud.links, [{ url: "https://example.test/a-picture.png" }]);
  });

  it("keeps an address for its account to sign in again, and asks for a sign-in where none was", async () => {
    const cloud = fakeCloud({});
    const url = "https://example.test/a-link";
    assert.deepStrictEqual(await saveAddress(depsWith(cloud, { signIn: SIGNED_OUT }).deps, url), {
      kind: "queued",
      waitsFor: "sign-in",
    });
    await assertQueued(kept({ email: SESSION.email, title: "", url }));
    assert.deepStrictEqual(await saveAddress(depsWith(cloud, { signIn: NONE }).deps, url), {
      kind: "refused",
      reason: "not-connected",
    });
    assert.deepStrictEqual(cloud.links, []);
  });

  it("saves a picture a page drew from its bytes as a file, named after the page", async () => {
    const cloud = fakeCloud({});
    assert.partialDeepStrictEqual(await savePicture(depsWith(cloud).deps, pictureOf(PNG)), {
      created: true,
      kind: "saved",
    });
    assert.deepStrictEqual(cloud.uploads, [{ bytes: PNG, mime: "image/png", sha: fileSha(PNG) }]);
    assert.strictEqual(cloud.files.length, 1);
    assert.partialDeepStrictEqual(cloud.files, [{ name: "file-over-app.png", sha: fileSha(PNG) }]);
  });

  it("refuses a picture whatever would keep a save waiting, since its bytes wait in no queue", async () => {
    const rows: readonly (readonly [string, FakeCloud, Outcome, boolean])[] = [
      ["signed out", uploadRefused(new UnauthorizedError()), refusedFor("signed-out"), true],
      ["gone", uploadRefused(new AccountGoneError()), refusedFor("not-connected"), false],
      ["stale", uploadRefused(new ClientOutdatedError()), refusedFor("update-extension"), true],
      ["too large", uploadRefused(OVERSIZE), refusedByWorkspace(OVERSIZE.message), true],
      ["full", uploadRefused(FULL), refusedByWorkspace("Your workspace is full."), true],
      [
        "changed",
        uploadRefused(new BlobMismatchError()),
        refusedByWorkspace("This file changed on this device before it was sent."),
        true,
      ],
      ["busy", uploadRefused(new TooManyRequestsError()), refusedFor("needs-connection"), true],
      ["503", fakeCloud({ upload: answering(503) }), refusedFor("needs-connection"), true],
      [
        "no answer",
        fakeCloud({
          upload: async () => {
            throw new TypeError("Failed to fetch");
          },
        }),
        refusedFor("needs-connection"),
        true,
      ],
      [
        "the file's create refused",
        fakeCloud({ addFile: refusal("QUOTA", true, "Your workspace is full.") }),
        refusedByWorkspace("Your workspace is full."),
        true,
      ],
    ];

    for (const [met, cloud, outcome, accountKept] of rows) {
      await keepConnection(KEPT);
      assert.deepStrictEqual(await savePicture(depsWith(cloud).deps, pictureOf(PNG)), outcome, met);
      assert.deepStrictEqual(await readConnection(), accountKept ? KEPT : null, met);
      assert.deepStrictEqual(await queuedSaves(), [], met);
    }
  });

  it("asks a signed-out picture's account to sign in again before sending anything, and refuses what is no picture", async () => {
    const quiet = fakeCloud({});
    assert.deepStrictEqual(
      await savePicture(depsWith(quiet, { signIn: SIGNED_OUT }).deps, pictureOf(PNG)),
      { kind: "refused", reason: "signed-out" },
    );
    assert.deepStrictEqual(
      await savePicture(depsWith(quiet).deps, pictureOf(new TextEncoder().encode("not a picture"))),
      { kind: "refused", reason: "unsupported-page" },
    );
    assert.deepStrictEqual(quiet.uploads, []);
  });
});
