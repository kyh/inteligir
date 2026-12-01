import type { LibraryItemFields } from "@repo/contract/library/library-item";
import { Button } from "@repo/ui/components/button";
import { confirm } from "@repo/ui/components/confirm-dialog";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Pencil01 as PencilIcon, FlipBackward as Undo2Icon } from "@untitledui/icons";
import { lazy, Suspense, useEffect, useState } from "react";

import { useLibraryWrites, usePageLibrary } from "../../cloud/library-context.tsx";
import { readFile } from "../../cloud/library-files.ts";
import { newId } from "../../cloud/new-id.ts";
import { SaveFile } from "../save-file.tsx";
import type { LineEdit } from "./pdf-page.tsx";
import type { PdfShown } from "./pdf-viewer.tsx";
import type { TextEdit } from "./text-edits.ts";

const PAGE_GAP = 12;
const MAX_WIDTH = 880;

const PdfViewer = lazy(async () => {
  const { PdfViewer: viewer } = await import("./pdf-viewer.tsx");

  return { default: viewer };
});

const useWidth = (frame: HTMLElement | null) => {
  const [width, setWidth] = useState(0);

  useEffect(() => {
    if (frame === null) {
      return;
    }

    const measure = () => {
      setWidth(Math.min(MAX_WIDTH, frame.clientWidth - PAGE_GAP * 2));
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(frame);

    return () => {
      observer.disconnect();
    };
  }, [frame]);

  return width;
};

const textEditOf = ({ background, color, line, page, text }: LineEdit) =>
  ({
    background,
    box: line.box,
    color,
    page,
    size: line.size,
    text,
    x: line.x,
    y: line.y,
  }) satisfies TextEdit;

const warmFonts = () => {
  void import("./system-fonts.ts").then(async ({ tabFonts }) => await tabFonts.warm());
};

export const PdfStage = ({
  fields,
  itemId,
  sha,
  title,
}: {
  fields: LibraryItemFields;
  itemId: string;
  sha: string;
  title: string;
}) => {
  const { cloud } = usePageLibrary();
  const writes = useLibraryWrites();
  const save = useMutation(writes.saveEditedPdf());
  const revert = useMutation(writes.revertPdf());
  const [frame, setFrame] = useState<HTMLDivElement | null>(null);
  const width = useWidth(frame);
  const [editing, setEditing] = useState(false);
  const [edits, setEdits] = useState<ReadonlyMap<string, LineEdit>>(new Map());

  const file = useQuery({
    queryFn: async () => {
      const blob = await readFile(cloud, sha);

      return new Uint8Array(await blob.arrayBuffer());
    },
    queryKey: ["library-file", sha],
    staleTime: Number.POSITIVE_INFINITY,
  });

  const [shown, setShown] = useState<PdfShown | null>(null);
  const busy = save.isPending || revert.isPending;

  const stopEditing = async () => {
    const sure =
      edits.size === 0 ||
      (await confirm({
        body: "The lines you changed go back to what they said.",
        cancelLabel: "Keep editing",
        confirmLabel: "Discard changes",
        destructive: true,
        title: "Discard your changes to this PDF?",
      }));

    if (sure) {
      setEdits(new Map());
      setEditing(false);
    }
  };

  const unreadable = file.isError || shown === "failed";

  return (
    <section
      aria-label={title}
      className="mx-8 mt-4 overflow-hidden rounded-md border border-border"
    >
      <div className="flex flex-wrap items-center gap-2 border-b border-border bg-background px-3 py-2">
        {editing ? (
          <>
            <span className="mr-auto text-caption text-muted-foreground">
              {edits.size === 0
                ? "Click a line to change its words."
                : `${String(edits.size)} ${edits.size === 1 ? "line" : "lines"} changed.`}
            </span>
            <Button
              variant="ghost"
              disabled={busy}
              onClick={() => {
                void stopEditing();
              }}
            >
              Discard
            </Button>
            <Button
              disabled={busy || edits.size === 0 || file.data === undefined}
              onClick={() => {
                if (file.data === undefined) {
                  return;
                }

                warmFonts();
                save.mutate({
                  bytes: file.data,
                  edits: [...edits.values()].map(textEditOf),
                  id: itemId,
                });
              }}
            >
              {save.isPending ? "Saving…" : "Save"}
            </Button>
          </>
        ) : (
          <>
            <Button
              variant="secondary"
              disabled={shown !== "open" || busy}
              onClick={() => {
                setEditing(true);
              }}
            >
              <PencilIcon />
              Edit text
            </Button>
            <span className="mr-auto" />
            <SaveFile
              variant="ghost"
              sha={sha}
              name={fields.originalName ?? `${title}.pdf`}
              label={fields.editedSha === null ? "Download" : "Download edited PDF"}
            />
            {fields.editedSha === null ? null : (
              <Button
                variant="ghost"
                disabled={busy}
                onClick={() => {
                  void (async () => {
                    const sure = await confirm({
                      body: "Every change you saved to its text goes away.",
                      confirmLabel: "Go back to the original",
                      destructive: true,
                      title: "Go back to the original PDF?",
                    });

                    if (sure) {
                      revert.mutate({ id: itemId, opId: newId(), sha: null });
                    }
                  })();
                }}
              >
                <Undo2Icon />
                Revert to the original
              </Button>
            )}
          </>
        )}
      </div>
      <div
        ref={setFrame}
        data-pdf-pages=""
        className="flex h-[75vh] flex-col items-center overflow-y-auto bg-muted/40 py-3"
        style={{ gap: PAGE_GAP }}
      >
        {unreadable ? (
          <p className="m-auto px-6 text-center text-body text-muted-foreground">
            This PDF couldn’t be shown here. Download it to read it.
          </p>
        ) : null}
        {file.data === undefined || unreadable ? null : (
          <Suspense fallback={null}>
            <PdfViewer
              bytes={file.data}
              editing={editing && !save.isPending}
              edits={edits}
              width={width}
              onShown={setShown}
              onEdit={(key, edit) => {
                const next = new Map(edits);

                if (edit === null) {
                  next.delete(key);
                } else {
                  next.set(key, edit);
                }

                setEdits(next);
              }}
            />
          </Suspense>
        )}
      </div>
    </section>
  );
};
