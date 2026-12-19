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

type FileAnswer = Awaited<ReturnType<V1Client["workspace"]["files"]["get"]>>;

type FileRead =
  | { readonly kind: "loading" }
  | { readonly kind: "held"; readonly file: FileAnswer }
  | { readonly kind: "missing" }
  | { readonly kind: "unreachable" };

export const useFile = (fileId: string) => {
  const { reads } = useWorkspace();

  const { data, error, fetchStatus } = useQuery(reads.body(fileId));

  if (data !== undefined) {
    return { file: data, kind: "held" } satisfies FileRead;
  }

  if (isOrpcError(error) && error.defined && error.code === "NOT_FOUND") {
    return { kind: "missing" } satisfies FileRead;
  }

  return (
    error === null && fetchStatus !== "paused" ? { kind: "loading" } : { kind: "unreachable" }
  ) satisfies FileRead;
};

export const useMoveToDeleted = () => {
  const { newId, queries, refreshFiles } = useWorkspace();

  const { mutateAsync } = useMutation(
    queries.workspace.files.delete.mutationOptions({
      onSettled: refreshFiles,
    }),
  );

  return (async (fileId) => {
    if (!online()) {
      return false;
    }

    try {
      await mutateAsync({ ids: [fileId], opId: newId() });

      return true;
    } catch (error) {
      Alert.alert("Couldn't move it to Deleted", refusalText(error, UNREACHABLE));

      return false;
    }
  }) satisfies (fileId: string) => Promise<boolean>;
};

export const useThreads = () => {
  const { reads } = useWorkspace();

  return useQuery(reads.threads()).data?.threads;
};

export const useThreadEvents = (threadId: string) => {
  const { reads } = useWorkspace();

  return useQuery(reads.threadEvents(threadId)).data;
};

type BlobRead =
  | { readonly kind: "loading" }
  | { readonly kind: "held"; readonly uri: string }
  | { readonly kind: "none" }
  | { readonly kind: "unreachable" };

export const useBlobUri = (sha: string | null, asCover = false) => {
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
    return { kind: "none" } satisfies BlobRead;
  }

  if (data !== undefined) {
    return { kind: "held", uri: data } satisfies BlobRead;
  }

  return (failureCount === 0 ? { kind: "loading" } : { kind: "unreachable" }) satisfies BlobRead;
};
