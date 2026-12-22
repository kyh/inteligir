import * as Notifications from "expo-notifications";

/** Takes back every reminder iOS holds, waiting or already shown: each carries a note's words. */
export const forgetReminders = async () => {
  await Notifications.cancelAllScheduledNotificationsAsync();
  await Notifications.dismissAllNotificationsAsync();
};
