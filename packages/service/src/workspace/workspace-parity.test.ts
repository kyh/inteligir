import { FILE_KINDS } from "@repo/contract/files/file-kind";
import type { WorkspaceScope } from "@repo/contract/workspace-scope";
import { deriveBody, deriveFile } from "@repo/contract/workspace/derive-file";
import type { BodyBlock } from "@repo/contract/workspace/derive-file";
import { WorkspaceIndex } from "@repo/contract/test-support/workspace-index.test-utils";
import { scopeFilter } from "@repo/contract/workspace/file-listing";
import type { ListingPage, ListingQuery, ListingRow } from "@repo/contract/workspace/file-listing";
import { listingSortSchema } from "@repo/contract/workspace/listing-sort";
import { noteFixture, paragraph } from "@repo/contract/test-support/workspace-files.test-utils";
import { mulberry32, pick } from "@repo/contract/test-support/seeded-random.test-utils";
import { db } from "@repo/db/drizzle-client";
import { dbSuite } from "@repo/db/test-database";
import assert from "node:assert/strict";
import { it } from "node:test";

import type { WorkspaceFileFields } from "@repo/contract/workspace/workspace-file";
import { makeAccount, seedFile } from "../test-support/workspace.fixture.ts";
import {
  listingChildren,
  listingFiles,
  listingScopes,
  listingTitles,
} from "./workspace-listing.ts";

const SAVED_AT = Date.UTC(2026, 9, 1);
const FILES = 500;

const TITLES = [
  "Apple",
  "apple",
  "Äpfel",
  "zebra",
  "Zebra",
  "\u{1F600} smile",
  "\u{FF5E} tilde",
  "",
  "Ωmega",
  "émile",
  "Emile",
  "_under",
  "10 things",
];

const WORDS = [
  "Work",
  "work",
  "work/garden",
  "Work/Garden",
  "home",
  "read",
  "read/later",
  "readme",
  "tag_1",
  "tag_1/y",
  "tagx1/y",
  "tag%2",
];

const FOLDER_NAMES = ["Projects", "Garden", "Archive", "garden", "Ünder"];

const hex = (rand: () => number, length: number) =>
  Array.from({ length }, () => Math.floor(rand() * 16).toString(16)).join("");

const idOf = (rand: () => number) => {
  const id = `${hex(rand, 8)}-${hex(rand, 4)}-4${hex(rand, 3)}-a${hex(rand, 3)}-${hex(rand, 12)}`;

  return rand() < 0.2 ? id.toUpperCase() : id;
};

const chance = (rand: () => number, odds: number) => rand() < odds;

const rowOf = (id: string, fields: WorkspaceFileFields, blocks: BodyBlock[], updatedAt: number) => {
  const derived = deriveFile(fields, deriveBody(blocks).digest);

  return {
    deletedAt: fields.deletedAt,
    id,
    kind: fields.kind,
    ownerId: fields.ownerId,
    parentId: fields.parentId,
    pinnedAt: fields.pinnedAt,
    savedAt: fields.savedAt,
    title: derived.card.title,
    updatedAt,
    url: fields.url,
  } satisfies ListingRow;
};

const randomParents = async (
  accountId: string,
  rand: () => number,
  index: WorkspaceIndex<ListingRow>,
) => {
  const all: string[] = [];

  for (let n = 0; n < 12; n += 1) {
    const id = idOf(rand);

    const fields = noteFixture({
      deletedAt: n % 5 === 4 ? SAVED_AT : null,
      kind: "folder",
      parentId: all.length === 0 || chance(rand, 0.4) ? null : pick(rand, all),
      savedAt: SAVED_AT,
      title: pick(rand, FOLDER_NAMES),
    });

    await seedFile(accountId, { fields, id, updatedAt: SAVED_AT });
    index.upsert(rowOf(id, fields, [], SAVED_AT));
    all.push(id);
  }

  return all;
};

const parentOf = (rand: () => number, parents: readonly string[]) => {
  const roll = rand();

  if (roll < 0.35) {
    return null;
  }

  return roll < 0.95 ? pick(rand, parents) : idOf(rand);
};

const ADDRESSES = [
  "https://github.com/a",
  "https://www.github.com/b",
  "https://gist.github.com/c",
  "https://notgithub.com/d",
  "https://x.com/e",
] as const;

const randomWorkspace = async (seed: number) => {
  const rand = mulberry32(seed);
  const accountId = await makeAccount();
  const index = new WorkspaceIndex<ListingRow>();
  const folderIds = await randomParents(accountId, rand, index);
  const ids: string[] = [];

  for (let n = 0; n < FILES; n += 1) {
    const id = idOf(rand);
    const kind = pick(rand, FILE_KINDS);
    const savedAt = SAVED_AT + Math.floor(rand() * 60) * 1000;

    const marked = chance(rand, 0.2);

    const blocks: BodyBlock[] = [
      {
        block: paragraph(
          "p1",
          chance(rand, 0.2) ? `Lead ${String(n)} #${pick(rand, WORDS)}` : `Lead ${String(n)}`,
        ),
        section: "note",
      },
      ...(marked
        ? [
            {
              block: { children: [{ highlight: true, text: "kept" }], id: "p2", type: "p" },
              section: "article",
            } satisfies BodyBlock,
          ]
        : []),
    ];

    const fields = noteFixture({
      deletedAt: chance(rand, 0.15) ? savedAt + 1 : null,
      kind,
      parentId: parentOf(rand, folderIds),
      pinnedAt: chance(rand, 0.1) ? savedAt : null,
      savedAt,
      title: `${pick(rand, TITLES)}${chance(rand, 0.5) ? ` ${String(n % 7)}` : ""}`,
      url: kind === "url" && chance(rand, 0.5) ? `${pick(rand, ADDRESSES)}/${String(n)}` : null,
    });

    const updatedAt = savedAt + Math.floor(rand() * 30) * 1000;
    await seedFile(accountId, { blocks, fields, id, updatedAt });
    index.upsert(rowOf(id, fields, blocks, updatedAt));
    ids.push(id);
  }

  return { accountId, folderIds, ids, index, rand };
};

const pageFacts = (page: ListingPage<ListingRow>) => ({
  kindCounts: page.kindCounts,
  next: page.next,
  rows: page.files.map(({ id }) => id),
  total: page.total,
});

const query = (overrides: Partial<ListingQuery>) =>
  ({
    deleted: false,
    limit: 1000,
    offset: 0,
    order: { by: "saved" },
    ...overrides,
  }) satisfies ListingQuery;

const KIND_FILTERS = [undefined, ["md"], ["url", "pdf", "image"]] as const;

dbSuite("the SQL listing beside the workspace model's", () => {
  it(
    "answers every scope, sort, kind filter, page and search order alike, and counts the rail alike",
    { timeout: 120_000 },
    async () => {
      const { accountId, folderIds, ids, index, rand } = await randomWorkspace(0x11_57);

      const expectAlike = async (asked: ListingQuery, label: string) => {
        const facts = pageFacts(await listingFiles(db, accountId, asked));
        assert.deepStrictEqual(facts, pageFacts(index.files(asked)), label);

        return facts;
      };

      const scopes: WorkspaceScope[] = [
        { kind: "all" },
        { kind: "deleted" },
        ...[...folderIds, idOf(rand)].map(
          (parentId) =>
            ({
              parentId,
              kind: "parent",
            }) satisfies WorkspaceScope,
        ),
      ];

      for (const scope of scopes) {
        for (const sort of listingSortSchema.options) {
          for (const kinds of KIND_FILTERS) {
            await expectAlike(
              query({ ...scopeFilter(scope), kinds, order: { by: sort } }),
              `${JSON.stringify(scope)} by ${sort} of ${String(kinds)}`,
            );
          }
        }
      }

      for (const sort of listingSortSchema.options) {
        for (let offset = 0; ; offset += 37) {
          const facts = await expectAlike(
            query({ limit: 37, offset, order: { by: sort } }),
            `page at ${String(offset)} by ${sort}`,
          );

          if (facts.next === null) {
            break;
          }
        }
      }

      const [parentId] = folderIds;

      for (const filters of [
        { pinned: true },
        { pinned: false },
        { sinceMs: SAVED_AT + 20_000 },
        { beforeMs: SAVED_AT + 30_000, sinceMs: SAVED_AT + 10_000 },
        { parentId, pinned: false },
        { site: "github.com" },
        { site: "twitter.com" },
        { site: "gist.github.com" },
      ]) {
        await expectAlike(query({ ...filters, kinds: ["md", "url"] }), JSON.stringify(filters));
      }

      const rank = new Map(
        ids.filter(() => chance(rand, 0.3)).map((id) => [id, Math.floor(rand() * 40)]),
      );

      for (const filters of [
        { deleted: false },
        { deleted: true },
        { deleted: false, parentId: null },
      ]) {
        for (const kinds of KIND_FILTERS) {
          await expectAlike(
            query({ ...filters, kinds, limit: 25, offset: 10, order: { by: "rank", rank } }),
            `ranked ${JSON.stringify(filters)} of ${String(kinds)}`,
          );
        }
      }

      assert.deepStrictEqual(await listingScopes(db, accountId), index.scopes());

      for (const under of [null, ...folderIds, ...ids.slice(0, 40)]) {
        assert.deepStrictEqual(
          await listingChildren(db, accountId, under),
          index.children(under),
          `children of ${String(under)}`,
        );
      }

      const sql = await listingTitles(db, accountId);
      const model = index.titles();
      assert.deepStrictEqual(sql.targets, model.targets);
      assert.deepStrictEqual(byId(sql.folders), byId(model.folders));
    },
  );
});

// folders come in no order a reader depends on
const byId = (places: readonly { id: string }[]) =>
  places
    .map((place) => ({ ...place, id: place.id.toLowerCase() }))
    .toSorted((a, b) => (a.id < b.id ? -1 : Number(a.id > b.id)));
