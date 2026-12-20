import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { refusalText } from "@repo/contract/rpc/refusal-text";
import { UNREACHABLE } from "@repo/contract/rpc/call-outcome";
import { Alert, Share } from "react-native";

import { publishedLink } from "#/lib/cloud-url.ts";
import { useWorkspace } from "#/runtime/workspace-hooks.ts";
import { online } from "#/ui/needs-connection.ts";

const shareLink = async (slug: string) => {
  await Promise.allSettled([Share.share({ url: publishedLink(slug) })]);
};

/** A file's published link: publishing shares it at once, since the link is the point. */
export const usePublication = (fileId: string, publishable: boolean) => {
  const { newId, queries, reads } = useWorkspace();
  const queryClient = useQueryClient();
  const held = reads.publication(fileId);
  const slug = useQuery(held).data?.slug ?? null;

  const settled = {
    onError: (error: Error) => {
      Alert.alert("Couldn't change the link", refusalText(error, UNREACHABLE));
    },
    onSuccess: (answer: { readonly slug: string | null }) => {
      queryClient.setQueryData(held.queryKey, answer);

      if (answer.slug !== null) {
        void shareLink(answer.slug);
      }
    },
  };

  const publish = useMutation({ ...queries.workspace.files.publish.mutationOptions(), ...settled });

  const unpublish = useMutation({
    ...queries.workspace.files.unpublish.mutationOptions(),
    ...settled,
  });

  return {
    canPublish: slug === null && publishable,
    handlePublish: () => {
      if (online()) {
        publish.mutate({ id: fileId, opId: newId() });
      }
    },
    published: slug !== null,
    handleShare: () => {
      if (slug !== null) {
        void shareLink(slug);
      }
    },
    handleUnpublish: () => {
      if (online()) {
        unpublish.mutate({ id: fileId, opId: newId() });
      }
    },
  };
};
