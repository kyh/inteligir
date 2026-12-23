import { BLOB_MAX_BYTES } from "@repo/contract/workspace/workspace-blobs";
import { fieldLine, savedFacts } from "@repo/contract/files/saved-facts";
import { coverPicture, deviceKeepsReading, preferredText } from "@repo/contract/files/link-fill";
import { namesPrivateSpace } from "@repo/contract/files/host-names";
import type { originalFileName } from "@repo/contract/files/file-name";
import { isWebUrl } from "@repo/contract/files/file-url";
import { sniffMedia } from "@repo/contract/files/sniff-media";
import { outcomeOf } from "@repo/contract/rpc/call-outcome";
import type { CallOutcome, WaitsFor } from "@repo/contract/rpc/call-outcome";
import { uuidV7 } from "@repo/contract/workspace/uuid-v7";
import { QuotaError } from "@repo/contract/rpc/v1-errors";
import { readHtml } from "@repo/page-reader/read-html";

import type { CapturedPage } from "#/capture/captured-page.ts";
import { UNFILED } from "#/messages.ts";
import type { Filing, Outcome, OutcomeReason } from "#/messages.ts";
import { CAPTURE_DEADLINE_MS, COPY_DEADLINE_MS, COVER_TRIES } from "./capture-tab.ts";
import { sendFile } from "./cloud.ts";
import type { Cloud, Saved } from "./cloud.ts";
import { accountGone, filingMissedOn, keepSave, linkOf, sendKept } from "./save-queue.ts";
import type { QueuedSave } from "./save-queue.ts";
import type { Session, SignIn } from "./sign-in.ts";

export interface SaveDeps {
  readonly cloud: (session: Session) => Cloud;
  readonly signIn: () => Promise<SignIn>;
  readonly capture: (tabId: number) => Promise<CapturedPage | null>;
  readonly copy: (tabId: number) => Promise<string | null>;
  readonly fetchCover: (url: string) => Promise<Uint8Array<ArrayBuffer> | null>;
  readonly now: () => number;
  readonly randomBytes: (length: number) => Uint8Array;
  readonly newBlockId: () => string;
}

export interface TabFacts {
  readonly id: number;
  readonly title: string | undefined;
  readonly url: string | undefined;
}

const refused = (reason: OutcomeReason) => ({ kind: "refused", reason }) satisfies Outcome;

const refusedByWorkspace = (message: string) =>
  ({
    kind: "refused",
    message,
    reason: "workspace",
  }) satisfies Outcome;

const said = (outcome: CallOutcome<Saved>, filingMissed: boolean) => {
  switch (outcome.kind) {
    case "answered": {
      const { title } = outcome.answer.file.card;

      return (
        outcome.answer.created
          ? { created: true, kind: "saved", title }
          : { created: false, filingMissed, kind: "saved", title }
      ) satisfies Outcome;
    }

    case "wait": {
      return { kind: "queued", waitsFor: outcome.for } satisfies Outcome;
    }

    case "refused": {
      return refusedByWorkspace(outcome.message);
    }

    case "gone": {
      return refused("not-connected");
    }

    default: {
      throw new Error(`unexpected ${String(outcome satisfies never)}`);
    }
  }
};

const waitsForSignIn = async (queued: QueuedSave) => {
  await keepSave(queued);

  return { kind: "queued", waitsFor: "sign-in" } satisfies Outcome;
};

const readCapture = (deps: SaveDeps, html: string, url: string) => {
  try {
    const read = readHtml({ html, prefer: preferredText(url), url }, deps.newBlockId);

    return deviceKeepsReading(read) ? read : null;
  } catch {
    return null;
  }
};

const refusesReading = (outcome: CallOutcome<Saved>) =>
  outcome.kind === "refused" && outcome.code !== QuotaError.code;

const NO_COVER = { answer: null, kind: "answered" } as const;

const keepCover = async (
  deps: SaveDeps,
  cloud: Cloud,
  pageUrl: string,
  candidates: readonly string[],
) => {
  for (const candidate of [...new Set(candidates)].slice(0, COVER_TRIES)) {
    if (!namesPrivateSpace(pageUrl) && namesPrivateSpace(candidate)) {
      continue;
    }

    const bytes = await deps.fetchCover(candidate);
    const cover = bytes === null ? null : coverPicture(bytes);

    if (bytes === null || cover === null) {
      continue;
    }

    const kept = await sendFile(cloud, bytes, cover.mime);

    return kept.kind === "refused" ? NO_COVER : kept;
  }

  return NO_COVER;
};

const noteOf = (filing: Filing) => (filing.note.trim() === "" ? undefined : filing.note);

const filed = (filing: Filing) =>
  filing.parentId === null && noteOf(filing) === undefined ? undefined : filing;

const queuedFor = (
  deps: SaveDeps,
  email: string,
  page: { readonly title: string; readonly url: string },
  filing: Filing,
) => {
  const now = deps.now();

  return {
    id: uuidV7(now, deps.randomBytes(16)),
    opId: uuidV7(now, deps.randomBytes(16)),
    payload: { ...page, email, filing: filed(filing) },
    refused: null,
    savedAt: now,
  } satisfies QueuedSave;
};

export interface TabSave {
  readonly tab: TabFacts;
  readonly filing?: Filing | undefined;
}

const inTime = async <T>(work: Promise<T>, deadlineMs: number) => {
  let timer: ReturnType<typeof setTimeout> | undefined;

  // oxlint-disable-next-line promise/avoid-new -- a timer answers through a callback, which only a promise hands to the race
  const late = new Promise<null>((resolve) => {
    timer = setTimeout(() => {
      resolve(null);
    }, deadlineMs);
  });

  try {
    return await Promise.race([work, late]);
  } finally {
    clearTimeout(timer);
  }
};

const COPY_NAME = "page.html";

// The full-page copy is extra: a copy that fails or is too large leaves the save as it was.
const keepCopy = async (
  deps: SaveDeps,
  cloud: Cloud,
  outcome: CallOutcome<Saved>,
  copy: Promise<string | null>,
) => {
  if (outcome.kind !== "answered" || !outcome.answer.created) {
    return;
  }

  const html = await copy;
  const bytes = html === null ? null : new TextEncoder().encode(html);

  if (bytes === null || bytes.length > BLOB_MAX_BYTES) {
    return;
  }

  const stored = await sendFile(cloud, bytes, "text/html");

  if (stored.kind !== "answered") {
    return;
  }

  const now = deps.now();

  await outcomeOf(
    async () =>
      await cloud.addFile({
        id: uuidV7(now, deps.randomBytes(16)),
        name: COPY_NAME,
        opId: uuidV7(now, deps.randomBytes(16)),
        ownerId: outcome.answer.file.id,
        parentId: null,
        savedAt: now,
        sha: stored.answer,
        title: "Saved page",
      }),
  );
};

export const saveTab = async (deps: SaveDeps, args: TabSave) => {
  const signIn = await deps.signIn();

  if (signIn.kind === "none") {
    return refused("not-connected");
  }

  const { tab } = args;
  const filing = args.filing ?? UNFILED;

  if (tab.url === undefined || !isWebUrl(tab.url)) {
    return refused("unsupported-page");
  }

  if (signIn.kind === "signed-out") {
    return await waitsForSignIn(
      queuedFor(
        deps,
        signIn.email,
        { title: fieldLine(tab.title ?? null) ?? "", url: tab.url },
        filing,
      ),
    );
  }

  const { session } = signIn;
  const copy = inTime(deps.copy(tab.id), COPY_DEADLINE_MS);
  const page = await inTime(deps.capture(tab.id), CAPTURE_DEADLINE_MS);
  const url = page !== null && isWebUrl(page.url) ? page.url : tab.url;

  const queued = queuedFor(
    deps,
    session.email,
    { title: fieldLine(page?.title ?? null) ?? fieldLine(tab.title ?? null) ?? "", url },
    filing,
  );

  const html = page?.html ?? null;
  const read = html === null ? null : readCapture(deps, html, url);
  const cloud = deps.cloud(session);
  const saveLink = async () => await outcomeOf(async () => await cloud.saveLink(linkOf(queued)));

  const outcome = await sendKept(queued, async () => {
    if (read === null) {
      return await saveLink();
    }

    const cover = await keepCover(deps, cloud, url, read.facts.images);

    if (cover.kind !== "answered") {
      return cover;
    }

    const reading = await outcomeOf(
      async () =>
        await cloud.save({
          article: [...read.article.blocks],
          coverSha: cover.answer,
          facts: savedFacts(read.facts),
          parentId: filing.parentId,
          id: queued.id,
          opId: queued.opId,
          savedAt: queued.savedAt,
          title: fieldLine(read.facts.title) ?? queued.payload.title,
          url,
          note: noteOf(filing),
        }),
    );

    return refusesReading(reading) ? await saveLink() : reading;
  });

  await keepCopy(deps, cloud, outcome, copy);

  return said(outcome, await filingMissedOn(cloud, outcome, filing));
};

export const saveAddress = async (deps: SaveDeps, url: string, filing: Filing = UNFILED) => {
  const signIn = await deps.signIn();

  switch (signIn.kind) {
    case "none": {
      return refused("not-connected");
    }

    case "signed-out": {
      return await waitsForSignIn(queuedFor(deps, signIn.email, { title: "", url }, filing));
    }

    case "signed-in": {
      const queued = queuedFor(deps, signIn.session.email, { title: "", url }, filing);
      const cloud = deps.cloud(signIn.session);

      const outcome = await sendKept(
        queued,
        async () => await outcomeOf(async () => await cloud.saveLink(linkOf(queued))),
      );

      return said(outcome, await filingMissedOn(cloud, outcome, filing));
    }

    default: {
      throw new Error(`unexpected ${String(signIn satisfies never)}`);
    }
  }
};

const PICTURE_WAITS = {
  connection: "needs-connection",
  "sign-in": "signed-out",
  update: "update-extension",
} as const satisfies Record<WaitsFor, OutcomeReason>;

export interface PictureSave {
  readonly bytes: Uint8Array<ArrayBuffer>;
  readonly name: (mediaType: Parameters<typeof originalFileName>[1]) => string;
  readonly title?: string | undefined;
  readonly filing?: Filing | undefined;
}

export const savePicture = async (deps: SaveDeps, picture: PictureSave) => {
  const signIn = await deps.signIn();

  if (signIn.kind === "none") {
    return refused("not-connected");
  }

  if (signIn.kind === "signed-out") {
    return refused("signed-out");
  }

  const { session } = signIn;

  if (picture.bytes.length > BLOB_MAX_BYTES) {
    return refused("too-large");
  }

  const sniffed = sniffMedia(picture.bytes);

  if (sniffed?.kind !== "image") {
    return refused("unsupported-page");
  }

  const cloud = deps.cloud(session);
  const now = deps.now();
  const filing = picture.filing ?? UNFILED;
  const title = fieldLine(picture.title ?? null);
  const stored = await sendFile(cloud, picture.bytes, sniffed.mediaType);

  const made =
    stored.kind === "answered"
      ? await outcomeOf(
          async () =>
            await cloud.addFile({
              parentId: filing.parentId,
              id: uuidV7(now, deps.randomBytes(16)),
              name: picture.name(sniffed.mediaType),
              opId: uuidV7(now, deps.randomBytes(16)),
              savedAt: now,
              sha: stored.answer,
              title: title ?? undefined,
              note: noteOf(filing),
            }),
        )
      : stored;

  switch (made.kind) {
    case "answered": {
      return { created: true, kind: "saved", title: made.answer.file.card.title } satisfies Outcome;
    }

    case "wait": {
      return refused(PICTURE_WAITS[made.for]);
    }

    case "refused": {
      return refusedByWorkspace(made.message);
    }

    case "gone": {
      await accountGone(session.email);

      return refused("not-connected");
    }

    default: {
      throw new Error(`unexpected ${String(made satisfies never)}`);
    }
  }
};
