import { router } from "expo-router";

export const firstParam = (value: string | string[] | undefined) =>
  (Array.isArray(value) ? value[0] : value) ?? null;

export const FOCUS = "1";

export const openFile = (fileId: string, options: { readonly focus?: boolean } = {}) => {
  router.push({
    params: options.focus === true ? { focus: FOCUS, id: fileId } : { id: fileId },
    pathname: "/file/[id]",
  });
};

export const openViewer = (fileId: string) => {
  router.push({ params: { id: fileId }, pathname: "/view/[id]" });
};

export const openView = (viewId: string) => {
  router.push({ params: { id: viewId }, pathname: "/views/[id]" });
};

export const NEW_THREAD = "new";

export const openAgent = (threadId?: string, fromFile?: string) => {
  const id = threadId ?? NEW_THREAD;
  router.push({
    params: fromFile === undefined ? { thread: id } : { file: fromFile, thread: id },
    pathname: "/agent/[thread]",
  });
};

export const openAutomations = () => {
  router.push({ pathname: "/automations" });
};

export const openAutomation = (automationId?: string) => {
  router.push({ params: { id: automationId ?? NEW_AUTOMATION }, pathname: "/automations/[id]" });
};

export const NEW_AUTOMATION = "new";

export const openConversations = () => {
  router.push({ pathname: "/agent" });
};
