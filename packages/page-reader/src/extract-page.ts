import Defuddle from "defuddle";

import { parsePage } from "./linkedom-page.ts";
import { headFacts, pageFacts } from "./page-facts.ts";
import type { PageFacts } from "./page-facts.ts";
import { resolveWebUrl } from "./web-url.ts";

const refuseFetch: typeof fetch = async () =>
  await Promise.reject(new Error("the page reader reaches no network"));

type Readable =
  | { readonly kind: "content"; readonly html: string }
  | { readonly kind: "body"; readonly body: HTMLElement };

const NO_FACTS: PageFacts = { author: null, description: null, published: null, title: null };

// WARNING: past this the extractor, which walks a page by calling itself, runs out of stack.
const EXTRACTOR_DEPTH_MAX = 256;

const deeperThan = (root: Element, limit: number) => {
  const pending: { element: Element; depth: number }[] = [{ depth: 0, element: root }];

  for (let next = pending.pop(); next !== undefined; next = pending.pop()) {
    if (next.depth > limit) {
      return true;
    }

    for (const child of next.element.children) {
      pending.push({ depth: next.depth + 1, element: child });
    }
  }

  return false;
};

const extracted = (document: Document, url: string) => {
  const gaveUp = {
    facts: NO_FACTS,
    readable: { body: document.body, kind: "body" } as const satisfies Readable,
  };

  if (deeperThan(document.documentElement, EXTRACTOR_DEPTH_MAX)) {
    return gaveUp;
  }

  try {
    const result = new Defuddle(document, { fetch: refuseFetch, url, useAsync: false }).parse();

    return {
      facts: result,
      readable: { html: result.content, kind: "content" } as const satisfies Readable,
    };
  } catch {
    return gaveUp;
  }
};

/** What a page says of itself, its readable part, and the address its links start from. */
export const extractPage = ({ html, url }: { readonly html: string; readonly url: string }) => {
  const document = parsePage(html);
  // WARNING: read before extracting, which changes the document it is given.
  const head = headFacts(document);
  const base = resolveWebUrl(document.querySelector("base")?.getAttribute("href") ?? "", url);
  const { facts, readable } = extracted(document, url);

  return { base: base ?? url, facts: pageFacts(facts, head), readable };
};
