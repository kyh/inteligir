import { REALTIME_SUBSCRIBE_STATES, RealtimeClient } from "@supabase/realtime-js";
import { z } from "zod";

import { MOVED_EVENT } from "@repo/contract/workspace/workspace-wire";
import type { LiveNotices } from "@repo/contract/workspace/workspace-wire";

// `head` is the workspace's head a notice names, or null when the device may have missed some (it
// joined the channel again) and should ask what moved whatever its head.
export type FollowNotices = (live: LiveNotices, moved: (head: number | null) => void) => () => void;

const noticeSchema = z.object({ payload: z.object({ head: z.number().int() }) });

export const followRealtime: FollowNotices = (live, moved) => {
  const socket = new URL("realtime/v1", `${live.url}/`);
  socket.protocol = socket.protocol.replace("http", "ws");
  const realtime = new RealtimeClient(socket.href, { params: { apikey: live.key } });
  let joined = false;

  realtime
    .channel(live.topic)
    .on("broadcast", { event: MOVED_EVENT }, (notice) => {
      const parsed = noticeSchema.safeParse(notice);
      moved(parsed.success ? parsed.data.payload.head : null);
    })
    .subscribe((status) => {
      if (status !== REALTIME_SUBSCRIBE_STATES.SUBSCRIBED) {
        return;
      }

      // The first join follows the device's own first ask; a later one means the socket dropped,
      // so notices may have gone by.
      if (joined) {
        moved(null);
      }

      joined = true;
    });

  return () => {
    void realtime.removeAllChannels().then(async () => await realtime.disconnect());
  };
};
