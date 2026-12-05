import { folderPaths } from "@repo/client/folder-paths";
import { isTagName } from "@repo/contract/knowledge/tag-grammar";
import { urlHost } from "@repo/contract/items/item-url";
import { Button } from "@repo/ui/components/button";
import { ComboboxChips, ComboboxSelect } from "@repo/ui/components/combobox";
import { Spinner } from "@repo/ui/components/spinner";
import { Textarea } from "@repo/ui/components/textarea";
import { ToggleChip, ToggleGroup } from "@repo/ui/components/toggle-group";
import { useEffect, useId, useOptimistic, useState, useTransition } from "react";

import type {
  AskWorker,
  Filing,
  Outcome,
  Outline,
  Status,
  Subject,
  Suggestion,
} from "../../messages.ts";
import { INBOX, NO_FOLDER_LABEL } from "../../outcome-copy.ts";
import { Headline } from "./headline.tsx";

const NO_FOLDER = "";

const CAPTURES = [
  { label: "Page", value: "page" },
  { label: "Visible", value: "visible" },
  { label: "Full page", value: "full" },
  { label: "Area", value: "area" },
] as const;

type CaptureChoice = (typeof CAPTURES)[number]["value"];

const captureOf = (subject: Subject) => {
  switch (subject.kind) {
    case "page": {
      return "page" satisfies CaptureChoice;
    }

    case "address": {
      return null;
    }

    case "picture": {
      return subject.source === "image" ? null : subject.source;
    }

    default: {
      throw new Error(`unexpected ${String(subject satisfies never)}`);
    }
  }
};

const suggestedFolderOf = (suggestion: Suggestion | null, outline: Outline) => {
  const parentId = suggestion?.parentId ?? null;

  return parentId !== null && outline.containers.some((container) => container.id === parentId)
    ? parentId
    : null;
};

const tagOf = (typed: string) => {
  const tag = typed.trim().replace(/^#/u, "").replaceAll(/\s+/gu, "-");

  return isTagName(tag) ? tag : null;
};

const Preview = ({ subject }: { subject: Subject }) => {
  if (subject.kind === "picture") {
    return (
      <figure className="flex flex-col gap-2">
        <img
          alt="Preview"
          src={subject.dataUrl}
          className="max-h-40 w-full rounded-lg border border-border bg-hover object-contain"
        />
        <figcaption className="truncate text-body text-muted-foreground">
          {subject.title === "" ? subject.name : subject.title}
        </figcaption>
      </figure>
    );
  }

  return (
    <div className="flex min-w-0 flex-col gap-1">
      <p className="truncate text-subtitle font-semibold text-foreground">
        {subject.title === "" ? subject.url : subject.title}
      </p>
      <p className="truncate text-body text-muted-foreground">
        {urlHost(subject.url) ?? subject.url}
      </p>
    </div>
  );
};

export interface SaveCardProps {
  readonly ask: AskWorker;
  readonly subject: Subject;
  readonly page: Subject | null;
  readonly outline: Outline;
  readonly lastFolderId: string | null;
  readonly draft: Filing | null;
  readonly status: Status | null;
  readonly close: () => void;
}

type Refusal = Extract<Outcome, { kind: "refused" }>;

interface Landed {
  readonly outcome: Exclude<Outcome, Refusal>;
  readonly place: string;
}

interface FilingStart {
  readonly first: Subject;
  readonly outline: Outline;
  readonly lastFolderId: string | null;
  readonly draft: Filing | null;
}

const useFiling = (ask: AskWorker, { first, outline, lastFolderId, draft }: FilingStart) => {
  const folders = folderPaths(outline.containers);

  const options = [
    { label: NO_FOLDER_LABEL, value: NO_FOLDER },
    ...folders.map((folder) => ({ label: folder.label, value: folder.id })),
  ];

  const remembered =
    lastFolderId !== null && folders.some((folder) => folder.id === lastFolderId)
      ? lastFolderId
      : NO_FOLDER;

  const [suggestion, setSuggestion] = useState<Suggestion | null>(null);

  const [pickedFolderId, setPickedFolderId] = useState(
    draft === null ? null : (draft.parentId ?? NO_FOLDER),
  );

  const [pickedTags, setPickedTags] = useState(draft?.tags ?? null);
  const [note, setNote] = useState(draft?.note ?? "");

  useEffect(() => {
    if (draft !== null) {
      return;
    }

    let live = true;

    const fill = async () => {
      const suggested = await ask("suggest", { subject: first });

      if (live) {
        setSuggestion(suggested);
      }
    };

    void fill();

    return () => {
      live = false;
    };
  }, [ask, first, draft]);

  const folderId = pickedFolderId ?? suggestedFolderOf(suggestion, outline) ?? remembered;
  const tags = pickedTags ?? suggestion?.tags ?? [];

  return {
    filing: { note, parentId: folderId === NO_FOLDER ? null : folderId, tags } satisfies Filing,
    folderId,
    options,
    place:
      folderId === NO_FOLDER
        ? INBOX
        : (options.find((option) => option.value === folderId)?.label ?? INBOX),
    setNote,
    setPickedFolderId,
    setPickedTags,
    suggesting: draft === null && suggestion === null,
  };
};

export const SaveCard = ({
  ask,
  subject: first,
  page,
  outline,
  lastFolderId,
  draft,
  status,
  close,
}: SaveCardProps) => {
  const {
    filing,
    folderId,
    options,
    place,
    setNote,
    setPickedFolderId,
    setPickedTags,
    suggesting,
  } = useFiling(ask, { draft, first, lastFolderId, outline });

  const { note, tags } = filing;
  const [subject, setSubject] = useState(first);
  const [capture, setCapture] = useOptimistic<CaptureChoice | null>(captureOf(subject));
  const [refusal, setRefusal] = useState<Refusal | null>(null);
  const [landed, setLanded] = useState<Landed | null>(null);
  const [shooting, startShooting] = useTransition();
  const [saving, startSaving] = useTransition();
  const busy = shooting || saving;
  const folderField = useId();
  const tagsField = useId();
  const noteField = useId();

  const choose = (choice: CaptureChoice) => {
    setRefusal(null);

    if (choice === "page") {
      if (page !== null) {
        setSubject(page);
      }

      return;
    }

    if (choice === "area") {
      startShooting(async () => {
        setCapture(choice);

        if ((await ask("selectArea", { draft: filing, tabId: subject.tabId })) !== null) {
          close();
        }
      });

      return;
    }

    startShooting(async () => {
      setCapture(choice);
      const shot = await ask("shoot", { area: choice, tabId: subject.tabId });

      if (shot.kind === "shot") {
        setSubject(shot.subject);
      } else {
        setRefusal(shot);
      }
    });
  };

  const save = () => {
    setRefusal(null);
    startSaving(async () => {
      const outcome = await ask("file", { filing, subject });

      if (outcome.kind === "refused") {
        setRefusal(outcome);

        return;
      }

      setLanded({ outcome, place });
      await ask("setPrefs", { folderId: filing.parentId });
    });
  };

  if (landed !== null) {
    return <Headline outcome={landed.outcome} place={landed.place} status={status} />;
  }

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      {page === null ? null : (
        <ToggleGroup<CaptureChoice>
          aria-label="What to save"
          value={capture === null ? [] : [capture]}
          onValueChange={(next) => {
            const [picked] = next;

            if (picked !== undefined) {
              choose(picked);
            }
          }}
        >
          {CAPTURES.map((choice) => (
            <ToggleChip key={choice.value} value={choice.value} disabled={busy}>
              {choice.label}
            </ToggleChip>
          ))}
        </ToggleGroup>
      )}
      {shooting ? (
        <p className="flex items-center gap-2 text-body text-muted-foreground">
          <Spinner />
          Capturing…
        </p>
      ) : (
        <Preview subject={subject} />
      )}
      {refusal === null ? null : <Headline outcome={refusal} status={status} />}
      <div className="flex flex-col gap-1.5">
        <label className="text-body text-muted-foreground" htmlFor={folderField}>
          Folder
        </label>
        <ComboboxSelect
          id={folderField}
          aria-label="Folder"
          options={options}
          value={folderId}
          empty="No folder by that name"
          onValueChange={(picked) => {
            setPickedFolderId(picked);
          }}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label className="text-body text-muted-foreground" htmlFor={tagsField}>
          Tags
        </label>
        <ComboboxChips
          id={tagsField}
          aria-label="Tags"
          options={[...new Set([...outline.tags, ...tags])].map((tag) => ({
            label: `#${tag}`,
            value: tag,
          }))}
          values={tags}
          placeholder="Add a tag"
          empty="Type a tag to add it"
          made={(typed) => {
            const tag = tagOf(typed);

            return tag === null ? null : { label: `Add #${tag}`, value: tag };
          }}
          onValuesChange={(picked) => {
            setPickedTags(picked);
          }}
        />
        {suggesting ? (
          <p className="flex items-center gap-2 text-caption text-muted-foreground">
            <Spinner />
            Suggesting a folder and tags…
          </p>
        ) : null}
      </div>
      <div className="flex flex-col gap-1.5">
        <label className="text-body text-muted-foreground" htmlFor={noteField}>
          Note
        </label>
        <Textarea
          id={noteField}
          placeholder="Why you're keeping it"
          value={note}
          className="min-h-[60px]"
          onChange={(event) => {
            setNote(event.target.value);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
              event.preventDefault();
              save();
            }
          }}
        />
      </div>
      <Button type="submit" disabled={busy} autoFocus>
        {saving ? "Saving…" : `Save to ${place}`}
      </Button>
    </form>
  );
};
