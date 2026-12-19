import type { JsonValue } from "@repo/contract/workspace/canonical-json";
import type { PropertyDef } from "@repo/contract/workspace/properties";
import { Input } from "@repo/ui/components/input";
import { Popover, PopoverContent, PopoverTrigger } from "@repo/ui/components/popover";
import { X as RemoveIcon } from "@untitledui/icons";
import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { z } from "zod";

import { useViewHost } from "../view-host.tsx";
import type { FoundFile } from "../view-host.tsx";

type RelationDef = Extract<PropertyDef, { type: "relation" }>;

const RelatedTitlesContext = createContext<ReadonlyMap<string, string>>(new Map());

/** The titles of files a relation may point at, from whatever the page around it has read. */
export const RelatedTitlesProvider = ({
  titles,
  children,
}: {
  titles: ReadonlyMap<string, string>;
  children: ReactNode;
}) => <RelatedTitlesContext value={titles}>{children}</RelatedTitlesContext>;

const relatedIds = (value: JsonValue | undefined) =>
  z.array(z.string()).safeParse(value).data ?? [];

const RelatedChip = ({ title, onRemove }: { title: string; onRemove?: () => void }) => (
  <span className="inline-flex h-5 max-w-full items-center gap-1 truncate rounded-[4px] bg-muted px-1.5 text-caption underline decoration-border underline-offset-2">
    <span className="truncate">{title}</span>
    {onRemove === undefined ? null : (
      <button
        type="button"
        aria-label={`Remove ${title}`}
        className="-mr-1 rounded-sm text-muted-foreground hover:text-foreground"
        onClick={onRemove}
      >
        <RemoveIcon aria-hidden className="size-3" />
      </button>
    )}
  </span>
);

const titleIn = (titles: ReadonlyMap<string, string>, id: string) => {
  const title = titles.get(id) ?? "";

  return title === "" ? "Untitled" : title;
};

/** A relation as it reads in a cell: the titles of the files it points at, each opening it. */
export const RelationValue = ({ value }: { value: JsonValue | undefined }) => {
  const titles = useContext(RelatedTitlesContext);
  const host = useViewHost();

  return (
    <span className="flex min-w-0 flex-wrap gap-1">
      {relatedIds(value).map((id) => (
        <button
          key={id}
          type="button"
          className="min-w-0"
          onClick={(event) => {
            event.stopPropagation();
            host.openFile(id);
          }}
        >
          <RelatedChip title={titleIn(titles, id)} />
        </button>
      ))}
    </span>
  );
};

const FIND_PAUSE_MS = 150;

const useFound = (words: string, folderId: string | null, open: boolean) => {
  const host = useViewHost();
  const [found, setFound] = useState<readonly FoundFile[]>([]);

  useEffect(() => {
    if (!open) {
      return;
    }

    let current = true;

    const pause = setTimeout(() => {
      void host
        .findFiles(words.trim(), folderId)
        .then((files) => {
          if (current) {
            setFound(files);
          }

          return null;
        })
        .catch(() => null);
    }, FIND_PAUSE_MS);

    return () => {
      current = false;
      clearTimeout(pause);
    };
  }, [host, words, folderId, open]);

  return found;
};

/** A relation edited: its files as removable chips, and a search to point at more. */
export const RelationEditor = ({
  def,
  label,
  value,
  onCommit,
}: {
  def: RelationDef;
  label: string;
  value: JsonValue | undefined;
  onCommit: (next: JsonValue | null) => void;
}) => {
  const titles = useContext(RelatedTitlesContext);
  const [open, setOpen] = useState(false);
  const [words, setWords] = useState("");
  // Files picked here, so their titles show before the page reads them again.
  const [picked, setPicked] = useState<ReadonlyMap<string, string>>(new Map());
  const found = useFound(words, def.folderId, open);
  const chosen = relatedIds(value);

  const titleOf = (id: string) => picked.get(id) ?? titleIn(titles, id);

  const commit = (ids: readonly string[]) => {
    onCommit(ids.length === 0 ? null : [...ids]);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        aria-label={label}
        className="flex min-h-7 w-full flex-wrap items-center gap-1 rounded-md px-1.5 text-left text-body hover:bg-hover"
      >
        {chosen.length === 0 ? (
          <span className="text-muted-foreground">Empty</span>
        ) : (
          chosen.map((id) => <RelatedChip key={id} title={titleOf(id)} />)
        )}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72 gap-1 rounded-2xl p-1.5">
        {chosen.length === 0 ? null : (
          <div className="flex flex-wrap gap-1 p-1">
            {chosen.map((id) => (
              <RelatedChip
                key={id}
                title={titleOf(id)}
                onRemove={() => {
                  commit(chosen.filter((held) => held !== id));
                }}
              />
            ))}
          </div>
        )}
        <Input
          autoFocus
          value={words}
          placeholder="Find a file"
          aria-label={`${label} file`}
          onChange={(event) => {
            setWords(event.target.value);
          }}
          className="h-8"
        />
        <div className="flex max-h-64 flex-col overflow-y-auto">
          {found
            .filter((file) => !chosen.includes(file.id))
            .map((file) => (
              <button
                key={file.id}
                type="button"
                className="flex h-8 items-center rounded-md px-1.5 text-left text-body hover:bg-hover"
                onClick={() => {
                  setPicked((held) => new Map([...held, [file.id, file.title]]));
                  commit([...chosen, file.id]);
                }}
              >
                <span className="truncate">{file.title || "Untitled"}</span>
              </button>
            ))}
        </div>
      </PopoverContent>
    </Popover>
  );
};
