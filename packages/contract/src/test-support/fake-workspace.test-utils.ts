import { on } from "node:events";
import { createORPCClient } from "@orpc/client";
import type { ClientContext, ClientLink } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import { implement, ORPCError, withEventMeta } from "@orpc/server";
import { RPCHandler } from "@orpc/server/fetch";
import { V1_BLOBS_PATH } from "../workspace/workspace-blobs.ts";
import { VIEW_ROWS_MAX, viewsWith, viewsWithout } from "../workspace/views.ts";
import {
  holdsProperty,
  propertyRemoved,
  propertySaved,
  typeProperties,
  wrongTypeMessage,
} from "../workspace/properties.ts";
import type { PropertyDef } from "../workspace/properties.ts";
import type { View } from "../workspace/views.ts";
import type { AgentEvent } from "../workspace/agent-events.ts";
import type { BodySynced, listedFileSchema, LiveNotices } from "../workspace/workspace-wire.ts";
import type { BodyDocs } from "../workspace/body-docs.ts";
import { base64FromBytes, bytesFromBase64 } from "../bytes.ts";
import {
  BODY_MAX_BYTES,
  bodyBytes,
  liveFileRowSchema,
  threadEventRowSchema,
} from "../workspace/workspace-wire.ts";
import { organizedSchema } from "../rpc/workspace-contract.ts";
import { v1Contract, V1_RPC_PATH } from "../rpc/v1-contract.ts";
import type { V1Client } from "../rpc/v1-contract.ts";
import {
  BlobMismatchError,
  BlobMissingError,
  ConflictError,
  NotFoundError,
  PayloadTooLargeError,
  UnauthorizedError,
  V1_ERROR_STATUS_MAP,
} from "../rpc/v1-errors.ts";
import { kindHolds, UNKNOWN_FILE_TYPE } from "../files/file-kind.ts";
import type { FileKind } from "../files/file-kind.ts";
import { urlKey } from "../files/file-url.ts";
import { canonicalJson, sameJson } from "../workspace/canonical-json.ts";
import {
  attachmentRefusal,
  fileBlobsOf,
  lineOf,
  organized,
  parentRefusal,
} from "../workspace/workspace-rules.ts";
import type { OrganizeInput, ParentReader, ParentTarget } from "../workspace/workspace-rules.ts";
import { applyPropertyOps } from "../workspace/field-ops.ts";
import { takesRead, withPage, withReading } from "../workspace/file-reading.ts";
import type { ReadPage } from "../workspace/file-reading.ts";
import type { WorkspaceBlock } from "../workspace/workspace-nodes.ts";
import type { PropertyOp } from "../workspace/field-ops.ts";
import { compareText } from "../workspace/order-key.ts";
import { deriveBody, deriveFile, sameBody } from "../workspace/derive-file.ts";
import type { BodyBlock } from "../workspace/derive-file.ts";
import { fileSha } from "../workspace/file-sha.ts";
import {
  articleFields,
  blankFileFields,
  fileFields,
  isArticle,
  keepsArticleApart,
  noteFields,
  pageFields,
  stubFields,
} from "../workspace/file-makes.ts";
import {
  answerCard,
  fileListing,
  fileSummary,
  listedFile,
  scopeFilter,
} from "../workspace/file-listing.ts";
import type { FileListing } from "../workspace/file-listing.ts";
import { workspaceFileFieldsSchema } from "../workspace/workspace-file.ts";
import type { WorkspaceFileFields } from "../workspace/workspace-file.ts";
import { uuidV7 } from "../workspace/uuid-v7.ts";
import { mulberry32 } from "./seeded-random.test-utils.ts";
import { WorkspaceIndex, listingPageOf, sweptIds } from "./workspace-index.test-utils.ts";
import type { SearchHits } from "./workspace-index.test-utils.ts";
import { z } from "zod";

import type { V1Transport } from "../rpc/call-outcome.ts";

type LiveRow = z.infer<typeof liveFileRowSchema>;

type ListedFile = z.infer<typeof listedFileSchema>;

type ThreadEventRow = z.infer<typeof threadEventRowSchema>;

type OpenRow = LiveRow & { readonly bodyVersion: number };

type HeldFile = OpenRow & { readonly blocks: BodyBlock[] };

// How soon after a write the fake's change notice reaches a device.
const NOTICE_MS = 1000;

const FAKE_LIVE = { key: "fake", topic: "workspace:fake", url: "https://live.invalid" };

type Changes = Awaited<ReturnType<V1Client["workspace"]["changes"]>>;

interface FakeFile {
  readonly fields: WorkspaceFileFields;
  readonly blocks: readonly BodyBlock[];
  readonly bodyVersion: number;
  readonly seq: number;
  readonly updatedAt: number;
}

export interface FakeDevice {
  readonly transport: V1Transport;
  readonly link: ClientLink<ClientContext>;
  readonly client: V1Client;
  readonly setOffline: (offline: boolean) => void;
  readonly loseAnswers: (count: number) => void;
}

export interface FakeWorkspace {
  readonly device: (name: string) => FakeDevice;
  readonly seed: {
    readonly file: (fields?: Partial<WorkspaceFileFields>, blocks?: readonly BodyBlock[]) => string;
    readonly folder: (name: string) => string;
  };
  readonly listed: (id: string) => ListedFile;
  readonly held: (id: string) => HeldFile;
  readonly file: (id: string) => FakeFile | null;
  readonly files: () => ReadonlyMap<string, FakeFile>;
  readonly calls: string[];
  // Change notices as the fake's `workspace.live` answers them: a device's follow, in its tests.
  readonly follow: (live: LiveNotices, moved: (head: number | null) => void) => () => void;
  readonly uploads: string[];
  readonly signOut: () => void;
  readonly threadEvent: (threadId: string, event: AgentEvent) => void;
}

const NOW = 1_700_000_100_000;
const ORIGIN = "https://workspace.test";
const STORE_PATH = "/store";
const ID_SEED = 0x5e_ed;

const noteBlocks = (id: string, note: string | undefined) => {
  const blockId = `${id}-note`;

  return (
    note === undefined || note.trim() === ""
      ? []
      : [{ block: { children: [{ text: note }], id: blockId, type: "p" }, section: "note" }]
  ) satisfies BodyBlock[];
};

const derivedOf = (file: FakeFile) => {
  const body = deriveBody(file.blocks);

  return { ...deriveFile(file.fields, body.digest), text: body.text };
};

const filesOf = (fields: WorkspaceFileFields, blocks: readonly BodyBlock[]) =>
  fileBlobsOf(fields, deriveBody(blocks).digest.files);

const MEANING_HITS = 50;

interface FakeWorkspaceOptions {
  readonly notices?: boolean;
  // How bodies merge: the editor's BODY_DOCS, which the contract cannot import.
  readonly docs?: BodyDocs;
}

const articleBody = (article: readonly WorkspaceBlock[]) =>
  article.map((block) => ({ block, section: "note" }) satisfies BodyBlock);

export const createFakeWorkspace = ({ docs, notices = false }: FakeWorkspaceOptions = {}) => {
  let head = 0;
  let signedOut = false;
  let views: View[] = [];
  let properties: readonly PropertyDef[] = [];
  let schemaSeq = 0;
  const files = new Map<string, FakeFile>();
  const tombstones = new Map<string, number>();

  const blobs = new Map<
    string,
    { readonly bytes: Uint8Array<ArrayBuffer>; readonly mime: string }
  >();

  const sent = new Map<
    string,
    { readonly bytes: Uint8Array<ArrayBuffer>; readonly mime: string }
  >();

  const answers = new Map<string, unknown>();
  const calls: string[] = [];
  const uploads: string[] = [];
  const threads = new Map<string, ThreadEventRow[]>();
  const threadFed = new EventTarget();
  const fedSchema = z.object({ detail: threadEventRowSchema });

  const random = mulberry32(ID_SEED);
  let minted = 0;

  const mintId = () => {
    minted += 1;

    return uuidV7(
      NOW + minted,
      Uint8Array.from({ length: 16 }, () => Math.floor(random() * 256)),
    );
  };

  const liveRow = (id: string, file: FakeFile) => {
    const { card } = derivedOf(file);

    return {
      card: answerCard(card),
      fields: file.fields,
      id,
      seq: file.seq,
      updatedAt: file.updatedAt,
    } satisfies LiveRow;
  };

  const listingRow = (id: string, file: FakeFile) => {
    const { card } = derivedOf(file);

    return fileListing({ card, fields: file.fields, id, seq: file.seq, updatedAt: file.updatedAt });
  };

  const listing = () => {
    const index = new WorkspaceIndex<FileListing>();

    for (const [id, file] of files) {
      index.upsert(listingRow(id, file));
    }

    return index;
  };

  const searchHits = (words: string, deleted: boolean) => {
    const needle = words.toLowerCase();
    const lines = new Map<string, string>();

    for (const [id, file] of files) {
      const { search, text } = derivedOf(file);

      const line = [search.title, search.headings, search.meta, text]
        .flatMap((part) => part.split("\n"))
        .find((candidate) => candidate.toLowerCase().includes(needle));

      // An attachment's words find the file that owns it.
      const shown = file.fields.ownerId ?? id;

      if ((file.fields.deletedAt !== null) === deleted && line !== undefined && !lines.has(shown)) {
        lines.set(shown, line);
      }
    }

    return {
      passage: (id) => lines.get(id)?.trim() ?? null,
      rank: new Map([...lines.keys()].map((id, place) => [id, place])),
    } satisfies SearchHits;
  };

  const wordsOf = (file: FakeFile) => {
    const { search, text } = derivedOf(file);
    const all = `${search.title} ${text}`.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? [];

    return new Set(all);
  };

  const nearest = (words: ReadonlySet<string>, except: string | null, limit: number) =>
    [...files]
      .flatMap(([id, file]) => {
        if (id === except || file.fields.deletedAt !== null || file.fields.kind === "folder") {
          return [];
        }

        const held = wordsOf(file);
        const shared = [...words].filter((word) => held.has(word)).length;

        return shared === 0 ? [] : [{ id, score: shared / (words.size + held.size - shared) }];
      })
      .toSorted((a, b) => b.score - a.score || compareText(a.id, b.id))
      .slice(0, limit)
      .map(({ id }) => id);

  const withMeaning = (hits: SearchHits, words: string) => {
    const rank = new Map(hits.rank);
    const asked = new Set(words.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu));

    for (const id of nearest(asked, null, MEANING_HITS)) {
      if (!rank.has(id)) {
        rank.set(id, rank.size);
      }
    }

    return { ...hits, rank } satisfies SearchHits;
  };

  const related = (id: string, limit: number) => {
    const own = files.get(id);

    return {
      files:
        own === undefined
          ? []
          : nearest(wordsOf(own), id, limit).flatMap((near) => {
              const held = files.get(near);

              return held === undefined ? [] : [listedFile(listingRow(near, held))];
            }),
    };
  };

  const needsBlobs = (shas: readonly string[]) => {
    const [first, ...rest] = [...new Set(shas)].filter((sha) => !blobs.has(sha)).toSorted();

    if (first !== undefined) {
      throw new BlobMissingError({ data: { shas: [first, ...rest] } });
    }
  };

  const typed = (prior: FakeFile | undefined, fields: WorkspaceFileFields) => {
    if (prior !== undefined && sameJson(prior.fields.properties, fields.properties)) {
      return fields;
    }

    const outcome = typeProperties(properties, fields.properties);

    if (outcome.kind === "refused") {
      throw new ORPCError("BAD_REQUEST", { message: wrongTypeMessage(outcome.name, outcome.type) });
    }

    if (!sameJson(z.json().parse(properties), z.json().parse(outcome.defs))) {
      properties = outcome.defs;
      schemaSeq = head + 1;
    }

    return { ...fields, properties: outcome.properties };
  };

  const put = (id: string, written: WorkspaceFileFields, blocks: readonly BodyBlock[]) => {
    const prior = files.get(id);

    if (!workspaceFileFieldsSchema.validate(written)) {
      throw new PayloadTooLargeError();
    }

    const fields = typed(prior, written);

    if (
      !workspaceFileFieldsSchema.validate(fields) ||
      (prior === undefined && !kindHolds(fields))
    ) {
      throw new PayloadTooLargeError();
    }

    const named = prior === undefined ? [] : filesOf(prior.fields, prior.blocks);
    needsBlobs(filesOf(fields, blocks).filter((sha) => !named.includes(sha)));
    head += 1;

    const bodyVersion =
      prior === undefined ? 1 : prior.bodyVersion + (prior.blocks === blocks ? 0 : 1);

    const file: FakeFile = { blocks, bodyVersion, fields, seq: head, updatedAt: NOW + head };
    files.set(id, file);

    return { file: liveRow(id, file) };
  };

  const once = <T>(opId: string | undefined, schema: z.ZodType<T>, act: () => T) => {
    const held = opId === undefined ? undefined : answers.get(opId);

    if (held !== undefined) {
      return schema.parse(held);
    }

    const answer = act();

    if (opId !== undefined) {
      answers.set(opId, answer);
    }

    return answer;
  };

  const holderOf = (url: string) => {
    const key = urlKey(url);

    for (const [id, file] of files) {
      const { deletedAt, url: address } = file.fields;

      if (key !== null && deletedAt === null && address !== null && urlKey(address) === key) {
        return id;
      }
    }

    return null;
  };

  const holding = (id: string) => {
    const file = files.get(id);

    if (file === undefined) {
      throw new NotFoundError();
    }

    return file;
  };

  const writeFields = (id: string, fields: WorkspaceFileFields) => {
    const file = holding(id);

    return canonicalJson(file.fields) === canonicalJson(fields)
      ? { file: liveRow(id, file) }
      : put(id, fields, file.blocks);
  };

  const rewriteProperty = (
    defs: readonly PropertyDef[],
    rewrite: {
      readonly name: string;
      readonly next: (held: WorkspaceFileFields["properties"]) => WorkspaceFileFields["properties"];
    } | null,
  ) => {
    head += 1;
    schemaSeq = head;
    properties = defs;

    if (rewrite === null) {
      return;
    }

    for (const [id, file] of files) {
      if (holdsProperty(file.fields.properties, rewrite.name)) {
        put(id, { ...file.fields, properties: rewrite.next(file.fields.properties) }, file.blocks);
      }
    }
  };

  const write = (input: { readonly fileId: string; readonly ops: readonly PropertyOp[] }) => {
    const outcome = applyPropertyOps(holding(input.fileId).fields, input.ops);

    if (outcome.kind === "conflict") {
      throw new ConflictError();
    }

    return writeFields(input.fileId, outcome.fields);
  };

  // Each body's document and the blocks it last read as, so a body written since is laid on first.
  const bodyDocs = new Map<
    string,
    { readonly state: Uint8Array; readonly blocks: readonly BodyBlock[] }
  >();

  const syncBody = (input: {
    readonly id: string;
    readonly update: string;
    readonly vector: string;
  }) => {
    if (docs === undefined) {
      throw new Error("this fake workspace syncs no bodies: create it with { docs: BODY_DOCS }");
    }

    const file = holding(input.id);

    if (file.fields.deletedAt !== null) {
      return { kind: "deleted" } satisfies BodySynced;
    }

    const kept = bodyDocs.get(input.id);

    const prior =
      kept === undefined || sameBody(kept.blocks, file.blocks)
        ? (kept?.state ?? null)
        : docs.lay(kept.state, file.blocks);

    const { held: before, merged } = docs.merge(prior, file.blocks, bytesFromBase64(input.update));
    let state = before;
    let kind: Exclude<BodySynced["kind"], "deleted"> = "synced";

    if (merged !== null) {
      if (merged.blocks === null) {
        kind = "too-large";
      } else if (bodyBytes(merged.blocks) > BODY_MAX_BYTES) {
        kind = "full";
      } else {
        ({ state } = merged);

        if (!sameBody(merged.blocks, file.blocks)) {
          put(input.id, file.fields, merged.blocks);
        }
      }
    }

    bodyDocs.set(input.id, { blocks: holding(input.id).blocks, state });
    const reply = docs.reply(state, bytesFromBase64(input.vector));

    return {
      kind,
      update: base64FromBytes(reply.update),
      vector: base64FromBytes(reply.vector),
    } satisfies BodySynced;
  };

  const openRow = (id: string) => {
    const file = holding(id);

    return { ...liveRow(id, file), bodyVersion: file.bodyVersion } satisfies OpenRow;
  };

  const held = (id: string) =>
    ({ ...openRow(id), blocks: [...holding(id).blocks] }) satisfies HeldFile;

  const made = (id: string) => {
    if (files.has(id) || tombstones.has(id)) {
      throw new ConflictError();
    }
  };

  const answerHeld = (id: string) => ({ created: false, file: liveRow(id, holding(id)) });

  const articleOf = (ownerId: string) =>
    [...files].find(([, file]) => file.fields.ownerId === ownerId && isArticle(file.fields))?.[0] ??
    null;

  const ownerOfFile = (id: string) => holding(id).fields.ownerId;

  // The real workspace writes a page and its article in one transaction; here the article's pictures
  // are checked before the page lands, so a refusal leaves nothing behind.
  const articleFits = (ownerId: string, article: readonly WorkspaceBlock[]) => {
    needsBlobs(filesOf(articleFields({ ownerId, savedAt: NOW }), articleBody(article)));
  };

  const keepArticle = (ownerId: string, article: readonly WorkspaceBlock[]) => {
    if (article.length === 0) {
      return;
    }

    const blocks = articleBody(article);
    const heldId = articleOf(ownerId);

    if (heldId === null) {
      put(mintId(), articleFields({ ownerId, savedAt: NOW }), blocks);
    } else {
      put(heldId, holding(heldId).fields, blocks);
    }
  };

  const writeRead = (
    id: string,
    file: FakeFile,
    page: ReadPage & { readonly article: readonly WorkspaceBlock[] },
  ) => {
    const apart = keepsArticleApart(file.fields.kind);

    const article = page.article.map(
      (block) => ({ block, section: "article" }) satisfies BodyBlock,
    );

    if (apart) {
      articleFits(id, page.article);
    }

    const row = put(
      id,
      withPage(file.fields, page, NOW),
      apart ? file.blocks : [...file.blocks, ...article],
    );

    if (apart) {
      keepArticle(id, page.article);
    }

    return row;
  };

  const parents: ParentReader = {
    file: (id) => files.get(id)?.fields ?? null,
  };

  const parentIdOf = (target: ParentTarget | undefined, children: readonly string[]) => {
    if (target === undefined || target === null) {
      return target;
    }

    if (!("id" in target)) {
      throw new Error("the fake workspace files by a parent's id, never its path");
    }

    for (const child of children) {
      const refusal = parentRefusal(parents, child, target.id);

      if (refusal === "not-found") {
        throw new NotFoundError();
      }

      if (refusal === "conflict") {
        throw new ConflictError();
      }
    }

    return target.id;
  };

  const withContents = (ids: readonly string[], except: readonly string[] = []) => {
    const found = new Set(ids);

    for (const id of found) {
      const folder = files.get(id);

      for (const [childId, { fields }] of files) {
        if (
          !except.includes(childId) &&
          fields.parentId === id &&
          fields.deletedAt === folder?.fields.deletedAt
        ) {
          found.add(childId);
        }
      }
    }

    return [...found];
  };

  const deletedAtOf = (id: string) => files.get(id)?.fields.deletedAt ?? 0;

  const withAttachments = (ids: readonly string[]) => [
    ...new Set([
      ...ids,
      ...[...files].flatMap(([id, { fields }]) =>
        fields.ownerId !== null && ids.includes(fields.ownerId) ? [id] : [],
      ),
    ]),
  ];

  const ownerOf = (child: {
    readonly id: string;
    readonly kind: FileKind;
    readonly ownerId?: string | undefined;
    readonly parentId: string | null;
  }) => {
    if (child.ownerId === undefined) {
      return null;
    }

    const owner = files.get(child.ownerId);

    const refusal = attachmentRefusal(
      owner === undefined ? null : { id: child.ownerId, ...owner.fields },
      child,
    );

    if (refusal === "not-found") {
      throw new NotFoundError();
    }

    if (refusal === "conflict") {
      throw new ConflictError();
    }

    return child.ownerId;
  };

  const setDeleted = (ids: readonly string[], deleted: boolean) => {
    const at = NOW + head + 1;
    const changed: string[] = [];
    const addressHeld: string[] = [];
    const unique = withAttachments(ids);
    const missing = unique.filter((id) => !files.has(id));
    const present = unique.filter((id) => files.has(id));

    const ordered = deleted
      ? present
      : present.toSorted((a, b) => deletedAtOf(b) - deletedAtOf(a) || compareText(a, b));

    // Owners first, so an attachment comes back only with an owner that did.
    for (const id of [
      ...ordered.filter((each) => ownerOfFile(each) === null),
      ...ordered.filter((each) => ownerOfFile(each) !== null),
    ]) {
      const file = holding(id);
      const { ownerId } = file.fields;

      if (!deleted && ownerId !== null && files.get(ownerId)?.fields.deletedAt !== null) {
        continue;
      }

      if ((file.fields.deletedAt !== null) === deleted) {
        changed.push(id);
      } else if (!deleted && file.fields.url !== null && holderOf(file.fields.url) !== null) {
        addressHeld.push(id);
      } else {
        put(id, { ...file.fields, deletedAt: deleted ? at : null }, file.blocks);
        changed.push(id);
      }
    }

    return { addressHeld, changed, missing };
  };

  const organize = (input: OrganizeInput) => {
    const parentId = parentIdOf(input.parent, input.ids);

    const next = [...new Set(input.ids)].map((fileId) => {
      const fields = organized(holding(fileId).fields, input, parentId, NOW);

      if (!workspaceFileFieldsSchema.validate(fields)) {
        throw new PayloadTooLargeError();
      }

      return { fields, fileId };
    });

    return next.map(({ fields, fileId }) => writeFields(fileId, fields).file);
  };

  const sweepOrganize = (asked: readonly string[], verb: Omit<OrganizeInput, "ids">) => {
    const parentId = parentIdOf(verb.parent, []);
    const above = lineOf(parents, parentId ?? null);
    const ids = asked.filter((id) => !above.has(id));

    const refused = ids.filter((fileId) => {
      const { fields } = holding(fileId);
      const swept = organized(fields, { ...verb, ids: [] }, parentId, NOW);
      const fits = workspaceFileFieldsSchema.validate(swept);
      writeFields(
        fileId,
        fits ? swept : organized(fields, { ids: [], pinned: verb.pinned }, parentId, NOW),
      );

      return !fits;
    });

    return refused.toSorted();
  };

  const restoreSwept = (ids: readonly string[]) =>
    setDeleted(
      ids.filter((id) => holding(id).fields.deletedAt !== null),
      false,
    ).addressHeld.toSorted();

  const purge = (ids: readonly string[]) => {
    const purged = withAttachments(ids).filter((id) => {
      const deletedAt = files.get(id)?.fields.deletedAt;

      return deletedAt !== undefined && deletedAt !== null;
    });

    if (purged.length > 0) {
      head += 1;
    }

    for (const id of purged) {
      files.delete(id);
      tombstones.set(id, head);
    }

    return purged;
  };

  const changes = (after: number | undefined) => {
    if (after === undefined || after === head) {
      return { head, moved: null } satisfies Changes;
    }

    if (after > head) {
      return { head, moved: { files: "all", threads: "all", tree: true } } satisfies Changes;
    }

    const stamped = [
      ...[...files].map(([id, { seq }]) => ({ id, seq })),
      ...[...tombstones].map(([id, seq]) => ({ id, seq })),
    ].filter(({ seq }) => seq > after);

    return {
      head,
      moved: {
        files: stamped,
        threads: [],
        tree:
          schemaSeq > after ||
          [...files.values()].some(
            ({ fields, seq }) => seq > after && (fields.kind === "folder" || fields.kind === "md"),
          ) ||
          [...tombstones.values()].some((seq) => seq > after),
      },
    } satisfies Changes;
  };

  const writtenSchema = z.object({ file: liveFileRowSchema });
  const seqAnswerSchema = z.object({ seq: z.number() });
  const savedViewAnswerSchema = seqAnswerSchema.extend({ id: z.string() });
  const savedSchema = z.object({ created: z.boolean() }).and(writtenSchema);
  const deletedSchema = z.object({ deleted: z.array(z.string()), missing: z.array(z.string()) });

  const restoredSchema = z.object({
    addressHeld: z.array(z.string()),
    missing: z.array(z.string()),
    restored: z.array(z.string()),
  });

  const purgedSchema = z.object({ missing: z.array(z.string()), purged: z.array(z.string()) });
  const os = implement(v1Contract);

  const router = {
    account: {
      delete: os.account.delete.handler(() => {
        signedOut = true;

        return { deleted: true } as const;
      }),
    },
    workspace: {
      agent: {
        events: os.workspace.agent.events.handler(async function* events({
          input,
          lastEventId,
          signal,
        }) {
          const fed = on(threadFed, input.threadId, { signal });
          const kept = threads.get(input.threadId) ?? [];

          for (const row of kept.slice(
            kept.findIndex(({ eventId }) => eventId === lastEventId) + 1,
          )) {
            yield withEventMeta({ kind: "event" as const, row }, { id: row.eventId });
          }

          yield { kind: "caughtUp" as const };

          try {
            for await (const [event] of fed) {
              const { detail: row } = fedSchema.parse(event);
              yield withEventMeta({ kind: "event" as const, row }, { id: row.eventId });
            }
          } catch (error) {
            if (signal?.aborted !== true) {
              throw error;
            }
          }
        }),
      },
      changes: os.workspace.changes.handler(({ input }) => changes(input.after)),
      live: os.workspace.live.handler(() => (notices ? FAKE_LIVE : null)),
      blobs: {
        reserve: os.workspace.blobs.reserve.handler(({ input }) =>
          blobs.has(input.sha)
            ? { kind: "held" as const }
            : {
                headers: { "content-type": input.mime },
                kind: "upload" as const,
                uploadId: input.sha,
                url: `${STORE_PATH}/${input.sha}`,
              },
        ),
        settle: os.workspace.blobs.settle.handler(({ input }) => {
          if (blobs.has(input.sha)) {
            return { kind: "held" as const };
          }

          const upload = sent.get(input.uploadId);

          if (upload === undefined) {
            throw new NotFoundError();
          }

          sent.delete(input.uploadId);

          if (fileSha(upload.bytes) !== input.sha) {
            throw new BlobMismatchError();
          }

          uploads.push(input.sha);
          blobs.set(input.sha, upload);

          return { kind: "kept" as const };
        }),
      },
      files: {
        create: os.workspace.files.create.handler(({ input }) =>
          once(input.opId, writtenSchema, () => {
            made(input.id);
            parentIdOf(input.parentId === null ? null : { id: input.parentId }, [input.id]);
            const ownerId = ownerOf(input);

            return put(
              input.id,
              {
                ...noteFields(input),
                kind: input.kind,
                ownerId,
              },
              input.blocks,
            );
          }),
        ),
        upload: os.workspace.files.upload.handler(({ input }) =>
          once(input.opId, writtenSchema, () => {
            made(input.id);
            needsBlobs([input.sha]);
            const mime = blobs.get(input.sha)?.mime ?? UNKNOWN_FILE_TYPE;
            const fields = fileFields({ ...input, mime });
            const ownerId = ownerOf({ ...input, kind: fields.kind });

            return put(input.id, { ...fields, ownerId }, []);
          }),
        ),
        delete: os.workspace.files.delete.handler(({ input }) =>
          once(input.opId, deletedSchema, () => {
            const { changed, missing } = setDeleted(withContents(input.ids), true);

            return { deleted: changed, missing };
          }),
        ),
        get: os.workspace.files.get.handler(({ input }) => held(input.id)),
        attachments: os.workspace.files.attachments.handler(({ input }) => ({
          files: [...files].flatMap(([id, { fields }]) =>
            fields.ownerId === input.id && fields.deletedAt === null
              ? [
                  {
                    id,
                    kind: fields.kind,
                    originalName: fields.originalName,
                    originalSha: fields.originalSha,
                    title: fields.title,
                  },
                ]
              : [],
          ),
        })),
        organize: os.workspace.files.organize.handler(({ input }) =>
          once(input.opId, organizedSchema, () => ({
            files: organize(input).map(({ id }) => fileSummary(listingRow(id, holding(id)))),
          })),
        ),
        purge: os.workspace.files.purge.handler(({ input }) =>
          once(input.opId, purgedSchema, () => {
            const purged = purge(withContents(input.ids, input.except));

            return {
              missing: [...new Set(input.ids)].filter((id) => !purged.includes(id)),
              purged,
            };
          }),
        ),
        refresh: os.workspace.files.refresh.handler(({ input }) =>
          once(input.opId, writtenSchema, () => {
            const { fields } = holding(input.id);

            if (fields.url === null && fields.kind === "pdf" && fields.originalSha !== null) {
              return writeFields(input.id, fields);
            }

            if (fields.url === null) {
              throw new NotFoundError();
            }

            return writeFields(input.id, withReading(fields, { kind: "asked" }));
          }),
        ),
        restore: os.workspace.files.restore.handler(({ input }) =>
          once(input.opId, restoredSchema, () => {
            const { addressHeld, changed, missing } = setDeleted(
              withContents(input.ids, input.except),
              false,
            );

            return { addressHeld, missing, restored: changed };
          }),
        ),
        related: os.workspace.files.related.handler(({ input }) => related(input.id, input.limit)),
        row: os.workspace.files.row.handler(({ input }) => openRow(input.id)),
        syncBody: os.workspace.files.syncBody.handler(({ input }) => syncBody(input)),
        save: os.workspace.files.save.handler(({ input }) =>
          once(input.opId, savedSchema, () => {
            const article = input.article.map(
              (block) =>
                ({
                  block,
                  section: "article",
                }) satisfies BodyBlock,
            );

            const holder = holderOf(input.url);

            if (holder !== null) {
              const file = holding(holder);

              const hasArticle = keepsArticleApart(file.fields.kind)
                ? articleOf(holder) !== null
                : deriveBody(file.blocks).digest.article;

              if (!takesRead(file.fields.reading, hasArticle, input)) {
                return answerHeld(holder);
              }

              return { created: false, ...writeRead(holder, file, input) };
            }

            made(input.id);
            const fields = pageFields(input, NOW);
            const apart = keepsArticleApart(fields.kind);
            const note = noteBlocks(input.id, input.note);

            if (apart) {
              articleFits(input.id, input.article);
            }

            const row = put(input.id, fields, apart ? note : [...note, ...article]);

            if (apart) {
              keepArticle(input.id, input.article);
            }

            return { created: true, ...row };
          }),
        ),
        saveLink: os.workspace.files.saveLink.handler(({ input }) =>
          once(input.opId, savedSchema, () => {
            const holder = holderOf(input.url);

            if (holder !== null) {
              return answerHeld(holder);
            }

            const id = input.id ?? mintId();
            const parentId = parentIdOf(input.parent, [id]) ?? null;
            made(id);

            return {
              created: true,
              ...put(
                id,
                stubFields({
                  parentId,
                  savedAt: input.savedAt ?? NOW,
                  title: input.title,
                  url: input.url,
                }),
                noteBlocks(id, input.note),
              ),
            };
          }),
        ),
        sweep: os.workspace.files.sweep.handler(({ input: { verb, ...swept } }) => {
          const ids = sweptIds(listing(), swept);
          const whole = withContents(ids, swept.except);

          switch (verb.kind) {
            case "organize": {
              return { files: ids.length, refused: sweepOrganize(ids, verb) };
            }

            case "delete": {
              setDeleted(ids, true);

              return { files: ids.length, refused: [] };
            }

            case "restore": {
              return { files: whole.length, refused: restoreSwept(whole) };
            }

            case "purge": {
              purge(whole);

              return { files: whole.length, refused: [] };
            }

            default: {
              throw new Error(`unexpected ${String(verb satisfies never)}`);
            }
          }
        }),
      },
      listing: {
        page: os.workspace.listing.page.handler(({ input }) =>
          listingPageOf(
            listing(),
            input,
            (words, deleted) =>
              input.meaning && !deleted
                ? withMeaning(searchHits(words, deleted), words)
                : searchHits(words, deleted),
            (row) => row,
          ),
        ),
        children: os.workspace.listing.children.handler(({ input }) =>
          listing().children(input.parentId),
        ),
        scopes: os.workspace.listing.scopes.handler(() => ({
          ...listing().scopes(),
          views,
        })),
        titles: os.workspace.listing.titles.handler(() => listing().titles()),
      },
      properties: {
        list: os.workspace.properties.list.handler(() => ({ properties: [...properties] })),
        remove: os.workspace.properties.remove.handler(({ input }) =>
          once(input.opId, seqAnswerSchema, () => {
            const removed = propertyRemoved(properties, input.name);

            if (removed !== null) {
              rewriteProperty(removed.defs, removed.rewrite);
            }

            return { seq: head };
          }),
        ),
        save: os.workspace.properties.save.handler(({ input }) =>
          once(input.opId, seqAnswerSchema, () => {
            const saved = propertySaved(properties, input);

            if (saved.kind === "refused") {
              throw saved.reason === "conflict" ? new ConflictError() : new PayloadTooLargeError();
            }

            rewriteProperty(saved.defs, saved.rewrite);

            return { seq: head };
          }),
        ),
      },
      views: {
        remove: os.workspace.views.remove.handler(({ input }) =>
          once(input.opId, seqAnswerSchema, () => {
            if (views.some(({ id }) => id === input.id)) {
              head += 1;
              schemaSeq = head;
              views = viewsWithout(views, input.id);
            }

            return { seq: head };
          }),
        ),
        rows: os.workspace.views.rows.handler(({ input }) => {
          const page = listing().files({
            ...scopeFilter(
              input.source.kind === "all"
                ? input.source
                : { kind: "parent", parentId: input.source.folderId },
            ),
            limit: VIEW_ROWS_MAX,
            offset: 0,
            order: { by: "saved" },
          });

          const listed = page.files.map((row) => listedFile(row));
          const own = new Set(listed.map(({ id }) => id));

          const relations = new Set(
            properties.flatMap((def) => (def.type === "relation" ? [def.name.toLowerCase()] : [])),
          );

          const pointed = new Set(
            listed.flatMap((row) =>
              Object.entries(row.fields.properties).flatMap(([key, value]) =>
                relations.has(key.toLowerCase())
                  ? (z.array(z.string()).safeParse(value).data ?? [])
                  : [],
              ),
            ),
          );

          return {
            files: listed,
            related: [...pointed].flatMap((id) => {
              const target = files.get(id);

              return own.has(id) || target === undefined || target.fields.deletedAt !== null
                ? []
                : [listedFile(listingRow(id, target))];
            }),
            truncated: page.next !== null,
          };
        }),
        save: os.workspace.views.save.handler(({ input }) =>
          once(input.opId, savedViewAnswerSchema, () => {
            const view = { ...input.view, id: input.view.id ?? mintId() };

            if (view.source.kind === "folder") {
              const folder = files.get(view.source.folderId);

              if (folder === undefined || folder.fields.deletedAt !== null) {
                throw new NotFoundError();
              }

              if (folder.fields.kind !== "folder") {
                throw new ConflictError();
              }
            }

            const next = viewsWith(views, view);

            if (next === null) {
              throw new PayloadTooLargeError();
            }

            head += 1;
            schemaSeq = head;
            views = next;

            return { id: view.id, seq: head };
          }),
        ),
      },
      write: os.workspace.write.handler(({ input }) =>
        once(input.opId, writtenSchema, () => write(input)),
      ),
    },
  };

  const handler = new RPCHandler(router, {
    clientInterceptors: [
      async (options) => {
        if (signedOut) {
          throw new UnauthorizedError();
        }

        return await options.next();
      },
    ],
    errorStatuses: V1_ERROR_STATUS_MAP,
  });

  const store = async (request: Request, uploadId: string) => {
    const bytes = new Uint8Array(await request.arrayBuffer());
    sent.set(uploadId, { bytes, mime: request.headers.get("content-type") ?? UNKNOWN_FILE_TYPE });

    return new Response(null, { status: 200 });
  };

  const download = (sha: string) => {
    const file = blobs.get(sha);

    return file === undefined
      ? new Response(null, { status: 404 })
      : new Response(file.bytes, { headers: { "content-type": file.mime } });
  };

  const serve = async (name: string, request: Request) => {
    const path = new URL(request.url).pathname;

    if (path.startsWith(`${V1_BLOBS_PATH}/`)) {
      return download(path.slice(V1_BLOBS_PATH.length + 1));
    }

    if (path.startsWith(`${STORE_PATH}/`) && request.method === "PUT") {
      return await store(request, path.slice(STORE_PATH.length + 1));
    }

    calls.push(`${name} ${path.slice(V1_RPC_PATH.length + 1)}`);
    const { matched, response } = await handler.handle(request, { prefix: V1_RPC_PATH });

    return matched ? response : new Response(null, { status: 404 });
  };

  return {
    calls,
    follow: (_live, moved) => {
      let told = head;

      const timer = setInterval(() => {
        if (head !== told) {
          told = head;
          moved(head);
        }
      }, NOTICE_MS);

      return () => {
        clearInterval(timer);
      };
    },
    device: (name) => {
      let offline = false;
      let lose = 0;

      const transport: V1Transport = {
        fetch: async (request) => {
          if (offline) {
            throw new TypeError("the network is down");
          }

          const response = await serve(name, request);

          if (lose > 0) {
            lose -= 1;
            await response.arrayBuffer();
            throw new TypeError("the answer was lost");
          }

          return response;
        },
        origin: ORIGIN,
      };

      const link = new RPCLink({
        fetch: async (url, init) => await transport.fetch(new Request(url, init)),
        origin: ORIGIN,
        url: V1_RPC_PATH,
      });

      return {
        client: createORPCClient<V1Client>(link),
        link,
        loseAnswers: (count) => {
          lose = count;
        },
        setOffline: (next) => {
          offline = next;
        },
        transport,
      };
    },
    held,
    file: (id) => files.get(id) ?? null,
    files: () => files,
    listed: (id) => listedFile(listingRow(id, holding(id))),
    seed: {
      folder: (name) => {
        const id = mintId();
        put(id, { ...blankFileFields(NOW), kind: "folder", title: name }, []);

        return id;
      },
      file: (fields = {}, blocks = []) => {
        const seeded = { ...blankFileFields(NOW), ...fields };

        if (seeded.deletedAt === null && seeded.url !== null && holderOf(seeded.url) !== null) {
          throw new Error(`a live file holds ${seeded.url} already`);
        }

        if (seeded.originalSha !== null && !blobs.has(seeded.originalSha)) {
          blobs.set(seeded.originalSha, {
            bytes: new Uint8Array(0),
            mime: "application/octet-stream",
          });
        }

        const id = mintId();
        put(id, seeded, blocks);

        return id;
      },
    },
    signOut: () => {
      signedOut = true;
    },
    threadEvent: (threadId, event) => {
      const kept = threads.get(threadId) ?? [];

      const row: ThreadEventRow = {
        at: NOW + kept.length,
        event,
        eventId: `1:${String(kept.length)}:0`,
        threadId,
        type: event.type,
      };

      threads.set(threadId, [...kept, row]);
      threadFed.dispatchEvent(new CustomEvent(threadId, { detail: row }));
    },
    uploads,
  } satisfies FakeWorkspace;
};
