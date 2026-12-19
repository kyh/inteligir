import type { BlobKind } from "@repo/contract/files/file-kind";
import { titleKey } from "@repo/contract/workspace/derive-file";

import type { WorkspaceLookup } from "./workspace-links.ts";

export interface LookupAsks {
  readonly titleKeys: ReadonlySet<string>;
  readonly fileIds: ReadonlySet<string>;
  readonly shas: ReadonlySet<string>;
}

export interface LookupAnswers {
  readonly titled: ReadonlyMap<string, { readonly fileId: string; readonly title: string } | null>;
  readonly titles: ReadonlyMap<string, string | null>;
  readonly fileKinds: ReadonlyMap<string, BlobKind | null>;
}

interface Asked {
  readonly titleKeys: Set<string>;
  readonly fileIds: Set<string>;
  readonly shas: Set<string>;
}

const noAsks = () =>
  ({ fileIds: new Set(), shas: new Set(), titleKeys: new Set() }) satisfies Asked;

const NO_ANSWERS: LookupAnswers = { fileKinds: new Map(), titled: new Map(), titles: new Map() };

const answering = (answers: LookupAnswers, asked: Asked) => {
  const carried = new Map<string, string>();

  for (const held of answers.titled.values()) {
    if (held !== null) {
      carried.set(held.fileId, held.title);
    }
  }

  return {
    fileKind: (sha) => {
      const kind = answers.fileKinds.get(sha);

      if (kind === undefined) {
        asked.shas.add(sha);
      }

      return kind ?? null;
    },
    fileByTitle: (title) => {
      const key = titleKey(title);

      if (key === "") {
        return null;
      }

      const held = answers.titled.get(key);

      if (held === undefined) {
        asked.titleKeys.add(key);
      }

      return held?.fileId ?? null;
    },
    title: (fileId) => {
      if (answers.titles.has(fileId)) {
        return answers.titles.get(fileId) ?? null;
      }

      const title = carried.get(fileId);

      if (title === undefined) {
        asked.fileIds.add(fileId);
      }

      return title ?? null;
    },
  } satisfies WorkspaceLookup;
};

const joined = (known: LookupAnswers, read: LookupAnswers) =>
  ({
    fileKinds: new Map([...known.fileKinds, ...read.fileKinds]),
    titled: new Map([...known.titled, ...read.titled]),
    titles: new Map([...known.titles, ...read.titles]),
  }) satisfies LookupAnswers;

export const readInOneRound = async <T>(
  read: (lookup: WorkspaceLookup) => T,
  answer: (asks: LookupAsks) => Promise<LookupAnswers>,
  known: LookupAnswers = NO_ANSWERS,
) => {
  const asked = noAsks();
  const first = read(answering(known, asked));

  if (asked.titleKeys.size + asked.fileIds.size + asked.shas.size === 0) {
    return { unanswered: asked, value: first } satisfies {
      readonly value: T;
      readonly unanswered: LookupAsks;
    };
  }

  const answers = joined(known, await answer(asked));
  const unanswered = noAsks();

  return { unanswered, value: read(answering(answers, unanswered)) } satisfies {
    readonly value: T;
    readonly unanswered: LookupAsks;
  };
};
