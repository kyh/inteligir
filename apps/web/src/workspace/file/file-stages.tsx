import type { WorkspaceFileFields } from "@repo/contract/workspace/workspace-file";
import { shownTitle } from "@repo/contract/files/file-name";
import { Button } from "@repo/ui/components/button";
import { useQuery } from "@tanstack/react-query";
import { LinkExternal01 as ExternalLinkIcon, Paperclip as PaperclipIcon } from "@untitledui/icons";

import { fileUrl } from "../cloud/workspace-files.ts";
import { useWorkspaceQueries } from "../cloud/workspace-context.tsx";
import { useWorkspaceCommands } from "../workspace/workspace-commands-context.tsx";
import { readingNotice } from "../workspace/file-labels.ts";
import { PdfStage } from "./pdf/pdf-stage.tsx";
import { SaveFile } from "./save-file.tsx";

export const FilePane = ({ fields, title }: { fields: WorkspaceFileFields; title: string }) =>
  fields.originalSha === null ? null : (
    <div className="flex h-[45vh] shrink-0 justify-center border-b border-border p-3 lg:h-auto lg:w-1/2 lg:border-r lg:border-b-0">
      <img
        alt={title}
        src={fileUrl(fields.originalSha, fields.originalName)}
        className="max-h-full max-w-full rounded-md object-contain"
      />
    </div>
  );

export const FileStage = ({ fields, title }: { fields: WorkspaceFileFields; title: string }) => {
  const sha = fields.originalSha;

  if (sha === null) {
    return null;
  }

  const url = fileUrl(sha, fields.originalName);

  switch (fields.kind) {
    case "image": {
      return (
        <div className="flex justify-center px-8 pt-4">
          <img
            alt={title}
            src={url}
            className="max-h-[70vh] max-w-full rounded-md object-contain"
          />
        </div>
      );
    }

    case "pdf": {
      return <PdfStage key={sha} name={fields.originalName} sha={sha} title={title} />;
    }

    case "video": {
      return (
        <div className="flex justify-center px-8 pt-4">
          {/* oxlint-disable-next-line jsx-a11y/media-has-caption -- a person's own recording has no caption track to offer */}
          <video controls src={url} className="max-h-[70vh] max-w-full rounded-md" />
        </div>
      );
    }

    case "audio": {
      return (
        <div className="px-8 pt-4">
          {/* oxlint-disable-next-line jsx-a11y/media-has-caption -- a person's own recording has no caption track to offer */}
          <audio controls src={url} className="w-full" />
        </div>
      );
    }

    case "html": {
      return (
        <div className="px-8 pt-4">
          <iframe
            sandbox=""
            referrerPolicy="no-referrer"
            src={url}
            title={title}
            className="h-[75vh] w-full rounded-md border border-border bg-white"
          />
        </div>
      );
    }

    case "file":
    case "folder":
    case "url":
    case "md": {
      return (
        <div className="px-8 pt-4">
          <SaveFile
            sha={sha}
            name={fields.originalName ?? title}
            label={`Download ${fields.originalName ?? "the file"}`}
          />
        </div>
      );
    }

    default: {
      throw new Error(`unexpected ${String(fields.kind satisfies never)}`);
    }
  }
};

export const SourceHeader = ({ fields }: { fields: WorkspaceFileFields }) => {
  const { url } = fields;

  if (url === null) {
    return null;
  }

  return (
    <div className="flex items-center gap-2 px-8 pt-4 text-body text-muted-foreground">
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-w-0 items-center gap-1 truncate underline-offset-2 hover:underline"
      >
        <span className="truncate">{fields.site ?? url}</span>
        <ExternalLinkIcon className="size-3.5 shrink-0" />
      </a>
    </div>
  );
};

export const ReadingNotice = ({ fields }: { fields: WorkspaceFileFields }) => {
  const { reading } = fields;
  const notice = readingNotice(reading);

  return notice === null ? null : (
    <p className="m-0 px-8 pt-3 text-body text-muted-foreground" data-reading={reading.state}>
      {notice}
    </p>
  );
};

export const Attachments = ({ fileId }: { fileId: string }) => {
  const commands = useWorkspaceCommands();
  const files = useQuery(useWorkspaceQueries().attachments(fileId)).data?.files ?? [];

  if (files.length === 0) {
    return null;
  }

  return (
    <ul aria-label="Attachments" className="m-0 flex list-none flex-wrap gap-2 px-8 pt-4">
      {files.map((attached) => (
        <li key={attached.id}>
          <Button
            variant="secondary"
            size="compact"
            onClick={() => {
              commands.openFile(attached.id);
            }}
          >
            <PaperclipIcon />
            {shownTitle(attached.title)}
          </Button>
        </li>
      ))}
    </ul>
  );
};
