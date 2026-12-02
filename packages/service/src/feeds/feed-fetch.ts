import type { FeedKind, FeedRefusal } from "@repo/contract/library/feeds";

import { decodeText } from "../fill/decode-text.ts";
import { failureOf } from "../fill/fill-sentences.ts";
import type { PageFetch } from "../fill/page-fetch.ts";
import { readFeed } from "./feed-read.ts";
import type { ReadFeed } from "./feed-read.ts";
import { advertisedFeeds, kindOfSource, knownSource } from "./feed-source.ts";

const ACCEPT =
  "application/rss+xml, application/atom+xml, application/feed+json, application/xml;q=0.9, text/xml;q=0.9, text/html;q=0.8, */*;q=0.5";

const FEED_BYTES = 5 * 1024 * 1024;

const ADVERTISED_TRIES = 3;

type Fetched =
  | { readonly kind: "unreachable"; readonly sentence: string }
  | {
      readonly kind: "fetched";
      readonly text: string;
      readonly url: string;
      readonly feed: ReadFeed | null;
    };

export const fetchFeed = async (fetch: PageFetch, source: string) => {
  const fetched = await fetch({
    accept: ACCEPT,
    maxBytes: FEED_BYTES,
    overflow: "refuse",
    url: source,
  });

  if (!fetched.ok) {
    return { kind: "unreachable", sentence: failureOf(fetched.failure).sentence } satisfies Fetched;
  }

  const { page } = fetched;
  const text = decodeText(page.bytes, page.charset);

  return { feed: readFeed(text, page.url), kind: "fetched", text, url: page.url } satisfies Fetched;
};

export interface ResolvedFeed {
  readonly address: string;
  readonly feed: ReadFeed;
  readonly kind: FeedKind;
  readonly source: string;
}

type Resolution =
  | { readonly ok: true; readonly resolved: ResolvedFeed }
  | { readonly ok: false; readonly reason: FeedRefusal };

const resolvedAt = (address: string, source: string, feed: ReadFeed) =>
  ({
    ok: true,
    resolved: { address: feed.home ?? address, feed, kind: kindOfSource(source), source },
  }) satisfies Resolution;

export const resolveFeed = async (fetch: PageFetch, address: string) => {
  const first = knownSource(address) ?? address;
  const fetched = await fetchFeed(fetch, first);

  if (fetched.kind === "unreachable") {
    return { ok: false, reason: "unreachable" } satisfies Resolution;
  }

  if (fetched.feed !== null) {
    return resolvedAt(address, first, fetched.feed);
  }

  for (const advertised of advertisedFeeds(fetched.text, fetched.url).slice(0, ADVERTISED_TRIES)) {
    const source = knownSource(advertised) ?? advertised;
    const next = await fetchFeed(fetch, source);

    if (next.kind === "fetched" && next.feed !== null) {
      return resolvedAt(address, source, next.feed);
    }
  }

  return { ok: false, reason: "not-a-feed" } satisfies Resolution;
};

export const NOT_A_FEED_NOW = "This address no longer answers with a feed.";
