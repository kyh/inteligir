/// <reference lib="dom" />
/// <reference lib="dom.iterable" />

import { extractPage } from "./extract-page.ts";
import { escapeHtml } from "./html-text.ts";
import { parsePage } from "./linkedom-page.ts";
import { noteArticle } from "./note-article.ts";
import type { NoteArticle } from "./note-article.ts";
import type { PageFacts } from "./page-facts.ts";
import { plainWords } from "./plain-words.ts";
import { tiktokVideo, tiktokVideoId } from "./tiktok-video.ts";

const ARTICLE_WORDS_MIN = 25;

const paragraphs = (words: readonly string[]) =>
  words.map((text) => `<p>${escapeHtml(text)}</p>`).join("\n");

const wordCount = (html: string) =>
  html
    .replaceAll(/<[^>]*>/gu, " ")
    .split(/\s+/u)
    .filter((word) => word !== "").length;

interface ReadPage extends NoteArticle {
  readonly facts: PageFacts;
  readonly url: string | null;
}

interface Page {
  readonly html: string;
  readonly url: string;
}

const readVideo = async (html: string, id: string) => {
  const video = tiktokVideo(html, id);

  return video === null
    ? null
    : ({
        facts: video.facts,
        url: video.url,
        ...(await noteArticle(video.html, video.url)),
      } satisfies ReadPage);
};

const readArticle = async (page: Page) => {
  const { base, facts, readable } = extractPage(page);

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
    return { facts, url: null, ...(await noteArticle(`${lead}${html}`, base)) } satisfies ReadPage;
  } catch {
    return { facts, url: null, ...(await noteArticle(words(), base)) } satisfies ReadPage;
  }
};

/**
 * A web page as a note: what it says of itself, and its article in Markdown. `url` is the one address
 * of a page its site has several for, else null. Answers null for a video's page
 * that doesn't tell of the video, where the words are only the site's own.
 */
export const readPage = async (page: Page) => {
  const videoId = tiktokVideoId(page.url);

  return videoId === null ? await readArticle(page) : await readVideo(page.html, videoId);
};
