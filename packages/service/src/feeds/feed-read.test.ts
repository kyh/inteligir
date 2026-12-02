import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { readFeed } from "./feed-read.ts";
import { advertisedFeeds, kindOfSource, knownSource } from "./feed-source.ts";

const RSS = `<?xml version="1.0"?>
<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/"><channel>
  <title>Field Notes</title><link>https://notes.example/</link>
  <item><title>Older</title><link>/posts/older</link><guid>older-guid</guid>
    <pubDate>Mon, 30 Nov 2026 10:00:00 GMT</pubDate><description>An &lt;b&gt;older&lt;/b&gt; post &amp;amp; more</description></item>
  <item><title>Newer</title><link>https://notes.example/posts/newer</link>
    <pubDate>Tue, 01 Dec 2026 10:00:00 GMT</pubDate>
    <media:thumbnail url="https://cdn.notes.example/newer.jpg"/></item>
  <item><title>No address</title></item>
</channel></rss>`;

const YOUTUBE = `<?xml version="1.0"?>
<feed xmlns="http://www.w3.org/2005/Atom" xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns:media="http://search.yahoo.com/mrss/">
  <title>A Channel</title><link rel="alternate" href="https://www.youtube.com/channel/UCaaaaaaaaaaaaaaaaaaaaaa"/>
  <entry><id>yt:video:abc</id><yt:videoId>abc</yt:videoId><title>A video</title>
    <link rel="alternate" href="https://www.youtube.com/watch?v=abc"/>
    <published>2026-12-01T10:00:00+00:00</published><updated>2026-12-01T10:00:00+00:00</updated>
    <media:group><media:thumbnail url="https://i.ytimg.com/vi/abc/hqdefault.jpg" width="480" height="360"/>
      <media:description>What the video is about</media:description></media:group></entry>
</feed>`;

const ARENA = `<?xml version="1.0"?><rss version="2.0"><channel><title><![CDATA[Palms]]></title>
  <link>https://www.are.na/someone/palms</link>
  <item><title><![CDATA[On palms]]></title>
    <description><![CDATA[<p>Seussical.</p><a href="https://www.are.na/block/1"><img src="https://images.are.na/1.png" /></a>]]></description>
    <link>https://www.are.na/block/1</link><guid isPermaLink="true">https://www.are.na/block/1</guid>
    <pubDate>Fri, 21 Aug 2026 21:41:31 GMT</pubDate><source url="https://essays.example/palms">Essays</source></item>
</channel></rss>`;

const JSON_FEED = JSON.stringify({
  home_page_url: "https://json.example/",
  items: [
    {
      id: "1",
      image: "https://json.example/1.png",
      summary: "First",
      title: "One",
      url: "https://json.example/1",
    },
  ],
  title: "Json",
  version: "https://jsonfeed.org/version/1.1",
});

describe("reading a feed", () => {
  it("reads RSS newest first, resolving relative links and dropping posts with no address", () => {
    const feed = readFeed(RSS, "https://notes.example/feed.xml");
    assert.strictEqual(feed?.title, "Field Notes");
    assert.strictEqual(feed?.home, "https://notes.example/");
    assert.deepStrictEqual(feed?.posts, [
      {
        cover: "https://cdn.notes.example/newer.jpg",
        key: "https://notes.example/posts/newer",
        publishedMs: Date.parse("2026-12-01T10:00:00Z"),
        summary: null,
        title: "Newer",
        url: "https://notes.example/posts/newer",
      },
      {
        cover: null,
        key: "older-guid",
        publishedMs: Date.parse("2026-11-30T10:00:00Z"),
        summary: "An older post & more",
        title: "Older",
        url: "https://notes.example/posts/older",
      },
    ]);
  });

  it("reads a YouTube channel's Atom feed with its thumbnail and description", () => {
    const feed = readFeed(
      YOUTUBE,
      "https://www.youtube.com/feeds/videos.xml?channel_id=UCaaaaaaaaaaaaaaaaaaaaaa",
    );

    assert.deepStrictEqual(feed?.posts, [
      {
        cover: "https://i.ytimg.com/vi/abc/hqdefault.jpg",
        key: "yt:video:abc",
        publishedMs: Date.parse("2026-12-01T10:00:00Z"),
        summary: "What the video is about",
        title: "A video",
        url: "https://www.youtube.com/watch?v=abc",
      },
    ]);
  });

  it("saves an Are.na block's source page, its picture as the cover", () => {
    const [post] = readFeed(ARENA, "https://www.are.na/someone/palms/feed/rss")?.posts ?? [];
    assert.partialDeepStrictEqual(post, {
      cover: "https://images.are.na/1.png",
      key: "https://www.are.na/block/1",
      summary: "Seussical.",
      url: "https://essays.example/palms",
    });
  });

  it("reads a JSON Feed", () => {
    assert.partialDeepStrictEqual(readFeed(JSON_FEED, "https://json.example/feed.json"), {
      home: "https://json.example/",
      posts: [
        {
          cover: "https://json.example/1.png",
          key: "1",
          summary: "First",
          url: "https://json.example/1",
        },
      ],
      title: "Json",
    });
  });

  it("answers null for a page that isn't a feed", () => {
    assert.strictEqual(readFeed("<html><body>hi</body></html>", "https://a.example/"), null);
    assert.strictEqual(readFeed("not even markup", "https://a.example/"), null);
  });
});

describe("a feed's source", () => {
  it("turns YouTube channels and playlists and Are.na channels into their feeds", () => {
    assert.strictEqual(
      knownSource("https://www.youtube.com/channel/UCaaaaaaaaaaaaaaaaaaaaaa"),
      "https://www.youtube.com/feeds/videos.xml?channel_id=UCaaaaaaaaaaaaaaaaaaaaaa",
    );
    assert.strictEqual(
      knownSource("https://www.youtube.com/playlist?list=PL123_abc"),
      "https://www.youtube.com/feeds/videos.xml?playlist_id=PL123_abc",
    );
    assert.strictEqual(knownSource("https://www.youtube.com/@someone"), null);
    assert.strictEqual(
      knownSource("https://are.na/someone/palms"),
      "https://www.are.na/someone/palms/feed/rss",
    );
    assert.strictEqual(knownSource("https://www.are.na/block/12"), null);
    assert.strictEqual(knownSource("https://notes.example/"), null);
  });

  it("names a source's kind by its host", () => {
    assert.strictEqual(
      kindOfSource("https://www.youtube.com/feeds/videos.xml?channel_id=x"),
      "youtube",
    );
    assert.strictEqual(kindOfSource("https://www.are.na/a/b/feed/rss"), "arena");
    assert.strictEqual(kindOfSource("https://notes.example/feed.xml"), "rss");
  });

  it("finds the feeds a page advertises, resolved against the page", () => {
    const html = `<head>
      <link rel="stylesheet" href="/a.css">
      <link rel="alternate" type="application/rss+xml" title="RSS" href="/feed.xml">
      <link href="https://www.youtube.com/feeds/videos.xml?channel_id=UCx&amp;x=1" type="application/atom+xml" rel="alternate">
      <link rel="alternate" type="application/rss+xml" href="/feed.xml">
    </head>`;

    assert.deepStrictEqual(advertisedFeeds(html, "https://notes.example/about"), [
      "https://notes.example/feed.xml",
      "https://www.youtube.com/feeds/videos.xml?channel_id=UCx&x=1",
    ]);
  });
});
