import { cleanUrl } from "@repo/contract/items/item-url";
import { ITEM_FIELD_CAPS } from "@repo/contract/items/item-field-caps";
import { parseFeed } from "feedsmith";

export interface FeedPost {
  readonly key: string;
  readonly url: string;
  readonly title: string;
  readonly summary: string | null;
  readonly cover: string | null;
  readonly publishedMs: number | null;
}

export interface ReadFeed {
  readonly title: string;
  readonly home: string | null;
  readonly posts: readonly FeedPost[];
}

interface RawPost {
  readonly key: string | undefined;
  readonly link: string | undefined;
  readonly title: string | undefined;
  readonly html: string | undefined;
  readonly cover: string | undefined;
  readonly published: string | undefined;
}

interface RawFeed {
  readonly title: string | undefined;
  readonly home: string | undefined;
  readonly posts: readonly RawPost[];
}

interface Thumbed {
  readonly media?: {
    readonly thumbnails?: readonly { readonly url?: string }[];
    readonly contents?: readonly {
      readonly url?: string;
      readonly medium?: string;
      readonly type?: string;
    }[];
    readonly groups?: readonly {
      readonly thumbnails?: readonly { readonly url?: string }[];
      readonly description?: { readonly value?: string };
    }[];
  };
}

const SUMMARY_MAX = 1000;
const IMAGE_SRC = /<img\b[^>]*?\bsrc\s*=\s*["'](?<src>[^"']+)["']/iu;
const ENTITY = /&(?<name>#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/giu;

const NAMED = new Map([
  ["amp", "&"],
  ["apos", "'"],
  ["gt", ">"],
  ["lt", "<"],
  ["nbsp", " "],
  ["quot", '"'],
]);

const CODE_POINT_MAX = 0x10_ff_ff;

const decoded = (text: string) =>
  text.replaceAll(ENTITY, (whole, name: string) => {
    if (!name.startsWith("#")) {
      return NAMED.get(name.toLowerCase()) ?? whole;
    }

    const point =
      name[1]?.toLowerCase() === "x" ? Number.parseInt(name.slice(2), 16) : Number(name.slice(1));

    return Number.isInteger(point) && point > 0 && point <= CODE_POINT_MAX
      ? String.fromCodePoint(point)
      : whole;
  });

export const plainText = (html: string) =>
  decoded(html.replaceAll(/<[^>]*>/gu, " "))
    .replaceAll(/\s+/gu, " ")
    .trim();

const absolute = (raw: string | undefined, base: string) => {
  if (raw === undefined || raw.trim() === "") {
    return null;
  }

  try {
    const url = cleanUrl(new URL(decoded(raw.trim()), base).href);

    return url !== null && url.length <= ITEM_FIELD_CAPS.url ? url : null;
  } catch {
    return null;
  }
};

const mediaCover = ({ media }: Thumbed) =>
  media?.thumbnails?.find((thumb) => thumb.url !== undefined)?.url ??
  media?.groups?.flatMap((group) => group.thumbnails ?? []).find((thumb) => thumb.url !== undefined)
    ?.url ??
  media?.contents?.find(
    (content) => content.medium === "image" || content.type?.startsWith("image/") === true,
  )?.url;

const htmlCover = (html: string | undefined) =>
  html === undefined ? undefined : IMAGE_SRC.exec(html)?.groups?.src;

const atomLink = (links: readonly { readonly href?: string; readonly rel?: string }[] = []) =>
  (links.find((link) => link.rel === undefined || link.rel === "alternate") ?? links[0])?.href;

const rawOf = (text: string) => {
  const parsed = parseFeed(text);

  switch (parsed.format) {
    case "rss": {
      const { feed } = parsed;

      return {
        home: feed.link,
        posts: (feed.items ?? []).map((item) => ({
          cover:
            mediaCover(item) ??
            item.enclosures?.find((enclosure) => enclosure.type?.startsWith("image/") === true)
              ?.url ??
            htmlCover(item.content?.encoded ?? item.description),
          html: item.description ?? item.content?.encoded,
          key: item.guid?.value ?? item.link,
          link: item.source?.url ?? item.link,
          published: item.pubDate ?? item.dc?.dates?.[0],
          title: item.title,
        })),
        title: feed.title,
      } satisfies RawFeed;
    }

    case "atom": {
      const { feed } = parsed;

      return {
        home: atomLink(feed.links),
        posts: (feed.entries ?? []).map((entry) => ({
          cover: mediaCover(entry) ?? htmlCover(entry.content?.value ?? entry.summary?.value),
          html:
            entry.summary?.value ??
            entry.media?.groups?.find((group) => group.description?.value !== undefined)
              ?.description?.value ??
            entry.content?.value,
          key: entry.id,
          link: atomLink(entry.links),
          published: entry.published ?? entry.updated,
          title: entry.title?.value,
        })),
        title: feed.title?.value,
      } satisfies RawFeed;
    }

    case "rdf": {
      const { feed } = parsed;

      return {
        home: feed.link,
        posts: (feed.items ?? []).map((item) => ({
          cover: mediaCover(item) ?? htmlCover(item.content?.encoded ?? item.description),
          html: item.description,
          key: item.rdf?.about ?? item.link,
          link: item.link,
          published: item.dc?.dates?.[0],
          title: item.title,
        })),
        title: feed.title,
      } satisfies RawFeed;
    }

    case "json": {
      const { feed } = parsed;

      return {
        home: feed.home_page_url,
        posts: (feed.items ?? []).map((item) => ({
          cover: item.image ?? item.banner_image ?? htmlCover(item.content_html),
          html: item.summary ?? item.content_text ?? item.content_html,
          key: item.id,
          link: item.url ?? item.external_url,
          published: item.date_published ?? item.date_modified,
          title: item.title,
        })),
        title: feed.title,
      } satisfies RawFeed;
    }

    default: {
      throw new Error(`unexpected ${String(parsed satisfies never)}`);
    }
  }
};

const rawFeed = (text: string) => {
  try {
    return rawOf(text);
  } catch {
    return null;
  }
};

const timeOf = (raw: string | undefined) => {
  const ms = raw === undefined ? Number.NaN : Date.parse(raw);

  return Number.isFinite(ms) && ms >= 0 ? ms : null;
};

const oneLine = (text: string, max: number) => {
  const line = plainText(text).slice(0, max).trim();

  return line === "" ? null : line;
};

const postOf = (raw: RawPost, base: string) => {
  const url = absolute(raw.link, base);

  if (url === null) {
    return [];
  }

  const key = raw.key?.trim() ?? "";

  return [
    {
      cover: absolute(raw.cover, base),
      key: (key === "" ? url : key).slice(0, ITEM_FIELD_CAPS.url),
      publishedMs: timeOf(raw.published),
      summary: raw.html === undefined ? null : oneLine(raw.html, SUMMARY_MAX),
      title: oneLine(raw.title ?? "", ITEM_FIELD_CAPS.line) ?? "",
      url,
    } satisfies FeedPost,
  ];
};

const newestFirst = (posts: readonly FeedPost[]) =>
  posts
    .map((post, at) => ({ at, post }))
    .toSorted(
      (a, b) =>
        (b.post.publishedMs ?? Number.NEGATIVE_INFINITY) -
          (a.post.publishedMs ?? Number.NEGATIVE_INFINITY) || a.at - b.at,
    )
    .map(({ post }) => post);

export const readFeed = (text: string, source: string) => {
  const raw = rawFeed(text);

  if (raw === null) {
    return null;
  }

  return {
    home: absolute(raw.home, source),
    posts: newestFirst(raw.posts.flatMap((post) => postOf(post, source))),
    title: oneLine(raw.title ?? "", ITEM_FIELD_CAPS.line) ?? new URL(source).hostname,
  } satisfies ReadFeed;
};
