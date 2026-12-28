import { Defuddle } from "defuddle/node";
import type { DefuddleOptions } from "defuddle/node";

import { imageSource } from "./image-source.ts";
import { parsePage } from "./linkedom-page.ts";
import { NOTE_CODE_LANGS } from "./note-code-langs.ts";
import { resolveWebUrl } from "./web-url.ts";

const DROPPED = "script, style, template, noscript, object, embed, form, input, select, textarea";

const EMBEDS =
  /^https:\/\/(?:www\.)?(?:youtube(?:-nocookie)?\.com|youtu\.be|player\.vimeo\.com|platform\.twitter\.com|x\.com)\//u;

/** Defuddle's own footnotes, which its Markdown turns into the note's. */
const FOOTNOTE = /^#fn(?:ref)?:/u;

const LANG_ATTRIBUTES = ["data-lang", "data-language"] as const;

const cleanLinks = (body: Element, pageUrl: string) => {
  for (const link of body.querySelectorAll("a[href]")) {
    const href = (link.getAttribute("href") ?? "").trim();

    if (FOOTNOTE.test(href) || /^mailto:/iu.test(href)) {
      continue;
    }

    // `obsidian://` and its like act on the reader's own machine, so only the web's addresses stay.
    const url = href.startsWith("#") ? new URL(href, pageUrl).href : resolveWebUrl(href, pageUrl);

    if (url === null) {
      link.removeAttribute("href");
    } else {
      link.setAttribute("href", url);
    }
  }
};

const cleanCode = (body: Element) => {
  for (const block of body.querySelectorAll("pre, pre code")) {
    const named =
      LANG_ATTRIBUTES.map((name) => block.getAttribute(name)).find((lang) => lang !== null) ??
      /(?:^|\s)lang(?:uage)?-(?<lang>[\w+#-]+)/u.exec(block.getAttribute("class") ?? "")?.groups
        ?.lang ??
      null;

    for (const name of [...LANG_ATTRIBUTES, "class"]) {
      block.removeAttribute(name);
    }

    const lang = named?.toLowerCase();

    if (lang !== undefined && NOTE_CODE_LANGS.has(lang)) {
      block.className = `language-${lang}`;
    }
  }

  for (const code of body.querySelectorAll("code")) {
    const text = code.textContent ?? "";

    // Dataview runs inline code that opens with `$=`; a zero-width space in front keeps it words.
    if (code.closest("pre") === null && /^\s*\$=/u.test(text)) {
      code.textContent = `\u200B${text}`;
    }
  }
};

const cleanEmbeds = (body: Element, pageUrl: string) => {
  for (const node of body.querySelectorAll(DROPPED)) {
    node.remove();
  }

  for (const frame of body.querySelectorAll("iframe")) {
    if (!EMBEDS.test(resolveWebUrl(frame.getAttribute("src") ?? "", pageUrl) ?? "")) {
      frame.remove();
    }
  }
};

/** Stands for the backslash while the text is still HTML, where a real one would be escaped itself. */
const ESCAPE = "\uE000";

/** What a note reads in plain words that a page only wrote: a #tag, a %%comment%%, a ==highlight==. */
const READ_BY_NOTES = /(?<=^|\s)#(?=[\p{L}\p{N}_/-]*[\p{L}_])|%%|==/gu;

const TEXT_NODE = 3;

const escapeWords = (root: Node) => {
  const pending: Node[] = [root];

  for (let node = pending.pop(); node !== undefined; node = pending.pop()) {
    if (node.nodeType === TEXT_NODE) {
      node.nodeValue = (node.nodeValue ?? "")
        .replaceAll(ESCAPE, "")
        .replaceAll(READ_BY_NOTES, (found) => `${ESCAPE}${found}`);
    } else if (!["CODE", "PRE", "MATH", "TABLE"].includes(node.nodeName.toUpperCase())) {
      pending.push(...node.childNodes);
    }
  }
};

const IMAGE_AT = (index: number) => `https://image.invalid/${String(index)}/`;

const IMAGE_PLACE = /https:\/\/image\.invalid\/(?<index>\d+)\//gu;

const placeImages = (body: Element, pageUrl: string) => {
  const urls: string[] = [];

  for (const image of body.querySelectorAll("img")) {
    const url = imageSource(image, pageUrl);

    if (url === null) {
      image.remove();
      continue;
    }

    const known = urls.indexOf(url);
    const index = known === -1 ? urls.push(url) - 1 : known;
    image.removeAttribute("srcset");
    image.setAttribute("src", IMAGE_AT(index));
  }

  return urls;
};

/** An address inside `![](…)`, where a bracket or a space would end it. */
const inBrackets = (address: string) =>
  address.replaceAll(
    /[()\s<>]/gu,
    (found) => `%${found.codePointAt(0)?.toString(16).padStart(2, "0")}`,
  );

export interface NoteArticle {
  /** Each image's address on the web, once, in the order the page shows them. */
  readonly images: readonly string[];
  /** The article as Markdown. An image is read from the path `kept` has for it, else from the web. */
  readonly markdown: (kept: ReadonlyMap<string, string>) => string;
}

/**
 * The article is already found and cleaned, so Defuddle is asked for its Markdown alone: it exports no
 * converter by itself that runs in Node.
 */
const AS_IT_IS = {
  contentSelector: "main",
  markdown: true,
  removeContentPatterns: false,
  removeExactSelectors: false,
  removeHiddenElements: false,
  removeImages: false,
  removeLowScoring: false,
  removePartialSelectors: false,
  removeSmallImages: false,
  standardize: false,
  useAsync: false,
} satisfies DefuddleOptions;

/** No site's own address, so none of Defuddle's readers for one site takes the article up again. */
const NOWHERE = "https://article.invalid/";

const markdownOf = async (html: string) => {
  const { content } = await Defuddle(parsePage(`<main>${html}</main>`), NOWHERE, AS_IT_IS);

  return content;
};

/** A page's readable HTML as a note's text, with nothing in it that a note would run. */
export const noteArticle = async (html: string, pageUrl: string) => {
  const { body } = parsePage(html);
  cleanEmbeds(body, pageUrl);
  cleanLinks(body, pageUrl);
  cleanCode(body);
  escapeWords(body);
  const images = placeImages(body, pageUrl);
  const markdown = await markdownOf(body.innerHTML);
  const written = markdown.replaceAll(ESCAPE, "\\").trim();

  return {
    images,
    markdown: (kept) =>
      written.replaceAll(IMAGE_PLACE, (place, index: string) => {
        const url = images[Number(index)];

        return url === undefined ? place : (kept.get(url) ?? inBrackets(url));
      }),
  } satisfies NoteArticle;
};
