import { ITEM_FIELD_CAPS } from "@repo/contract/items/item-field-caps";
import { preferredText } from "@repo/contract/items/link-fill";
import { isWebUrl } from "@repo/contract/items/item-url";
import { fieldLine } from "@repo/contract/items/saved-facts";
import { deriveBody } from "@repo/contract/library/derive-item";
import { FILING_TEXT_MAX } from "@repo/contract/rpc/library-contract";
import { readHtml } from "@repo/page-reader/read-html";

import type { CapturedPage } from "../capture/captured-page.ts";
import { NO_SUGGESTION } from "../messages.ts";
import type { Subject, Suggestion } from "../messages.ts";
import type { Cloud, FilingAsk } from "./cloud.ts";

export interface SuggestDeps {
  readonly capture: (tabId: number) => Promise<CapturedPage | null>;
  readonly newBlockId: () => string;
}

const textOfPage = (deps: SuggestDeps, page: CapturedPage | null) => {
  if (page?.html === null || page?.html === undefined) {
    return "";
  }

  try {
    const read = readHtml(
      { html: page.html, prefer: preferredText(page.url), url: page.url },
      deps.newBlockId,
    );

    const { text } = deriveBody(
      read.article.blocks.map((block) => ({ block, section: "article" })),
    );

    return (read.facts.description === null ? text : `${read.facts.description}\n\n${text}`).slice(
      0,
      FILING_TEXT_MAX,
    );
  } catch {
    return "";
  }
};

const webUrl = (url: string) => (isWebUrl(url) && url.length <= ITEM_FIELD_CAPS.url ? url : null);

const askOf = async (deps: SuggestDeps, subject: Subject) => {
  switch (subject.kind) {
    case "page": {
      return {
        kind: "link",
        text: textOfPage(deps, await deps.capture(subject.tabId)),
        title: fieldLine(subject.title) ?? "",
        url: webUrl(subject.url),
      } satisfies FilingAsk;
    }

    case "address": {
      return {
        kind: "link",
        text: "",
        title: fieldLine(subject.title) ?? "",
        url: webUrl(subject.url),
      } satisfies FilingAsk;
    }

    case "picture": {
      return {
        kind: "image",
        text: "",
        title: fieldLine(subject.title) ?? fieldLine(subject.name) ?? "",
        url: null,
      } satisfies FilingAsk;
    }

    default: {
      throw new Error(`unexpected ${String(subject satisfies never)}`);
    }
  }
};

export const suggestFiling = async (deps: SuggestDeps, cloud: Cloud, subject: Subject) => {
  try {
    const suggested = await cloud.suggest(await askOf(deps, subject));

    return { parentId: suggested.parentId, tags: suggested.tags } satisfies Suggestion;
  } catch {
    return NO_SUGGESTION;
  }
};
