import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { z } from "zod";
import { toast } from "@repo/ui/lib/toast";
import { shownTitle } from "@repo/contract/files/file-name";
import { reminderKey, remindersBetween } from "@repo/client/reminders";
import type { Reminder } from "@repo/client/reminders";

import { useWorkspaceQueries } from "../cloud/workspace-context.tsx";
import { workspaceGoes } from "../workspace-history.ts";

const SHOWN_KEY = "inteligir:reminded";

// a reminder missed while the workspace was closed still shows when it opens within this long
const LATE_MS = 3_600_000;

// timers reach a day ahead; the list is asked again each hour, which sets the next ones
const AHEAD_MS = 86_400_000;
const SHOWN_MAX = 200;

const SHOWN_SCHEMA = z.array(z.string());

const shownKeys = () => {
  try {
    return SHOWN_SCHEMA.parse(JSON.parse(localStorage.getItem(SHOWN_KEY) ?? "[]"));
  } catch {
    return [];
  }
};

const markShown = (key: string) => {
  const keys = [...shownKeys().filter((each) => each !== key), key].slice(-SHOWN_MAX);
  localStorage.setItem(SHOWN_KEY, JSON.stringify(keys));
};

const show = (reminder: Reminder) => {
  const key = reminderKey(reminder);

  if (shownKeys().includes(key)) {
    return;
  }

  markShown(key);
  const title = shownTitle(reminder.title);

  const open = () => {
    workspaceGoes.openFile(reminder.fileId);
  };

  toast(title, {
    action: { label: "Open", onClick: open },
    description: reminder.text,
    duration: Number.POSITIVE_INFINITY,
  });

  if ("Notification" in window && Notification.permission === "granted" && document.hidden) {
    const notice = new Notification(title, { body: reminder.text, tag: key });

    notice.addEventListener("click", () => {
      window.focus();
      open();
    });
  }
};

/** Shows each reminder in the notes when it comes due while the workspace is open. */
export const useReminderAlerts = () => {
  const { data } = useQuery(useWorkspaceQueries().reminders());

  useEffect(() => {
    if (data === undefined) {
      return;
    }

    const now = Date.now();

    const timers = remindersBetween(data.reminders, now - LATE_MS, now + AHEAD_MS).map(
      ({ due, reminder }) =>
        setTimeout(
          () => {
            show(reminder);
          },
          Math.max(0, due - now),
        ),
    );

    return () => {
      for (const timer of timers) {
        clearTimeout(timer);
      }
    };
  }, [data]);
};
