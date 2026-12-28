import { CAPTURE_HTML_MAX_CHARS } from "#/lib/captured-page.ts";
import type { CapturedPage } from "#/lib/captured-page.ts";
import { dropFormValues } from "./drop-form-values.ts";

const KEPT_SCRIPT_TYPE = "application/ld+json";

const dropScripts = (clone: Element) => {
  for (const script of clone.querySelectorAll("script")) {
    if (script.getAttribute("type")?.trim().toLowerCase() !== KEPT_SCRIPT_TYPE) {
      script.remove();
    }
  }
};

/** Lazy pages name a placeholder until an image is near; the browser knows the one it showed. */
const pinImages = (source: Document, clone: Element) => {
  const live = [...source.querySelectorAll("img")];
  const cloned = [...clone.querySelectorAll("img")];

  for (const [index, image] of live.entries()) {
    const target = cloned[index];

    if (target !== undefined && image.currentSrc !== "") {
      target.setAttribute("src", image.currentSrc);
      target.removeAttribute("srcset");
      target.removeAttribute("sizes");
    }
  }

  for (const candidate of clone.querySelectorAll("picture > source")) {
    candidate.remove();
  }
};

/** The page as the tab shows it now, without its scripts or anything typed into it. */
export const serializePage = (source: Document) => {
  const cloneNode = source.documentElement.cloneNode(true);
  const realm = source.defaultView;
  const clone = realm !== null && cloneNode instanceof realm.Element ? cloneNode : null;
  let html: string | null = null;

  if (clone !== null) {
    pinImages(source, clone);
    dropScripts(clone);
    dropFormValues(clone);
    const serialized = `<!doctype html>\n${clone.outerHTML}`;
    html = serialized.length > CAPTURE_HTML_MAX_CHARS ? null : serialized;
  }

  return { html, title: source.title, url: source.URL } satisfies CapturedPage;
};
