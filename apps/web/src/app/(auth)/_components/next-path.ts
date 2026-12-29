import { DASHBOARD_PATH } from "@repo/contract/paths";

export const safeNextPath = (nextPath: string | string[] | undefined) => {
  if (Array.isArray(nextPath) || nextPath?.startsWith("/") !== true) {
    return DASHBOARD_PATH;
  }

  try {
    const url = new URL(nextPath, "http://internal");

    return url.origin === "http://internal"
      ? `${url.pathname}${url.search}${url.hash}`
      : DASHBOARD_PATH;
  } catch {
    return DASHBOARD_PATH;
  }
};
