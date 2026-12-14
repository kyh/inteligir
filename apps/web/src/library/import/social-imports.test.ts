import { BlobWriter, TextReader, ZipWriter } from "@zip.js/zip.js/lib/zip-core-native.js";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { ImportCell, ImportedItem } from "./import-landing.ts";
import type { ImportNews } from "./import-news.ts";
import { readImport } from "./import-reading.ts";
import type { ImportSource } from "./import-sources.ts";
import { parseInstagramSaved } from "./instagram-saved.ts";
import { parseMymindCards } from "./mymind-cards.ts";
import { parseRedditSaved, redditTitle } from "./reddit-saved.ts";
import { parseXLikes } from "./x-likes.ts";
import { parseYoutubePlaylists, playlistName } from "./youtube-playlists.ts";

type NewItem = Extract<ImportedItem, { kind: "new" }>;

const LIKES = `window.YTD.like.part0 = [
  { "like" : { "tweetId" : "1600000000000000000", "fullText" : "A post   worth\\nkeeping", "expandedUrl" : "https://twitter.com/i/web/status/1600000000000000000" } },
  { "like" : { "tweetId" : "1500000000000000000" } }
]`;

const SAVED_POSTS = JSON.stringify({
  saved_saved_media: [
    {
      string_map_data: {
        "Saved on": { href: "https://www.instagram.com/p/AAA/", timestamp: 1_700_000_000 },
      },
      title: "someone",
    },
    {
      string_map_data: {
        "Saved on": { href: "https://www.instagram.com/reel/BBB/", timestamp: 1_700_000_100 },
      },
      title: "other",
    },
  ],
});

const SAVED_COLLECTIONS = JSON.stringify({
  saved_saved_collections: [
    {
      string_map_data: { "Creation Time": { timestamp: 1_690_000_000 }, Name: { value: "Food" } },
      title: "Collection",
    },
    {
      string_map_data: {
        "Added Time": { timestamp: 1_690_000_100 },
        Name: { href: "https://www.instagram.com/p/AAA/", value: "someone" },
      },
      title: "someone",
    },
  ],
});

const REDDIT_POSTS = `id,permalink
abc,https://www.reddit.com/r/typography/comments/abc/the_best_free_fonts/
`;

const REDDIT_COMMENTS = `id,permalink
xyz,https://www.reddit.com/r/typography/comments/abc/the_best_free_fonts/xyz/
`;

const WATCH_LATER = `Video ID,Playlist Video Creation Timestamp
dQw4w9WgXcQ,2024-05-01T10:00:00+00:00
aaaaaaaaaaa,2024-05-02T10:00:00+00:00
`;

const OLD_LIKED = `Playlist ID,Channel ID,Time Created,Time Updated,Title,Description,Visibility
LLxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx,UCxxxxxxxxxxxxxxxxxxxxxx,2020-01-01 00:00:00 UTC,,Liked videos,,Private

Video ID,Time Added
bbbbbbbbbbb,2021-01-01 00:00:00 UTC
`;

const CARDS = `id,type,title,url,content,note,tags,created
link-1,WebPage,"An article, with a comma",https://example.com/article,An excerpt,"Line one
Line two","research, #reference",2024-03-01T12:00:00.000Z
note-1,Note,A note,,Note body,,personal,2024-03-02T12:00:00.000Z
image-1,Image,missing.png,,,,,2024-03-03T12:00:00.000Z
`;

const rowsOf = (parsed: { ok: true; rows: unknown[] } | { ok: false; reason: string }) => {
  if (!parsed.ok) {
    throw new Error(parsed.reason);
  }

  return parsed.rows;
};

it("recognizes an empty export from each social site", () => {
  const empty = { ok: false, reason: "empty" };
  assert.deepStrictEqual(parseXLikes([{ path: "like.js", text: "[]" }]), empty);
  assert.deepStrictEqual(
    parseInstagramSaved([{ path: "saved_posts.json", text: '{"saved_saved_media":[]}' }]),
    empty,
  );
  assert.deepStrictEqual(
    parseRedditSaved([{ path: "saved_posts.csv", text: "id,permalink" }]),
    empty,
  );
  assert.deepStrictEqual(
    parseYoutubePlaylists([{ path: "playlists/Watch.csv", text: "Video ID,Time Added" }]),
    empty,
  );
});

describe("X likes", () => {
  it("reads like.js into links to each post, titled by its words and dated by its id", () => {
    const rows = rowsOf(parseXLikes([{ path: "data/like.js", text: LIKES }]));

    assert.equal(rows.length, 2);
    assert.partialDeepStrictEqual(rows, [
      {
        created: "2022-12-06T05:31:41.219Z",
        excerpt: "A post   worth\nkeeping",
        folder: ["X likes"],
        title: "A post worth keeping",
        url: "https://x.com/i/web/status/1600000000000000000",
      },
      { title: "", url: "https://x.com/i/web/status/1500000000000000000" },
    ]);
  });

  it("refuses a file that holds no likes", () => {
    assert.deepEqual(parseXLikes([{ path: "x.js", text: "nothing" }]), {
      ok: false,
      reason: "not-likes",
    });
    assert.deepEqual(parseXLikes([]), { ok: false, reason: "not-likes" });
  });
});

describe("Instagram saved", () => {
  it("files saved posts under Instagram, those in a collection under its name first", () => {
    const rows = rowsOf(
      parseInstagramSaved([
        { path: "your_instagram_activity/saved/saved_posts.json", text: SAVED_POSTS },
        { path: "your_instagram_activity/saved/saved_collections.json", text: SAVED_COLLECTIONS },
      ]),
    );

    assert.equal(rows.length, 3);
    assert.partialDeepStrictEqual(rows, [
      {
        folder: ["Instagram", "Food"],
        title: "someone on Instagram",
        url: "https://www.instagram.com/p/AAA/",
      },
      {
        created: "2023-11-14T22:13:20.000Z",
        folder: ["Instagram"],
        url: "https://www.instagram.com/p/AAA/",
      },
      {
        folder: ["Instagram"],
        title: "other on Instagram",
        url: "https://www.instagram.com/reel/BBB/",
      },
    ]);
  });

  it("asks for JSON when the download is HTML", () => {
    assert.deepEqual(parseInstagramSaved([{ path: "saved/saved_posts.html", text: "<html>" }]), {
      ok: false,
      reason: "html-export",
    });
  });
});

describe("Reddit saved", () => {
  it("reads saved posts and comments, titled from the address", () => {
    const rows = rowsOf(
      parseRedditSaved([
        { path: "saved_posts.csv", text: REDDIT_POSTS },
        { path: "saved_comments.csv", text: REDDIT_COMMENTS },
      ]),
    );

    assert.equal(rows.length, 2);
    assert.partialDeepStrictEqual(rows, [
      { folder: ["Reddit"], title: "the best free fonts · r/typography" },
      { title: "A comment in r/typography" },
    ]);
  });

  it("names a post with no slug by its subreddit", () => {
    assert.equal(redditTitle("https://www.reddit.com/r/books/comments/q1/"), "A post in r/books");
  });
});

describe("YouTube playlists", () => {
  it("reads each playlist as a folder, in the current and the older layout", () => {
    const rows = rowsOf(
      parseYoutubePlaylists([
        {
          path: "Takeout/YouTube and YouTube Music/playlists/Watch later-videos.csv",
          text: WATCH_LATER,
        },
        { path: "Takeout/YouTube and YouTube Music/playlists/Liked videos.csv", text: OLD_LIKED },
      ]),
    );

    assert.equal(rows.length, 3);
    assert.partialDeepStrictEqual(rows, [
      {
        created: "2024-05-01T10:00:00+00:00",
        folder: ["YouTube", "Watch later"],
        url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      },
      { url: "https://www.youtube.com/watch?v=aaaaaaaaaaa" },
      { folder: ["YouTube", "Liked videos"], url: "https://www.youtube.com/watch?v=bbbbbbbbbbb" },
    ]);
    assert.equal(playlistName("playlists/Road trip-videos.csv"), "Road trip");
  });
});

describe("mymind cards", () => {
  it("reads link cards as saved pages and note cards as notes, skipping bare files", () => {
    const parsed = parseMymindCards([{ path: "cards.csv", text: CARDS }]);

    assert.ok(parsed.ok);
    assert.equal(parsed.rows.length, 1);
    assert.equal(parsed.notes?.length, 1);
    assert.partialDeepStrictEqual(parsed, {
      notes: [
        {
          body: "Note body",
          created: "2024-03-02T12:00:00.000Z",
          key: "mymind:note-1",
          tags: ["personal"],
          title: "A note",
        },
      ],
      ok: true,
      rows: [
        {
          created: "2024-03-01T12:00:00.000Z",
          excerpt: "An excerpt",
          note: "Line one\nLine two",
          tags: ["research", "reference"],
          title: "An article, with a comma",
          url: "https://example.com/article",
        },
      ],
      skipped: 1,
    });
  });

  it("refuses a CSV with no mymind columns", () => {
    assert.deepEqual(parseMymindCards([{ path: "cards.csv", text: "a,b\n1,2\n" }]), {
      ok: false,
      reason: "not-cards",
    });
  });
});

const zipOf = async (entries: Readonly<Record<string, string>>) => {
  const writer = new ZipWriter(new BlobWriter("application/zip"));

  for (const [path, text] of Object.entries(entries)) {
    await writer.add(path, new TextReader(text));
  }

  return await writer.close();
};

const landingCell = () => {
  const items = new Map<string, NewItem>();
  const urls = new Set<string>();

  const cell: ImportCell = {
    keep: async () => await Promise.resolve(null),
    land: async (batch) => {
      const counts = { added: 0, alreadySaved: 0, unreadable: 0 };

      for (const item of batch) {
        const url = item.kind === "new" ? item.fields.url : null;

        if (item.kind === "restore" || items.has(item.id) || (url !== null && urls.has(url))) {
          counts.alreadySaved += 1;
        } else {
          items.set(item.id, item);
          counts.added += 1;

          if (url !== null) {
            urls.add(url);
          }
        }
      }

      return await Promise.resolve(counts);
    },
    named: async () => await Promise.resolve({ named: [], originals: [] }),
    settle: async (notes) =>
      await Promise.resolve(notes.map(({ id }) => ({ id, standing: "new" as const }))),
  };

  return { cell, items };
};

const imported = async (cell: ImportCell, file: Blob, source: ImportSource) => {
  const news: ImportNews[] = [];
  await readImport({ file, source }, cell, (heard) => {
    news.push(heard);
  });

  return news.at(-1);
};

describe("an export read on the device", () => {
  it("lands a mymind zip's links and notes, and lands nothing twice when read again", async () => {
    const { cell, items } = landingCell();
    const zip = await zipOf({ "mymind/cards.csv": CARDS, "mymind/missing.png": "x" });

    assert.deepEqual(await imported(cell, zip, "mymind"), {
      counts: { added: 2, alreadySaved: 0, unreadable: 0 },
      kind: "done",
    });
    const kinds = [...items.values()].map((item) => [item.fields.kind, item.fields.title]);
    assert.deepEqual(kinds, [
      ["link", "An article, with a comma"],
      ["note", "A note"],
    ]);

    assert.deepEqual(await imported(cell, zip, "mymind"), {
      counts: { added: 0, alreadySaved: 2, unreadable: 0 },
      kind: "done",
    });
  });

  it("lands a Takeout zip's playlists under folders", async () => {
    const { cell, items } = landingCell();

    const zip = await zipOf({
      "Takeout/YouTube and YouTube Music/playlists/Watch later-videos.csv": WATCH_LATER,
      "Takeout/YouTube and YouTube Music/playlists/playlists.csv": "Playlist ID\nPLx\n",
    });

    assert.partialDeepStrictEqual(await imported(cell, zip, "youtube"), {
      counts: { added: 2 },
      kind: "done",
    });
    assert.deepEqual(
      [...items.values()].map(({ folder }) => folder),
      ["YouTube/Watch later", "YouTube/Watch later"],
    );
  });

  it("says how to get the right file when the zip holds none", async () => {
    const { cell } = landingCell();
    const ended = await imported(cell, await zipOf({ "other.txt": "hi" }), "x-likes");

    assert.ok(ended?.kind === "failed");
    assert.match(ended.message, /Download an archive/u);
  });
});
