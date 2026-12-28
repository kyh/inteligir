import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { savePageInput } from "@repo/contract/vault/vault-schema";

import { serveWeb } from "../test-support/web.test-utils.ts";
import { pageFetch } from "./page-fetch.ts";
import { webPage } from "./web-page.ts";
import { xPostId } from "./x-post.ts";

const EMBED =
  "https://publish.x.com/oembed?dnt=1&omit_script=1&url=https%3A%2F%2Fx.com%2Fi%2Fstatus%2F20";

const saving = async (html: string | null) => {
  const { fetch } = serveWeb(
    html === null
      ? {}
      : {
          [EMBED]: () =>
            Response.json({ author_name: "Ada", html, url: "https://x.com/ada/status/20" }),
        },
  );

  return await webPage(
    pageFetch({ deadlineMs: 20_000, fetch }),
    savePageInput.parse({ url: "https://twitter.com/i/status/20?s=46" }),
  );
};

describe("a link to an X post", () => {
  it("is known by its number, on either name of the site", () => {
    assert.strictEqual(xPostId("https://x.com/ada/status/20?s=46"), "20");
    assert.strictEqual(xPostId("https://mobile.twitter.com/i/web/status/20"), "20");
    assert.strictEqual(xPostId("https://x.com/ada"), null);
    assert.strictEqual(xPostId("https://notx.com/ada/status/20"), null);
  });

  it("is saved as its text, at its author's address", async () => {
    const page = await saving(
      '<blockquote class="twitter-tweet"><p lang="en" dir="ltr">Worms &amp; soil <a href="https://t.co/a">#compost</a><br>Dig</p>&mdash; Ada (@ada) <a href="https://x.com/ada/status/20">May 1</a></blockquote>',
    );

    assert.partialDeepStrictEqual(page, {
      author: "Ada",
      title: "Worms & soil #compost",
      url: "https://x.com/ada/status/20",
    });
    assert.match(page.article, /^Worms & soil \[.*compost\]\(https:\/\/t\.co\/a\)\s+Dig$/u);
  });

  it("is only its link when X won't show it", async () => {
    const page = await saving(null);

    assert.strictEqual(page.article, "");
    assert.strictEqual(page.url, "https://twitter.com/i/status/20?s=46");
  });
});
