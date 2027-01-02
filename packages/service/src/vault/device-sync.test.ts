import assert from "node:assert/strict";
import { before, describe, it } from "node:test";

import { createRouterClient } from "@orpc/server";
import { createDeviceSync } from "@repo/vault-sync/device-sync";
import { memoryDevice } from "@repo/vault-sync/test-support/memory-device.test-utils";
import { otherSync } from "@repo/vault-sync/test-support/other-sync.test-utils";

import { personId } from "../test-support/auth-requests.test-utils.ts";
import { startFromEmptyDatabase } from "../test-support/db-suite.test-utils.ts";
import { createAccessKey, deleteAccessKey, listAccessKeys } from "./access-keys.ts";
import { deviceRouter } from "./device-router.ts";
import {
  createNote,
  deleteNote,
  editNote,
  keepPage,
  listNotes,
  moveNote,
  readNote,
} from "./notes.ts";
import { removeVault } from "./vault-store.ts";

const siteFor = (key: string) =>
  createRouterClient(deviceRouter, {
    context: { headers: new Headers({ authorization: `Bearer ${key}` }) },
  });

const attachment = (bytes: number, seed: number) =>
  Uint8Array.from(
    { length: bytes },
    (_, index) => (index * 31 + Math.floor(index / 251) + seed) % 256,
  );

const NOTHING_LEFT = { isUnfinished: false, missing: [], stuck: [], unsynced: [] };

describe("a device's vault", () => {
  startFromEmptyDatabase();

  let owner = "";

  before(async () => {
    owner = await personId();
  });

  const connect = async (name: string, disk = memoryDevice(), attachments = true) => {
    const key = await createAccessKey(owner, "sync", name);
    const site = siteFor(key);
    let beforeSend: (() => Promise<void>) | null = null;
    const uploads: string[] = [];

    const { bringBack, deleteEverywhere, sawDeleted, sync } = await createDeviceSync({
      device: name,
      files: disk.files,
      memory: disk.memory,
      sendsAttachments: () => attachments,
      site: {
        about: site.about,
        changes: site.changes,
        part: site.part,
        read: site.read,
        send: async (input) => {
          const meanwhile = beforeSend;
          beforeSend = null;
          await meanwhile?.();

          return await site.send(input);
        },
        upload: async (input) => {
          uploads.push(input.hash);

          return await site.upload(input);
        },
      },
    });

    return {
      ...disk,
      beforeNextSend: (meanwhile: () => Promise<void>) => {
        beforeSend = meanwhile;
      },
      bringBack,
      deleteEverywhere,
      deleteHere: async (path: string) => {
        disk.remove(path);
        await sawDeleted(path);
      },
      key,
      restart: async () => await connect(name, disk, attachments),
      sawDeleted,
      sync,
      uploads,
    };
  };

  const pair = async (files: Readonly<Record<string, string>>) => {
    await removeVault(owner);
    const laptop = await connect("Laptop");

    for (const [path, text] of Object.entries(files)) {
      laptop.write(path, text);
    }

    await laptop.sync();
    const phone = await connect("Phone");
    await phone.sync();

    return { laptop, phone };
  };

  const siteText = async (path: string) => {
    const { text } = await readNote(owner, path, 0);

    return text;
  };

  const sitePaths = async () => {
    const { files } = await listNotes(owner, "", 1000);

    return files.map(({ path }) => path).toSorted();
  };

  const agentWrites = async (path: string, oldText: string, newText: string) => {
    const { version } = await readNote(owner, path, 0);
    await editNote(owner, path, { edits: [{ newText, oldText }], version });
  };

  it("goes up from the first device and down to the next, with a saved page's images", async () => {
    const { laptop, phone } = await pair({ "Diary/Monday.md": "Rain.", "Garden.md": "soil" });
    assert.deepStrictEqual(await sitePaths(), ["Diary/Monday.md", "Garden.md"]);
    assert.deepStrictEqual(phone.paths(), laptop.paths());

    await keepPage(owner, {
      article: "![](images/0123456789abcdef.webp)",
      images: [{ bytes: Buffer.from([0, 255, 1]), name: "0123456789abcdef.webp" }],
      tags: [],
      title: "Loam",
      url: "https://a.example/loam",
    });

    assert.deepStrictEqual(await phone.sync(), NOTHING_LEFT);
    assert.match(phone.text("Bookmarks/Loam.md") ?? "", /images\/0123/u);

    assert.deepStrictEqual(
      await phone.files.read("Bookmarks/images/0123456789abcdef.webp"),
      new Uint8Array([0, 255, 1]),
    );
  });

  it("leaves on the device what can't sync, and says so", async () => {
    const { laptop } = await pair({ "Garden.md": "soil" });
    laptop.writeBytes("huge.mov", new Uint8Array(5_000_001));
    laptop.writeBytes("Broken.md", new Uint8Array([0xff, 0xfe]));
    laptop.write("Huge.md", "a".repeat(2_000_001));
    laptop.write("garden.md", "a second file, on a system that tells case apart");

    const { unsynced } = await laptop.sync();
    assert.deepStrictEqual(unsynced.toSorted(), ["Broken.md", "Huge.md", "huge.mov"]);
    const again = await laptop.sync();

    assert.deepStrictEqual(again.unsynced.toSorted(), [
      "Broken.md",
      "Huge.md",
      "garden.md",
      "huge.mov",
    ]);

    assert.deepStrictEqual(await sitePaths(), ["Garden.md"]);
  });

  it("carries an attachment of any size up and down, and moves and deletes it", async () => {
    const { laptop, phone } = await pair({ "Garden.md": "soil" });
    const scan = attachment(5_000_000, 1);
    laptop.writeBytes("Files/Scan.pdf", scan);
    laptop.writeBytes("Files/empty", new Uint8Array());
    laptop.writeBytes("Files/dot.png", attachment(3, 2));
    assert.deepStrictEqual(await laptop.sync(), NOTHING_LEFT);
    assert.deepStrictEqual(await phone.sync(), NOTHING_LEFT);
    assert.deepStrictEqual(await phone.files.read("Files/Scan.pdf"), scan);
    assert.deepStrictEqual(await phone.files.read("Files/empty"), new Uint8Array());

    const uploaded = laptop.uploads.length;
    laptop.writeBytes("Archive/Scan.pdf", scan);
    await laptop.deleteHere("Files/Scan.pdf");
    await laptop.deleteHere("Files/dot.png");
    assert.deepStrictEqual(await laptop.sync(), NOTHING_LEFT);
    assert.strictEqual(laptop.uploads.length, uploaded);
    await moveNote(owner, "Archive/Scan.pdf", "Scans/scan.pdf");
    assert.deepStrictEqual(await phone.sync(), NOTHING_LEFT);
    assert.deepStrictEqual(await laptop.sync(), NOTHING_LEFT);

    for (const device of [laptop, phone]) {
      assert.deepStrictEqual(device.paths(), ["Files/empty", "Garden.md", "Scans/scan.pdf"]);
      // oxlint-disable-next-line no-await-in-loop -- one device after the other
      assert.deepStrictEqual(await device.files.read("Scans/scan.pdf"), scan);
    }
  });

  it("keeps an attachment twice when two devices changed it", async () => {
    const { laptop, phone } = await pair({});
    laptop.writeBytes("plan.png", attachment(10, 1));
    await laptop.sync();
    await phone.sync();
    laptop.writeBytes("plan.png", attachment(10, 2));
    phone.writeBytes("plan.png", attachment(10, 3));
    await laptop.sync();
    await phone.sync();
    await laptop.sync();

    const [copy = "", kept] = await sitePaths();
    assert.match(copy, /^plan \(conflict from Phone \d{4}-\d\d-\d\d\)\.png$/u);
    assert.strictEqual(kept, "plan.png");

    for (const { files } of [laptop, phone]) {
      // oxlint-disable-next-line no-await-in-loop -- one device after the other
      assert.deepStrictEqual(await files.read("plan.png"), attachment(10, 2));
      // oxlint-disable-next-line no-await-in-loop -- one device after the other
      assert.deepStrictEqual(await files.read(copy), attachment(10, 3));
    }
  });

  it("keeps the synced copy of an attachment that grows past the limit, and says so", async () => {
    const { laptop, phone } = await pair({});
    laptop.writeBytes("talk.mp3", attachment(10, 1));
    await laptop.sync();
    laptop.writeBytes("talk.mp3", attachment(5_000_001, 1));
    assert.deepStrictEqual(await laptop.sync(), { ...NOTHING_LEFT, unsynced: ["talk.mp3"] });
    await phone.sync();
    assert.deepStrictEqual(await phone.files.read("talk.mp3"), attachment(10, 1));
  });

  it("sends none of a device's own attachments until it is told to, and then all", async () => {
    await pair({ "Garden.md": "soil" });
    const disk = memoryDevice();
    disk.writeBytes("photo.png", attachment(10, 1));
    const shy = await connect("Shy", disk, false);
    assert.deepStrictEqual(await shy.sync(), NOTHING_LEFT);
    assert.deepStrictEqual(await sitePaths(), ["Garden.md"]);

    const open = await connect("Open", disk, true);
    assert.deepStrictEqual(await open.sync(), NOTHING_LEFT);
    assert.deepStrictEqual(await sitePaths(), ["Garden.md", "photo.png"]);
  });

  it("loses no attachment when a device forgets what it knew", async () => {
    const { laptop, phone } = await pair({});
    laptop.writeBytes("a.png", attachment(10, 1));
    laptop.writeBytes("b.png", attachment(10, 2));
    await laptop.sync();
    await phone.sync();
    laptop.writeBytes("b.png", attachment(10, 3));
    await laptop.sync();

    const blank = memoryDevice();

    for (const path of phone.paths()) {
      // oxlint-disable-next-line no-await-in-loop -- one file after the other
      blank.writeBytes(path, (await phone.files.read(path)) ?? new Uint8Array());
    }

    const again = await connect("Phone", blank);
    assert.deepStrictEqual(await again.sync(), NOTHING_LEFT);
    assert.strictEqual(again.paths().length, 3);
    assert.deepStrictEqual(await again.files.read("a.png"), attachment(10, 1));
    assert.deepStrictEqual(await again.files.read("b.png"), attachment(10, 3));
    const copy = again.paths().find((path) => path.includes("conflict")) ?? "";
    assert.deepStrictEqual(await again.files.read(copy), attachment(10, 2));
  });

  it("merges edits of different lines, whoever made them", async () => {
    const { laptop, phone } = await pair({ "Garden.md": "one\ntwo\nthree\nfour\nfive\n" });
    laptop.write("Garden.md", "ONE\ntwo\nthree\nfour\nfive\n");
    phone.write("Garden.md", "one\ntwo\nthree\nfour\nFIVE\n");
    await agentWrites("Garden.md", "three", "THREE");

    await laptop.sync();
    await phone.sync();
    await laptop.sync();

    const merged = "ONE\ntwo\nTHREE\nfour\nFIVE\n";
    assert.strictEqual(await siteText("Garden.md"), merged);
    assert.strictEqual(laptop.text("Garden.md"), merged);
    assert.strictEqual(phone.text("Garden.md"), merged);
    assert.deepStrictEqual(await sitePaths(), ["Garden.md"]);
  });

  it("keeps a note twice when the same line changed in two places", async () => {
    const { laptop, phone } = await pair({ "Garden.md": "soil\n" });
    laptop.write("Garden.md", "clay\n");
    phone.write("Garden.md", "sand\n");

    await laptop.sync();
    await phone.sync();
    await laptop.sync();

    const [copy = "", kept] = await sitePaths();
    assert.match(copy, /^Garden \(conflict from Phone \d{4}-\d\d-\d\d\)\.md$/u);
    assert.strictEqual(kept, "Garden.md");
    assert.strictEqual(laptop.text(copy), "sand\n");
    assert.strictEqual(laptop.text("Garden.md"), "clay\n");
    assert.strictEqual(phone.text("Garden.md"), "clay\n");
  });

  it("keeps what is typed while a change from the site is on its way in", async () => {
    const { laptop } = await pair({ "Garden.md": "one\ntwo\nthree\n" });
    await agentWrites("Garden.md", "three", "THREE");

    laptop.beforeNextWrite(() => {
      laptop.write("Garden.md", "ONE\ntwo\nthree\n");
    });

    assert.deepStrictEqual(await laptop.sync(), NOTHING_LEFT);
    assert.strictEqual(laptop.text("Garden.md"), "ONE\ntwo\nTHREE\n");
    assert.strictEqual(await siteText("Garden.md"), "ONE\ntwo\nTHREE\n");
  });

  it("never sends over a change that reached the site since it looked", async () => {
    const { laptop } = await pair({ "A.md": "one\ntwo\nthree\n", "B.md": "b", "C.md": "c" });
    laptop.write("A.md", "ONE\ntwo\nthree\n");
    laptop.write("New.md", "from the laptop");
    await laptop.deleteHere("B.md");

    laptop.beforeNextSend(async () => {
      await agentWrites("A.md", "three", "THREE");
      await agentWrites("B.md", "b", "b, edited");
      await createNote(owner, "New.md", "from an agent");
    });

    assert.deepStrictEqual(await laptop.sync(), NOTHING_LEFT);
    const paths = await sitePaths();
    assert.deepStrictEqual(laptop.paths(), paths);
    assert.strictEqual(paths.length, 5);
    assert.strictEqual(await siteText("A.md"), "ONE\ntwo\nTHREE\n");
    assert.strictEqual(laptop.text("B.md"), "b, edited");
    assert.strictEqual(laptop.text("New.md"), "from an agent");
    const copy = paths.find((path) => path.startsWith("New (conflict"));
    assert.strictEqual(await siteText(copy ?? ""), "from the laptop");
  });

  it("loses nothing when a device that has notes of its own connects", async () => {
    await pair({ "Garden.md": "soil", "Same.md": "same", "Site.md": "site" });
    const old = memoryDevice();
    old.write("Garden.md", "clay");
    old.write("Same.md", "same");
    old.write("Own.md", "own");

    const tablet = await connect("Tablet", old);
    await tablet.sync();

    const paths = await sitePaths();
    assert.strictEqual(paths.length, 5);
    assert.deepStrictEqual(tablet.paths(), paths);
    assert.strictEqual(tablet.text("Garden.md"), "soil");
    const copy = paths.find((path) => path.includes("conflict"));
    assert.strictEqual(await siteText(copy ?? ""), "clay");
    assert.deepStrictEqual(old.trashed, []);
  });

  it("deletes everywhere what somebody deleted, into each device's trash", async () => {
    const { laptop, phone } = await pair({ "A.md": "a", "B.md": "b", "C.md": "c" });
    await laptop.deleteHere("A.md");
    await laptop.sync();
    await deleteNote(owner, "B.md");
    await phone.sync();
    await laptop.sync();

    assert.deepStrictEqual(await sitePaths(), ["C.md"]);
    assert.deepStrictEqual(phone.paths(), ["C.md"]);
    assert.deepStrictEqual(phone.trashed.toSorted(), ["A.md", "B.md"]);
    assert.deepStrictEqual(laptop.paths(), ["C.md"]);
  });

  it("asks before it deletes notes that went missing, and does what it is told", async () => {
    const { laptop, phone } = await pair({ "A.md": "a", "B.md": "b", "C.md": "c" });
    laptop.remove("A.md");
    laptop.remove("B.md");
    const back = await laptop.restart();

    const { missing } = await back.sync();
    assert.deepStrictEqual([...missing].toSorted(), ["A.md", "B.md"]);
    assert.deepStrictEqual(await sitePaths(), ["A.md", "B.md", "C.md"]);

    await back.deleteEverywhere(["A.md"]);
    await back.bringBack(["B.md"]);
    assert.deepStrictEqual(await back.sync(), NOTHING_LEFT);
    await phone.sync();
    assert.deepStrictEqual(await sitePaths(), ["B.md", "C.md"]);
    assert.deepStrictEqual(back.paths(), ["B.md", "C.md"]);
    assert.deepStrictEqual(phone.paths(), ["B.md", "C.md"]);
  });

  it("asks when many notes were deleted at once, but not when a folder moved", async () => {
    const names = Array.from({ length: 21 }, (_, index) => `Note ${String(index)}.md`);

    const { laptop } = await pair(
      Object.fromEntries(names.map((name) => [name, `text of ${name}`])),
    );

    for (const name of names) {
      laptop.write(`Moved/${name}`, `text of ${name}`);
      // oxlint-disable-next-line no-await-in-loop -- as Obsidian tells of them, one by one
      await laptop.deleteHere(name);
    }

    assert.deepStrictEqual(await laptop.sync(), NOTHING_LEFT);
    const moved = await sitePaths();
    assert.ok(moved.length === 21 && moved.every((path) => path.startsWith("Moved/")));

    for (const name of names) {
      // oxlint-disable-next-line no-await-in-loop -- as Obsidian tells of them, one by one
      await laptop.deleteHere(`Moved/${name}`);
    }

    const { missing } = await laptop.sync();
    assert.strictEqual(missing.length, 21);
    const kept = await sitePaths();
    assert.strictEqual(kept.length, 21);
  });

  it("asks once deletions keep coming, however few come at a time", async () => {
    const names = Array.from({ length: 30 }, (_, index) => `Note ${String(index)}.md`);

    const { laptop } = await pair(
      Object.fromEntries(names.map((name) => [name, `text of ${name}`])),
    );

    let missing: readonly string[] = [];

    for (const name of names) {
      // oxlint-disable-next-line no-await-in-loop -- as another sync passes them on
      await laptop.deleteHere(name);
      // oxlint-disable-next-line no-await-in-loop -- as another sync passes them on
      ({ missing } = await laptop.sync());
    }

    assert.strictEqual(missing.length, 10);
    assert.deepStrictEqual(await sitePaths(), [...missing].toSorted());
  });

  it("doesn't ask about a note that is being deleted as it looks", async () => {
    const { laptop } = await pair({ "A.md": "a", "B.md": "b" });
    laptop.write("B.md", "b, edited");
    laptop.remove("A.md");
    const told: Promise<void>[] = [];

    laptop.beforeNextSend(async () => {
      told.push(laptop.sawDeleted("A.md"));
      await Promise.resolve();
    });

    assert.deepStrictEqual(await laptop.sync(), NOTHING_LEFT);
    await Promise.all(told);
    assert.deepStrictEqual(await laptop.sync(), NOTHING_LEFT);
    assert.deepStrictEqual(await sitePaths(), ["B.md"]);
  });

  it("waits for the answer it asked for, also once fewer notes are gone", async () => {
    const names = Array.from({ length: 21 }, (_, index) => `Note ${String(index)}.md`);

    const { laptop } = await pair(
      Object.fromEntries(names.map((name) => [name, `text of ${name}`])),
    );

    for (const name of names) {
      // oxlint-disable-next-line no-await-in-loop -- as Obsidian tells of them, one by one
      await laptop.deleteHere(name);
    }

    await laptop.sync();
    laptop.write("Note 0.md", "text of Note 0.md");
    const { missing } = await laptop.sync();
    assert.strictEqual(missing.length, 20);
    const kept = await sitePaths();
    assert.strictEqual(kept.length, 21);
  });

  it("follows a folder another sync moves, whichever half it does first", async () => {
    const names = Array.from({ length: 21 }, (_, index) => `Note ${String(index)}.md`);

    const { laptop } = await pair(
      Object.fromEntries(names.map((name) => [name, `text of ${name}`])),
    );

    const move = async (from: string, to: string, first: "delete" | "write") => {
      for (const half of first === "write" ? ["write", "delete"] : ["delete", "write"]) {
        for (const name of names) {
          if (half === "write") {
            laptop.write(`${to}${name}`, `text of ${name}`);
          } else {
            // oxlint-disable-next-line no-await-in-loop -- as Obsidian tells of them, one by one
            await laptop.deleteHere(`${from}${name}`);
          }
        }

        // oxlint-disable-next-line no-await-in-loop -- the second half comes after a sync
        await laptop.sync();
      }
    };

    await move("", "Moved/", "write");
    assert.deepStrictEqual(await laptop.sync(), NOTHING_LEFT);
    assert.deepStrictEqual(await sitePaths(), laptop.paths());

    await move("Moved/", "Again/", "delete");
    assert.deepStrictEqual(await laptop.sync(), NOTHING_LEFT);
    const again = await sitePaths();
    assert.ok(again.length === 21 && again.every((path) => path.startsWith("Again/")));
  });

  it("deletes nothing while another sync has brought only some of the notes", async () => {
    const { laptop } = await pair({ "A.md": "a", "B.md": "b", "C.md": "c" });
    laptop.remove("A.md");
    laptop.remove("B.md");
    const half = await laptop.restart();
    const { missing } = await half.sync();
    assert.deepStrictEqual([...missing].toSorted(), ["A.md", "B.md"]);

    half.write("A.md", "a");
    half.write("B.md", "b, edited on a phone");
    assert.deepStrictEqual(await half.sync(), NOTHING_LEFT);
    assert.deepStrictEqual(await sitePaths(), ["A.md", "B.md", "C.md"]);
    assert.strictEqual(await siteText("B.md"), "b, edited on a phone");
  });

  it("lets an edit outlive a deletion made elsewhere", async () => {
    const { laptop, phone } = await pair({ "A.md": "a", "B.md": "b" });
    await laptop.deleteHere("A.md");
    phone.write("A.md", "a, edited");
    laptop.write("B.md", "b, edited");
    await phone.deleteHere("B.md");

    await laptop.sync();
    await phone.sync();
    await laptop.sync();

    for (const { text } of [laptop, phone]) {
      assert.strictEqual(text("A.md"), "a, edited");
      assert.strictEqual(text("B.md"), "b, edited");
    }
  });

  it("follows a name whose case changed, there and here", async () => {
    const { laptop, phone } = await pair({ "garden.md": "soil" });
    laptop.remove("garden.md");
    laptop.write("Garden.md", "soil");
    await laptop.sync();
    await phone.sync();
    assert.deepStrictEqual(phone.paths(), ["Garden.md"]);

    const old = memoryDevice();
    old.write("GARDEN.md", "soil");
    const tablet = await connect("Tablet", old);
    assert.deepStrictEqual(await tablet.sync(), NOTHING_LEFT);
    assert.deepStrictEqual(tablet.paths(), ["Garden.md"]);
    assert.deepStrictEqual(await sitePaths(), ["Garden.md"]);
  });

  it("is told apart by its key alone, until that is deleted", async () => {
    const { laptop } = await pair({ "A.md": "a" });
    const refused = { code: "UNAUTHORIZED", defined: true };
    await assert.rejects(siteFor("sync_wrong").about(), refused);
    await assert.rejects(siteFor(await createAccessKey(owner, "vault", "Agent")).about(), refused);
    assert.deepStrictEqual(await siteFor(laptop.key).about(), { device: "Laptop", files: 1 });

    const keys = await listAccessKeys(owner);
    await deleteAccessKey(owner, keys.find(({ name }) => name === "Laptop")?.id ?? "");
    await assert.rejects(laptop.sync(), refused);
  });

  it("works beside another sync, which carries the notes on to a device without this one", async () => {
    const { laptop } = await pair({ "0.md": "a\nb\nc\nd\n", "1.md": "a\nb\nc\nd\n" });
    const phone = memoryDevice();
    let seed = 11;

    const random = (below: number) => {
      seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648;

      return Math.floor((seed / 2_147_483_648) * below);
    };

    const carry = otherSync({ deleteHere: laptop.deleteHere, here: laptop, there: phone });

    const lost = new Set<string>();
    const typed: string[] = [];

    const type = (device: typeof phone, path: string, line: string) => {
      const lines = (device.text(path) ?? "").split("\n");
      lines.splice(random(lines.length + 1), 0, line);
      device.write(path, lines.join("\n"));
      typed.push(line);
    };

    const step = async (turn: number) => {
      const path = `${String(random(4))}.md`;
      const line = `line ${String(turn)}`;

      switch (random(8)) {
        case 0:
        case 1: {
          type(phone, path, line);
          break;
        }

        case 2: {
          type(laptop, path, line);
          break;
        }

        case 3: {
          const paths = await sitePaths();

          await (paths.includes(path)
            ? agentWrites(path, "", line)
            : createNote(owner, path, line));

          typed.push(line);
          break;
        }

        case 4: {
          for (const gone of (phone.text(path) ?? "").split("\n")) {
            lost.add(gone);
          }

          phone.remove(path);
          break;
        }

        case 5: {
          await carry();
          break;
        }

        default: {
          await laptop.sync();
        }
      }
    };

    for (let turn = 0; turn < 400; turn += 1) {
      // oxlint-disable-next-line no-await-in-loop -- the order is what is tested
      await step(turn);
    }

    for (let round = 0; round < 3; round += 1) {
      // oxlint-disable-next-line no-await-in-loop -- the order is what is tested
      await carry();
      // oxlint-disable-next-line no-await-in-loop -- the order is what is tested
      assert.deepStrictEqual(await laptop.sync(), NOTHING_LEFT);
    }

    const paths = await sitePaths();
    const texts = await Promise.all(paths.map(siteText));

    for (const device of [laptop, phone]) {
      assert.deepStrictEqual(device.paths(), paths);
      assert.deepStrictEqual(paths.map(device.text), texts);
    }

    const lines = new Set(texts.flatMap((text) => text.split("\n")));
    assert.deepStrictEqual(
      typed.filter((line) => !lines.has(line) && !lost.has(line)),
      [],
    );
  });

  it("ends level on every device whatever happened, with every line still somewhere", async () => {
    const { laptop, phone } = await pair({ "0.md": "a\nb\nc\nd\n", "1.md": "a\nb\nc\nd\n" });
    const devices = [laptop, phone];
    let seed = 7;

    const random = (below: number) => {
      seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648;

      return Math.floor((seed / 2_147_483_648) * below);
    };

    const typed: string[] = [];

    const step = async (turn: number) => {
      const path = `${String(random(4))}.md`;
      const line = `line ${String(turn)}`;
      const device = devices[random(2)] ?? laptop;

      switch (random(5)) {
        case 0:
        case 1: {
          const lines = (device.text(path) ?? "").split("\n");
          lines.splice(random(lines.length + 1), 0, line);
          device.write(path, lines.join("\n"));
          typed.push(line);
          break;
        }

        case 2: {
          const paths = await sitePaths();

          await (paths.includes(path)
            ? agentWrites(path, "", line)
            : createNote(owner, path, line));

          typed.push(line);
          break;
        }

        default: {
          await device.sync();
        }
      }
    };

    for (let turn = 0; turn < 300; turn += 1) {
      // oxlint-disable-next-line no-await-in-loop -- the order is what is tested
      await step(turn);
    }

    for (const device of [laptop, phone, laptop, phone]) {
      // oxlint-disable-next-line no-await-in-loop -- the order is what is tested
      assert.deepStrictEqual(await device.sync(), NOTHING_LEFT);
    }

    const paths = await sitePaths();
    const texts = await Promise.all(paths.map(siteText));

    for (const device of devices) {
      assert.deepStrictEqual(device.paths(), paths);
      assert.deepStrictEqual(paths.map(device.text), texts);
    }

    const lines = new Set(texts.flatMap((text) => text.split("\n")));
    assert.deepStrictEqual(
      typed.filter((line) => !lines.has(line)),
      [],
    );
  });
});
