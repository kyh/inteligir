import { FILES_MAX, PART_MAX_BYTES } from "@repo/contract/vault/device-contract";
import type { DeviceChange, DeviceClient, VaultFile } from "@repo/contract/vault/device-contract";
import { isTextPath, isVaultPath } from "@repo/contract/vault/vault-path";
import { ATTACHMENT_MAX_BYTES, FILE_MAX_BYTES } from "@repo/contract/vault/vault-schema";

import type { Agreed, DeviceFiles, DeviceMemory, FileStat } from "./device-ports.ts";
import { decode, fromBase64, hashOf, toBase64 } from "./file-text.ts";
import { mergeNotes } from "./merge-notes.ts";

const DELETIONS_MAX = 20;

// WARNING: another sync deletes notes one by one, so a round sees only some of them.
const DELETIONS_WITHIN_MS = 60_000;

const TRIES = 3;

// WARNING: a request carries 4.5 MB, and a text can near double when its line ends and quotes are escaped.
const SEND_BYTES_MAX = 2_000_000;

// WARNING: a round that uploads for longer keeps what changed on the site waiting.
const UPLOADING_MS = 30_000;

const NO_STAT: FileStat = { bytes: -1, modified: -1 };

export interface SyncOutcome {
  /** Attachments are still waiting to be sent: sync again. */
  readonly isUnfinished: boolean;
  /** Notes that are gone from this device, with nobody seen deleting them, or too many at once. */
  readonly missing: readonly string[];
  /** Files whose changes stay on this device alone: their name, size or what they hold can't sync. */
  readonly unsynced: readonly string[];
  /** Files of the site's that couldn't be written here. */
  readonly stuck: readonly string[];
}

interface LocalFile {
  readonly bytes: Uint8Array;
  readonly hash: string;
  readonly text: string | null;
}

interface Found {
  readonly change: DeviceChange;
  readonly hash: string | null;
  readonly stat: FileStat;
}

const createQueue = () => {
  let last: Promise<unknown> = Promise.resolve();

  return async <T>(job: () => Promise<T>) => {
    const mine = Promise.allSettled([last]).then(job);
    last = mine;

    return await mine;
  };
};

const chunksOf = (found: readonly Found[]) => {
  const chunks: Found[][] = [];
  let room = 0;

  for (const file of found) {
    const chunk = chunks.at(-1);
    const bytes = "text" in file.change ? file.stat.bytes : 0;

    if (chunk === undefined || chunk.length === FILES_MAX || bytes > room) {
      chunks.push([file]);
      room = SEND_BYTES_MAX - bytes;
    } else {
      chunk.push(file);
      room -= bytes;
    }
  }

  return chunks;
};

const conflictName = (path: string, device: string, count: number) => {
  const from = device.replaceAll(/[\\/:*?"<>|#^[\]\p{Cc}]/gu, " ").trim();
  const extension = /[^/](?<extension>\.[^./]+)$/u.exec(path)?.groups?.extension ?? "";
  const dot = path.length - extension.length;
  const day = new Date().toISOString().slice(0, 10);
  const more = count === 1 ? "" : ` ${String(count)}`;

  return `${path.slice(0, dot)} (conflict from ${from} ${day}${more})${path.slice(dot)}`;
};

const maxBytesOf = (path: string) => (isTextPath(path) ? FILE_MAX_BYTES : ATTACHMENT_MAX_BYTES);

const isBroken = (path: string, { text }: LocalFile) =>
  isTextPath(path) && (text === null || text.includes("\0"));

const isWithin = (path: string, gone: string) => path === gone || path.startsWith(`${gone}/`);

/**
 * Keeps this device's vault level with the site's copy. The site takes a file only over the version
 * this device last had, so what both changed is settled here: merged when they touched different
 * lines, and kept twice when they touched the same ones. An edit outlives a deletion.
 */
export const createDeviceSync = async ({
  device,
  files,
  memory,
  sendsAttachments,
  site,
}: {
  /** What a note kept twice is named after. */
  device: string;
  files: DeviceFiles;
  memory: DeviceMemory;
  /** Whether this device's own attachments go to the site. Those the site has come down either way. */
  sendsAttachments: () => boolean;
  site: Pick<DeviceClient, "about" | "changes" | "part" | "read" | "send" | "upload">;
}) => {
  const inTurn = createQueue();
  const loaded = await memory.load();
  const agreed = new Map(loaded.agreed);
  let { cursor } = loaded.progress;
  const stuck = new Set(loaded.progress.stuck);
  const refused = new Map<string, string>();
  const passedOn = new Map<string, number>();
  const leaving = new Set<string>();

  const saveProgress = async () => {
    await memory.saveProgress({ cursor, stuck: [...stuck] });
  };

  const keep = async (path: string, next: Agreed, text?: string) => {
    agreed.set(path, next);
    await memory.keep(path, next, text);
  };

  const forget = async (path: string) => {
    if (agreed.delete(path)) {
      await memory.forget(path);
    }
  };

  const localFile = async (path: string) => {
    const bytes = await files.read(path);

    return bytes === null
      ? null
      : ({ bytes, hash: await hashOf(bytes), text: decode(bytes) } satisfies LocalFile);
  };

  const agree = async (path: string, hash: string, text: string | null) => {
    // WARNING: the stat comes first: a change between the two then shows as one.
    const stat = await files.stat(path);
    const local = await localFile(path);
    const same = stat !== null && local?.hash === hash;

    await keep(path, { ...(same ? stat : NO_STAT), hash }, text ?? undefined);
  };

  const freeConflictName = (path: string) => {
    const taken = new Set([...files.list().keys()].map((held) => held.toLowerCase()));

    for (let count = 1; ; count += 1) {
      const name = conflictName(path, device, count);

      if (!taken.has(name.toLowerCase())) {
        return name;
      }
    }
  };

  const adoptSpelling = async (path: string) => {
    const held = files.list();
    const folded = path.toLowerCase();

    const twin = held.has(path)
      ? undefined
      : [...held.keys()].find((name) => name.toLowerCase() === folded);

    if (twin === undefined) {
      return;
    }

    const known = agreed.get(twin);
    const text = await memory.textOf(twin);
    await forget(twin);
    await files.rename(twin, path);

    if (known !== undefined && !agreed.has(path)) {
      await keep(path, known, text ?? undefined);
    }
  };

  const takeDeletion = async (path: string) => {
    const known = agreed.get(path);
    const local = await localFile(path);

    if (known !== undefined && local?.hash === known.hash) {
      await files.trash(path);
    }

    await forget(path);
  };

  const download = async ({ bytes, data, hash, path }: VaultFile & { kind: "attachment" }) => {
    const whole = new Uint8Array(bytes);
    let part = fromBase64(data);
    let from = 0;

    while (part.length > 0 && from + part.length <= bytes) {
      whole.set(part, from);
      from += part.length;

      if (from === bytes) {
        break;
      }

      // oxlint-disable-next-line no-await-in-loop -- each part starts where the last ended
      const next = await site.part({ from, hash, path });
      part = fromBase64(next.data ?? "");
    }

    // WARNING: the site may take a new version between two parts, and half of each is no file.
    return (await hashOf(whole)) === hash ? whole : null;
  };

  const takeAttachment = async (file: VaultFile & { kind: "attachment" }) => {
    const { hash, path } = file;
    await adoptSpelling(path);
    const known = agreed.get(path);
    // WARNING: the stat comes first: a change between the two then shows as one.
    const stat = await files.stat(path);
    const local = await localFile(path);

    if (local?.hash === hash) {
      await agree(path, hash, null);

      return true;
    }

    if (local !== null && known?.hash === hash) {
      return true;
    }

    const bytes = await download(file);

    if (bytes === null) {
      return false;
    }

    // WARNING: what this device has goes nowhere else, so it is written over only once it is copied.
    const isSafe =
      local === null ||
      local.hash === known?.hash ||
      (await files.writeBytes(freeConflictName(path), local.bytes, null));

    if (!isSafe) {
      return false;
    }

    const written = await files.writeBytes(path, bytes, local === null ? null : stat);

    if (written) {
      await agree(path, hash, null);
    }

    return written;
  };

  const takeText = async ({ hash, path, text }: VaultFile & { kind: "text" }) => {
    await adoptSpelling(path);
    const known = agreed.get(path);
    const local = await localFile(path);

    if (local === null || local.hash === known?.hash) {
      if (local !== null && known?.hash === hash) {
        return true;
      }

      const written = await files.writeText(path, text, local?.text ?? null);

      if (written) {
        await agree(path, hash, text);
      }

      return written;
    }

    if (local.hash === hash) {
      await agree(path, hash, text);

      return true;
    }

    if (known?.hash === hash) {
      return true;
    }

    if (local.text === null) {
      throw new Error("The file here isn't text.");
    }

    const before = known === undefined ? null : await memory.textOf(path);

    const merged =
      before === null ? null : mergeNotes(path, { before, here: local.text, there: text });

    if (merged === null && !(await files.writeText(freeConflictName(path), local.text, null))) {
      return false;
    }

    const written = await files.writeText(path, merged ?? text, local.text);

    if (written) {
      await agree(path, hash, text);
    }

    return written;
  };

  const takeFile = async (file: VaultFile) => {
    switch (file.kind) {
      case "attachment": {
        return await takeAttachment(file);
      }

      case "deleted": {
        await takeDeletion(file.path);

        return true;
      }

      case "text": {
        return await takeText(file);
      }

      default: {
        return file satisfies never;
      }
    }
  };

  const take = async (file: VaultFile) => {
    try {
      for (let tries = 0; tries < TRIES; tries += 1) {
        // oxlint-disable-next-line no-await-in-loop -- each try looks at what the last one found changed
        if (await takeFile(file)) {
          stuck.delete(file.path);

          return;
        }
      }
    } catch {
      stuck.add(file.path);

      return;
    }

    stuck.add(file.path);
  };

  const readAndTake = async (paths: readonly string[]) => {
    let waiting = [...paths];

    while (waiting.length > 0) {
      // oxlint-disable-next-line no-await-in-loop -- each answer says what is left to ask for
      const { files: read } = await site.read({ paths: waiting.slice(0, FILES_MAX) });

      if (read.length === 0) {
        throw new Error("The site answered none of the files asked for.");
      }

      for (const file of read) {
        // oxlint-disable-next-line no-await-in-loop -- one file at a time: two may be one name here
        await take(file);
      }

      const answered = new Set(read.map(({ path }) => path));
      waiting = waiting.filter((path) => !answered.has(path));
    }
  };

  const pull = async () => {
    for (let more = true; more;) {
      // oxlint-disable-next-line no-await-in-loop -- each page starts where the last ended
      const page = await site.changes({ after: cursor });

      // oxlint-disable-next-line no-await-in-loop -- a page is in place before the next is asked for
      await readAndTake(
        page.files
          .filter(({ hash, path }) => (agreed.get(path)?.hash ?? null) !== hash)
          .map(({ path }) => path),
      );

      cursor = page.last;
      ({ more } = page);
      // oxlint-disable-next-line no-await-in-loop -- saved once the page is in place, so none is skipped
      await saveProgress();
    }
  };

  const findEdits = async (unsynced: string[]) => {
    const notes: Found[] = [];
    const attachments: Found[] = [];
    const held = [...files.list()].filter(([path]) => isTextPath(path) || sendsAttachments());

    for (const [path, stat] of held) {
      const known = agreed.get(path);

      if (known?.bytes === stat.bytes && known.modified === stat.modified) {
        if (known.gone !== undefined) {
          // oxlint-disable-next-line no-await-in-loop -- one file at a time keeps one text in memory
          await keep(path, { ...known, gone: undefined });
        }

        continue;
      }

      if (!isVaultPath(path) || stat.bytes > maxBytesOf(path)) {
        unsynced.push(path);
        continue;
      }

      // oxlint-disable-next-line no-await-in-loop -- one file at a time keeps one text in memory
      const local = await localFile(path);

      if (local === null) {
        continue;
      }

      if (isBroken(path, local) || refused.get(path) === local.hash) {
        unsynced.push(path);
      } else if (known !== undefined && local.hash === known.hash) {
        // oxlint-disable-next-line no-await-in-loop -- one file at a time keeps one text in memory
        await keep(path, { ...known, ...stat, gone: undefined });
      } else {
        const { hash } = local;
        const modified = new Date(stat.modified).toISOString();
        const file = { base: known?.hash ?? null, modified, path };

        if (isTextPath(path)) {
          notes.push({ change: { ...file, text: local.text }, hash, stat });
        } else {
          attachments.push({ change: { ...file, bytes: local.bytes.length, hash }, hash, stat });
        }
      }
    }

    return [...notes, ...attachments];
  };

  const findDeletions = async (edits: readonly Found[]) => {
    const held = files.list();

    const moved = new Set(
      edits.flatMap(({ change, hash }) => (change.base === null ? [hash] : [])),
    );

    const kept = new Set([...agreed].flatMap(([path, { hash }]) => (held.has(path) ? [hash] : [])));

    const sure: string[] = [];
    const seen: string[] = [];
    const missing: string[] = [];

    for (const [path, { gone, hash }] of agreed) {
      if (held.has(path)) {
        continue;
      }

      if (!isTextPath(path) && !sendsAttachments()) {
        // oxlint-disable-next-line no-await-in-loop -- the memory is one store
        await forget(path);
      } else if (gone === "asked" || moved.has(hash) || (gone === "seen" && kept.has(hash))) {
        sure.push(path);
      } else if (gone === "seen") {
        seen.push(path);
      } else {
        missing.push(path);
      }
    }

    const now = Date.now();

    for (const [path, at] of passedOn) {
      if (now - at > DELETIONS_WITHIN_MS) {
        passedOn.delete(path);
      }
    }

    if (new Set([...passedOn.keys(), ...seen]).size > DELETIONS_MAX) {
      missing.push(...seen);

      // WARNING: from here on they wait for an answer, also once few enough are left to pass on.
      for (const path of seen) {
        const known = agreed.get(path);

        if (known !== undefined) {
          // oxlint-disable-next-line no-await-in-loop -- the memory is one store
          await keep(path, { ...known, gone: undefined });
        }
      }
    } else {
      sure.push(...seen);

      for (const path of seen) {
        passedOn.set(path, now);
      }
    }

    const deletions = sure.map(
      (path) =>
        ({
          change: {
            base: agreed.get(path)?.hash ?? null,
            modified: new Date().toISOString(),
            path,
            text: null,
          },
          hash: null,
          stat: { bytes: 0, modified: 0 },
        }) satisfies Found,
    );

    return { deletions, missing };
  };

  const sendChunk = async (chunk: readonly Found[]) => {
    const { files: sent } = await site.send({ changes: chunk.map(({ change }) => change) });
    const answers = new Map(sent.map(({ answer, path }) => [path, answer]));
    const behind: string[] = [];
    const wanted: Found[] = [];

    for (const found of chunk) {
      const { change, hash, stat } = found;
      const { path } = change;
      const answer = answers.get(path);

      if (answer === "behind") {
        behind.push(path);
      } else if (answer === "wanted") {
        wanted.push(found);
      } else if (answer === "refused") {
        refused.set(path, hash ?? "");
      } else if (answer === "kept" && hash === null) {
        // oxlint-disable-next-line no-await-in-loop -- the memory is one store
        await forget(path);
      } else if (answer === "kept" && hash !== null) {
        const text = "text" in change ? change.text : null;
        // oxlint-disable-next-line no-await-in-loop -- the memory is one store
        await keep(path, { ...stat, hash }, text ?? undefined);
      }
    }

    return { behind, wanted };
  };

  const upload = async ({ change: { path }, hash }: Found) => {
    const local = await localFile(path);

    if (local === null || local.hash !== hash) {
      return false;
    }

    // WARNING: an empty file is one empty part, or the site would have nothing to keep.
    const parts = Math.max(1, Math.ceil(local.bytes.length / PART_MAX_BYTES));

    for (let position = 0; position < parts; position += 1) {
      const from = position * PART_MAX_BYTES;
      const data = toBase64(local.bytes.subarray(from, from + PART_MAX_BYTES));
      // oxlint-disable-next-line no-await-in-loop -- one part at a time: a phone has little memory
      await site.upload({ data, hash, position });
    }

    return true;
  };

  const sendWanted = async (wanted: readonly Found[]) => {
    const until = Date.now() + UPLOADING_MS;
    const behind: string[] = [];

    for (const found of wanted) {
      if (Date.now() > until) {
        return { behind, isUnfinished: true };
      }

      // oxlint-disable-next-line no-await-in-loop -- each is kept before the next goes up, so a phone that stops loses one
      if (await upload(found)) {
        // oxlint-disable-next-line no-await-in-loop -- each is kept before the next goes up, so a phone that stops loses one
        const sent = await sendChunk([found]);
        behind.push(...sent.behind);
      }
    }

    return { behind, isUnfinished: false };
  };

  const push = async () => {
    const unsynced: string[] = [];
    const edits = await findEdits(unsynced);
    const { deletions, missing } = await findDeletions(edits);
    const behind: string[] = [];
    const wanted: Found[] = [];

    // WARNING: deletions go first: a note renamed by case alone is refused while its old name is there.
    for (const chunk of chunksOf([...deletions, ...edits])) {
      // oxlint-disable-next-line no-await-in-loop -- the site takes one change at a time
      const sent = await sendChunk(chunk);
      behind.push(...sent.behind);
      wanted.push(...sent.wanted);
    }

    const uploaded = await sendWanted(wanted);
    behind.push(...uploaded.behind);

    return { behind, isUnfinished: uploaded.isUnfinished, missing, unsynced };
  };

  const round = async () => {
    await readAndTake([...stuck]);
    await pull();
    let { behind, isUnfinished, missing, unsynced } = await push();

    for (let tries = 1; behind.length > 0 && tries < TRIES; tries += 1) {
      // oxlint-disable-next-line no-await-in-loop -- what the site had first is settled before sending again
      await readAndTake(behind);
      // oxlint-disable-next-line no-await-in-loop -- what the site had first is settled before sending again
      ({ behind, isUnfinished, missing, unsynced } = await push());
    }

    await saveProgress();

    // WARNING: a note deleted while the round ran is off the disk before `sawDeleted` gets its turn.
    const vanished = missing.filter((path) => ![...leaving].some((gone) => isWithin(path, gone)));

    return {
      isUnfinished,
      missing: vanished,
      stuck: [...stuck],
      unsynced,
    } satisfies SyncOutcome;
  };

  return {
    bringBack: async (paths: readonly string[]) => {
      await inTurn(async () => {
        for (const path of paths) {
          // oxlint-disable-next-line no-await-in-loop -- the memory is one store
          await forget(path);
        }

        await readAndTake(paths);
        await saveProgress();
      });
    },

    deleteEverywhere: async (paths: readonly string[]) => {
      await inTurn(async () => {
        for (const path of paths) {
          const known = agreed.get(path);

          if (known !== undefined) {
            // oxlint-disable-next-line no-await-in-loop -- the memory is one store
            await keep(path, { ...known, gone: "asked" });
          }
        }
      });
    },

    sawDeleted: async (path: string) => {
      leaving.add(path);

      await inTurn(async () => {
        leaving.delete(path);

        for (const [held, known] of agreed) {
          if (isWithin(held, path) && known.gone === undefined) {
            // oxlint-disable-next-line no-await-in-loop -- the memory is one store
            await keep(held, { ...known, gone: "seen" });
          }
        }
      });
    },

    sync: async () => await inTurn(round),
  };
};

/**
 * One device's syncing. `sync` takes what changed on the site, then sends what changed here.
 * `sawDeleted` tells it of a file or folder deleted or renamed away while it ran. Notes it answers as `missing`
 * wait for the person: `deleteEverywhere` has the next `sync` delete them, and `bringBack` puts the
 * site's copy on this device.
 */
export type DeviceSync = Awaited<ReturnType<typeof createDeviceSync>>;
