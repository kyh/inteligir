import type { FeedKind } from "@repo/contract/library/feeds";

const YOUTUBE_HOSTS: ReadonlySet<string> = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
]);

const ARENA_HOSTS: ReadonlySet<string> = new Set(["are.na", "www.are.na"]);

const ARENA_NOT_CHANNELS: ReadonlySet<string> = new Set([
  "about",
  "block",
  "blog",
  "editorial",
  "explore",
  "feed",
  "pricing",
  "search",
  "settings",
]);

const YOUTUBE_FEED = "https://www.youtube.com/feeds/videos.xml";

const CHANNEL_ID = /^UC[\w-]{22}$/u;

const ALTERNATE =
  /<link\b(?=[^>]*\brel\s*=\s*["']?alternate\b)(?=[^>]*\btype\s*=\s*["']?application\/(?:rss\+xml|atom\+xml|feed\+json|json)\b)[^>]*\bhref\s*=\s*["']?(?<href>[^"'\s>]+)/giu;

const youtubeFeed = (url: URL) => {
  const list = url.searchParams.get("list");

  if (url.pathname === "/playlist" && list !== null && /^[\w-]+$/u.test(list)) {
    return `${YOUTUBE_FEED}?playlist_id=${list}`;
  }

  const [first, second] = url.pathname.split("/").filter((part) => part !== "");

  if (first === "channel" && second !== undefined && CHANNEL_ID.test(second)) {
    return `${YOUTUBE_FEED}?channel_id=${second}`;
  }

  if (url.pathname === "/feeds/videos.xml") {
    return url.href;
  }

  return null;
};

const arenaFeed = (url: URL) => {
  const parts = url.pathname.split("/").filter((part) => part !== "");
  const [user, channel, ...rest] = parts;

  if (user === undefined || channel === undefined || ARENA_NOT_CHANNELS.has(user)) {
    return null;
  }

  if (rest.length === 0 || (rest[0] === "feed" && rest[1] === "rss")) {
    return `https://www.are.na/${user}/${channel}/feed/rss`;
  }

  return null;
};

export const kindOfSource = (source: string) => {
  const { hostname } = new URL(source);

  if (YOUTUBE_HOSTS.has(hostname)) {
    return "youtube" satisfies FeedKind;
  }

  return (ARENA_HOSTS.has(hostname) ? "arena" : "rss") satisfies FeedKind;
};

export const knownSource = (address: string) => {
  const url = new URL(address);

  if (YOUTUBE_HOSTS.has(url.hostname)) {
    return youtubeFeed(url);
  }

  return ARENA_HOSTS.has(url.hostname) ? arenaFeed(url) : null;
};

export const advertisedFeeds = (html: string, base: string) => {
  const found: string[] = [];

  for (const { groups } of html.matchAll(ALTERNATE)) {
    try {
      const { href } = new URL((groups?.href ?? "").replaceAll("&amp;", "&"), base);

      if (!found.includes(href)) {
        found.push(href);
      }
    } catch {
      continue;
    }
  }

  return found;
};
