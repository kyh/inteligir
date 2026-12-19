import Link from "next/link";
import { notFound } from "next/navigation";
import Markdown from "react-markdown";
import remarkDirective from "remark-directive";
import remarkGfm from "remark-gfm";

import { viewFileAt } from "@repo/editor/headless/codec/file-view";
import { remarkPublished } from "@repo/editor/headless/markdown/remark-published";
import { readPublishedPage } from "@repo/service/publish/publication";
import type { PublishedPage } from "@repo/service/publish/publication";

const MENTION_SCHEME = "mention:";

const pageHref = (slug: string, fileId: string, rootId: string) =>
  fileId === rootId ? `/p/${slug}` : `/p/${slug}/${fileId}`;

const blobHref = (slug: string, sha: string, name: string | null) =>
  `/p/${slug}/blobs/${sha}${name === null ? "" : `?name=${encodeURIComponent(name)}`}`;

/**
 * Note links stay inside the published pages: a file outside the published folder reads as not
 * found there, like any other link that was never shared.
 */
const publishedUrl = (slug: string, rootId: string) => (url: string) => {
  const held = viewFileAt(url);

  if (held !== null) {
    return blobHref(slug, held.sha, held.name);
  }

  if (url.startsWith(MENTION_SCHEME)) {
    return pageHref(slug, decodeURIComponent(url.slice(MENTION_SCHEME.length)), rootId);
  }

  return /^(?:https?:|mailto:|#)/iu.test(url) ? url : "";
};

const Original = ({ page, slug }: { page: PublishedPage; slug: string }) => {
  if (page.originalSha === null) {
    return null;
  }

  const href = blobHref(slug, page.originalSha, page.originalName);

  if (page.kind === "image") {
    // oxlint-disable-next-line next/no-img-element -- the blob route answers the bytes; there's nothing for an image loader to resize
    return <img alt={page.title} className="max-w-full rounded-lg" src={href} />;
  }

  if (page.kind === "video") {
    // oxlint-disable-next-line jsx-a11y/media-has-caption -- a person's own recording has no caption track to offer
    return <video className="w-full rounded-lg" controls preload="metadata" src={href} />;
  }

  if (page.kind === "audio") {
    // oxlint-disable-next-line jsx-a11y/media-has-caption -- a person's own recording has no caption track to offer
    return <audio className="w-full" controls preload="metadata" src={href} />;
  }

  return (
    <a href={href} className="text-primary underline-offset-4 hover:underline">
      Open {page.originalName ?? page.title}
    </a>
  );
};

const Contents = ({ page, slug }: { page: PublishedPage; slug: string }) =>
  page.children.length === 0 ? null : (
    <ul className="mt-8 divide-y border-y">
      {page.children.map((child) => (
        <li key={child.id}>
          <Link
            href={pageHref(slug, child.id, page.rootId)}
            className="hover:bg-muted/50 flex items-center justify-between gap-4 px-2 py-2.5"
          >
            <span className="truncate">{child.title === "" ? "Untitled" : child.title}</span>
            <span className="text-muted-foreground text-caption">
              {child.kind === "folder" ? "Folder" : ""}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );

/** One file or folder of a published link, read with no session. */
export const PublishedEntry = async ({ fileId, slug }: { fileId: string | null; slug: string }) => {
  const page = await readPublishedPage(slug, fileId);

  if (page === null) {
    notFound();
  }

  return (
    <main className="mx-auto w-full max-w-2xl px-6 pt-12 pb-24">
      {page.trail.length === 0 ? null : (
        <nav className="text-muted-foreground mb-6 flex flex-wrap gap-1.5 text-caption">
          {page.trail.map((step) => (
            <span key={step.id} className="flex gap-1.5">
              <Link href={pageHref(slug, step.id, page.rootId)} className="hover:text-foreground">
                {step.title}
              </Link>
              <span aria-hidden>/</span>
            </span>
          ))}
        </nav>
      )}
      <h1 className="text-title mb-6 font-semibold">{page.title}</h1>
      {page.url === null ? null : (
        <p className="mb-6">
          <a href={page.url} className="text-primary break-all underline-offset-4 hover:underline">
            {page.url}
          </a>
        </p>
      )}
      <Original page={page} slug={slug} />
      {page.markdown === "" ? null : (
        <article className="typeset [&_.published-columns]:grid [&_.published-columns]:gap-6 sm:[&_.published-columns]:auto-cols-fr sm:[&_.published-columns]:grid-flow-col">
          <Markdown
            remarkPlugins={[remarkGfm, remarkDirective, remarkPublished]}
            urlTransform={publishedUrl(slug, page.rootId)}
          >
            {page.markdown}
          </Markdown>
        </article>
      )}
      <Contents page={page} slug={slug} />
    </main>
  );
};
