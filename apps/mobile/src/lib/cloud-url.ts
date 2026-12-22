import { PRODUCTION_CLOUD_ORIGIN } from "@repo/contract/origin";

import { cloudUrlSetting } from "../env.ts";

const isWebOrigin = (url: URL) => url.protocol === "https:" || url.protocol === "http:";

const parseUrl = (value: string) => {
  try {
    return new URL(value) satisfies URL | null;
  } catch {
    return null;
  }
};

export const getCloudUrl = (raw: string | undefined) => {
  const configured = raw === undefined ? "" : raw.trim();

  if (configured === "") {
    return PRODUCTION_CLOUD_ORIGIN;
  }

  const url = parseUrl(configured);

  if (url === null || !isWebOrigin(url)) {
    throw new Error(
      `EXPO_PUBLIC_CLOUD_URL must be an absolute http(s) URL (got "${configured}"); unset it to use ${PRODUCTION_CLOUD_ORIGIN}`,
    );
  }

  return url.origin;
};

/** The page anyone with the link reads; the slug is the link's secret. */
export const publishedLink = (slug: string) => `${getCloudUrl(cloudUrlSetting())}/p/${slug}`;
