import { FILL_LIMITS } from "@repo/contract/files/link-fill";
import { BLOB_MAX_BYTES } from "@repo/contract/workspace/workspace-blobs";
import { browser } from "wxt/browser";
import type { PublicPath } from "wxt/browser";

import { capturedPageSchema } from "#/capture/captured-page.ts";
import { fullPageSchema } from "#/capture/full-page-schema.ts";

const CAPTURE_SCRIPT = "/capture.js" satisfies PublicPath;
const FULL_PAGE_SCRIPT = "/full-page.js" satisfies PublicPath;

const COVER_DEADLINE_MS = 10_000;
export const COVER_TRIES = 8;
export const CAPTURE_DEADLINE_MS = 10_000;
export const COPY_DEADLINE_MS = 30_000;

export const captureTab = async (tabId: number) => {
  try {
    const [frame] = await browser.scripting.executeScript({
      files: [CAPTURE_SCRIPT],
      target: { tabId },
    });

    const parsed = capturedPageSchema.safeParse(frame?.result);

    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
};

export const copyTab = async (tabId: number) => {
  try {
    const [frame] = await browser.scripting.executeScript({
      files: [FULL_PAGE_SCRIPT],
      target: { tabId },
    });

    const parsed = fullPageSchema.safeParse(frame?.result);

    return parsed.success ? parsed.data.html : null;
  } catch {
    return null;
  }
};

const fetchCapped = async (url: string, cap: number, credentials: RequestCredentials) => {
  try {
    const response = await fetch(url, {
      credentials,
      signal: AbortSignal.timeout(COVER_DEADLINE_MS),
    });

    if (!response.ok || response.body === null) {
      return null;
    }

    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let length = 0;

    for (let read = await reader.read(); !read.done; read = await reader.read()) {
      length += read.value.length;

      if (length > cap) {
        await reader.cancel();

        return null;
      }

      chunks.push(read.value);
    }

    const bytes = new Uint8Array(length);
    let offset = 0;

    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.length;
    }

    return bytes;
  } catch {
    return null;
  }
};

export const fetchCover = async (url: string) =>
  await fetchCapped(url, FILL_LIMITS.coverBytes, "omit");

const sameOrigin = (url: string, pageUrl: string) => {
  const origin = URL.parse(url)?.origin;

  return origin !== undefined && origin === URL.parse(pageUrl)?.origin;
};

export const fetchPicture = async (url: string, pageUrl: string) =>
  await fetchCapped(url, BLOB_MAX_BYTES, sameOrigin(url, pageUrl) ? "include" : "omit");
