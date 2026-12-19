import { useQuery } from "@tanstack/react-query";
import { lazy, Suspense, useEffect, useState } from "react";

import { usePageWorkspace } from "../../cloud/workspace-context.tsx";
import { readFile } from "../../cloud/workspace-files.ts";
import { SaveFile } from "../save-file.tsx";
import type { PdfShown } from "./pdf-viewer.tsx";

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

export const PdfStage = ({
  name,
  sha,
  title,
}: {
  name: string | null;
  sha: string;
  title: string;
}) => {
  const { cloud } = usePageWorkspace();
  const [frame, setFrame] = useState<HTMLDivElement | null>(null);
  const width = useWidth(frame);

  const file = useQuery({
    queryFn: async () => {
      const blob = await readFile(cloud, sha);

      return new Uint8Array(await blob.arrayBuffer());
    },
    queryKey: ["workspace-file", sha],
    staleTime: Number.POSITIVE_INFINITY,
  });

  const [shown, setShown] = useState<PdfShown | null>(null);
  const unreadable = file.isError || shown === "failed";

  return (
    <section
      aria-label={title}
      className="mx-8 mt-4 overflow-hidden rounded-md border border-border"
    >
      <div className="flex items-center justify-end gap-2 border-b border-border bg-background px-3 py-2">
        <SaveFile variant="ghost" sha={sha} name={name ?? `${title}.pdf`} label="Download" />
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
            <PdfViewer bytes={file.data} width={width} onShown={setShown} />
          </Suspense>
        )}
      </div>
    </section>
  );
};
