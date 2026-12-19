import { reminderKey, remindersBetween } from "@repo/client/reminders";
import type { Reminder } from "@repo/client/reminders";
import { shownTitle } from "@repo/contract/files/file-name";
import { useQuery } from "@tanstack/react-query";
import * as Notifications from "expo-notifications";
import { router } from "expo-router";
import { useEffect } from "react";
import { z } from "zod";

import { useWorkspace } from "#/runtime/workspace-hooks.ts";

// iOS keeps at most 64 scheduled notifications for an app; the rest wait for a later refresh
const SCHEDULED_MAX = 60;

// far enough ahead that a week away from the app still reminds
const AHEAD_MS = 30 * 86_400_000;

const OPENS = z.object({ fileId: z.string() });

Notifications.setNotificationHandler({
  handleNotification: async () =>
    await Promise.resolve({
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
});

const allowed = async () => {
  const held = await Notifications.getPermissionsAsync();

  if (held.granted || !held.canAskAgain) {
    return held.granted;
  }

  const asked = await Notifications.requestPermissionsAsync();

  return asked.granted;
};

/** Hands the phone every upcoming reminder, so it shows them on time with the app closed too. */
const schedule = async (reminders: readonly Reminder[]) => {
  const now = Date.now();
  const due = remindersBetween(reminders, now, now + AHEAD_MS).slice(0, SCHEDULED_MAX);

  await Notifications.cancelAllScheduledNotificationsAsync();

  if (due.length === 0 || !(await allowed())) {
    return;
  }

  for (const { due: at, reminder } of due) {
    await Notifications.scheduleNotificationAsync({
      content: {
        body: reminder.text,
        data: { fileId: reminder.fileId },
        title: shownTitle(reminder.title),
      },
      identifier: reminderKey(reminder),
      trigger: { date: at, type: Notifications.SchedulableTriggerInputTypes.DATE },
    });
  }
};

/** Keeps the phone's scheduled reminders in step with the notes, and opens a note from one. */
const useReminderNotifications = () => {
  const { reads } = useWorkspace();
  const { data } = useQuery(reads.reminders());
  const response = Notifications.useLastNotificationResponse();

  useEffect(() => {
    if (data !== undefined) {
      void schedule(data.reminders).catch(() => null);
    }
  }, [data]);

  useEffect(() => {
    const opens = OPENS.safeParse(response?.notification.request.content.data);

    if (opens.success) {
      router.push({ params: { id: opens.data.fileId }, pathname: "/file/[id]" });
    }
  }, [response]);
};

/** Mounted once inside the signed-in workspace. */
export const ReminderNotifications = () => {
  useReminderNotifications();

  return null;
};
