import { getPageData } from "single-file-core/single-file.js";

import { fullPageSchema } from "./full-page-schema.ts";

// SingleFile's own option names; scripts, frames and media are left out of the copy.
const OPTIONS = {
  blockAudios: true,
  blockScripts: true,
  blockVideos: true,
  compressHTML: true,
  groupDuplicateImages: true,
  insertMetaCSP: true,
  insertSingleFileComment: false,
  loadDeferredContent: false,
  maxResourceSize: 10,
  maxResourceSizeEnabled: true,
  removeAlternativeFonts: true,
  removeAlternativeImages: true,
  removeAlternativeMedias: true,
  removeFrames: true,
  removeHiddenElements: true,
  removeUnusedFonts: true,
  removeUnusedStyles: true,
  saveFavicon: true,
};

export const copyFullPage = async () => {
  try {
    const { content } = await getPageData(OPTIONS);
    const parsed = fullPageSchema.safeParse({ html: content });

    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
};
