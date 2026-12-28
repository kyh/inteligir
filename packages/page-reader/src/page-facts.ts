import { z } from "zod";

/** What a page says of itself. */
export interface PageFacts {
  readonly author: string | null;
  readonly description: string | null;
  readonly published: string | null;
  readonly title: string | null;
}

const TITLE_MAX = 2000;
const AUTHOR_MAX = 120;
const PUBLISHED_MAX = 40;
const DESCRIPTION_MAX = 1000;

const oneLine = (raw: string | null, max: number) => {
  const text = (raw ?? "").replaceAll(/[\p{Cc}\s]+/gu, " ").trim();

  if (text.length <= max) {
    return text === "" ? null : text;
  }

  const cut = text.slice(0, max);
  const space = cut.lastIndexOf(" ");

  return (space > max * 0.6 ? cut.slice(0, space) : cut).trimEnd();
};

const DAY = /^(?<day>\d{4}-\d{2}-\d{2})(?:$|[T ])/u;

/** The day as the page wrote it, not UTC's; anything that isn't a date stays as its words. */
const publishedOn = (raw: string | null) => {
  const text = oneLine(raw, PUBLISHED_MAX);
  const day = DAY.exec(text ?? "")?.groups?.day;

  return day !== undefined && z.iso.date().safeParse(day).success ? day : text;
};

const metaContent = (document: Document, name: string) =>
  document
    .querySelector(`meta[property="${name}"], meta[name="${name}"]`)
    ?.getAttribute("content") ?? null;

/** The page's head, for when the extractor found less or gave up. */
export const headFacts = (document: Document) =>
  ({
    author: null,
    description: metaContent(document, "description") ?? metaContent(document, "og:description"),
    published: null,
    title:
      metaContent(document, "og:title") ??
      document.querySelector("head > title")?.textContent ??
      null,
  }) satisfies PageFacts;

/** The extractor's facts, each cut to a line, with the head's where it has none. */
export const pageFacts = (found: PageFacts, head: PageFacts) =>
  ({
    author: oneLine(found.author, AUTHOR_MAX),
    description:
      oneLine(found.description, DESCRIPTION_MAX) ?? oneLine(head.description, DESCRIPTION_MAX),
    published: publishedOn(found.published),
    title: oneLine(found.title, TITLE_MAX) ?? oneLine(head.title, TITLE_MAX),
  }) satisfies PageFacts;
