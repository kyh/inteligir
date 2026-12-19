import { NodeApi } from "platejs";
import type { TElement } from "platejs";
import { PlateElement, useSelected } from "platejs/react";
import type { PlateElementProps } from "platejs/react";
import { ImageX as ImageOff } from "@untitledui/icons";

import { cn } from "@repo/ui/lib/cn";

import { isWebUrl } from "@repo/contract/items/item-url";
import { stringProp } from "@repo/editor/headless/node-props";
import { useWorkspaceFile } from "@repo/editor/nodes/workspace-file";
import { RemoteContentCard } from "@repo/editor/nodes/remote-content-card";

const altText = (element: TElement) => {
  const { caption } = element;

  if (Array.isArray(caption)) {
    return caption.map((node) => (NodeApi.isNode(node) ? NodeApi.string(node) : "")).join("");
  }

  return "";
};

const Missing = ({ label, selected }: { label: string; selected: boolean }) => (
  <div
    className={cn(
      "flex items-center gap-2 rounded-md border border-border bg-muted/40 px-3 py-2 text-subtitle text-muted-foreground",
      selected && "ring-2 ring-ring ring-offset-2",
    )}
  >
    <ImageOff className="size-4 shrink-0" />
    <span className="truncate">{label}</span>
  </div>
);

const WorkspacePicture = ({
  alt,
  selected,
  sha,
}: {
  alt: string;
  selected: boolean;
  sha: string;
}) => {
  const [file, failed] = useWorkspaceFile(sha);

  if (file.kind === "ready") {
    return (
      <img
        alt={alt}
        className={cn("max-w-full rounded-md", selected && "ring-2 ring-ring ring-offset-2")}
        loading="lazy"
        onError={failed}
        src={file.url}
      />
    );
  }

  if (file.kind === "loading") {
    return <div className="h-40 w-full max-w-sm animate-pulse rounded-md bg-muted" />;
  }

  return <Missing label="This picture isn't on this device yet." selected={selected} />;
};

const ImageFigure = ({ element, selected }: { element: TElement; selected: boolean }) => {
  const sha = stringProp(element, "sha") ?? null;
  const url = stringProp(element, "url") ?? "";

  const body = () => {
    if (sha !== null) {
      return <WorkspacePicture alt={altText(element)} selected={selected} sha={sha} />;
    }

    if (isWebUrl(url)) {
      return <RemoteContentCard kind="image" selected={selected} url={url} />;
    }

    return <Missing label={`Missing image: ${url}`} selected={selected} />;
  };

  return (
    <figure className="group/image relative m-0 w-full" contentEditable={false}>
      {body()}
    </figure>
  );
};

export const ImageElement = (props: PlateElementProps) => {
  const selected = useSelected();

  return (
    <PlateElement {...props} className="py-2.5">
      <ImageFigure element={props.element} selected={selected} />
      {props.children}
    </PlateElement>
  );
};
