// It declares the hName and hProperties a node passes on to HTML.
/// <reference types="mdast-util-to-hast" />
import type { Nodes, Root, RootContent } from "mdast";
import type { Plugin } from "unified";

import { containerDirectiveSchema, textDirectiveSchema } from "./directive-names.ts";
import type { ContainerDirectiveName, TextDirectiveName } from "./directive-names.ts";

type ContainerDirective = Extract<RootContent, { type: "containerDirective" }>;

// A toggle opens and closes without a script; a tab shows its title over its own content.
const CONTAINER_TAGS = {
  article: { label: null, tag: "div" },
  column: { label: null, tag: "div" },
  columns: { label: null, tag: "div" },
  tab: { label: "h3", tag: "section" },
  tabs: { label: null, tag: "div" },
  toggle: { label: "summary", tag: "details" },
} as const satisfies Record<ContainerDirectiveName, { label: string | null; tag: string }>;

const TEXT_TAGS = {
  date: "span",
  formula: "span",
  highlight: "mark",
} as const satisfies Record<TextDirectiveName, string>;

const labelOf = (node: ContainerDirective) => {
  const [head] = node.children;

  return head?.type === "paragraph" && head.data?.directiveLabel === true ? head : null;
};

const shownContainer = (node: ContainerDirective) => {
  const name = containerDirectiveSchema.safeParse(node.name);
  const label = labelOf(node);
  const tags = name.success ? CONTAINER_TAGS[name.data] : CONTAINER_TAGS.article;

  node.data = {
    hName: tags.tag,
    hProperties: { className: name.success ? [`published-${name.data}`] : [] },
  };

  if (label !== null && tags.label !== null) {
    label.data = { ...label.data, hName: tags.label };
  }
};

/** The directives a reader can see; a block that needs the app to draw it is left out. */
const shownChildren: (children: readonly Nodes[]) => Nodes[] = (children) =>
  children.flatMap((child) => {
    if (child.type === "leafDirective") {
      return [];
    }

    if (child.type === "containerDirective") {
      shownContainer(child);
    }

    if (child.type === "textDirective") {
      const name = textDirectiveSchema.safeParse(child.name);

      child.data = { hName: name.success ? TEXT_TAGS[name.data] : "span" };
    }

    if ("children" in child) {
      // Each parent keeps its own child type: the walk only drops leaf directives.
      Object.assign(child, { children: shownChildren(child.children) });
    }

    return [child];
  });

/** Turns a note's directives into plain HTML elements for a published page. */
export const remarkPublished: Plugin<[], Root> = () => (tree) => {
  tree.children = shownChildren(tree.children).flatMap((child) =>
    child.type === "root" ? [] : [child],
  );
};
