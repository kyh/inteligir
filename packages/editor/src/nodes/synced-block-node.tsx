import { useEffect, useState } from "react";
import type { TElement } from "platejs";
import { Plate, PlateContent, PlateElement, usePlateEditor } from "platejs/react";
import type { PlateElementProps } from "platejs/react";
import { RefreshCw01 as SyncIcon } from "@untitledui/icons";

import { shownTitle } from "@repo/contract/files/file-name";
import type { WorkspaceBlock } from "@repo/contract/workspace/workspace-nodes";

import { useTitleOf } from "@repo/editor/host";
import { getEditorHostIo } from "@repo/editor/host-io";
import { stringProp } from "@repo/editor/headless/node-props";
import { NestedEditorProvider, useNestedEditor } from "@repo/editor/nested-editor";
import type { NestedEditorParts } from "@repo/editor/nested-editor";

// a copy inside a copy draws; a third level only links, so two notes copying each other can't loop
const DEPTH_MAX = 2;

const SyncedCopy = ({ block, parts }: { block: TElement; parts: NestedEditorParts }) => {
  const editor = usePlateEditor({
    components: parts.components,
    override: parts.override,
    plugins: [...parts.plugins],
    value: [block],
  });

  return (
    <NestedEditorProvider parts={{ ...parts, depth: parts.depth + 1 }}>
      <Plate editor={editor} readOnly>
        <PlateContent readOnly className="outline-none" />
      </Plate>
    </NestedEditorProvider>
  );
};

/** Reads one block of another note, and reads it again whenever that note changes. */
const useSourceBlock = (fileId: string, blockId: string) => {
  const [block, setBlock] = useState<WorkspaceBlock | null | undefined>(undefined);

  useEffect(() => {
    let live = true;
    const io = getEditorHostIo();

    const read = async () => {
      const blocks = await io.readFileBlocks(fileId).catch(() => null);

      if (live) {
        setBlock(blocks?.find((each) => each.id === blockId) ?? null);
      }
    };

    void read();

    const stop = io.notes.follow(fileId, () => {
      void read();
    });

    return () => {
      live = false;
      stop();
    };
  }, [fileId, blockId]);

  return block;
};

/**
 * A synced copy: one block of another note, drawn live as it stands there. Editing happens in the
 * original, which the copy opens.
 */
export const SyncedBlockElement = (props: PlateElementProps) => {
  const fileId = stringProp(props.element, "fileId") ?? "";
  const blockId = stringProp(props.element, "blockId") ?? "";
  const parts = useNestedEditor();
  const deep = parts === null || parts.depth >= DEPTH_MAX;
  const block = useSourceBlock(fileId, blockId);
  const title = useTitleOf(fileId);

  let body = null;

  if (block === null) {
    body = <p className="m-0 text-muted-foreground">The original block was deleted.</p>;
  } else if (block !== undefined && !deep) {
    body = <SyncedCopy key={JSON.stringify(block)} block={block} parts={parts} />;
  }

  return (
    <PlateElement {...props} className="py-1">
      <div
        contentEditable={false}
        className="rounded-md border border-dashed border-primary/40 px-3 py-1"
      >
        <button
          type="button"
          className="flex items-center gap-1 text-caption text-muted-foreground transition-colors hover:text-primary"
          onClick={() => {
            getEditorHostIo().openFile(fileId);
          }}
        >
          <SyncIcon aria-hidden className="size-3" />
          Synced from {shownTitle(title ?? "")} · edit the original
        </button>
        {body}
      </div>
      {props.children}
    </PlateElement>
  );
};
