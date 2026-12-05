import { deferred } from "@repo/contract/deferred";
import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { browser } from "wxt/browser";
import { fakeBrowser } from "wxt/testing/fake-browser";

import type { Outcome, OutcomeReason } from "../messages.ts";
import type { Saved } from "./cloud.ts";
import { keepConnection, readConnection } from "./connection.ts";
import { saveTab } from "./save-page.ts";
import {
  heldSaves,
  keepSave,
  queuedSaves,
  retrySave,
  SEND_ALARM,
  sendQueued,
} from "./save-queue.ts";
import type { QueuedSave, SendDeps } from "./save-queue.ts";
import type { SignIn } from "./sign-in.ts";
import {
  fakeCloud,
  KEPT,
  keptAs,
  OTHER_SESSION,
  refusal,
  savedAs,
  SESSION,
  SIGNED_IN,
  SIGNED_OUT,
} from "./test-support/fake-cloud.test-utils.ts";
import { assertQueued } from "./test-support/queued.test-utils.ts";

beforeEach(async () => {
  fakeBrowser.reset();
  await keepConnection(KEPT);
});

const alarmStands = async () => {
  const alarm = await browser.alarms.get(SEND_ALARM);

  return alarm !== undefined;
};

const NOW = Date.UTC(2026, 10, 5, 12);
const FIRST = "01900000-0000-7000-8000-0000000000a1";
const SECOND = "01900000-0000-7000-8000-0000000000a2";
const THIRD = "01900000-0000-7000-8000-0000000000a3";
const PAGE_URL = "https://example.test/file-over-app";
const OTHER_URL = "https://example.test/read-it-later";

const waiting = ({
  email = SESSION.email,
  opId = FIRST,
  refused = null,
  title = "File over app",
  url = PAGE_URL,
}: {
  email?: string;
  opId?: string;
  refused?: string | null;
  title?: string;
  url?: string;
} = {}) =>
  ({
    id: "01900000-0000-7000-8000-000000000001",
    opId,
    payload: { email, title, url },
    refused,
    savedAt: NOW - 1000 + [FIRST, SECOND, THIRD].indexOf(opId) * 100,
  }) satisfies QueuedSave;

const park = async (save: QueuedSave) => {
  await browser.storage.local.set({ [`save:${save.opId}`]: JSON.stringify(save) });
};

const depsWith = (cloud: ReturnType<typeof fakeCloud>, signIn: SignIn | null = SIGNED_IN) => {
  let asked = 0;

  return {
    asked: () => asked,
    cloud: () => cloud.cloud,
    signIn: async () => {
      asked += 1;

      return signIn;
    },
  } satisfies SendDeps & { readonly asked: () => number };
};

const saveTabAsLink = async (cloud: ReturnType<typeof fakeCloud>) =>
  await saveTab(
    {
      capture: async () => null,
      cloud: () => cloud.cloud,
      fetchCover: async () => null,
      newBlockId: () => "block",
      now: () => NOW,
      randomBytes: (length) => crypto.getRandomValues(new Uint8Array(length)),
      signIn: async () => SIGNED_IN,
    },
    { tab: { id: 7, title: "File over app", url: "https://example.test/file-over-app" } },
  );

interface Row {
  readonly met: string;
  readonly answer: () => Promise<Saved>;
  readonly outcome: Outcome;
  readonly kept: { readonly refused: string | null } | null;
  readonly accountKept: boolean;
  readonly passGoesOn: boolean;
}

const waitingFor = (waitsFor: "connection" | "sign-in" | "update") =>
  ({ kind: "queued", waitsFor }) as const;

const refusedFor = (reason: OutcomeReason) => ({ kind: "refused", reason }) as const;

const refusedByLibrary = (message: string) =>
  ({ kind: "refused", message, reason: "library" }) as const;

const WAITS = { refused: null };
const CHANGE_REFUSED = "Your library couldn't take this change.";

const ROWS: readonly Row[] = [
  {
    accountKept: true,
    answer: async () => savedAs("File over app"),
    kept: null,
    met: "landed",
    outcome: { created: true, kind: "saved", title: "File over app" },
    passGoesOn: true,
  },
  {
    accountKept: true,
    answer: refusal("UNAUTHORIZED"),
    kept: WAITS,
    met: "a session the cloud ended",
    outcome: waitingFor("sign-in"),
    passGoesOn: false,
  },
  {
    accountKept: true,
    answer: refusal("CLIENT_OUTDATED"),
    kept: WAITS,
    met: "a build the cloud calls too old",
    outcome: waitingFor("update"),
    passGoesOn: false,
  },
  {
    accountKept: true,
    answer: refusal("TOO_MANY_REQUESTS"),
    kept: WAITS,
    met: "the cloud's budget for a minute",
    outcome: waitingFor("connection"),
    passGoesOn: false,
  },
  {
    accountKept: true,
    answer: async () => {
      throw new TypeError("Failed to fetch");
    },
    kept: WAITS,
    met: "no connection",
    outcome: waitingFor("connection"),
    passGoesOn: false,
  },
  {
    accountKept: true,
    answer: async () => {
      throw new DOMException("The operation timed out.", "TimeoutError");
    },
    kept: WAITS,
    met: "the call's deadline",
    outcome: waitingFor("connection"),
    passGoesOn: false,
  },
  {
    accountKept: true,
    answer: refusal("INTERNAL_SERVER_ERROR", false),
    kept: WAITS,
    met: "a fault of the cloud's own",
    outcome: waitingFor("connection"),
    passGoesOn: false,
  },
  {
    accountKept: false,
    answer: refusal("GONE"),
    kept: null,
    met: "the account deleted",
    outcome: refusedFor("not-connected"),
    passGoesOn: false,
  },
  {
    accountKept: true,
    answer: refusal("QUOTA"),
    kept: { refused: "QUOTA" },
    met: "a full library",
    outcome: refusedByLibrary("QUOTA"),
    passGoesOn: true,
  },
  {
    accountKept: true,
    answer: refusal("BAD_REQUEST", false),
    kept: { refused: CHANGE_REFUSED },
    met: "input the cloud refused",
    outcome: refusedByLibrary(CHANGE_REFUSED),
    passGoesOn: true,
  },
];

describe("a save's try settles it one way, the first and every resend alike", () => {
  for (const row of ROWS) {
    it(row.met, async () => {
      const first = fakeCloud({ saveLink: row.answer });
      assert.deepStrictEqual(await saveTabAsLink(first), row.outcome);
      await (row.kept === null ? assertQueued() : assertQueued(row.kept));
      assert.deepStrictEqual(await readConnection(), row.accountKept ? KEPT : null);

      fakeBrowser.reset();
      await keepConnection(KEPT);
      await keepSave(waiting());
      await keepSave(waiting({ opId: SECOND, url: OTHER_URL }));
      const resent = fakeCloud({ saveLink: row.answer });
      await sendQueued(depsWith(resent));
      assert.strictEqual(resent.links.length, row.passGoesOn ? 2 : 1);
      assert.deepStrictEqual(
        await queuedSaves(),
        row.kept === null
          ? []
          : [waiting(row.kept), waiting({ ...row.kept, opId: SECOND, url: OTHER_URL })],
      );
      assert.deepStrictEqual(await readConnection(), row.accountKept ? KEPT : null);
      assert.strictEqual(
        await alarmStands(),
        row.outcome.kind === "queued" && row.outcome.waitsFor === "connection",
      );
    });
  }
});

describe("a save that waits", () => {
  it("is sent as its link and goes, and the alarm with the last of them", async () => {
    await keepSave(waiting());
    await browser.alarms.create(SEND_ALARM, { periodInMinutes: 0.5 });
    const cloud = fakeCloud({});
    await sendQueued(depsWith(cloud));
    assert.strictEqual(cloud.links.length, 1);
    assert.partialDeepStrictEqual(cloud.links, [
      {
        id: waiting().id,
        opId: waiting().opId,
        savedAt: waiting().savedAt,
        title: "File over app",
        url: "https://example.test/file-over-app",
      },
    ]);
    assert.deepStrictEqual(await queuedSaves(), []);
    assert.strictEqual(await alarmStands(), false);
  });

  it("is sent filed as the card said when it was kept", async () => {
    const filing = { note: "For Tuesday.", parentId: "folder-1", tags: ["reading"] };
    const save = waiting();
    await keepSave({ ...save, payload: { ...save.payload, filing } });
    const cloud = fakeCloud({});
    await sendQueued(depsWith(cloud));
    assert.partialDeepStrictEqual(cloud.links, [
      { note: "For Tuesday.", parent: { id: "folder-1" }, tags: ["reading"], url: PAGE_URL },
    ]);
  });

  it("moves and tags a page the library already held as the card said, once its kept save is sent", async () => {
    const filing = { note: "", parentId: "folder-1", tags: ["reading"] };
    const save = waiting();
    await keepSave({ ...save, payload: { ...save.payload, filing } });
    const cloud = fakeCloud({ saveLink: async () => savedAs("File over app", false) });
    await sendQueued(depsWith(cloud));
    assert.deepStrictEqual(cloud.organized, [
      { addTags: ["reading"], ids: [savedAs("").item.id], parent: { id: "folder-1" } },
    ]);
    assert.deepStrictEqual(await queuedSaves(), []);
  });

  it("is sent with the empty title of a tab that gave none, a link with no name yet", async () => {
    await keepSave(waiting({ title: "" }));
    const cloud = fakeCloud({});
    await sendQueued(depsWith(cloud));
    assert.strictEqual(cloud.links.length, 1);
    assert.partialDeepStrictEqual(cloud.links, [
      { title: "", url: "https://example.test/file-over-app" },
    ]);
  });

  it("is sent only under its own account's session", async () => {
    await keepSave(waiting({ email: OTHER_SESSION.email }));
    await keepSave(waiting({ opId: THIRD }));
    await browser.alarms.create(SEND_ALARM, { periodInMinutes: 0.5 });
    const cloud = fakeCloud({});
    await sendQueued(depsWith(cloud));
    assert.deepStrictEqual(
      cloud.links.map((link) => link.opId),
      [THIRD],
    );
    assert.deepStrictEqual(await queuedSaves(), [waiting({ email: OTHER_SESSION.email })]);
    assert.strictEqual(await alarmStands(), false);
    const other = fakeCloud({});
    await sendQueued(depsWith(other, { kind: "signed-in", session: OTHER_SESSION }));
    assert.deepStrictEqual(
      other.links.map((link) => link.opId),
      [waiting().opId],
    );
    assert.deepStrictEqual(await queuedSaves(), []);
  });

  it("is kept, unsent, while the browser is signed out or the cloud did not say who it is, which alone the alarm asks again", async () => {
    await keepSave(waiting());
    const none: SignIn = { kind: "none" };

    for (const [signIn, asksAgain] of [
      [null, true],
      [SIGNED_OUT, false],
      [none, false],
    ] as const) {
      const cloud = fakeCloud({});
      await sendQueued(depsWith(cloud, signIn));
      assert.deepStrictEqual(cloud.links, []);
      assert.strictEqual(await alarmStands(), asksAgain, signIn?.kind);
    }

    assert.deepStrictEqual(await queuedSaves(), [waiting()]);
  });

  it("asks nobody who is signed in while nothing waits", async () => {
    const deps = depsWith(fakeCloud({}));
    await sendQueued(deps);
    assert.strictEqual(deps.asked(), 0);
  });

  it("lets go only what waited for the account the cloud deleted", async () => {
    await keepSave(waiting());
    await keepSave(waiting({ email: OTHER_SESSION.email, opId: THIRD }));
    await sendQueued(depsWith(fakeCloud({ saveLink: refusal("GONE") })));
    assert.strictEqual(await readConnection(), null);
    assert.deepStrictEqual(await queuedSaves(), [
      waiting({ email: OTHER_SESSION.email, opId: THIRD }),
    ]);
  });

  it("keeps the account a sign-in as another replaced while the call was on its way", async () => {
    await keepSave(waiting());
    const replaced = keptAs(OTHER_SESSION.email, OTHER_SESSION.bearer);

    const cloud = fakeCloud({
      saveLink: async () => {
        await keepConnection(replaced);

        return await refusal("GONE")();
      },
    });

    await sendQueued(depsWith(cloud));
    assert.deepStrictEqual(await readConnection(), replaced);
    assert.deepStrictEqual(await queuedSaves(), []);
    assert.strictEqual(await alarmStands(), false);
  });

  it("waits once for its page however often the page is saved offline, and is sent once", async () => {
    const offline = fakeCloud({
      saveLink: async () => {
        throw new TypeError("Failed to fetch");
      },
    });

    for (let opened = 0; opened < 3; opened += 1) {
      assert.deepStrictEqual(await saveTabAsLink(offline), waitingFor("connection"));
    }

    await keepSave(waiting({ opId: THIRD, title: "Read it later", url: OTHER_URL }));
    await keepSave(waiting({ email: OTHER_SESSION.email, opId: SECOND }));
    assert.deepStrictEqual(await heldSaves(SESSION.email), { refused: [], waiting: 2 });
    const cloud = fakeCloud({});
    await sendQueued(depsWith(cloud));
    assert.deepStrictEqual(cloud.links.map(({ url }) => url).toSorted(), [PAGE_URL, OTHER_URL]);
    assert.deepStrictEqual(await queuedSaves(), [
      waiting({ email: OTHER_SESSION.email, opId: SECOND }),
    ]);
  });

  it("is kept in `storage.local` under one key, as the text the queue reads", async () => {
    await keepSave(waiting());
    const stored = await browser.storage.local.get(`save:${FIRST}`);
    assert.deepStrictEqual(JSON.parse(String(stored[`save:${FIRST}`])), waiting());
  });
});

describe("a save the library refused", () => {
  const FULL = "Your library is full.";
  const full = async () => await refusal("QUOTA", true, FULL)();

  it("waits with the library's words for its own account's popup, and no pass sends it again", async () => {
    await keepSave(waiting());
    await keepSave(waiting({ email: OTHER_SESSION.email, opId: SECOND }));
    await sendQueued(depsWith(fakeCloud({ saveLink: full })));
    await sendQueued(
      depsWith(fakeCloud({ saveLink: full }), { kind: "signed-in", session: OTHER_SESSION }),
    );

    assert.deepStrictEqual(await heldSaves(SESSION.email), {
      refused: [{ message: FULL, name: "File over app", opId: FIRST }],
      waiting: 0,
    });
    const later = fakeCloud({});
    await sendQueued(depsWith(later));
    assert.deepStrictEqual(later.links, []);
    assert.strictEqual(await alarmStands(), false);
  });

  it("is named by its address where no title was read", async () => {
    const untitled = waiting();
    await keepSave({ ...untitled, payload: { ...untitled.payload, title: "" } });
    await sendQueued(depsWith(fakeCloud({ saveLink: full })));
    const held = await heldSaves(SESSION.email);
    assert.strictEqual(held.refused.length, 1);
    assert.partialDeepStrictEqual(held, { refused: [{ name: PAGE_URL }] });
  });

  it("is listed once for its address, joined by the next refusal of that address in its words, and no other account's or address's", async () => {
    await park(waiting({ refused: FULL }));
    await keepSave(waiting({ opId: SECOND, title: "" }));
    await park(waiting({ email: OTHER_SESSION.email, opId: THIRD, refused: FULL }));
    const later = "The library refused it again.";
    await sendQueued(depsWith(fakeCloud({ saveLink: refusal("QUOTA", true, later) })));
    assert.deepStrictEqual(await queuedSaves(), [
      waiting({ refused: later }),
      waiting({ email: OTHER_SESSION.email, opId: THIRD, refused: FULL }),
    ]);
    assert.deepStrictEqual(await heldSaves(OTHER_SESSION.email), {
      refused: [{ message: FULL, name: "File over app", opId: THIRD }],
      waiting: 0,
    });
  });

  it("is listed once however often its page is saved while the library refuses it", async () => {
    await park(waiting({ opId: SECOND, refused: FULL, title: "Read it later", url: OTHER_URL }));
    await park(waiting({ email: OTHER_SESSION.email, opId: THIRD, refused: FULL }));
    const cloud = fakeCloud({ saveLink: full });

    for (let opened = 0; opened < 3; opened += 1) {
      assert.deepStrictEqual(await saveTabAsLink(cloud), refusedByLibrary(FULL));
    }

    assert.strictEqual(cloud.links.length, 3);
    const { refused } = await heldSaves(SESSION.email);
    assert.deepStrictEqual(
      refused.map(({ name }) => name),
      ["Read it later", "File over app"],
    );
    await assertQueued(
      { payload: { url: OTHER_URL }, refused: FULL },
      { payload: { email: OTHER_SESSION.email }, refused: FULL },
      { payload: { email: SESSION.email, url: PAGE_URL }, refused: FULL },
    );
  });

  it("counts as waiting once tried again where the cloud does not answer, apart from its account's other saves", async () => {
    await park(waiting({ refused: FULL }));
    await keepSave(waiting({ email: OTHER_SESSION.email, opId: SECOND }));
    await retrySave(FIRST);
    await sendQueued(
      depsWith(
        fakeCloud({
          saveLink: async () => {
            throw new TypeError("Failed to fetch");
          },
        }),
      ),
    );
    assert.deepStrictEqual(await heldSaves(SESSION.email), { refused: [], waiting: 1 });
    assert.deepStrictEqual(await heldSaves(OTHER_SESSION.email), {
      refused: [],
      waiting: 1,
    });
  });
});

describe("the queue's passes", () => {
  it("run one at a time, so four asks at once send each save once, and one more pass sends a save kept meanwhile", async () => {
    await keepSave(waiting());
    const held = deferred();

    const cloud = fakeCloud({
      saveLink: async () => {
        await held.promise;

        return savedAs("File over app");
      },
    });

    const deps = depsWith(cloud);
    const firstAsk = sendQueued(deps);
    await cloud.linked(1);
    await keepSave(waiting({ opId: SECOND }));
    const laterAsks = [sendQueued(deps), sendQueued(deps), sendQueued(deps)];
    held.resolve();
    await Promise.all([firstAsk, ...laterAsks]);
    assert.deepStrictEqual(
      cloud.links.map((link) => link.opId),
      [FIRST, SECOND],
    );
    assert.strictEqual(deps.asked(), 2);
    assert.deepStrictEqual(await queuedSaves(), []);
  });

  it("leave a save to its first try while that try runs, however long, and send it once the try went unanswered", async () => {
    const held = deferred();

    const firstTry = fakeCloud({
      saveLink: async () => {
        await held.promise;
        throw new TypeError("Failed to fetch");
      },
    });

    const saving = saveTabAsLink(firstTry);
    await firstTry.linked(1);
    const resent = fakeCloud({});
    await sendQueued(depsWith(resent));
    assert.strictEqual(resent.links.length, 0);
    await assertQueued({});
    assert.partialDeepStrictEqual(await browser.alarms.get(SEND_ALARM), { periodInMinutes: 0.5 });
    held.resolve();
    assert.deepStrictEqual(await saving, waitingFor("connection"));
    await sendQueued(depsWith(resent));
    assert.deepStrictEqual(
      resent.links.map((link) => link.opId),
      firstTry.links.map((link) => link.opId),
    );
    assert.deepStrictEqual(await queuedSaves(), []);
    assert.strictEqual(await alarmStands(), false);
  });

  it("keep the alarm for a first try the cloud left unanswered while a pass ran, which that pass never read", async () => {
    await keepSave(waiting());
    const held = deferred();

    const answering = fakeCloud({
      saveLink: async () => {
        await held.promise;

        return savedAs("File over app");
      },
    });

    const passing = sendQueued(depsWith(answering));
    await answering.linked(1);

    const unanswering = fakeCloud({
      saveLink: async () => {
        throw new TypeError("Failed to fetch");
      },
    });

    assert.deepStrictEqual(await saveTabAsLink(unanswering), waitingFor("connection"));
    held.resolve();
    await passing;
    await assertQueued({});
    assert.strictEqual(await alarmStands(), true);
  });

  for (const [_met, answer, outcome] of [
    ["left unanswered", new TypeError("Failed to fetch"), waitingFor("connection")],
    ["refused", refusal("QUOTA"), refusedByLibrary("QUOTA")],
  ] as const) {
    it(`never bring back a save its account's deletion let go while its first try ran, a try ${_met}`, async () => {
      await keepSave(waiting({ url: OTHER_URL }));
      const held = deferred();

      const firstTry = fakeCloud({
        saveLink: async () => {
          await held.promise;

          if (answer instanceof Error) {
            throw answer;
          }

          return await answer();
        },
      });

      const saving = saveTabAsLink(firstTry);
      await firstTry.linked(1);
      await sendQueued(depsWith(fakeCloud({ saveLink: refusal("GONE") })));
      held.resolve();
      assert.deepStrictEqual(await saving, outcome);
      assert.deepStrictEqual(await queuedSaves(), []);
    });
  }

  it("send a save whose worker stopped mid-try, which holds nothing of the try", async () => {
    await keepSave(waiting());
    const cloud = fakeCloud({});
    await sendQueued(depsWith(cloud));
    assert.deepStrictEqual(
      cloud.links.map((link) => link.opId),
      [waiting().opId],
    );
  });
});
