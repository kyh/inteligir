import { createHash } from "node:crypto";

import { dehydrate, focusManager, onlineManager, QueryObserver } from "@tanstack/react-query";
import type { QueryKey } from "@tanstack/react-query";
import { createFakeWorkspace } from "@repo/contract/test-support/fake-workspace.test-utils";
import type {
  FakeWorkspace,
  FakeDevice,
} from "@repo/contract/test-support/fake-workspace.test-utils";
import { paragraph } from "@repo/contract/test-support/workspace-files.test-utils";
import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { waitFor } from "@repo/contract/test-support/timers.test-utils";
import { deferred } from "@repo/contract/deferred";
import { fakePhoneAuth, KEPT_SESSION } from "../test-support/fake-phone-auth.test-utils.ts";
import type { FakePhoneAuth } from "../test-support/fake-phone-auth.test-utils.ts";
import { memoryFolder } from "../test-support/memory-folder.test-utils.ts";
import type { MemoryFolder } from "../test-support/memory-folder.test-utils.ts";
import { memoryKv } from "@repo/client/test-support/memory-kv.test-utils";
import type { MemoryKv } from "@repo/client/test-support/memory-kv.test-utils";
import {
  ACCOUNT_DELETED,
  composeRuntime,
  COPY_NOT_CLEARED,
  SIGNED_OUT_ELSEWHERE,
} from "./compose-runtime.ts";
import type { AppRuntime, PhoneWorkspace } from "./compose-runtime.ts";
import { nextTask } from "../test-support/async.test-utils.ts";

const SIGN_IN = { code: "123456", email: "ada@example.com" };

const PAGE = "https://example.com/later";
const NOTE = "0190a000-0000-7000-8000-0000000000a1";

const refusingOnce = (folder: MemoryFolder) => {
  let armed = false;

  const port: MemoryFolder = {
    ...folder,
    clear: async () => {
      if (armed) {
        armed = false;
        throw new Error("database or disk is full");
      }

      await folder.clear();
    },
  };

  return {
    port,
    refuseNext: () => {
      armed = true;
    },
  };
};

const idSource = () => {
  let next = 0;

  return () => {
    next += 1;

    return `0190a000-0000-7000-8000-${next.toString(16).padStart(12, "0")}`;
  };
};

interface PhoneOptions {
  readonly keys: FakePhoneAuth;
  readonly storage?: MemoryKv;
  readonly folder?: MemoryFolder;
  readonly forgetNotes?: () => Promise<void>;
  readonly fetch?: (request: Request) => Promise<Response>;
}

const runtimeOver = (fake: FakeWorkspace, options: PhoneOptions) => {
  const network = fake.device("phone");
  const storage = options.storage ?? memoryKv();

  const runtime = composeRuntime({
    auth: options.keys.auth,
    build: { platform: "mobile", version: "1.0.0" },
    cloudUrl: "https://workspace.test",
    fetch: options.fetch ?? (async (request) => await network.transport.fetch(request)),
    folder: options.folder ?? memoryFolder(),
    forgetNotes:
      options.forgetNotes ??
      (async () => {
        await Promise.resolve();
      }),
    measurePicture: async () => await Promise.resolve(null),
    newBlockId: idSource(),
    newId: idSource(),
    sha256Hex: async (bytes) =>
      await Promise.resolve(createHash("sha256").update(bytes).digest("hex")),
    storage,
  });

  return { network, runtime, storage };
};

const signedIn = (runtime: AppRuntime) => {
  const session = runtime.session.get();

  if (session.kind !== "signed-in") {
    throw new Error(`the phone is ${session.kind}`);
  }

  return session.workspace;
};

const sharesKept = (storage: MemoryKv) =>
  [...storage.held.keys()].filter((key) => key.startsWith("share:"));

const noteOnTheMac = async (fake: FakeWorkspace) => {
  await fake.device("mac").client.workspace.files.create({
    blocks: [{ block: paragraph("p1", "first"), section: "note" }],
    parentId: null,
    id: NOTE,
    opId: "0190a000-0000-7000-8000-0000000000b1",
    savedAt: 1_700_000_000_000,
    title: "Plans",
  });
};

const shareWaiting = async (workspace: PhoneWorkspace, network: FakeDevice) => {
  network.setOffline(true);
  const kept = await workspace.shares.keep({ kind: "link", note: null, title: null, url: PAGE });

  if (kept === null) {
    throw new Error("the outbox refused a share while signed in");
  }

  assert.strictEqual(await workspace.shares.deliver(kept.opId), null);
};

describe("the phone's runtime", () => {
  it("is signed out with nothing kept, and says nothing about it", async () => {
    const { runtime } = runtimeOver(createFakeWorkspace(), { keys: fakePhoneAuth() });
    await runtime.start();
    assert.deepStrictEqual(runtime.session.get(), { kind: "signed-out", notice: null });
  });

  it("is signed out with a notice when the saved sign-in cannot be read", async () => {
    const keys = fakePhoneAuth();

    const unreadable = {
      ...keys,
      auth: {
        ...keys.auth,
        cookie: async () => await Promise.reject(new Error("Keychain locked")),
      },
    };

    const { runtime } = runtimeOver(createFakeWorkspace(), { keys: unreadable });
    await runtime.start();
    assert.deepStrictEqual(runtime.session.get(), {
      kind: "signed-out",
      notice: "The saved sign-in could not be read: Keychain locked",
    });
  });

  it("keeps a sign-in's session, then reads the account's workspace", async () => {
    const fake = createFakeWorkspace();
    await noteOnTheMac(fake);
    const keys = fakePhoneAuth();
    const { runtime } = runtimeOver(fake, { keys });
    await runtime.start();
    await runtime.login.login(SIGN_IN);

    assert.deepStrictEqual(runtime.login.get(), {
      status: { kind: "idle" },
      step: { kind: "details" },
    });
    assert.strictEqual(keys.held(), KEPT_SESSION);
    const { queries } = signedIn(runtime);
    assert.deepStrictEqual(
      await runtime.queryClient.query(queries.workspace.listing.titles.queryOptions()),
      { folders: [], targets: [{ id: NOTE, parentId: null, title: "Plans" }] },
    );
  });

  it("fails a sign-in whose session the Keychain would not keep, and signs out again", async () => {
    const keys = fakePhoneAuth();
    keys.keepNothing();
    const { runtime } = runtimeOver(createFakeWorkspace(), { keys });
    await runtime.start();
    await runtime.login.login(SIGN_IN);

    assert.deepStrictEqual(runtime.login.get().status, {
      kind: "failed",
      message: "This iPhone couldn't keep your sign-in.",
    });
    assert.strictEqual(runtime.session.get().kind, "signed-out");
    assert.deepStrictEqual(keys.calls, ["signIn", "signOut"]);
  });

  it("starts the cache, the files and the shares over at a sign-in, since they may be another account's", async () => {
    const fake = createFakeWorkspace();
    const keys = fakePhoneAuth(KEPT_SESSION);
    const folder = memoryFolder();
    const first = runtimeOver(fake, { folder, keys });
    await first.runtime.start();
    await shareWaiting(signedIn(first.runtime), first.network);
    await folder.write("cached", new Uint8Array([1, 2, 3]));
    first.runtime.queryClient.setQueryData(["kept"], "the last account's");
    await keys.auth.signOut();

    const second = runtimeOver(fake, { folder, keys, storage: first.storage });
    await second.runtime.start();
    await second.runtime.login.login(SIGN_IN);
    assert.deepStrictEqual(signedIn(second.runtime).shares.waiting.get(), []);
    assert.deepStrictEqual(sharesKept(second.storage), []);
    assert.deepStrictEqual(folder.held(), []);
    assert.strictEqual(second.runtime.queryClient.getQueryData(["kept"]), undefined);
  });

  it("keeps a share waiting across a relaunch, and lands it once the cloud can be reached", async () => {
    const fake = createFakeWorkspace();
    const keys = fakePhoneAuth(KEPT_SESSION);
    const first = runtimeOver(fake, { keys });
    await first.runtime.start();
    await shareWaiting(signedIn(first.runtime), first.network);

    const again = runtimeOver(fake, { keys, storage: first.storage });
    again.network.setOffline(true);
    again.runtime.setReach({ online: false });
    await again.runtime.start();
    const workspace = signedIn(again.runtime);
    assert.strictEqual(workspace.shares.waiting.get().length, 1);

    again.network.setOffline(false);
    again.runtime.setReach({ online: true });
    await waitFor(() => {
      assert.deepStrictEqual(workspace.shares.waiting.get(), []);
    });
    assert.deepStrictEqual(
      [...fake.files().values()].map((file) => file.fields.url),
      [PAGE],
    );
  });

  it("leaves the account when the cloud no longer takes its session, and says why", async () => {
    const fake = createFakeWorkspace();
    const keys = fakePhoneAuth(KEPT_SESSION);
    const { network, runtime, storage } = runtimeOver(fake, { keys });
    await runtime.start();
    await shareWaiting(signedIn(runtime), network);
    network.setOffline(false);

    fake.signOut();
    await signedIn(runtime).shares.flush();
    await waitFor(() => {
      assert.deepStrictEqual(runtime.session.get(), {
        kind: "signed-out",
        notice: SIGNED_OUT_ELSEWHERE,
      });
    });
    assert.strictEqual(keys.held(), null);
    assert.deepStrictEqual(sharesKept(storage), []);
  });

  it("deletes the account and leaves it with nothing kept, and says so", async () => {
    const keys = fakePhoneAuth(KEPT_SESSION);
    const { network, runtime, storage } = runtimeOver(createFakeWorkspace(), { keys });
    await runtime.start();
    const workspace = signedIn(runtime);
    await shareWaiting(workspace, network);
    network.setOffline(false);

    await workspace.deleteAccount("123456");
    await waitFor(() => {
      assert.deepStrictEqual(runtime.session.get(), {
        kind: "signed-out",
        notice: ACCOUNT_DELETED,
      });
    });
    assert.strictEqual(keys.held(), null);
    assert.deepStrictEqual(sharesKept(storage), []);
  });

  it("leaves the account a launch finds its session ended in, and says why", async () => {
    const keys = fakePhoneAuth(KEPT_SESSION);
    keys.checks("ended");
    const { runtime, storage } = runtimeOver(createFakeWorkspace(), { keys });
    await storage.setItem("workspace-cache", "the last launch's");
    await runtime.start();

    await waitFor(() => {
      assert.deepStrictEqual(runtime.session.get(), {
        kind: "signed-out",
        notice: SIGNED_OUT_ELSEWHERE,
      });
    });
    assert.strictEqual(keys.held(), null);
    assert.deepStrictEqual([...storage.held.keys()], []);
  });

  it("stays signed in when its session cannot be read, and asks again on each return to the front", async () => {
    const keys = fakePhoneAuth(KEPT_SESSION);
    keys.checks("unknown");
    const { runtime } = runtimeOver(createFakeWorkspace(), { keys });
    await runtime.start();
    await waitFor(() => {
      assert.deepStrictEqual(keys.calls, ["check"]);
    });
    assert.strictEqual(runtime.session.get().kind, "signed-in");

    keys.checks("ended");
    runtime.setReach({ front: false });
    runtime.setReach({ front: true });
    await waitFor(() => {
      assert.deepStrictEqual(runtime.session.get(), {
        kind: "signed-out",
        notice: SIGNED_OUT_ELSEWHERE,
      });
    });
    assert.deepStrictEqual(keys.calls, ["check", "check", "signOut"]);
  });

  it("asks before a sign-out discards saves waiting, and signs out when told", async () => {
    const fake = createFakeWorkspace();
    const keys = fakePhoneAuth(KEPT_SESSION);
    const { network, runtime, storage } = runtimeOver(fake, { keys });
    await runtime.start();
    await shareWaiting(signedIn(runtime), network);

    assert.deepStrictEqual(await runtime.logout(), {
      kind: "waiting",
      work: { changes: 0, notes: [], saves: 1 },
    });
    assert.strictEqual(runtime.session.get().kind, "signed-in");

    network.setOffline(false);
    assert.deepStrictEqual(await runtime.logout({ discardWaiting: true }), {
      kind: "signed-out",
    });
    assert.deepStrictEqual(runtime.session.get(), { kind: "signed-out", notice: null });
    assert.strictEqual(keys.held(), null);
    assert.deepStrictEqual(sharesKept(storage), []);
    assert.ok(keys.calls.includes("signOut"));
  });

  it("asks before a sign-out discards typing and changes that haven't saved, after a relaunch too", async () => {
    const fake = createFakeWorkspace();
    await noteOnTheMac(fake);
    const keys = fakePhoneAuth(KEPT_SESSION);
    const first = runtimeOver(fake, { keys });
    await first.runtime.start();
    await signedIn(first.runtime).unsynced.mark(NOTE, true);

    const { runtime, storage } = runtimeOver(fake, { keys, storage: first.storage });
    await runtime.start();
    const { queries } = signedIn(runtime);
    await runtime.queryClient.query(
      queries.workspace.files.get.queryOptions({ input: { id: NOTE } }),
    );
    onlineManager.setOnline(false);
    void runtime.queryClient
      .getMutationCache()
      .build(runtime.queryClient, {
        mutationFn: async () => await Promise.resolve(null),
        networkMode: "online",
      })
      .execute(undefined);
    await nextTask();

    assert.deepStrictEqual(await runtime.logout(), {
      kind: "waiting",
      work: { changes: 1, notes: ["Plans"], saves: 0 },
    });
    assert.deepStrictEqual(await runtime.logout({ discardWaiting: true }), {
      kind: "signed-out",
    });
    assert.deepStrictEqual(
      [...storage.held.keys()].filter((key) => key.startsWith("unsynced-note:")),
      [],
    );
  });

  it("signs out without asking once a note's typing has saved", async () => {
    const { runtime } = runtimeOver(createFakeWorkspace(), { keys: fakePhoneAuth(KEPT_SESSION) });
    await runtime.start();
    const { unsynced } = signedIn(runtime);
    await Promise.all([unsynced.mark(NOTE, true), unsynced.mark(NOTE, false)]);

    assert.deepStrictEqual(await runtime.logout(), { kind: "signed-out" });
  });

  it("clears the notes the editor kept on a sign-out, and on a sign-in, but not on a launch", async () => {
    const keys = fakePhoneAuth(KEPT_SESSION);
    let cleared = 0;

    const { runtime } = runtimeOver(createFakeWorkspace(), {
      forgetNotes: async () => {
        cleared += 1;
        await Promise.resolve();
      },
      keys,
    });

    await runtime.start();
    assert.strictEqual(cleared, 0);
    assert.deepStrictEqual(await runtime.logout(), { kind: "signed-out" });
    assert.strictEqual(cleared, 1);
    await runtime.login.login(SIGN_IN);
    assert.strictEqual(runtime.session.get().kind, "signed-in");
    assert.strictEqual(cleared, 2);
  });

  it("stays signed in when the notes the editor kept can't be cleared", async () => {
    const keys = fakePhoneAuth(KEPT_SESSION);

    const { runtime } = runtimeOver(createFakeWorkspace(), {
      forgetNotes: async () => {
        await Promise.reject(new Error("the web view's store is busy"));
      },
      keys,
    });

    await runtime.start();
    assert.deepStrictEqual(await runtime.logout(), {
      kind: "failed",
      message: "the web view's store is busy",
    });
    assert.strictEqual(runtime.session.get().kind, "signed-in");
    assert.strictEqual(keys.held(), KEPT_SESSION);
  });

  it("signs out at once though the cloud never answers", async () => {
    const { runtime } = runtimeOver(createFakeWorkspace(), {
      fetch: async () => await deferred<Response>().promise,
      keys: fakePhoneAuth(KEPT_SESSION),
    });

    await runtime.start();

    assert.deepStrictEqual(await runtime.logout(), { kind: "signed-out" });
    assert.strictEqual(runtime.session.get().kind, "signed-out");
  });

  it("stays signed in, working and the account's, when the phone cannot take its copy away", async () => {
    const fake = createFakeWorkspace();
    await noteOnTheMac(fake);
    const keys = fakePhoneAuth(KEPT_SESSION);
    const folder = refusingOnce(memoryFolder());
    const { runtime } = runtimeOver(fake, { folder: folder.port, keys });
    await runtime.start();
    const before = signedIn(runtime);

    folder.refuseNext();
    assert.deepStrictEqual(await runtime.logout(), {
      kind: "failed",
      message: "database or disk is full",
    });
    assert.ok(!keys.calls.includes("signOut"));
    assert.strictEqual(keys.held(), KEPT_SESSION);
    const after = signedIn(runtime);
    assert.notStrictEqual(after, before);
    assert.deepStrictEqual(
      await runtime.queryClient.query(after.queries.workspace.listing.titles.queryOptions()),
      { folders: [], targets: [{ id: NOTE, parentId: null, title: "Plans" }] },
    );

    fake.signOut();
    await assert.rejects(after.client.workspace.changes({}), /sign/u);
    await waitFor(() => {
      assert.deepStrictEqual(runtime.session.get(), {
        kind: "signed-out",
        notice: SIGNED_OUT_ELSEWHERE,
      });
    });
    assert.strictEqual(keys.held(), null);
  });

  it("gives a second sign-out asked while the first clears the first's outcome", async () => {
    const keys = fakePhoneAuth(KEPT_SESSION);
    const folder = refusingOnce(memoryFolder());
    const { runtime } = runtimeOver(createFakeWorkspace(), { folder: folder.port, keys });
    await runtime.start();

    folder.refuseNext();
    const failed = { kind: "failed", message: "database or disk is full" };
    assert.deepStrictEqual(await Promise.all([runtime.logout(), runtime.logout()]), [
      failed,
      failed,
    ]);
    assert.strictEqual(runtime.session.get().kind, "signed-in");
    assert.ok(!keys.calls.includes("signOut"));
  });

  it("asks the session once the app is both in front and online again, however many times it is told", async () => {
    const keys = fakePhoneAuth(KEPT_SESSION);
    keys.checks("unknown");
    const { runtime } = runtimeOver(createFakeWorkspace(), { keys });
    await runtime.start();
    runtime.setReach({ front: true });
    assert.deepStrictEqual(keys.calls, ["check"]);
    runtime.setReach({ front: false });
    runtime.setReach({ online: false });
    runtime.setReach({ front: true });
    assert.strictEqual(runtime.reach.get(), false);
    assert.deepStrictEqual(keys.calls, ["check"]);
    runtime.setReach({ online: true });
    runtime.setReach({ online: true });
    assert.deepStrictEqual(keys.calls, ["check", "check"]);
  });

  it("does nothing on a return to the front while signed out", async () => {
    const keys = fakePhoneAuth();
    const fake = createFakeWorkspace();
    const { runtime } = runtimeOver(fake, { keys });
    await runtime.start();
    runtime.setReach({ front: false });
    runtime.setReach({ front: true });
    await nextTask();
    assert.deepStrictEqual(keys.calls, []);
    assert.deepStrictEqual(fake.calls, []);
  });

  it("drops a sign-in the cloud ended though its copy would not go, and clears the copy at the next launch before anything opens", async () => {
    const fake = createFakeWorkspace();
    const keys = fakePhoneAuth(KEPT_SESSION);
    const storage = memoryKv();
    const memory = memoryFolder();
    const folder = refusingOnce(memory);
    const first = runtimeOver(fake, { folder: folder.port, keys, storage });
    await first.runtime.start();
    await memory.write("cached", new Uint8Array([1, 2, 3]));

    fake.signOut();
    folder.refuseNext();
    await assert.rejects(signedIn(first.runtime).client.workspace.changes({}), /sign/u);
    await waitFor(() => {
      assert.deepStrictEqual(first.runtime.session.get(), {
        kind: "signed-out",
        notice: `${SIGNED_OUT_ELSEWHERE} ${COPY_NOT_CLEARED}: database or disk is full`,
      });
    });
    assert.strictEqual(keys.held(), null);
    assert.deepStrictEqual(memory.held(), ["cached"]);

    const again = runtimeOver(fake, { folder: memory, keys, storage });
    await again.runtime.start();
    assert.deepStrictEqual(again.runtime.session.get(), { kind: "signed-out", notice: null });
    assert.deepStrictEqual(memory.held(), []);
  });

  it("stays signed out at a launch whose owed copy will not clear either", async () => {
    const fake = createFakeWorkspace();
    const keys = fakePhoneAuth(KEPT_SESSION);
    const storage = memoryKv();
    const memory = memoryFolder();
    const folder = refusingOnce(memory);
    const first = runtimeOver(fake, { folder: folder.port, keys, storage });
    await first.runtime.start();

    fake.signOut();
    folder.refuseNext();
    await assert.rejects(signedIn(first.runtime).client.workspace.changes({}), /sign/u);
    await waitFor(() => {
      assert.strictEqual(first.runtime.session.get().kind, "signed-out");
    });

    folder.refuseNext();
    const again = runtimeOver(fake, { folder: folder.port, keys, storage });
    await again.runtime.start();
    assert.deepStrictEqual(again.runtime.session.get(), {
      kind: "signed-out",
      notice: `${COPY_NOT_CLEARED}: database or disk is full`,
    });
  });

  it("owes no copy once a sign-in has cleared it, so the next launch keeps the new workspace", async () => {
    const fake = createFakeWorkspace();
    const keys = fakePhoneAuth(KEPT_SESSION);
    const storage = memoryKv();
    const memory = memoryFolder();
    const folder = refusingOnce(memory);
    const first = runtimeOver(fake, { folder: folder.port, keys, storage });
    await first.runtime.start();

    fake.signOut();
    folder.refuseNext();
    await assert.rejects(signedIn(first.runtime).client.workspace.changes({}), /sign/u);
    await waitFor(() => {
      assert.strictEqual(first.runtime.session.get().kind, "signed-out");
    });
    await first.runtime.login.login(SIGN_IN);
    await memory.write("cached", new Uint8Array([1, 2, 3]));

    const again = runtimeOver(fake, { folder: memory, keys, storage });
    await again.runtime.start();
    assert.strictEqual(again.runtime.session.get().kind, "signed-in");
    assert.deepStrictEqual(memory.held(), ["cached"]);
  });

  it("fails the launch when the phone's store will not read", async () => {
    const storage = memoryKv();

    const { runtime } = runtimeOver(createFakeWorkspace(), {
      keys: fakePhoneAuth(KEPT_SESSION),
      storage: {
        ...storage,
        getAllKeys: async () => {
          await Promise.resolve();
          throw new Error("disk I/O error");
        },
      },
    });

    await runtime.start();
    assert.deepStrictEqual(runtime.session.get(), { kind: "failed", message: "disk I/O error" });
  });
});

afterEach(() => {
  focusManager.setFocused(undefined);
  onlineManager.setOnline(true);
});

const askingPhone = async () => {
  const fake = createFakeWorkspace();
  await noteOnTheMac(fake);
  const { runtime } = runtimeOver(fake, { keys: fakePhoneAuth(KEPT_SESSION) });
  runtime.queryClient.mount();
  await runtime.start();
  const asks = () => fake.calls.filter((call) => call === "phone workspace/changes").length;
  await waitFor(() => {
    assert.strictEqual(asks(), 1);
  });
  const workspace = signedIn(runtime);
  const moved: (ReadonlySet<string> | null)[] = [];
  workspace.onFiles((files) => {
    moved.push(files);
  });
  const read: QueryKey = workspace.queries.workspace.files.get.queryKey({ input: { id: NOTE } });
  runtime.queryClient.setQueryData(read, "held");
  const asked = () => runtime.queryClient.getQueryState(read)?.isInvalidated === true;

  return { asked, asks, fake, moved, runtime };
};

describe("what moved, as the phone asks it", () => {
  it("asks once its workspace opens, and again as the app comes back in front, reading again what another device changed", async () => {
    const { asked, asks, fake, moved } = await askingPhone();
    focusManager.setFocused(false);
    await fake.device("mac").client.workspace.files.organize({ ids: [NOTE], title: "Later" });
    assert.strictEqual(asked(), false);

    focusManager.setFocused(true);
    await waitFor(() => {
      assert.strictEqual(asks(), 2);
    });
    await waitFor(() => {
      assert.strictEqual(asked(), true);
    });
    assert.deepStrictEqual(moved, [new Set([NOTE])]);
  });

  it("refreshes both the held note and its listing after a change to Deleted", async () => {
    const { asked, runtime } = await askingPhone();
    const workspace = signedIn(runtime);
    const scopes: QueryKey = workspace.queries.workspace.listing.scopes.queryKey();
    runtime.queryClient.setQueryData(scopes, "held");
    await workspace.refreshFiles();
    assert.strictEqual(asked(), true);
    assert.strictEqual(runtime.queryClient.getQueryState(scopes)?.isInvalidated, true);
  });

  it("stops asking once signed out", async () => {
    const { asks, runtime } = await askingPhone();
    assert.deepStrictEqual(await runtime.logout(), { kind: "signed-out" });
    focusManager.setFocused(false);
    focusManager.setFocused(true);
    await nextTask();
    assert.strictEqual(asks(), 1);
  });
});

describe("a conversation, as the phone follows it", () => {
  const THREAD = "0190a000-0000-7000-8000-0000000000c1";

  it("streams a thread's events over its own wire as they land, and picks up after the last one held when the screen opens again", async () => {
    const fake = createFakeWorkspace();
    fake.threadEvent(THREAD, { text: "File my reading.", type: "user.message" });
    const network = fake.device("phone");
    const followed: Request[] = [];

    const { runtime } = runtimeOver(fake, {
      fetch: async (request) => {
        if (request.url.endsWith("/workspace/agent/events")) {
          followed.push(request.clone());
        }

        return await network.transport.fetch(request);
      },
      keys: fakePhoneAuth(KEPT_SESSION),
    });

    await runtime.start();
    const { reads } = signedIn(runtime);

    const shown = new QueryObserver(runtime.queryClient, reads.threadEvents(THREAD));

    const types = () => shown.getCurrentResult().data?.rows.map((row) => row.type) ?? [];

    const stop = shown.subscribe(() => {});

    await waitFor(() => {
      assert.deepStrictEqual(types(), ["user.message"]);
    });
    assert.strictEqual(followed[0]?.headers.get("cookie"), KEPT_SESSION);
    const refresh = signedIn(runtime).refreshFiles();
    await nextTask();
    assert.strictEqual(followed.length, 1);
    await refresh;

    fake.threadEvent(THREAD, { text: "Filed 3 files.", type: "agent.message" });
    await waitFor(() => {
      assert.deepStrictEqual(types(), ["user.message", "agent.message"]);
    });

    stop();
    fake.threadEvent(THREAD, { reason: "done", turn: 1, type: "turn.ended" });

    const reopened = shown.subscribe(() => {});

    await waitFor(() => {
      assert.deepStrictEqual(types(), ["user.message", "agent.message", "turn.ended"]);
    });
    assert.strictEqual(followed.at(-1)?.headers.get("last-event-id"), "1:1:0");
    reopened();
  });
});

describe("the cache the phone keeps between launches", () => {
  it("keeps what was read, but no file's address and no write", async () => {
    const { runtime } = runtimeOver(createFakeWorkspace(), { keys: fakePhoneAuth() });
    const { queryClient } = runtime;
    queryClient.setQueryData(["read"], "kept");
    await queryClient.query({
      meta: { persist: false },
      queryFn: async () => await Promise.resolve("memory://cached"),
      queryKey: ["file"],
    });
    queryClient.getMutationCache().build(queryClient, { mutationKey: ["write"] });

    const kept = dehydrate(queryClient, runtime.persistOptions.dehydrateOptions);
    assert.deepStrictEqual(
      kept.queries.map((query) => query.queryKey),
      [["read"]],
    );
    assert.deepStrictEqual(kept.mutations, []);
  });
});
