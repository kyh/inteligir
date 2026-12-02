import { savesWaiting } from "@repo/client/waiting-saves";
import { isWebUrl } from "@repo/contract/items/item-url";
import { fieldLine } from "@repo/contract/items/saved-facts";
import { Button } from "@repo/ui/components/button";
import { Spinner } from "@repo/ui/components/spinner";
import { Switch } from "@repo/ui/components/switch";
import { Crop01, Expand01, Monitor01 } from "@untitledui/icons";
import { Suspense, use, useState, useTransition } from "react";

import { UNFILED } from "../../messages.ts";
import type {
  HeldSaves,
  Outcome,
  Outline,
  Prefs,
  ShotArea,
  Status,
  Subject,
  WorkerAsks,
} from "../../messages.ts";
import { outcomeLine } from "../../outcome-copy.ts";
import { SaveCard } from "./save-card.tsx";

const UNSUPPORTED: Outcome = { kind: "refused", reason: "unsupported-page" };

export interface ActiveTab {
  readonly id: number;
  readonly title: string | undefined;
  readonly url: string | undefined;
}

type Opening =
  | { readonly kind: "saved"; readonly answer: Outcome; readonly tabId: number | null }
  | {
      readonly kind: "card";
      readonly subject: Subject | null;
      readonly page: Subject | null;
      readonly outline: Outline;
    };

type OpenedSave = Opening & {
  readonly status: Status | null;
  readonly held: HeldSaves;
  readonly prefs: Prefs;
};

const NONE_HELD: HeldSaves = { refused: [], waiting: 0 };
const NO_OUTLINE: Outline = { containers: [], tags: [] };

const pageOf = (tab: ActiveTab | null) =>
  tab === null || tab.url === undefined || !isWebUrl(tab.url)
    ? null
    : ({
        kind: "page",
        tabId: tab.id,
        title: fieldLine(tab.title ?? null) ?? "",
        url: tab.url,
      } satisfies Subject);

type OpeningAsks = Pick<WorkerAsks, "save" | "status" | "saves" | "held" | "prefs" | "outline">;

const opening = async (tab: ActiveTab | null, ask: OpeningAsks, prefs: Prefs) => {
  const held = await ask.held();

  if (held !== null || prefs.askFirst) {
    const page = pageOf(tab);

    return {
      kind: "card",
      outline: (await ask.outline()) ?? NO_OUTLINE,
      page: held === null || held.tabId === page?.tabId ? page : null,
      subject: held ?? page,
    } satisfies Opening;
  }

  return {
    answer: tab === null ? UNSUPPORTED : await ask.save(tab.id),
    kind: "saved",
    tabId: tab?.id ?? null,
  } satisfies Opening;
};

export const saveOpenedTab = async (
  activeTab: () => Promise<ActiveTab | null>,
  ask: OpeningAsks,
) => {
  const [tab, prefs] = await Promise.all([activeTab(), ask.prefs()]);
  const [opened, status] = await Promise.all([opening(tab, ask, prefs), ask.status()]);

  return {
    ...opened,
    held: (await ask.saves()) ?? NONE_HELD,
    prefs,
    status,
  } satisfies OpenedSave;
};

type RefusedAsks = Pick<WorkerAsks, "retry" | "discard">;

type PopupAsks = RefusedAsks &
  Pick<WorkerAsks, "file" | "shoot" | "selectArea" | "setPrefs" | "suggest">;

export interface PopupProps {
  ask: PopupAsks;
  opened: Promise<OpenedSave>;
  close: () => void;
}

const Saving = () => (
  <p className="flex items-center gap-2 text-subtitle text-foreground">
    <Spinner />
    Saving…
  </p>
);

const Headline = ({ outcome, status }: { outcome: Outcome; status: Status | null }) => {
  const line = outcomeLine(outcome);

  if (line.signIn && status !== null) {
    return (
      <a
        className="text-subtitle text-foreground underline"
        href={status.signInUrl}
        rel="noreferrer"
        target="_blank"
      >
        {line.text}
      </a>
    );
  }

  if (outcome.kind === "saved") {
    return (
      <div className="flex flex-col gap-1">
        <p className="text-subtitle text-foreground">{line.text}</p>
        <p className="truncate text-body text-muted-foreground">{outcome.title}</p>
      </div>
    );
  }

  return (
    <p
      className="text-subtitle text-foreground"
      role={outcome.kind === "refused" ? "alert" : "status"}
    >
      {line.text}
    </p>
  );
};

const HeldSavesList = ({ ask, first }: { ask: RefusedAsks; first: HeldSaves }) => {
  const [held, setHeld] = useState(first);
  const [asking, startAsking] = useTransition();

  const act = (asked: () => Promise<HeldSaves | null>) => {
    startAsking(async () => {
      const left = await asked();

      if (left !== null) {
        setHeld(left);
      }
    });
  };

  if (held.refused.length === 0 && held.waiting === 0) {
    return null;
  }

  return (
    <section className="flex flex-col gap-3 border-t border-border pt-3">
      {held.refused.length === 0 ? null : (
        <>
          <h2 className="text-body text-muted-foreground">Didn&rsquo;t reach your library</h2>
          <ul className="flex flex-col gap-3">
            {held.refused.map((save) => (
              <li className="flex flex-col gap-1" key={save.opId}>
                <p className="truncate text-body text-foreground">{save.name}</p>
                <p className="text-body text-muted-foreground">{save.message}</p>
                <div className="flex gap-2">
                  <Button
                    disabled={asking}
                    variant="tertiary"
                    onClick={() => {
                      act(async () => await ask.retry(save.opId));
                    }}
                  >
                    Try again
                  </Button>
                  <Button
                    disabled={asking}
                    variant="ghost"
                    onClick={() => {
                      act(async () => await ask.discard(save.opId));
                    }}
                  >
                    Let it go
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
      {held.waiting === 0 ? null : (
        <output className="text-body text-muted-foreground">{savesWaiting(held.waiting)}</output>
      )}
    </section>
  );
};

const SHOTS = [
  { area: "visible", icon: Monitor01, label: "Visible" },
  { area: "full", icon: Expand01, label: "Full page" },
] as const satisfies readonly { area: ShotArea; icon: unknown; label: string }[];

const Captures = ({
  ask,
  tabId,
  close,
}: {
  ask: Pick<WorkerAsks, "file" | "shoot" | "selectArea">;
  tabId: number;
  close: () => void;
}) => {
  const [said, setSaid] = useState<Outcome | null>(null);
  const [shooting, startShooting] = useTransition();

  const shoot = (area: ShotArea) => {
    setSaid(null);
    startShooting(async () => {
      const shot = await ask.shoot(tabId, area);
      setSaid(shot.kind === "shot" ? await ask.file(shot.subject, UNFILED) : shot);
    });
  };

  return (
    <section className="flex flex-col gap-2 border-t border-border pt-3">
      <h2 className="text-body text-muted-foreground">Screenshot</h2>
      <div className="flex gap-1">
        {SHOTS.map((shot) => (
          <Button
            key={shot.area}
            variant="tertiary"
            size="compact"
            leadingIcon={shot.icon}
            disabled={shooting}
            onClick={() => {
              shoot(shot.area);
            }}
          >
            {shot.label}
          </Button>
        ))}
        <Button
          variant="tertiary"
          size="compact"
          leadingIcon={Crop01}
          disabled={shooting}
          onClick={() => {
            startShooting(async () => {
              if (await ask.selectArea(tabId)) {
                close();
              }
            });
          }}
        >
          Area
        </Button>
      </div>
      {shooting ? (
        <p className="flex items-center gap-2 text-body text-muted-foreground">
          <Spinner />
          Capturing…
        </p>
      ) : null}
      {said === null ? null : (
        <p
          className="text-body text-muted-foreground"
          role={said.kind === "refused" ? "alert" : "status"}
        >
          {outcomeLine(said).text}
        </p>
      )}
    </section>
  );
};

const AskFirst = ({ ask, first }: { ask: Pick<WorkerAsks, "setPrefs">; first: Prefs }) => {
  const [prefs, setPrefs] = useState(first);

  return (
    <section className="-mx-2.5 border-t border-border pt-3">
      <Switch
        label="Choose folder and tags before saving"
        checked={prefs.askFirst}
        onCheckedChange={(askFirst) => {
          const next = { ...prefs, askFirst };
          setPrefs(next);
          void ask.setPrefs(next);
        }}
      />
    </section>
  );
};

const Lead = ({ ask, open, close }: { ask: PopupAsks; open: OpenedSave; close: () => void }) => {
  if (open.kind === "saved") {
    return (
      <>
        <Headline outcome={open.answer} status={open.status} />
        {open.tabId === null || open.answer.kind === "refused" ? null : (
          <Captures ask={ask} tabId={open.tabId} close={close} />
        )}
      </>
    );
  }

  return open.subject === null ? (
    <Headline outcome={UNSUPPORTED} status={open.status} />
  ) : (
    <SaveCard
      ask={ask}
      close={close}
      outline={open.outline}
      page={open.page}
      prefs={open.prefs}
      subject={open.subject}
    />
  );
};

const Opened = ({ ask, opened, close }: PopupProps) => {
  const open = use(opened);
  const { held, prefs, status } = open;
  const account = status?.account ?? null;

  return (
    <>
      <Lead ask={ask} open={open} close={close} />
      {account === null ? null : (
        <>
          <p className="truncate text-body text-muted-foreground">{`Signed in as ${account.email}`}</p>
          <a
            className="text-body text-muted-foreground underline"
            href={account.libraryUrl}
            rel="noreferrer"
            target="_blank"
          >
            Open your library
          </a>
        </>
      )}
      <HeldSavesList ask={ask} first={held} />
      {account === null ? null : <AskFirst ask={ask} first={prefs} />}
    </>
  );
};

export const Popup = ({ ask, opened, close }: PopupProps) => (
  <main className="flex w-80 flex-col gap-3 bg-background p-4 text-foreground">
    <Suspense fallback={<Saving />}>
      <Opened ask={ask} opened={opened} close={close} />
    </Suspense>
  </main>
);
