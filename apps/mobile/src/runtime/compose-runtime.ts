import { workspaceQueries } from "@repo/client/workspace-queries";
import { createTanstackQueryUtils } from "@orpc/tanstack-query";
import { defaultShouldDehydrateQuery, QueryClient } from "@tanstack/react-query";
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import type { PersistQueryClientProviderProps } from "@tanstack/react-query-persist-client";
import { installOfflineWrites } from "@repo/client/offline-writes";
import { retryUnlessRefused } from "@repo/client/workspace-cache";
import type { FilesMoved } from "@repo/client/workspace-cache";
import { createWorkspaceChanges } from "@repo/client/workspace-changes";
import type { KvStorage } from "@repo/client/waiting-saves";
import { isWorkWaiting, waitingWork } from "@repo/client/waiting-work";
import type { WaitingWork } from "@repo/client/waiting-work";
import { clientBuildValue } from "@repo/contract/client-build";
import type { ClientBuild } from "@repo/contract/client-build";
import { uploadBlob, v1Client } from "@repo/contract/rpc/call-outcome";
import type { SessionEnd } from "@repo/contract/rpc/call-outcome";
import type { V1Client } from "@repo/contract/rpc/v1-contract";
import type { PhoneAuth } from "../auth/phone-auth.ts";
import { createBlobCache } from "../blobs/blob-cache.ts";
import type { BlobCache, BlobCachePorts, BlobFolder } from "../blobs/blob-cache.ts";
import { createPhoneSaves } from "../files/phone-saves.ts";
import type { PhoneSaves } from "../files/phone-saves.ts";
import { clearStoredShares, createShareOutbox } from "../files/share-outbox.ts";
import type { ShareOutbox } from "../files/share-outbox.ts";
import { clearUnsyncedNotes, createUnsyncedNotes } from "../files/unsynced-notes.ts";
import type { UnsyncedNotes } from "../files/unsynced-notes.ts";
import { createLoginStore } from "../login/login-store.ts";
import type { LoginStore } from "../login/login-store.ts";
import { messageOf } from "../lib/error-message.ts";
import { createExternalStore } from "../lib/external-store.ts";
import type { ReadableStore } from "../lib/external-store.ts";
import { downloadBlob, phoneTransport } from "./phone-transport.ts";

const CACHE_KEPT_MS = 7 * 24 * 60 * 60 * 1000;
const FRESH_MS = 30_000;
const CACHE_KEY = "workspace-cache";
const CACHE_WRITE_MS = 1000;
const COPY_TO_CLEAR_KEY = "copy-to-clear";

export interface ComposeRuntimeArgs {
  readonly cloudUrl: string;
  readonly build: ClientBuild;
  readonly auth: PhoneAuth;
  readonly storage: KvStorage;
  readonly folder: BlobFolder;
  /** Clears what sits outside the app's own storage: the editor's documents and iOS's reminders. */
  readonly forgetNotes: () => Promise<void>;
  readonly fetch: (request: Request) => Promise<Response>;
  readonly newId: () => string;
  readonly newBlockId: () => string;
  readonly sha256Hex: (bytes: Uint8Array<ArrayBuffer>) => Promise<string>;
  readonly measurePicture: BlobCachePorts["measure"];
}

export interface PhoneWorkspace {
  readonly refreshFiles: () => Promise<void>;
  readonly client: V1Client;
  readonly reads: ReturnType<typeof workspaceQueries>;
  readonly queries: ReturnType<typeof createTanstackQueryUtils<V1Client>>;
  readonly files: BlobCache;
  readonly saves: PhoneSaves;
  readonly shares: ShareOutbox;
  readonly unsynced: UnsyncedNotes;
  /** Deletes the account by the code mailed to it, and with it this iPhone's copy. */
  readonly deleteAccount: (code: string) => Promise<void>;
  readonly email: PhoneAuth["email"];
  readonly sendCode: PhoneAuth["sendSignInCode"];
  readonly onFiles: (listener: (moved: FilesMoved) => void) => () => void;
  readonly newId: () => string;
}

export type PhoneSession =
  | { readonly kind: "restoring" }
  | { readonly kind: "signed-out"; readonly notice: string | null }
  | { readonly kind: "signed-in"; readonly workspace: PhoneWorkspace }
  | { readonly kind: "outdated" }
  | { readonly kind: "failed"; readonly message: string };

export type LogoutOutcome =
  | { readonly kind: "signed-out" }
  | { readonly kind: "waiting"; readonly work: WaitingWork }
  | { readonly kind: "failed"; readonly message: string };

type State =
  | Exclude<PhoneSession, { readonly kind: "signed-in" }>
  | { readonly kind: "open"; readonly workspace: PhoneWorkspace; readonly stopAsking: () => void }
  | {
      readonly kind: "leaving";
      readonly workspace: PhoneWorkspace;
      readonly done: Promise<LogoutOutcome>;
    };

const shown = (state: State) =>
  (state.kind === "open" || state.kind === "leaving"
    ? { kind: "signed-in", workspace: state.workspace }
    : state) satisfies PhoneSession;

export interface AppRuntime {
  readonly session: ReadableStore<PhoneSession>;
  readonly login: LoginStore;
  readonly queryClient: QueryClient;
  readonly persistOptions: PersistQueryClientProviderProps["persistOptions"];
  /** Sends the writes an earlier launch kept, once the cache is restored. */
  readonly resumeWrites: () => Promise<void>;
  readonly start: () => Promise<void>;
  readonly logout: (options?: { readonly discardWaiting?: boolean }) => Promise<LogoutOutcome>;
  readonly reach: ReadableStore<boolean>;
  readonly setReach: (fact: { readonly front?: boolean; readonly online?: boolean }) => void;
}

export const SIGNED_OUT_ELSEWHERE = "This iPhone was signed out of your workspace.";

export const COPY_NOT_CLEARED =
  "The copy on this iPhone couldn't be removed yet; Inteligir tries again the next time it opens";

export const ACCOUNT_DELETED = "Your account was deleted, and its workspace with it.";

export const composeRuntime = (args: ComposeRuntimeArgs) => {
  let state: State = { kind: "restoring" };
  const session = createExternalStore(shown(state));

  const queryClient = new QueryClient({
    defaultOptions: {
      mutations: { networkMode: "always" },
      queries: { gcTime: CACHE_KEPT_MS, retry: retryUnlessRefused, staleTime: FRESH_MS },
    },
  });

  const persister = createAsyncStoragePersister({
    key: CACHE_KEY,
    storage: args.storage,
    throttleTime: CACHE_WRITE_MS,
  });

  const move = (next: State) => {
    if (state.kind === "open") {
      state.stopAsking();
    }

    state = next;
    const before = session.get();
    const after = shown(next);

    if (
      before.kind !== "signed-in" ||
      after.kind !== "signed-in" ||
      before.workspace !== after.workspace
    ) {
      session.set(after);
    }
  };

  const leaving = async (workspace: PhoneWorkspace, run: () => Promise<LogoutOutcome>) => {
    const done = run();
    move({ done, kind: "leaving", workspace });

    return await done;
  };

  const transport = phoneTransport({
    build: args.build,
    cookie: args.auth.cookie,
    fetch: args.fetch,
    origin: args.cloudUrl,
  });

  // Writes kept from an earlier launch resume before any workspace opens, so they run on a client
  // of their own that reports a lapsed session to whichever workspace is open.
  const keptClient = v1Client(transport, (end) => {
    if (state.kind === "open") {
      sessionEnded(state.workspace, end);
    }
  });

  installOfflineWrites(queryClient, keptClient, createTanstackQueryUtils(keptClient));

  const files = createBlobCache({
    download: async (sha) =>
      state.kind === "open" ? await downloadBlob(transport, args.sha256Hex, sha) : null,
    folder: args.folder,
    measure: args.measurePicture,
  });

  const forgetAccount = async (shares: ShareOutbox | null) => {
    await (shares === null ? clearStoredShares(args.storage) : shares.clear());
    await files.clear();
    queryClient.clear();
    await persister.removeClient();
    await args.forgetNotes();
    await clearUnsyncedNotes(args.storage);
    await args.storage.removeItem(COPY_TO_CLEAR_KEY);
  };

  const leave = async (workspace: PhoneWorkspace, notice: string | null) => {
    await forgetAccount(workspace.shares);
    await args.auth.signOut();
    move({ kind: "signed-out", notice });
  };

  const ended = async (workspace: PhoneWorkspace, notice: string) => {
    try {
      await leave(workspace, notice);
    } catch (error) {
      await Promise.allSettled([
        args.auth.signOut(),
        args.storage.setItem(COPY_TO_CLEAR_KEY, "owed"),
      ]);
      move({ kind: "signed-out", notice: `${notice} ${COPY_NOT_CLEARED}: ${messageOf(error)}` });
    }

    return { kind: "signed-out" } satisfies LogoutOutcome;
  };

  const sessionEnded = (workspace: PhoneWorkspace, end: SessionEnd) => {
    if (state.kind !== "open" || state.workspace !== workspace) {
      return;
    }

    if (end === "outdated") {
      move({ kind: "outdated" });

      return;
    }

    const notice = end === "gone" ? ACCOUNT_DELETED : SIGNED_OUT_ELSEWHERE;
    void leaving(workspace, async () => await ended(workspace, notice));
  };

  const checkSession = async (workspace: PhoneWorkspace) => {
    if ((await args.auth.check()) === "ended") {
      sessionEnded(workspace, "signed-out");
    }
  };

  const reach = createExternalStore(true);
  let reachFacts = { front: true, online: true };

  const setReach: AppRuntime["setReach"] = (fact) => {
    reachFacts = { ...reachFacts, ...fact };
    const reaches = reachFacts.front && reachFacts.online;

    if (reaches !== reach.get()) {
      reach.set(reaches);
    }
  };

  reach.subscribe(() => {
    if (reach.get() && state.kind === "open") {
      void state.workspace.shares.flush();
      void checkSession(state.workspace);
    }
  });

  const open = async (source: "restored" | "signed-in") => {
    if (source === "signed-in") {
      await forgetAccount(null);
    }

    let workspace: PhoneWorkspace | null = null;

    const onSessionEnd = (end: SessionEnd) => {
      if (workspace !== null) {
        sessionEnded(workspace, end);
      }
    };

    const client = v1Client(transport, onSessionEnd);
    const queries = createTanstackQueryUtils(client);

    const saves = createPhoneSaves({
      client,
      files,
      saved: () => {
        void queryClient.invalidateQueries({ queryKey: queries.workspace.listing.key() });
      },
      newBlockId: args.newBlockId,
      newId: args.newId,
      now: Date.now,
      sha256Hex: args.sha256Hex,
      upload: async (file) => {
        await uploadBlob(transport, file, onSessionEnd);
      },
    });

    const shares = createShareOutbox({ saves, storage: args.storage });

    const unsynced = createUnsyncedNotes(args.storage);
    await Promise.all([shares.load(), unsynced.load()]);
    const changes = createWorkspaceChanges({ client, queries, queryClient });

    const made: PhoneWorkspace = {
      client,
      deleteAccount: async (code) => {
        await client.account.delete({ code });
        sessionEnded(made, "gone");
      },
      email: args.auth.email,
      files,
      newId: args.newId,
      sendCode: args.auth.sendSignInCode,
      onFiles: changes.onFiles,
      refreshFiles: async () => {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: queries.workspace.files.key() }),
          queryClient.invalidateQueries({ queryKey: queries.workspace.listing.key() }),
        ]);
      },
      queries,
      reads: workspaceQueries({ client, orpc: queries }),
      saves,
      shares,
      unsynced,
    };

    workspace = made;
    move({ kind: "open", workspace: made, stopAsking: changes.start() });
    void shares.flush();
  };

  const restore = async () => {
    try {
      await open("restored");
    } catch (error) {
      move({ kind: "failed", message: messageOf(error) });
    }
  };

  const signOut = async (workspace: PhoneWorkspace) => {
    try {
      await leave(workspace, null);
    } catch (error) {
      await restore();

      return { kind: "failed", message: messageOf(error) } satisfies LogoutOutcome;
    }

    return { kind: "signed-out" } satisfies LogoutOutcome;
  };

  const login = createLoginStore({
    auth: args.auth,
    signedIn: async () => {
      await open("signed-in");
    },
  });

  let started = false;

  return {
    async logout(options = {}) {
      if (state.kind === "leaving") {
        return await state.done;
      }

      if (state.kind !== "open") {
        return { kind: "signed-out" };
      }

      const { workspace } = state;

      const work = waitingWork(queryClient, workspace.queries, {
        noteIds: workspace.unsynced.ids(),
        saves: workspace.shares.waiting.get().length,
      });

      if (isWorkWaiting(work) && options.discardWaiting !== true) {
        return { kind: "waiting", work };
      }

      return await leaving(workspace, async () => await signOut(workspace));
    },
    login,
    persistOptions: {
      buster: clientBuildValue(args.build),
      dehydrateOptions: {
        shouldDehydrateMutation: (mutation) => mutation.state.isPaused,
        shouldDehydrateQuery: (query) =>
          defaultShouldDehydrateQuery(query) && query.meta?.persist !== false,
      },
      maxAge: CACHE_KEPT_MS,
      persister,
    },
    queryClient,
    reach,
    resumeWrites: async () => {
      await queryClient.resumePausedMutations();
    },
    session,
    setReach,
    async start() {
      if (started) {
        return;
      }

      started = true;

      try {
        if ((await args.storage.getItem(COPY_TO_CLEAR_KEY)) !== null) {
          await forgetAccount(null);
        }
      } catch (error) {
        move({ kind: "signed-out", notice: `${COPY_NOT_CLEARED}: ${messageOf(error)}` });

        return;
      }

      let kept: string | null = null;

      try {
        kept = await args.auth.cookie();
      } catch (error) {
        move({
          kind: "signed-out",
          notice: `The saved sign-in could not be read: ${messageOf(error)}`,
        });

        return;
      }

      if (kept === null) {
        move({ kind: "signed-out", notice: null });

        return;
      }

      await restore();

      if (state.kind === "open") {
        void checkSession(state.workspace);
      }
    },
  } satisfies AppRuntime;
};
