import { PlateElement, useEditorRef, useEditorSelector } from "platejs/react";
import type { PlateElementProps } from "platejs/react";

import { cn } from "@repo/ui/lib/cn";

import { reveal } from "@repo/editor/scroll-reveal";
import { HEADER_OFFSET, headingElement, sameHeadings } from "@repo/editor/toc";
import { collectHeadings } from "@repo/editor/toc-outline";
import type { HeadingItem } from "@repo/editor/toc-outline";

const DEPTH_INDENT = ["pl-0", "pl-4", "pl-8"];

/** A table of contents block: the note's headings, each scrolling to its own. */
export const TocBlockElement = (props: PlateElementProps) => {
  const editor = useEditorRef();

  const headings = useEditorSelector(() => collectHeadings(editor), [], {
    equalityFn: sameHeadings,
  });

  const go = (heading: HeadingItem) => {
    const el = headingElement(editor, heading);

    if (el !== null) {
      reveal(el, { top: HEADER_OFFSET });
    }
  };

  return (
    <PlateElement {...props} className="py-1">
      <nav contentEditable={false} aria-label="Table of contents" className="select-none">
        {headings.length === 0 ? (
          <p className="text-muted-foreground">Add headings to see them here.</p>
        ) : (
          <ul className="m-0 flex list-none flex-col p-0">
            {headings.map((heading) => (
              <li key={heading.id} className={cn("m-0 p-0", DEPTH_INDENT[heading.depth - 1])}>
                <button
                  type="button"
                  className="w-full truncate rounded-sm py-0.5 text-left text-muted-foreground underline decoration-muted-foreground/40 underline-offset-4 transition-colors hover:text-foreground"
                  onClick={() => {
                    go(heading);
                  }}
                >
                  {heading.title}
                </button>
              </li>
            ))}
          </ul>
        )}
      </nav>
      {props.children}
    </PlateElement>
  );
};
