import { fetch as undiciFetch } from "undici";
import type { Dispatcher } from "undici";

import { isAddressLiteral, isPrivateName } from "./private-name.ts";
import { PrivateAddressError, publicDispatcher } from "./public-dispatcher.ts";

/**
 * Why there is no page. `refused`: its address is off the public web, so it wasn't asked. `busy`: the
 * site may answer soon. `unavailable`: anything else.
 */
type FetchFailure = "refused" | "busy" | "unavailable";

const BUSY_STATUSES: ReadonlySet<number> = new Set([429, 503]);

export interface PageRequest {
  readonly url: string;
  readonly accept: string;
  readonly maxBytes: number;
  /** What becomes of a longer body: a page's start is still worth reading, an image's isn't. */
  readonly overflow: "truncate" | "refuse";
}

interface FetchedPage {
  readonly url: string;
  readonly mediaType: string | null;
  readonly charset: string | null;
  readonly bytes: Uint8Array;
}

type PageFetchResult =
  | { readonly ok: true; readonly page: FetchedPage }
  | { readonly ok: false; readonly failure: FetchFailure };

export type PageFetch = (request: PageRequest) => Promise<PageFetchResult>;

interface HopBody {
  readonly getReader: () => {
    readonly read: () => Promise<{ readonly done: boolean; readonly value?: unknown }>;
    readonly releaseLock: () => void;
  };
  readonly cancel: () => Promise<void>;
}

interface HopAnswer {
  readonly status: number;
  readonly headers: { readonly get: (name: string) => string | null };
  readonly body: HopBody | null;
}

interface HopInit {
  readonly headers: Readonly<Record<string, string>>;
  readonly redirect: "manual";
  readonly signal: AbortSignal;
}

export type HopFetch = (url: string, init: HopInit) => Promise<HopAnswer>;

const DEADLINE_MS = 20_000;
const WEB_PORTS: ReadonlySet<string> = new Set(["", "80", "443"]);
const MAX_REDIRECTS = 5;
const REDIRECT_STATUSES: ReadonlySet<number> = new Set([301, 302, 303, 307, 308]);

const HEADERS = {
  "accept-language": "en-US,en;q=0.9",
  "user-agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15 inteligir",
};

const failed = (failure: FetchFailure) => ({ failure, ok: false }) satisfies PageFetchResult;

const hopOf = (raw: string, from?: string) => {
  const url = URL.parse(raw, from);

  if (
    url === null ||
    (url.protocol !== "http:" && url.protocol !== "https:") ||
    !WEB_PORTS.has(url.port) ||
    isAddressLiteral(url.hostname) ||
    isPrivateName(url.hostname)
  ) {
    return null;
  }

  url.username = "";
  url.password = "";

  return url.href;
};

const contentType = (header: string | null) => {
  if (header === null) {
    return { charset: null, mediaType: null };
  }

  const [type = "", ...parameters] = header.split(";");

  const charset =
    parameters
      .map((parameter) => /^\s*charset\s*=\s*"?(?<value>[^";\s]+)"?/iu.exec(parameter))
      .find((match) => match !== null)?.groups?.value ?? null;

  const mediaType = type.trim().toLowerCase();

  return { charset, mediaType: mediaType === "" ? null : mediaType };
};

const joined = (chunks: readonly Uint8Array[], length: number) => {
  const bytes = new Uint8Array(length);
  let at = 0;

  for (const chunk of chunks) {
    bytes.set(chunk.subarray(0, length - at), at);
    at += Math.min(chunk.length, length - at);
  }

  return bytes;
};

const cancelled = async (body: HopAnswer["body"]) => {
  await Promise.allSettled([body?.cancel()]);
};

const readCapped = async ({ body }: HopAnswer, { maxBytes, overflow }: PageRequest) => {
  if (body === null) {
    return new Uint8Array();
  }

  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;

  for (;;) {
    // oxlint-disable-next-line no-await-in-loop -- a stream is read in order
    const { done, value: chunk } = await reader.read();

    if (done) {
      return joined(chunks, length);
    }

    if (!(chunk instanceof Uint8Array)) {
      throw new TypeError("a response body read something other than bytes");
    }

    chunks.push(chunk);
    length += chunk.length;

    if (length > maxBytes) {
      reader.releaseLock();
      // oxlint-disable-next-line no-await-in-loop -- the last thing it does
      await cancelled(body);

      return overflow === "refuse" ? null : joined(chunks, maxBytes);
    }
  }
};

const answered = async (response: HopAnswer, url: string, request: PageRequest) => {
  if (response.status < 200 || response.status >= 300) {
    await cancelled(response.body);

    return failed(BUSY_STATUSES.has(response.status) ? "busy" : "unavailable");
  }

  if (
    request.overflow === "refuse" &&
    Number(response.headers.get("content-length")) > request.maxBytes
  ) {
    await cancelled(response.body);

    return failed("unavailable");
  }

  const bytes = await readCapped(response, request);

  return bytes === null
    ? failed("unavailable")
    : ({
        ok: true,
        page: { ...contentType(response.headers.get("content-type")), bytes, url },
      } satisfies PageFetchResult);
};

const resolvedPrivate = (cause: unknown) => {
  for (let at = cause; at instanceof Error; at = at.cause) {
    if (at instanceof PrivateAddressError) {
      return true;
    }
  }

  return false;
};

const followed = async (
  fetch: HopFetch,
  first: string,
  request: PageRequest,
  signal: AbortSignal,
) => {
  const init: HopInit = {
    headers: { accept: request.accept, ...HEADERS },
    redirect: "manual",
    signal,
  };

  let url = first;

  for (let redirects = 0; ; redirects += 1) {
    // oxlint-disable-next-line no-await-in-loop -- each redirect names the next address
    const response = await fetch(url, init);

    const location = REDIRECT_STATUSES.has(response.status)
      ? response.headers.get("location")
      : null;

    if (location === null) {
      // oxlint-disable-next-line no-await-in-loop -- the last thing it does
      return await answered(response, url, request);
    }

    // oxlint-disable-next-line no-await-in-loop -- each redirect names the next address
    await cancelled(response.body);

    if (redirects >= MAX_REDIRECTS) {
      return failed("unavailable");
    }

    const next = hopOf(location, url);

    if (next === null) {
      return failed("refused");
    }

    url = next;
  }
};

export const pageFetch = (options: { readonly deadlineMs: number; readonly fetch: HopFetch }) =>
  (async (request) => {
    const first = hopOf(request.url);

    if (first === null) {
      return failed("refused");
    }

    try {
      return await followed(options.fetch, first, request, AbortSignal.timeout(options.deadlineMs));
    } catch (error) {
      return failed(resolvedPrivate(error) ? "refused" : "unavailable");
    }
  }) satisfies PageFetch;

export const dispatchedFetch = (dispatcher: Dispatcher) =>
  (async (url, init) => await undiciFetch(url, { ...init, dispatcher })) satisfies HopFetch;

export const fetchPage: PageFetch = pageFetch({
  deadlineMs: DEADLINE_MS,
  fetch: dispatchedFetch(publicDispatcher()),
});
