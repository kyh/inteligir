import type { Root } from "mdast";

import { deriveBody } from "@repo/contract/workspace/derive-file";
import { articleBlocks } from "@repo/editor/headless/codec/file-markdown";
import type { ArticleBlocks } from "@repo/editor/headless/codec/file-markdown";
import { lettersKept } from "@repo/editor/headless/codec/markdown-doc";

import { articleMdast, articleTree } from "./article-tree.ts";
import { extractPage } from "./extract-page.ts";
import type { ArticleRead, Rung } from "./page-facts.ts";
import { DOM, HAST, paragraphsTree, wordsOf } from "./page-words.ts";
import type { ReadHtml } from "./read-html-api.ts";

const KEPT_MIN = 0.97;

const textOf = (article: ArticleBlocks) =>
  deriveBody(article.blocks.map((block) => ({ block, section: "article" }))).text;

export const readHtml: ReadHtml = (args, newBlockId) => {
  const { facts, readable } = extractPage(args);

  const read = (tree: Root, rung: Rung) => {
    const article = articleBlocks(tree, newBlockId);

    return (
      article === null || article.blocks.length === 0
        ? { article: { blocks: [], refused: article?.refused ?? 0 }, rung: null }
        : { article, rung }
    ) satisfies ArticleRead;
  };

  const asWords = (paragraphs: readonly string[]) => read(paragraphsTree(paragraphs), "text");

  if (args.prefer === "description" && facts.description !== null) {
    return { facts, ...asWords([facts.description]) };
  }

  if (readable.kind === "body") {
    return { facts, ...asWords(wordsOf(readable.body, DOM)) };
  }

  const tree = articleTree(readable.html);
  const words = wordsOf(tree, HAST);
  const rich = read(articleMdast(tree, args.url), "rich");

  return rich.rung !== null && lettersKept(words.join("\n"), textOf(rich.article)) >= KEPT_MIN
    ? { facts, ...rich }
    : { facts, ...asWords(words) };
};
