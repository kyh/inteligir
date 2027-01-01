import Markdown from "react-markdown";
import type { Components } from "react-markdown";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";

// WARNING: a saved page is a stranger's text: an image in it would tell them who reads it, and when.
const COMPONENTS = {
  a: ({ children, href }) => (
    <a href={href} rel="noreferrer" target="_blank">
      {children}
    </a>
  ),
  img: ({ alt }) => <em>{alt === undefined || alt === "" ? "Image" : alt}</em>,
} satisfies Components;

const PLUGINS = [remarkGfm, remarkFrontmatter];

/** A note as it reads, without its properties, its images and any HTML in it. */
export const NoteText = ({ text }: { text: string }) => (
  <div className="prose prose-sm prose-neutral dark:prose-invert prose-blockquote:not-italic prose-p:before:content-none prose-p:after:content-none max-w-none wrap-anywhere [&_.contains-task-list]:list-none [&_.contains-task-list]:pl-0">
    <Markdown components={COMPONENTS} remarkPlugins={PLUGINS} skipHtml>
      {text}
    </Markdown>
  </div>
);
