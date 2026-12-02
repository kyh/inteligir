import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { linkInText, withoutLink } from "./link-in-text.ts";

const urlIn = (text: string) => linkInText(text)?.url ?? null;

describe("a link inside text", () => {
  it("keeps a closing bracket the link opened", () => {
    assert.strictEqual(
      urlIn("https://en.wikipedia.org/wiki/Foo_(bar)"),
      "https://en.wikipedia.org/wiki/Foo_(bar)",
    );
    assert.strictEqual(
      urlIn("Read https://en.wikipedia.org/wiki/Foo_(bar), then call."),
      "https://en.wikipedia.org/wiki/Foo_(bar)",
    );
    assert.strictEqual(urlIn("https://x.y/list[1]"), "https://x.y/list[1]");
    assert.strictEqual(urlIn("https://x.y/{id}"), "https://x.y/{id}");
  });

  it("leaves the sentence its own bracket and punctuation", () => {
    assert.strictEqual(urlIn("(see https://x.y/z)"), "https://x.y/z");
    assert.strictEqual(urlIn("https://x.y/a)."), "https://x.y/a");
    assert.strictEqual(urlIn("Read this before Tuesday: https://x.y/a."), "https://x.y/a");
    assert.strictEqual(urlIn("Really? https://x.y/a?!"), "https://x.y/a");
    assert.strictEqual(urlIn("[https://x.y/a]"), "https://x.y/a");
  });

  it("balances nested brackets, inside the link and around it", () => {
    assert.strictEqual(urlIn("https://x.y/a_(b_(c))"), "https://x.y/a_(b_(c))");
    assert.strictEqual(
      urlIn("(see https://en.wikipedia.org/wiki/Foo_(bar))."),
      "https://en.wikipedia.org/wiki/Foo_(bar)",
    );
    assert.strictEqual(urlIn("[see https://x.y/a_(b)]"), "https://x.y/a_(b)");
    assert.strictEqual(urlIn("((https://x.y/a_(b_(c)))))"), "https://x.y/a_(b_(c))");
  });

  it("leaves the sentence the marks a phone's keyboard types", () => {
    assert.deepStrictEqual(linkInText("Read “https://example.com/a” tonight"), {
      rest: "Read tonight",
      url: "https://example.com/a",
    });
    assert.strictEqual(urlIn("Read ‘https://example.com/a’"), "https://example.com/a");
    assert.strictEqual(urlIn("Look at https://example.com/a…"), "https://example.com/a");
    assert.strictEqual(urlIn("（https://example.com/a）"), "https://example.com/a");
    assert.strictEqual(urlIn("https://example.com/a_（b）"), "https://example.com/a_（b）");
    assert.strictEqual(urlIn("見て https://example.com/a。"), "https://example.com/a");
    assert.strictEqual(urlIn("«https://example.com/a»"), "https://example.com/a");
    assert.strictEqual(urlIn("https://example.com/don’t-panic"), "https://example.com/don’t-panic");
  });

  it("keeps an apostrophe inside an address, in either spelling, and leaves one around it", () => {
    const murphy = "https://en.wikipedia.org/wiki/Murphy's_law";
    assert.deepStrictEqual(linkInText(`Read ${murphy} tonight`), {
      rest: "Read tonight",
      url: murphy,
    });
    assert.deepStrictEqual(linkInText(murphy), { rest: "", url: murphy });
    assert.strictEqual(
      urlIn("https://en.wikipedia.org/wiki/O'Reilly_Media"),
      "https://en.wikipedia.org/wiki/O'Reilly_Media",
    );
    assert.strictEqual(
      urlIn("https://www.google.com/maps/place/Joe's+Pizza/@40.7,-74"),
      "https://www.google.com/maps/place/Joe's+Pizza/@40.7,-74",
    );
    const url = "https://example.com/z";
    assert.deepStrictEqual(linkInText(`see '${url}' now`), { rest: "see now", url });
    assert.deepStrictEqual(linkInText(`read '${url}'.`), { rest: "read", url });
    assert.deepStrictEqual(linkInText(`'${url}', he said`), { rest: "he said", url });
    assert.deepStrictEqual(linkInText(`('${url}')`), { rest: "", url });
    assert.deepStrictEqual(linkInText(`it's ${url}`), { rest: "it's", url });
  });

  it("ends a link at an apostrophe in its host, which leaves the word it opens", () => {
    const url = "https://example.com";
    assert.deepStrictEqual(linkInText(`Check ${url}'s homepage`), {
      rest: "Check 's homepage",
      url,
    });
    assert.deepStrictEqual(linkInText(`Check ${url}’s homepage`), {
      rest: "Check ’s homepage",
      url,
    });
    assert.deepStrictEqual(linkInText("http://localhost:3000's api"), {
      rest: "'s api",
      url: "http://localhost:3000",
    });
    assert.deepStrictEqual(linkInText(`'${url}'`), { rest: "", url });
    assert.strictEqual(urlIn(`${url}/it's`), `${url}/it's`);
  });

  it("ends a link at what no address holds, where a sentence runs straight on from it", () => {
    const url = "https://example.com/a";
    assert.deepStrictEqual(linkInText(`これ ${url}。次の文`), { rest: "これ 次の文", url });
    assert.deepStrictEqual(linkInText(`これ（${url}）を見て`), { rest: "これ を見て", url });
    assert.deepStrictEqual(linkInText(`«${url}»、次`), { rest: "次", url });
    assert.deepStrictEqual(linkInText(`${url}…and more`), { rest: "and more", url });
    assert.deepStrictEqual(linkInText(`${url}👍 yes`), { rest: "👍 yes", url });
    assert.deepStrictEqual(linkInText(`👉${url}👈`), { rest: "👉 👈", url });
    assert.deepStrictEqual(linkInText(`${url}—the best`), { rest: "—the best", url });
    assert.deepStrictEqual(linkInText(`${url}\u200B next`), { rest: "\u200B next", url });
    assert.deepStrictEqual(linkInText(`(see ${url})and more`), { rest: "see and more", url });
  });

  it("takes the emphasis a link sat in out of the note, both its ends", () => {
    const url = "https://example.com/a";
    assert.deepStrictEqual(linkInText(`**${url}**`), { rest: "", url });
    assert.deepStrictEqual(linkInText(`*${url}*`), { rest: "", url });
    assert.deepStrictEqual(linkInText(`see **${url}** now`), { rest: "see now", url });
    assert.deepStrictEqual(linkInText(`see **“${url}”** now`), { rest: "see now", url });
    assert.deepStrictEqual(linkInText(`“**${url}**” he said`), { rest: "he said", url });
    assert.deepStrictEqual(linkInText(`5 * 3 ${url}*`), { rest: "5 * 3", url });
    assert.deepStrictEqual(linkInText(`*starred* ${url}`), { rest: "*starred*", url });
    assert.deepStrictEqual(linkInText(`*(${url})*`), { rest: "", url });
    assert.deepStrictEqual(linkInText(`(*${url}*)`), { rest: "", url });
    assert.deepStrictEqual(linkInText(`**[the post](${url})** now`), { rest: "the post now", url });
  });

  it("keeps an address's letters and numbers, whatever their script", () => {
    assert.strictEqual(
      urlIn("Read https://ja.wikipedia.org/wiki/東京 tonight"),
      "https://ja.wikipedia.org/wiki/東京",
    );
    assert.strictEqual(urlIn("https://example.com/café/menu"), "https://example.com/café/menu");
    assert.strictEqual(urlIn("https://hi.example/हिन्दी"), "https://hi.example/हिन्दी");
    assert.strictEqual(urlIn("https://x.y/a,b;c=d|e"), "https://x.y/a,b;c=d|e");
  });

  it("keeps none of the brackets or quotes the link sat in for the note", () => {
    assert.deepStrictEqual(linkInText("(see https://x.y/z)"), {
      rest: "see",
      url: "https://x.y/z",
    });
    assert.deepStrictEqual(linkInText("[Foo](https://en.wikipedia.org/wiki/Foo_(bar))"), {
      rest: "Foo",
      url: "https://en.wikipedia.org/wiki/Foo_(bar)",
    });
    assert.deepStrictEqual(linkInText("Read [the post](https://x.y/a) first"), {
      rest: "Read the post first",
      url: "https://x.y/a",
    });
    assert.deepStrictEqual(linkInText("[https://x.y/a]"), { rest: "", url: "https://x.y/a" });
    assert.deepStrictEqual(linkInText("(a) and (see https://x.y/z)"), {
      rest: "(a) and see",
      url: "https://x.y/z",
    });
    assert.deepStrictEqual(linkInText("“https://x.y/a.” he said"), {
      rest: "he said",
      url: "https://x.y/a",
    });
    assert.strictEqual(linkInText("Read <https://x.y/a> tonight")?.rest, "Read tonight");
    assert.strictEqual(linkInText("Read `https://x.y/a` tonight")?.rest, "Read tonight");
  });

  it("takes a quote and a bracket out together, whichever is inside", () => {
    assert.strictEqual(linkInText('(see "https://x.y/z")')?.rest, "see");
    assert.strictEqual(linkInText("(see “https://x.y/z”) for more")?.rest, "see for more");
    assert.strictEqual(linkInText('"(https://x.y/z)"')?.rest, "");
    assert.strictEqual(linkInText("“（https://x.y/z）”")?.rest, "");
  });

  it("takes the link out however often the text spells it", () => {
    assert.deepStrictEqual(linkInText("https://x.y/a, again https://x.y/a/?utm_source=m"), {
      rest: "again",
      url: "https://x.y/a",
    });
    assert.deepStrictEqual(linkInText("[https://x.y/a](https://x.y/a)"), {
      rest: "",
      url: "https://x.y/a",
    });
  });

  it("leaves the sentence's punctuation after a closing quote with the link", () => {
    assert.strictEqual(linkInText('read "https://x.y/a".')?.rest, "read");
    assert.strictEqual(linkInText("read “https://x.y/a”, then call")?.rest, "read then call");
    assert.strictEqual(linkInText("“https://x.y/a”.")?.rest, "");
  });

  it("keeps the line breaks around the link, and only a space where there were none", () => {
    assert.strictEqual(linkInText("one\nhttps://x.y/a\ntwo")?.rest, "one\ntwo");
    assert.strictEqual(linkInText("one\n\nhttps://x.y/a\n\ntwo")?.rest, "one\n\ntwo");
    assert.strictEqual(linkInText("one\n\nhttps://x.y/a\ntwo")?.rest, "one\n\ntwo");
    assert.strictEqual(linkInText("one https://x.y/a\ntwo")?.rest, "one\ntwo");
    assert.strictEqual(linkInText("one   https://x.y/a   two")?.rest, "one two");
  });

  it("takes the rest of the text as the note, the link's punctuation with it", () => {
    assert.deepStrictEqual(linkInText("For Tuesday: https://en.wikipedia.org/wiki/Foo_(bar)."), {
      rest: "For Tuesday:",
      url: "https://en.wikipedia.org/wiki/Foo_(bar)",
    });
    assert.strictEqual(linkInText("no link here"), null);
    assert.strictEqual(linkInText("https://)"), null);
  });

  it("reads past what only starts like a link to the first that is one", () => {
    assert.deepStrictEqual(linkInText("Start with https://, then see https://example.com/a"), {
      rest: "Start with https://, then see",
      url: "https://example.com/a",
    });
    assert.strictEqual(linkInText("https://) and http://. and no more"), null);
  });
});

describe("a link taken out of text", () => {
  it("takes out each spelling of it by the same rules, and leaves every other link", () => {
    assert.strictEqual(
      withoutLink("a https://x.y/z b (see https://x.y/z/?utm_source=m).", "https://x.y/z"),
      "a b see",
    );
    assert.strictEqual(
      withoutLink("a “https://x.y/z” b https://x.y/other c", "https://x.y/z"),
      "a b https://x.y/other c",
    );
    assert.strictEqual(
      withoutLink("a https://x.y/other b", "https://x.y/z"),
      "a https://x.y/other b",
    );
    assert.strictEqual(withoutLink("no link here", "https://x.y/z"), "no link here");
  });

  it("takes out nothing for what names no page", () => {
    assert.strictEqual(withoutLink("a https://x.y/z b", "x.y"), "a https://x.y/z b");
  });
});
