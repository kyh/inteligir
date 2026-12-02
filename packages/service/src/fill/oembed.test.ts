import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { oembedEndpoint, parseOEmbed, youTubeStills } from "./oembed.ts";

type Answer = Readonly<Record<string, string | number | string[]>>;

const textBytes = (text: string) => new TextEncoder().encode(text);
const answerBytes = (answer: Answer) => textBytes(JSON.stringify(answer));

describe("an oEmbed answer", () => {
  it("reads what a host says of a page", () => {
    assert.deepStrictEqual(
      parseOEmbed(
        answerBytes({
          author_name: " The Baker ",
          html: "<p>Rise</p>",
          provider_name: "YouTube",
          thumbnail_url: "https://i.ytimg.com/vi/abc/hq.jpg",
          title: "Sourdough",
          type: "video",
        }),
      ),
      {
        author: "The Baker",
        html: "<p>Rise</p>",
        provider: "YouTube",
        thumbnail: "https://i.ytimg.com/vi/abc/hq.jpg",
        title: "Sourdough",
      },
    );
  });

  for (const [_name, text] of [
    ["markup", "<html>not found</html>"],
    ["nothing", ""],
    ["a list", "[]"],
    ["a number", "7"],
    ["null", "null"],
  ] as const) {
    it(`is no answer when it is ${_name}`, () => {
      assert.strictEqual(parseOEmbed(textBytes(text)), null);
    });
  }

  it("reads an answer that holds only some of its fields", () => {
    assert.deepStrictEqual(
      parseOEmbed(answerBytes({ author_name: "A Poster", html: "<p>Words</p>" })),
      {
        author: "A Poster",
        html: "<p>Words</p>",
        provider: null,
        thumbnail: null,
        title: null,
      },
    );
  });

  it("reads a field of the wrong type, or an empty one, as absent", () => {
    assert.deepStrictEqual(
      parseOEmbed(answerBytes({ author_name: 7, provider_name: [], title: "" })),
      {
        author: null,
        html: null,
        provider: null,
        thumbnail: null,
        title: null,
      },
    );
  });

  it("clips a string past its limit", () => {
    const answer = parseOEmbed(answerBytes({ title: "x".repeat(5000) }));
    assert.strictEqual(answer?.title?.length, 2000);
  });

  for (const thumbnail_url of [
    "file:///etc/passwd",
    "data:image/png;base64,AAAA",
    "//cdn.example/cover.png",
  ]) {
    it(`takes ${thumbnail_url} as no thumbnail, since only a web address is a cover candidate`, () => {
      assert.strictEqual(parseOEmbed(answerBytes({ thumbnail_url }))?.thumbnail, null);
    });
  }
});

describe("where a fill asks", () => {
  const DISCOVERED = "https://pages.example/oembed?url=x";

  it("asks a media host's own endpoint before anything a page names", () => {
    const url = "https://www.youtube.com/watch?v=abc";
    assert.strictEqual(
      oembedEndpoint(url, DISCOVERED),
      `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`,
    );
  });

  it("asks the page's discovery link on any other host, and nothing without one", () => {
    assert.strictEqual(oembedEndpoint("https://pages.example/post", DISCOVERED), DISCOVERED);
    assert.strictEqual(oembedEndpoint("https://pages.example/post", null), null);
  });
});

describe(youTubeStills.name, () => {
  it("names a video's own still frames, best first", () => {
    assert.deepStrictEqual(youTubeStills("https://www.youtube.com/watch?v=dQw4w9WgXcQ"), [
      "https://i.ytimg.com/vi/dQw4w9WgXcQ/maxresdefault.jpg",
      "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg",
    ]);
    assert.strictEqual(youTubeStills("https://youtu.be/dQw4w9WgXcQ").length, 2);
    assert.deepStrictEqual(youTubeStills("https://example.com/watch?v=dQw4w9WgXcQ"), []);
  });
});
