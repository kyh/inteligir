import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { z } from "zod";

import { waitingPost, xPostSchema } from "./x-bookmark.ts";

const post = (fields: Partial<z.input<typeof xPostSchema>>) =>
  xPostSchema.parse({ id: "20", text: "Short", ...fields });

describe("a post as its note's HTML", () => {
  it("has its links in full, and its pictures in place of the links to them", () => {
    const { html, published, title } = waitingPost(
      post({
        attachments: { media_keys: ["3_1", "7_2"] },
        created_at: "2026-05-01T10:00:00.000Z",
        entities: {
          urls: [
            { expanded_url: "https://soil.example/?a=1&b=2", url: "https://t.co/a" },
            { expanded_url: "https://x.com/ada/status/20/photo/1", url: "https://t.co/b" },
          ],
        },
        text: "Worms &amp; soil &lt;3 https://t.co/a\n\nDig https://t.co/b",
      }),
      [
        { alt_text: 'A "worm"', media_key: "3_1", url: "https://pics.example/1.jpg" },
        { media_key: "7_2", preview_image_url: "https://pics.example/2.jpg" },
        { media_key: "3_9", url: "https://pics.example/another-post.jpg" },
      ],
    );

    assert.strictEqual(
      html,
      '<p>Worms &amp; soil &lt;3 <a href="https://soil.example/?a=1&amp;b=2">https://soil.example/?a=1&amp;b=2</a></p>' +
        "<p>Dig </p>" +
        '<p><img src="https://pics.example/1.jpg" alt="A &quot;worm&quot;"></p>' +
        '<p><img src="https://pics.example/2.jpg" alt=""></p>',
    );
    assert.strictEqual(published, "2026-05-01");
    assert.strictEqual(title, "Worms & soil <3");
  });

  it("is a long post whole, and an article with its title", () => {
    assert.match(
      waitingPost(post({ note_post: { text: "All of it" } }), []).html,
      /^<p>All of it<\/p>$/u,
    );

    assert.deepStrictEqual(
      waitingPost(post({ article: { plain_text: "One\nTwo", title: "On soil" } }), []),
      { html: "<p>Short</p><p>One</p><p>Two</p>", published: undefined, title: "On soil" },
    );
  });
});
