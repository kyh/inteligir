import { kindHolds } from "@repo/contract/files/file-kind";
import { urlKey } from "@repo/contract/files/file-url";
import { sameJson } from "@repo/contract/workspace/canonical-json";
import { fileBlobsOf } from "@repo/contract/workspace/workspace-rules";
import { deriveBody, deriveFile } from "@repo/contract/workspace/derive-file";
import type {
  BodyBlock,
  BodyDigest,
  DerivedBody,
  DerivedFile,
  FileCard,
} from "@repo/contract/workspace/derive-file";
import { workspaceFileFieldsSchema } from "@repo/contract/workspace/workspace-file";
import type { WorkspaceFileFields } from "@repo/contract/workspace/workspace-file";
import { BODY_MAX_BYTES } from "@repo/contract/workspace/workspace-wire";
import { file, fileBody, fileLink, fileSearch, purgedFile } from "@repo/db/workspace-schema";
import { BODY_DOCS } from "@repo/editor/headless/body/body-doc";
import { settledBody } from "@repo/editor/headless/formulas/pill-nodes";
import { and, eq, isNull, ne } from "drizzle-orm";

import { missingFiles, nameFileBlobs, nameNewFileBlobs } from "./file-names.ts";
import { foldIntoMade, recordBody, recordWrite } from "./workspace-change-sets.ts";
import { holdRoomFor } from "./workspace-quota.ts";
import { refuse } from "./workspace-refusal.ts";
import type { WorkspaceRefusal, WorkspaceResult } from "./workspace-refusal.ts";
import {
  bodyRowOf,
  fileRowOf,
  linkRowsOf,
  readBodyFacts,
  readFile,
  searchRowOf,
} from "./workspace-rows.ts";
import type { StoredFile } from "./workspace-rows.ts";
import type { WriteScope } from "./workspace-store.ts";
import { askMeaning } from "./meaning-job.ts";
import { fileTextAsksOf } from "./file-text-job.ts";
import { fillAsksOf } from "./workspace-fills.ts";
import { anyOf, chunksOf } from "./set-sql.ts";
import { typeFields } from "./workspace-properties.ts";
import { keepVersion } from "./file-versions.ts";
import { automatedFields } from "./workspace-automations.ts";
import { askAutofills } from "./autofill-job.ts";

export interface LiveFileRow {
  readonly card: FileCard;
  readonly fields: WorkspaceFileFields;
  readonly id: string;
  readonly seq: number;
  readonly updatedAt: number;
}

export interface FileWrite {
  readonly fileId: string;
  readonly before: StoredFile;
  readonly fields: WorkspaceFileFields;
  readonly body: readonly BodyBlock[] | null;
  // The body's merged document when the body came from a device's sync; any other body write is
  // laid onto the stored document.
  readonly doc?: Uint8Array;
  // Set when automations wrote this change, or undo puts one back, so no automation fires on it.
  readonly automated?: true;
}

export interface NewFile {
  readonly id: string;
  readonly fields: WorkspaceFileFields;
  readonly blocks: readonly BodyBlock[];
  readonly cover?: string | null | undefined;
}

interface WrittenBody {
  readonly row: typeof fileBody.$inferInsert;
  readonly derived: DerivedBody;
}

interface BodyAfter {
  readonly digest: BodyDigest;
  readonly version: number;
  readonly written: WrittenBody | null;
  readonly priorDigest: BodyDigest;
  readonly priorVersion: number;
}

const fileIs = (accountId: string, fileId: string) =>
  and(eq(file.accountId, accountId), eq(file.id, fileId));

const sameShas = (a: readonly string[], b: readonly string[]) => {
  const left = new Set(a);
  const right = new Set(b);

  return left.size === right.size && [...left].every((sha) => right.has(sha));
};

const bodyAt = (
  accountId: string,
  fileId: string,
  blocks: readonly BodyBlock[],
  version: number,
) => {
  const derived = deriveBody(blocks);
  const row = bodyRowOf(accountId, fileId, { blocks, digest: derived.digest, version });

  return (row.bytes > BODY_MAX_BYTES ? null : { derived, row }) satisfies WrittenBody | null;
};

const bodyAfter = async (scope: WriteScope, write: FileWrite) => {
  const { body, fileId } = write;
  const held = await readBodyFacts(scope.tx, scope.accountId, fileId);

  if (held === null) {
    throw new Error(`the file ${fileId} has no body row`);
  }

  const { digest: priorDigest, version: priorVersion } = held;

  if (body === null) {
    return {
      digest: priorDigest,
      priorDigest,
      priorVersion,
      version: priorVersion,
      written: null,
    } satisfies BodyAfter;
  }

  const version = priorVersion + 1;
  const written = bodyAt(scope.accountId, fileId, body, version) ?? refuse({ kind: "too-large" });

  return {
    digest: written.derived.digest,
    priorDigest,
    priorVersion,
    version,
    written,
  } satisfies BodyAfter;
};

const urlHeldByAnother = async (scope: WriteScope, key: string, fileId: string) => {
  const held = await scope.tx
    .select({ id: file.id })
    .from(file)
    .where(
      and(
        eq(file.accountId, scope.accountId),
        eq(file.urlKey, key),
        isNull(file.deletedAt),
        ne(file.id, fileId),
      ),
    )
    .limit(1);

  return held.length > 0;
};

const checkWrite = async (scope: WriteScope, write: FileWrite) => {
  const { before, fields, fileId } = write;

  if (!workspaceFileFieldsSchema.validate(fields)) {
    refuse({ kind: "too-large" });
  }

  const after = await bodyAfter(scope, write);
  const derived = deriveFile(fields, after.digest);

  if (
    derived.urlKey !== null &&
    fields.deletedAt === null &&
    (await urlHeldByAnother(scope, derived.urlKey, fileId))
  ) {
    refuse({ kind: "url-held" });
  }

  const priorFiles = fileBlobsOf(before.fields, after.priorDigest.files);
  const files = fileBlobsOf(fields, after.digest.files);

  const missing = await missingFiles(
    scope.tx,
    scope.accountId,
    files.filter((sha) => !priorFiles.includes(sha)),
  );

  if (missing.length > 0) {
    refuse({ kind: "blob-missing", shas: missing });
  }

  return { derived, files, after, priorFiles };
};

const bodyIs = (accountId: string, fileId: string) =>
  and(eq(fileBody.accountId, accountId), eq(fileBody.fileId, fileId));

const docAfter = async (scope: WriteScope, write: FileWrite, blocks: readonly BodyBlock[]) => {
  if (write.doc !== undefined) {
    return write.doc;
  }

  const [held] = await scope.tx
    .select({ doc: fileBody.doc })
    .from(fileBody)
    .where(bodyIs(scope.accountId, write.fileId));

  return held?.doc === null || held?.doc === undefined ? null : BODY_DOCS.lay(held.doc, blocks);
};

const replaceBody = async (scope: WriteScope, write: FileWrite, { derived, row }: WrittenBody) => {
  const { accountId, tx } = scope;
  const { fileId } = write;
  const doc = await docAfter(scope, write, row.blocks);
  await keepVersion(scope, write.before);
  await tx
    .update(fileBody)
    .set({ ...row, doc })
    .where(bodyIs(accountId, fileId));
  await tx
    .delete(fileLink)
    .where(and(eq(fileLink.accountId, accountId), eq(fileLink.sourceId, fileId)));
  const links = linkRowsOf(accountId, fileId, derived.links);

  if (links.length > 0) {
    await tx.insert(fileLink).values(links);
  }
};

const heldText = async (scope: WriteScope, fileId: string) => {
  const [row] = await scope.tx
    .select({ text: fileSearch.text })
    .from(fileSearch)
    .where(and(eq(fileSearch.accountId, scope.accountId), eq(fileSearch.fileId, fileId)));

  return row?.text ?? "";
};

const replaceSearch = async (
  scope: WriteScope,
  fileId: string,
  derived: DerivedFile,
  text: string,
) => {
  const { accountId, tx } = scope;
  const search = searchRowOf(accountId, fileId, { ...derived.search, body: text });
  await askMeaning(scope);
  await tx
    .insert(fileSearch)
    .values(search)
    .onConflictDoUpdate({
      set: { text: search.text, vec: search.vec },
      target: [fileSearch.accountId, fileSearch.fileId],
    });
};

type FollowedUp = Parameters<typeof fillAsksOf>[0] &
  Parameters<typeof fileTextAsksOf>[0] & {
    // Set when the change wrote the file's text, which properties that fill themselves read.
    readonly wroteText?: boolean;
  };

const fillsItself = ({ before, fields, wroteText }: FollowedUp) =>
  fields.deletedAt === null &&
  !("ownerId" in fields && fields.ownerId !== null) &&
  (before === null || wroteText === true);

/** Asks every job a change of fields calls for; a set statement that moves fields past a write asks it too. */
export const askFollowUps = async (scope: WriteScope, written: readonly FollowedUp[]) => {
  await scope.askJobs(written.flatMap((each) => [...fillAsksOf(each), ...fileTextAsksOf(each)]));
  await askAutofills(
    scope,
    written.flatMap((each) => (fillsItself(each) ? [each.id] : [])),
  );
};

const typedWrite = async (scope: WriteScope, write: FileWrite) => {
  if (sameJson(write.before.fields.properties, write.fields.properties)) {
    return write;
  }

  const [typed] = await typeFields(scope, [write.fields]);

  if (typed === undefined) {
    throw new Error("typing one file's fields answered none");
  }

  return typed.ok
    ? ({ ...write, fields: typed.fields } satisfies FileWrite)
    : refuse(typed.refusal);
};

export const writeFile = async (scope: WriteScope, asked: FileWrite) => {
  const { accountId, now, tx } = scope;
  const write = await typedWrite(scope, asked);
  const { before, fields, fileId } = write;
  const { derived, files, after, priorFiles } = await checkWrite(scope, write);
  const setId = await scope.set();
  const seq = await scope.seq();
  const { written } = after;

  if (setId !== null && written !== null) {
    await recordBody(scope, setId, { fileId, made: false, versionAfter: after.version });
  }

  const row = fileRowOf(accountId, {
    card: derived.card,
    fields,
    id: fileId,
    seq,
    updatedAt: now,
    urlKey: derived.urlKey,
  });

  await tx.update(file).set(row).where(fileIs(accountId, fileId));

  if (written !== null) {
    await replaceBody(scope, write, written);
  }

  const prior = deriveFile(before.fields, after.priorDigest);

  if (written !== null || !sameJson(prior.search, derived.search)) {
    const text = written === null ? await heldText(scope, fileId) : written.derived.text;
    await replaceSearch(scope, fileId, derived, text);
  }

  if (!sameShas(priorFiles, files)) {
    await nameFileBlobs(tx, accountId, fileId, files, now);
  }

  if (setId !== null) {
    await recordWrite(scope, setId, {
      after: fields,
      before: before.fields,
      bodyFiles: written === null ? [] : after.priorDigest.files,
      fileId,
    });
  }

  if (scope.actor.kind === "fill") {
    await foldIntoMade(scope, {
      after: fields,
      before: before.fields,
      fileId,
      versionAfter: after.version,
      versionBefore: after.priorVersion,
    });
  }

  await askFollowUps(scope, [
    { before: before.fields, fields, id: fileId, wroteText: written !== null },
  ]);
  const writtenRow = { card: derived.card, fields, id: fileId, seq, updatedAt: now };

  return asked.automated === true
    ? (writtenRow satisfies LiveFileRow)
    : await runAutomations(scope, before.fields, writtenRow);
};

const runAutomations = async (
  scope: WriteScope,
  before: WorkspaceFileFields,
  writtenRow: LiveFileRow,
) => {
  const next = await automatedFields(scope, before, writtenRow.fields);
  const held = next === null ? null : await readFile(scope.tx, scope.accountId, writtenRow.id);

  if (next === null || held === null) {
    return writtenRow;
  }

  const row: LiveFileRow = await writeFile(scope, {
    automated: true,
    before: held,
    body: null,
    fields: next,
    fileId: writtenRow.id,
  });

  return row;
};

const liveKeyOf = ({ deletedAt, url }: WorkspaceFileFields) =>
  deletedAt !== null || url === null ? null : urlKey(url);

interface HeldKeys {
  readonly ids: ReadonlySet<string>;
  readonly urlKeys: ReadonlySet<string>;
}

const heldKeys = async (scope: WriteScope, made: readonly NewFile[]) => {
  const { accountId, tx } = scope;
  const ids = made.map(({ id }) => id);
  const keys = made.flatMap(({ fields }) => liveKeyOf(fields) ?? []);

  const [files, purged, urls] = await Promise.all([
    tx
      .select({ id: file.id })
      .from(file)
      .where(and(eq(file.accountId, accountId), anyOf(file.id, ids))),
    tx
      .select({ id: purgedFile.id })
      .from(purgedFile)
      .where(and(eq(purgedFile.accountId, accountId), anyOf(purgedFile.id, ids))),
    keys.length === 0
      ? []
      : tx
          .select({ urlKey: file.urlKey })
          .from(file)
          .where(
            and(eq(file.accountId, accountId), isNull(file.deletedAt), anyOf(file.urlKey, keys)),
          ),
  ]);

  return {
    ids: new Set([...files, ...purged].map((row) => row.id)),
    urlKeys: new Set(urls.flatMap((row) => row.urlKey ?? [])),
  } satisfies HeldKeys;
};

interface Candidate {
  readonly made: NewFile;
  readonly body: WrittenBody;
  readonly derived: DerivedFile;
  readonly files: readonly string[];
}

const refused = (refusal: WorkspaceRefusal) =>
  ({ ok: false, refusal }) satisfies WorkspaceResult<never>;

const candidateOf = (accountId: string, made: NewFile, held: HeldKeys) => {
  if (held.ids.has(made.id)) {
    return refused({ kind: "conflict" });
  }

  if (!workspaceFileFieldsSchema.validate(made.fields) || !kindHolds(made.fields)) {
    return refused({ kind: "too-large" });
  }

  const blocks = settledBody(made.blocks);
  const body = blocks === null ? null : bodyAt(accountId, made.id, blocks, 1);

  if (body === null) {
    return refused({ kind: "too-large" });
  }

  const key = liveKeyOf(made.fields);

  if (key !== null && held.urlKeys.has(key)) {
    return refused({ kind: "url-held" });
  }

  const derived = deriveFile(made.fields, body.derived.digest);
  const files = fileBlobsOf(made.fields, body.derived.digest.files);

  return { ok: true, value: { body, derived, files, made } } satisfies WorkspaceResult<Candidate>;
};

const claimed = (checked: readonly WorkspaceResult<Candidate>[], missing: ReadonlySet<string>) => {
  const ids = new Set<string>();
  const urls = new Set<string>();

  return checked.map((outcome) => {
    if (!outcome.ok) {
      return outcome;
    }

    const { files, made } = outcome.value;
    const absent = files.filter((sha) => missing.has(sha)).toSorted();

    if (absent.length > 0) {
      return refused({ kind: "blob-missing", shas: absent });
    }

    if (ids.has(made.id)) {
      return refused({ kind: "conflict" });
    }

    const key = liveKeyOf(made.fields);

    if (key !== null && urls.has(key)) {
      return refused({ kind: "url-held" });
    }

    ids.add(made.id);

    if (key !== null) {
      urls.add(key);
    }

    return outcome;
  });
};

const insertMade = async (scope: WriteScope, accepted: readonly Candidate[]) => {
  const { accountId, now, tx } = scope;
  await holdRoomFor(
    scope,
    accepted.reduce((sum, { body }) => sum + body.row.bytes, 0),
  );
  const setId = await scope.set();
  const seq = await scope.seq();

  const rows = accepted.map(({ body, derived, made }) => ({
    body: body.row,
    file: fileRowOf(accountId, {
      card: derived.card,
      fields: made.fields,
      id: made.id,
      seq,
      updatedAt: now,
      urlKey: derived.urlKey,
    }),
    links: linkRowsOf(accountId, made.id, body.derived.links),
    search: searchRowOf(accountId, made.id, { ...derived.search, body: body.derived.text }),
  }));

  for (const chunk of chunksOf(rows, 100)) {
    await tx.insert(file).values(chunk.map((row) => row.file));
    await tx.insert(fileBody).values(chunk.map((row) => row.body));
    await tx.insert(fileSearch).values(chunk.map((row) => row.search));
  }

  if (rows.length > 0) {
    await askMeaning(scope);
  }

  for (const chunk of chunksOf(
    rows.flatMap((row) => row.links),
    1000,
  )) {
    await tx.insert(fileLink).values(chunk);
  }

  await nameNewFileBlobs(
    tx,
    accountId,
    accepted.map(({ files, made }) => ({ fileId: made.id, shas: files })),
    now,
  );

  await askFollowUps(
    scope,
    accepted.map(({ made }) => ({
      before: null,
      cover: made.cover,
      fields: made.fields,
      id: made.id,
    })),
  );

  if (setId !== null) {
    for (const { body, made } of accepted) {
      await recordBody(scope, setId, {
        fileId: made.id,
        made: true,
        versionAfter: body.row.version,
      });
      await recordWrite(scope, setId, {
        after: made.fields,
        before: null,
        bodyFiles: [],
        fileId: made.id,
      });
    }
  }

  return seq;
};

export const writeNewFiles: (
  scope: WriteScope,
  made: readonly NewFile[],
) => Promise<WorkspaceResult<LiveFileRow>[]> = async (
  scope: WriteScope,
  made: readonly NewFile[],
) => {
  const { accountId, now, tx } = scope;

  if (made.length === 0) {
    return [] satisfies WorkspaceResult<LiveFileRow>[];
  }

  const held = await heldKeys(scope, made);

  const typed = await typeFields(
    scope,
    made.map(({ fields }) => fields),
  );

  const checked = made.map((each, index) => {
    const outcome = typed[index];

    if (outcome === undefined) {
      return refused({ kind: "conflict" });
    }

    return outcome.ok
      ? candidateOf(accountId, { ...each, fields: outcome.fields }, held)
      : refused(outcome.refusal);
  });

  const named = checked.flatMap((outcome) => (outcome.ok ? outcome.value.files : []));
  const outcomes = claimed(checked, new Set(await missingFiles(tx, accountId, named)));
  const accepted = outcomes.flatMap((outcome) => (outcome.ok ? [outcome.value] : []));
  const seq = accepted.length === 0 ? 0 : await insertMade(scope, accepted);

  return outcomes.map((outcome) =>
    outcome.ok
      ? {
          ok: true,
          value: {
            card: outcome.value.derived.card,
            fields: outcome.value.made.fields,
            id: outcome.value.made.id,
            seq,
            updatedAt: now,
          },
        }
      : outcome,
  );
};
