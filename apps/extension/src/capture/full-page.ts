import { getPageData } from "single-file-core/single-file.js";

import { dropFormValues } from "./drop-form-values.ts";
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

// SingleFile writes what was typed into the page's fields into its copy; a saved page carries none.
const withoutFormValues = (html: string) => {
  const copy = new DOMParser().parseFromString(html, "text/html");
  dropFormValues(copy);
  const doctype = copy.compatMode === "BackCompat" ? "" : "<!doctype html>\n";

  return `${doctype}${copy.documentElement.outerHTML}`;
};

export const copyFullPage = async () => {
  try {
    const { content } = await getPageData(OPTIONS);
    const parsed = fullPageSchema.safeParse({ html: content });

    return parsed.success ? { html: withoutFormValues(parsed.data.html) } : null;
  } catch {
    return null;
  }
};
