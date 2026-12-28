// The DOM's types, for linkedom's documents, in whichever program imports this.
/// <reference lib="dom" />
/// <reference lib="dom.iterable" />

import { extractPage } from "./extract-page.ts";
import { parsePage } from "./linkedom-page.ts";
import { noteArticle } from "./note-article.ts";
import type { NoteArticle } from "./note-article.ts";
import type { PageFacts } from "./page-facts.ts";
import { plainWords } from "./plain-words.ts";

/** Fewer words than this and the page is a player, a gallery or a wall: its description says more. */
const ARTICLE_WORDS_MIN = 25;

const escaped = (text: string) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

const paragraphs = (words: readonly string[]) =>
  words.map((text) => `<p>${escaped(text)}</p>`).join("\n");

const wordCount = (html: string) =>
  html
    .replaceAll(/<[^>]*>/gu, " ")
    .split(/\s+/u)
    .filter((word) => word !== "").length;

interface ReadPage extends NoteArticle {
  readonly facts: PageFacts;
}

/** A web page as a note: what it says of itself, and its article in Markdown. */
export const readPage = async (page: { readonly html: string; readonly url: string }) => {
  const { facts, readable } = extractPage(page);

  const words = () =>
    paragraphs(
      plainWords(readable.kind === "body" ? readable.body : parsePage(readable.html).body),
    );

  const html = readable.kind === "content" ? readable.html : words();

  const lead =
    facts.description !== null && wordCount(html) < ARTICLE_WORDS_MIN
      ? paragraphs([facts.description])
      : "";

  try {
    return { facts, ...(await noteArticle(`${lead}${html}`, page.url)) } satisfies ReadPage;
  } catch {
    // Nested past what the converter can walk; the words are still there to keep.
    return { facts, ...(await noteArticle(words(), page.url)) } satisfies ReadPage;
  }
};
