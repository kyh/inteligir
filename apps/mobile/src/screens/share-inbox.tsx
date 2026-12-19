import { useEffect, useState } from "react";
import { Alert } from "react-native";
import { useShareIntentContext } from "expo-share-intent";
import type { ShareIntent } from "expo-share-intent";
import type { PhoneWorkspace } from "#/runtime/compose-runtime.ts";
import { messageOf } from "#/lib/error-message.ts";
import { useWorkspace } from "#/runtime/workspace-hooks.ts";
import { openFile } from "#/lib/routes.ts";
import { sharedSaveOf } from "../files/share-payload.ts";
import { createShareQueue } from "../files/share-queue.ts";

const metaOf = (meta: ShareIntent["meta"]) => {
  if (meta === null || meta === undefined) {
    return null;
  }

  const kept: Record<string, string> = {};

  for (const [key, value] of Object.entries(meta)) {
    if (value !== undefined) {
      kept[key] = value;
    }
  }

  return kept;
};

const deliver = async (workspace: PhoneWorkspace, opId: string) => {
  const fileId = await workspace.shares.deliver(opId);

  if (fileId !== null) {
    openFile(fileId);
  }
};

const settleShare = async (workspace: PhoneWorkspace, intent: ShareIntent) => {
  const save = sharedSaveOf({
    meta: metaOf(intent.meta),
    text: intent.text ?? null,
    webUrl: intent.webUrl,
  });

  if (save.kind === "nothing") {
    return "settled" as const;
  }

  let kept: Awaited<ReturnType<PhoneWorkspace["shares"]["keep"]>>;

  try {
    kept = await workspace.shares.keep(save);
  } catch (error) {
    Alert.alert("Couldn't save", messageOf(error));

    return "settled" as const;
  }

  if (kept === null) {
    return "held" as const;
  }

  void deliver(workspace, kept.opId);

  return "settled" as const;
};

export const ShareInbox = () => {
  const workspace = useWorkspace();
  const { hasShareIntent, resetShareIntent, shareIntent } = useShareIntentContext();
  // oxlint-disable-next-line react/hook-use-state -- a per-mount constant: React's lazy initializer, no setter exists
  const [queue] = useState(createShareQueue<ShareIntent>);

  useEffect(() => {
    queue.offer(hasShareIntent ? shareIntent : null, {
      reset: resetShareIntent,
      settle: async (intent) => await settleShare(workspace, intent),
    });
  }, [hasShareIntent, workspace, queue, resetShareIntent, shareIntent]);

  return null;
};
