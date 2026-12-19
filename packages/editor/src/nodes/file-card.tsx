import {
  Archive as FileArchiveIcon,
  File01 as FileIcon,
  File04 as FileTextIcon,
  Film01 as FilmIcon,
  Globe01 as GlobeIcon,
  Image01 as ImageIcon,
  MusicNote01 as MusicIcon,
} from "@untitledui/icons";
import type { IconProps } from "@repo/ui/lib/icon";

import { Button } from "@repo/ui/components/button";
import { toast } from "@repo/ui/lib/toast";
import { cn } from "@repo/ui/lib/cn";
import { saveBlob } from "@repo/ui/lib/save-blob";

import { getEditorHostIo } from "@repo/editor/host-io";
import { fileKindOf } from "@repo/contract/files/file-kind";
import type { BlobKind } from "@repo/contract/files/file-kind";

export const FileKindIcon = ({ name, ...props }: { name: string } & IconProps) => {
  const kind: BlobKind | null = fileKindOf(name);

  switch (kind) {
    case "audio": {
      return <MusicIcon {...props} />;
    }

    case "file": {
      return <FileArchiveIcon {...props} />;
    }

    case "html": {
      return <GlobeIcon {...props} />;
    }

    case "image": {
      return <ImageIcon {...props} />;
    }

    case "pdf": {
      return <FileTextIcon {...props} />;
    }

    case "video": {
      return <FilmIcon {...props} />;
    }

    case null: {
      return <FileIcon {...props} />;
    }

    default: {
      const exhaustive: never = kind;

      return exhaustive;
    }
  }
};

const download = async (readBlob: (sha: string) => Promise<Blob>, sha: string, name: string) => {
  try {
    saveBlob(await readBlob(sha), name);
  } catch {
    toast.error(`${name} isn't on this device yet. Try again once you're online.`);
  }
};

export const FileCard = ({
  sha,
  name,
  selected,
}: {
  sha: string;
  name: string;
  selected: boolean;
}) => {
  const { readBlob } = getEditorHostIo();

  return (
    <div
      data-file-card=""
      className={cn(
        "flex items-center gap-3 rounded-md border border-border bg-muted/40 px-3 py-2",
        selected && "ring-2 ring-ring ring-offset-2",
      )}
    >
      <FileKindIcon name={name} className="size-4 shrink-0 text-muted-foreground" />
      <p className="m-0 min-w-0 flex-1 truncate text-subtitle">{name}</p>
      {readBlob === null ? null : (
        <Button
          variant="secondary"
          size="compact"
          onClick={() => {
            void download(readBlob, sha, name);
          }}
        >
          Download
        </Button>
      )}
    </div>
  );
};
