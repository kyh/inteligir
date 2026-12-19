import type { BodyBlock } from "@repo/contract/workspace/derive-item";
import type { WorkspaceBlock } from "@repo/contract/workspace/workspace-nodes";

export const withArticle = (blocks: readonly BodyBlock[], article: readonly WorkspaceBlock[]) => {
  const at = blocks.findIndex(({ section }) => section === "article");
  const kept = blocks.filter(({ section }) => section === "note");

  const before = blocks
    .slice(0, at === -1 ? blocks.length : at)
    .filter(({ section }) => section === "note").length;

  return [
    ...kept.slice(0, before),
    ...article.map((block) => ({ block, section: "article" }) satisfies BodyBlock),
    ...kept.slice(before),
  ] satisfies BodyBlock[];
};
