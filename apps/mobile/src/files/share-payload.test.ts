import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { redirectSystemPath } from "../app/+native-intent.ts";
import { isShareHandoff, sharedSaveOf } from "./share-payload.ts";
import type { ShareHandoff } from "./share-payload.ts";

const URL = "https://stephango.com/file-over-app";

const packageBuild = readFileSync(
  createRequire(import.meta.url).resolve("expo-share-intent/build/utils.js"),
  "utf-8",
);

const ADDRESS_SEARCH = new RegExp(
  /\.text\s+\.match\(\/(?<search>.+)\/gi\)/u.exec(packageBuild)?.groups?.search ?? "",
  "giu",
);

const textShare = (text: string) =>
  ({
    meta: null,
    text,
    webUrl: text.match(ADDRESS_SEARCH)?.find((link) => link.startsWith("http")) ?? null,
  }) satisfies ShareHandoff;

const pageShare = (url: string) => ({ meta: null, text: url, webUrl: url }) satisfies ShareHandoff;

describe("what a share asks the phone to save", () => {
  it("takes a page's title from its meta, and the text beside the link as its note", () => {
    assert.deepStrictEqual(
      sharedSaveOf({ ...pageShare(URL), meta: { title: " File over app " } }),
      {
        kind: "link",
        note: null,
        title: "File over app",
        url: URL,
      },
    );
    assert.deepStrictEqual(
      sharedSaveOf({ ...pageShare(URL), meta: { "og:title": "File over app", title: "" } }),
      { kind: "link", note: null, title: "File over app", url: URL },
    );
    assert.deepStrictEqual(sharedSaveOf(textShare(`For Tuesday. ${URL}`)), {
      kind: "link",
      note: "For Tuesday.",
      title: null,
      url: URL,
    });
  });

  for (const url of [
    "https://en.wikipedia.org/wiki/Oklahoma!",
    "https://en.wikipedia.org/wiki/Jeopardy!",
    "https://en.wikipedia.org/wiki/Washington,_D.C.",
    "https://en.wikipedia.org/wiki/Foo_(bar)",
    "https://en.wikipedia.org/wiki/Bar)",
    "https://example.com/it's",
    "https://example.com/a?q=why?",
  ]) {
    it(`keeps a shared page's address to its last character: ${url}`, () => {
      assert.deepStrictEqual(sharedSaveOf(pageShare(url)), {
        kind: "link",
        note: null,
        title: null,
        url,
      });
    });
  }

  for (const [text, url, note] of [
    [
      "Read https://en.wikipedia.org/wiki/Mercury_(planet) tonight",
      "https://en.wikipedia.org/wiki/Mercury_(planet)",
      "Read tonight",
    ],
    ["Read https://example.com/a,b tonight", "https://example.com/a,b", "Read tonight"],
    ["Read https://example.com/café/menu tonight", "https://example.com/café/menu", "Read tonight"],
    ["Worth a look https://example.com/z.", "https://example.com/z", "Worth a look"],
    ['see "https://example.com/z" now', "https://example.com/z", "see now"],
    ["see “https://example.com/z” now", "https://example.com/z", "see now"],
    ["see 'https://example.com/z' now", "https://example.com/z", "see now"],
    [
      "Read https://en.wikipedia.org/wiki/Murphy's_law tonight",
      "https://en.wikipedia.org/wiki/Murphy's_law",
      "Read tonight",
    ],
    ["see **https://example.com/z** now", "https://example.com/z", "see now"],
    ["see ‘https://example.com/z’ now", "https://example.com/z", "see now"],
    ['read "https://example.com/z".', "https://example.com/z", "read"],
    ["read “https://example.com/z”.", "https://example.com/z", "read"],
    ["“https://example.com/z”", "https://example.com/z", null],
    ["(see https://example.com/z)", "https://example.com/z", "see"],
    ["(see https://example.com/z) for more", "https://example.com/z", "see for more"],
    ["Read <https://example.com/z> tonight", "https://example.com/z", "Read tonight"],
    ['(see "https://example.com/z")', "https://example.com/z", "see"],
    ["これ見て https://example.com/z。次の文", "https://example.com/z", "これ見て 次の文"],
    ["これ（https://example.com/z）を見て", "https://example.com/z", "これ を見て"],
    ["Love this https://example.com/z👍", "https://example.com/z", "Love this 👍"],
  ] as const) {
    it(`reads the link inside text whole, and the words around it: ${text}`, () => {
      assert.deepStrictEqual(sharedSaveOf(textShare(text)), {
        kind: "link",
        note,
        title: null,
        url,
      });
    });
  }

  it("keeps the lines of a long note around the link", () => {
    const before = "Read this before the meeting.";
    const after = "It explains why we keep everything in files.";

    for (const [text, note] of [
      [`${before}\n${URL}\n${after}`, `${before}\n${after}`],
      [`${before}\n\n${URL}\n\n${after}`, `${before}\n\n${after}`],
      [`${before}\n\n${URL} ${after}`, `${before}\n\n${after}`],
      [`${before} ${URL}\n${after}`, `${before}\n${after}`],
      [`${before}\n${after}\n${URL}`, `${before}\n${after}`],
    ] as const) {
      assert.deepStrictEqual(sharedSaveOf(textShare(text)), {
        kind: "link",
        note,
        title: null,
        url: URL,
      });
    }
  });

  it("takes every spelling of the shared link out of its text", () => {
    const shared = "https://example.com/a";

    for (const text of [
      `${shared} ${shared}/`,
      `${shared} (${shared}?utm_source=x).`,
      `${shared} “${shared}/”`,
      `${shared} . `,
    ]) {
      assert.deepStrictEqual(sharedSaveOf(textShare(text)), {
        kind: "link",
        note: null,
        title: null,
        url: shared,
      });
    }

    assert.deepStrictEqual(sharedSaveOf(textShare(`Breaking: ${shared} and https://t.co/abc`)), {
      kind: "link",
      note: "Breaking: and https://t.co/abc",
      title: null,
      url: shared,
    });
  });

  it("takes the extension's address when the text's link reads as none", () => {
    assert.deepStrictEqual(sharedSaveOf(textShare("https://) and https://example.com/a")), {
      kind: "link",
      note: "https://) and",
      title: null,
      url: "https://example.com/a",
    });
  });

  for (const text of ["httpbin.org", "httpbin.org is neat", "see http.cat for this"]) {
    it(`saves as text what expo-share-intent's search calls an address and no web address is: ${text}`, () => {
      assert.notStrictEqual(textShare(text).webUrl, null);
      assert.deepStrictEqual(sharedSaveOf(textShare(text)), { kind: "text", text });
    });
  }

  for (const [text, note] of [
    ["the post (https://example.com/z) says it well", "the post says it well"],
    ["(https://example.com/z)", null],
    ["Link:https://example.com/z", "Link:"],
    ["[the post](https://example.com/z)", "the post"],
    ["Start with https://, then (https://example.com/z)", "Start with https://, then"],
  ] as const) {
    it(`takes a link expo-share-intent's search misses as a link: ${text}`, () => {
      assert.strictEqual(textShare(text).webUrl, null);
      assert.deepStrictEqual(sharedSaveOf(textShare(text)), {
        kind: "link",
        note,
        title: null,
        url: "https://example.com/z",
      });
    });
  }

  it("takes the link past a bare name expo-share-intent's search calls an address", () => {
    const text = "see http.cat then https://example.com/z";
    assert.strictEqual(textShare(text).webUrl, "http.cat");
    assert.deepStrictEqual(sharedSaveOf(textShare(text)), {
      kind: "link",
      note: "see http.cat then",
      title: null,
      url: "https://example.com/z",
    });
  });

  it("takes the sheet's title for a link expo-share-intent's search misses", () => {
    assert.deepStrictEqual(
      sharedSaveOf({ ...textShare("(https://example.com/z)"), meta: { title: " The post " } }),
      { kind: "link", note: null, title: "The post", url: "https://example.com/z" },
    );
  });

  it("hands text with no link to the text save", () => {
    assert.deepStrictEqual(sharedSaveOf(textShare("  a thought  ")), {
      kind: "text",
      text: "a thought",
    });
    assert.deepStrictEqual(sharedSaveOf(textShare("https://)")), {
      kind: "text",
      text: "https://)",
    });
    assert.deepStrictEqual(sharedSaveOf({ meta: null, text: " ", webUrl: " " }), {
      kind: "nothing",
    });
  });
});

describe("the share extension's handoff", () => {
  it("lands on the Workspace rather than an unmatched route, cold and warm", () => {
    for (const initial of [true, false]) {
      assert.strictEqual(
        redirectSystemPath({ initial, path: "inteligir://dataUrl=inteligirShareKey#weburl" }),
        "/",
      );
      assert.strictEqual(
        redirectSystemPath({ initial, path: "/file/0190a000-0000-7000-8000-000000000001" }),
        "/file/0190a000-0000-7000-8000-000000000001",
      );
    }

    assert.strictEqual(isShareHandoff("dataUrl=inteligirShareKey"), true);
    assert.strictEqual(isShareHandoff("inteligir://file/dataUrl=x"), false);
  });
});
