import { useMutation, useQuery } from "@tanstack/react-query";
import { createContext, use } from "react";
import { Alert } from "react-native";
import { UNREACHABLE } from "@repo/contract/rpc/call-outcome";
import { refusalText } from "@repo/contract/rpc/refusal-text";
import type { V1Client } from "@repo/contract/rpc/v1-contract";
import { isOrpcError } from "@repo/contract/rpc/v1-errors";
import { online } from "../ui/needs-connection.ts";
import type { PhoneWorkspace } from "./compose-runtime.ts";

export const WorkspaceContext = createContext<PhoneWorkspace | null>(null);

export const useWorkspace = () => {
  const workspace = use(WorkspaceContext);

  if (workspace === null) {
    throw new Error("a workspace screen mounted outside the signed-in workspace");
  }

  return workspace;
};

type ItemAnswer = Awaited<ReturnType<V1Client["workspace"]["items"]["get"]>>;

type ItemRead =
  | { readonly kind: "loading" }
  | { readonly kind: "held"; readonly item: ItemAnswer }
  | { readonly kind: "missing" }
  | { readonly kind: "unreachable" };

export const useItem = (itemId: string) => {
  const { reads } = useWorkspace();

  const { data, error, fetchStatus } = useQuery(reads.body(itemId));

  if (data !== undefined) {
    return { item: data, kind: "held" } satisfies ItemRead;
  }

  if (isOrpcError(error) && error.defined && error.code === "NOT_FOUND") {
    return { kind: "missing" } satisfies ItemRead;
  }

  return (
    error === null && fetchStatus !== "paused" ? { kind: "loading" } : { kind: "unreachable" }
  ) satisfies ItemRead;
};

export const useMoveToDeleted = () => {
  const { newId, queries, refreshItems } = useWorkspace();

  const { mutateAsync } = useMutation(
    queries.workspace.items.delete.mutationOptions({
      onSettled: refreshItems,
    }),
  );

  return (async (itemId) => {
    if (!online()) {
      return false;
    }

    try {
      await mutateAsync({ ids: [itemId], opId: newId() });

      return true;
    } catch (error) {
      Alert.alert("Couldn't move it to Deleted", refusalText(error, UNREACHABLE));

      return false;
    }
  }) satisfies (itemId: string) => Promise<boolean>;
};

export const useThreads = () => {
  const { reads } = useWorkspace();

  return useQuery(reads.threads()).data?.threads;
};

export const useThreadEvents = (threadId: string) => {
  const { reads } = useWorkspace();

  return useQuery(reads.threadEvents(threadId)).data;
};

type FileRead =
  | { readonly kind: "loading" }
  | { readonly kind: "held"; readonly uri: string }
  | { readonly kind: "none" }
  | { readonly kind: "unreachable" };

export const useFileUri = (sha: string | null, asCover = false) => {
  const { files } = useWorkspace();

  const { data, failureCount } = useQuery({
    enabled: sha !== null,
    meta: { persist: false },
    networkMode: "always",
    queryFn: async () => {
      if (sha === null) {
        return null;
      }

      return asCover ? await files.coverUri(sha) : await files.fileUri(sha);
    },
    queryKey: ["file", sha, asCover],
    refetchOnReconnect: "always",
    staleTime: Number.POSITIVE_INFINITY,
  });

  if (data === null) {
    return { kind: "none" } satisfies FileRead;
  }

  if (data !== undefined) {
    return { kind: "held", uri: data } satisfies FileRead;
  }

  return (failureCount === 0 ? { kind: "loading" } : { kind: "unreachable" }) satisfies FileRead;
};
