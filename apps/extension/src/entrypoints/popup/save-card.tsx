import { folderPaths } from "@repo/client/folder-paths";
import { isTagName } from "@repo/contract/knowledge/tag-grammar";
import { urlHost } from "@repo/contract/items/item-url";
import { Button } from "@repo/ui/components/button";
import { ComboboxChips, ComboboxSelect } from "@repo/ui/components/combobox";
import { Spinner } from "@repo/ui/components/spinner";
import { Textarea } from "@repo/ui/components/textarea";
import { ToggleChip, ToggleGroup } from "@repo/ui/components/toggle-group";
import { useEffect, useId, useRef, useState, useTransition } from "react";

import type { Filing, Outcome, Outline, Prefs, Subject, WorkerAsks } from "../../messages.ts";
import { INBOX, NO_FOLDER_LABEL, outcomeLine } from "../../outcome-copy.ts";

const NO_FOLDER = "";

const CAPTURES = [
  { label: "Page", value: "page" },
  { label: "Visible", value: "visible" },
  { label: "Full page", value: "full" },
  { label: "Area", value: "area" },
] as const;

type CaptureChoice = (typeof CAPTURES)[number]["value"];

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

type CardAsks = Pick<WorkerAsks, "file" | "shoot" | "selectArea" | "setPrefs" | "suggest">;

export interface SaveCardProps {
  readonly ask: CardAsks;
  readonly subject: Subject;
  readonly page: Subject | null;
  readonly outline: Outline;
  readonly prefs: Prefs;
  readonly close: () => void;
}

interface Landed {
  readonly outcome: Outcome;
  readonly place: string;
}

export const SaveCard = ({ ask, subject: first, page, outline, prefs, close }: SaveCardProps) => {
  const folders = folderPaths(outline.containers);

  const options = [
    { label: NO_FOLDER_LABEL, value: NO_FOLDER },
    ...folders.map((folder) => ({ label: folder.label, value: folder.id })),
  ];

  const remembered =
    prefs.folderId !== null && folders.some((folder) => folder.id === prefs.folderId)
      ? prefs.folderId
      : NO_FOLDER;

  const [subject, setSubject] = useState(first);

  const [capture, setCapture] = useState<CaptureChoice>(
    first.kind === "picture" ? "visible" : "page",
  );

  const [folderId, setFolderId] = useState(remembered);
  const [tags, setTags] = useState<string[]>([]);
  const [suggesting, setSuggesting] = useState(true);
  const touched = useRef({ folder: false, tags: false });

  useEffect(() => {
    let live = true;

    const fill = async () => {
      const suggestion = await ask.suggest(first);

      if (!live) {
        return;
      }

      const { parentId } = suggestion;

      if (
        !touched.current.folder &&
        parentId !== null &&
        outline.containers.some((container) => container.id === parentId)
      ) {
        setFolderId(parentId);
      }

      if (!touched.current.tags && suggestion.tags.length > 0) {
        setTags(suggestion.tags);
      }

      setSuggesting(false);
    };

    void fill();

    return () => {
      live = false;
    };
  }, [ask, first, outline]);
  const [note, setNote] = useState("");
  const [shotRefused, setShotRefused] = useState<Outcome | null>(null);
  const [landed, setLanded] = useState<Landed | null>(null);
  const [shooting, startShooting] = useTransition();
  const [saving, startSaving] = useTransition();
  const busy = shooting || saving;
  const folderField = useId();
  const tagsField = useId();
  const noteField = useId();

  const filing: Filing = { note, parentId: folderId === NO_FOLDER ? null : folderId, tags };

  const place =
    folderId === NO_FOLDER
      ? INBOX
      : (options.find((option) => option.value === folderId)?.label ?? INBOX);

  const choose = (choice: CaptureChoice) => {
    setShotRefused(null);
    setCapture(choice);

    if (choice === "page") {
      if (page !== null) {
        setSubject(page);
      }

      return;
    }

    if (choice === "area") {
      startShooting(async () => {
        if (await ask.selectArea(subject.tabId)) {
          close();
        }
      });

      return;
    }

    startShooting(async () => {
      const shot = await ask.shoot(subject.tabId, choice);

      if (shot.kind === "shot") {
        setSubject(shot.subject);
      } else {
        setShotRefused(shot);
      }
    });
  };

  const save = () => {
    startSaving(async () => {
      const outcome = await ask.file(subject, filing);
      setLanded({ outcome, place });

      if (outcome.kind !== "refused") {
        await ask.setPrefs({ ...prefs, folderId: filing.parentId });
      }
    });
  };

  if (landed !== null) {
    const line = outcomeLine(landed.outcome, landed.place);

    return (
      <p
        className="text-subtitle text-foreground"
        role={landed.outcome.kind === "refused" ? "alert" : "status"}
      >
        {line.text}
      </p>
    );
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
          value={[capture]}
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
      {shotRefused === null ? null : (
        <p className="text-body text-muted-foreground" role="alert">
          {outcomeLine(shotRefused).text}
        </p>
      )}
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
            touched.current.folder = true;
            setFolderId(picked);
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
            touched.current.tags = true;
            setTags(picked);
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
