import { Defuddle } from "defuddle/node";
import type { DefuddleOptions } from "defuddle/node";

import { imageSource } from "./image-source.ts";
import { parsePage } from "./linkedom-page.ts";
import { NOTE_CODE_LANGS } from "./note-code-langs.ts";
import { resolveWebUrl } from "./web-url.ts";

const DROPPED = "script, style, template, noscript, object, embed, form, input, select, textarea";

const EMBEDS =
  /^https:\/\/(?:www\.)?(?:youtube(?:-nocookie)?\.com|youtu\.be|player\.vimeo\.com|platform\.twitter\.com|x\.com)\//u;

const FOOTNOTE = /^#fn(?:ref)?:/u;

const LANG_ATTRIBUTES = ["data-lang", "data-language"] as const;

const cleanLinks = (body: Element, baseUrl: string) => {
  for (const link of body.querySelectorAll("a[href]")) {
    const href = (link.getAttribute("href") ?? "").trim();

    if (FOOTNOTE.test(href) || /^mailto:/iu.test(href)) {
      continue;
    }

    // WARNING: `obsidian://` and its like act on the reader's own machine, so only the web's addresses stay.
    const url = href.startsWith("#") ? new URL(href, baseUrl).href : resolveWebUrl(href, baseUrl);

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

    // WARNING: Dataview runs inline code that opens with `$=`; a zero-width space in front keeps it words.
    if (code.closest("pre") === null && /^\s*\$=/u.test(text)) {
      code.textContent = `\u200B${text}`;
    }
  }
};

const cleanEmbeds = (body: Element, baseUrl: string) => {
  for (const node of body.querySelectorAll(DROPPED)) {
    node.remove();
  }

  for (const frame of body.querySelectorAll("iframe")) {
    if (!EMBEDS.test(resolveWebUrl(frame.getAttribute("src") ?? "", baseUrl) ?? "")) {
      frame.remove();
    }
  }
};

// WARNING: stands for the backslash while the text is still HTML, where a real one would be escaped itself.
const ESCAPE = "\uE000";

// WARNING: a note reads these in plain words that a page only wrote: a #tag, a %%comment%%, a ==highlight==.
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

const placeImages = (body: Element, baseUrl: string) => {
  const urls: string[] = [];

  for (const image of body.querySelectorAll("img")) {
    const url = imageSource(image, baseUrl);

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

// WARNING: a real site's address here would have Defuddle's reader for that site take the article up again.
const NOWHERE = "https://article.invalid/";

const markdownOf = async (html: string) => {
  const { content } = await Defuddle(parsePage(`<main>${html}</main>`), NOWHERE, AS_IT_IS);

  return content;
};

/** A page's readable HTML as a note's text, with nothing in it that a note would run. */
export const noteArticle = async (html: string, baseUrl: string) => {
  const { body } = parsePage(html);
  cleanEmbeds(body, baseUrl);
  cleanLinks(body, baseUrl);
  cleanCode(body);
  escapeWords(body);
  const images = placeImages(body, baseUrl);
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
