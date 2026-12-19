import type { SessionEnd } from "@repo/contract/rpc/call-outcome";
import { SIGN_IN_PATH } from "@repo/contract/workspace-page";
import { createWorkspaceChanges } from "@repo/client/workspace-changes";
import { onlineManager } from "@tanstack/react-query";
import type { QueryClient } from "@tanstack/react-query";
import { createStore } from "zustand/vanilla";

import { activeSession, keepSession } from "#/lib/auth-client.ts";
import type { SessionState } from "#/lib/auth-client.ts";
import { signInHref } from "#/lib/next-path.ts";

import { claimAccountStorage, forgetAccountStorage } from "./cloud/account-storage.ts";
import type {
  LeaveReason,
  PageWorkspace,
  TabSession,
  TabSessionStore,
} from "./cloud/workspace-context.tsx";
import type { FileCloud } from "./cloud/workspace-files.ts";
import { pageData } from "./cloud/page-data.ts";
import { installPageEditorHost } from "./file/page-editor-host.ts";
import { workspaceGoes } from "./workspace-history.ts";
import { keepWrites } from "./cloud/kept-writes.ts";
import { createCloudWire, createPageQueryClient } from "./cloud/v1.ts";
import { followDevicePrefs } from "./document-prefs.ts";
import { createFrameStore } from "./frame-store.ts";

type TabEnd =
  | { readonly kind: "ended"; readonly why: SessionEnd }
  | { readonly kind: "left"; readonly why: LeaveReason };

export type TabOpening =
  | { readonly kind: "open"; readonly workspace: PageWorkspace; readonly queryClient: QueryClient }
  | { readonly kind: "unreached" }
  | { readonly kind: "leaving" };

interface TabSessionArgs {
  readonly read: () => Promise<SessionState>;
  readonly forget: () => void;
  readonly location: Pick<Location, "assign" | "pathname" | "search">;
}

export const createTabSession = ({ read, forget, location }: TabSessionArgs) => {
  const standing = createStore<TabSession>()(() => ({ kind: "live" }));

  const end = (cause: TabEnd) => {
    if (standing.getState().kind !== "live") {
      return;
    }

    stopChecking();

    if (cause.kind === "left") {
      standing.setState({ kind: "left" }, true);
      forget();
      location.assign(cause.why === "deleted" ? "/" : SIGN_IN_PATH);

      return;
    }

    standing.setState(cause, true);

    if (cause.why !== "outdated") {
      const to = signInHref(location);
      forget();
      location.assign(to);
    }
  };

  const stopChecking = keepSession(async () => {
    const { kind } = await read();

    if (kind === "signed-out") {
      end({ kind: "ended", why: "signed-out" });
    }
  });

  const store: TabSessionStore = { get: standing.getState, subscribe: standing.subscribe };

  return { end, store };
};

const open = async () => {
  followDevicePrefs(document.documentElement);
  const { origin } = window.location;
  const session = await activeSession();

  if (session.kind === "unknown") {
    return { kind: "unreached" } satisfies TabOpening;
  }

  if (session.kind === "signed-out") {
    forgetAccountStorage();
    window.location.assign(signInHref(window.location));

    return { kind: "leaving" } satisfies TabOpening;
  }

  const { user } = session;
  claimAccountStorage(user.id);

  const tab = createTabSession({
    forget: forgetAccountStorage,
    location: window.location,
    read: activeSession,
  });

  const sessionEnded = (why: SessionEnd) => {
    tab.end({ kind: "ended", why });
  };

  const cloud: FileCloud = {
    fetch: async (request) => await fetch(request),
    onSessionEnd: sessionEnded,
    origin,
  };

  const wire = createCloudWire(cloud, sessionEnded);
  const queryClient = createPageQueryClient();
  keepWrites(queryClient, wire);
  const changes = createWorkspaceChanges({ client: wire.client, queries: wire.orpc, queryClient });

  const data = pageData(wire, cloud);
  const frame = createFrameStore();
  const watchTitles = installPageEditorHost({ ...data, goes: workspaceGoes, queryClient, frame });

  const workspace: PageWorkspace = {
    ...data,
    account: { email: user.email, name: user.name },
    left: (why) => {
      tab.end({ kind: "left", why });
    },
    session: tab.store,
    start: () => {
      const stopChanges = changes.start();
      const stopTitles = watchTitles();

      return () => {
        stopTitles();
        stopChanges();
      };
    },
    frame,
  };

  if (onlineManager.isOnline()) {
    await changes.poll();
    await Promise.allSettled([
      queryClient.query({ ...data.queries.scopes(), retry: 0, staleTime: "static" }),
    ]);
  }

  return { kind: "open", workspace, queryClient } satisfies TabOpening;
};

let opening: Promise<TabOpening> | undefined;

export const pageTab = {
  get opening() {
    opening ??= open();

    return opening;
  },
};
