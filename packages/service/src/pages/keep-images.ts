import { setTimeout as wait } from "node:timers/promises";

import { keptImage } from "./kept-image.ts";
import type { KeptImage } from "./kept-image.ts";
import type { PageFetch } from "./page-fetch.ts";

const MiB = 1024 * 1024;
const IMAGES_MAX = 80;
const IMAGE_BYTES_MAX = 15 * MiB;

/** What one page may add to the vault, whose plan can be as small as a gigabyte. */
const PAGE_BYTES_MAX = 6 * MiB;

const AT_ONCE = 6;

/** A save also waits for the vault to wake, and an assistant gives a call about a minute. */
const DEADLINE_MS = 25_000;

/** A site that says "too many requests" to a page's worth of images soon takes the rest. */
const RETRY_AFTER_MS = [1000, 4000];

const ACCEPT = "image/avif,image/webp,image/png,image/jpeg,image/gif,image/svg+xml;q=0.8,*/*;q=0.5";

const fetchedImage = async (fetch: PageFetch, url: string, retryAfterMs: readonly number[]) => {
  const ask = { accept: ACCEPT, maxBytes: IMAGE_BYTES_MAX, overflow: "refuse", url } as const;
  let fetched = await fetch(ask);

  for (const pause of retryAfterMs) {
    if (fetched.ok || fetched.failure.kind !== "status" || !fetched.failure.transient) {
      break;
    }

    await wait(pause);
    fetched = await fetch(ask);
  }

  return fetched.ok ? fetched.page.bytes : null;
};

/**
 * A page's images, fetched and shrunk, by their address on the web. One that can't be had is left
 * out, and the note goes on reading it from there.
 */
export const keepImages = async (
  fetch: PageFetch,
  urls: readonly string[],
  { deadlineMs = DEADLINE_MS, retryAfterMs = RETRY_AFTER_MS } = {},
) => {
  const deadline = performance.now() + deadlineMs;
  const waiting = urls.slice(0, IMAGES_MAX);
  const kept = new Map<string, KeptImage>();
  const names = new Set<string>();
  let room = PAGE_BYTES_MAX;

  const work = async () => {
    for (let url = waiting.shift(); url !== undefined; url = waiting.shift()) {
      if (performance.now() >= deadline) {
        return;
      }

      const bytes = await fetchedImage(fetch, url, retryAfterMs);
      const image = bytes === null ? null : await keptImage(bytes);

      if (image === null) {
        continue;
      }

      const more = names.has(image.name) ? 0 : image.bytes.length;

      if (more <= room) {
        room -= more;
        names.add(image.name);
        kept.set(url, image);
      }
    }
  };

  await Promise.all(Array.from({ length: AT_ONCE }, work));

  return kept;
};
