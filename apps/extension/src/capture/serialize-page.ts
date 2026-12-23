import { CAPTURE_HTML_MAX_CHARS } from "./captured-page.ts";
import type { CapturedPage } from "./captured-page.ts";
import { dropFormValues } from "./drop-form-values.ts";

const KEPT_SCRIPT_TYPE = "application/ld+json";

const dropScripts = (clone: Element) => {
  for (const script of clone.querySelectorAll("script")) {
    if (script.getAttribute("type")?.trim().toLowerCase() !== KEPT_SCRIPT_TYPE) {
      script.remove();
    }
  }
};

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

const setBase = (clone: Element, baseUri: string) => {
  for (const base of clone.querySelectorAll("base")) {
    base.remove();
  }

  const base = clone.ownerDocument.createElement("base");
  base.setAttribute("href", baseUri);
  const head = clone.querySelector("head");

  if (head === null) {
    clone.prepend(base);
  } else {
    head.prepend(base);
  }
};

export const serializePage = (source: Document) => {
  const cloneNode = source.documentElement.cloneNode(true);
  const realm = source.defaultView;
  const clone = realm !== null && cloneNode instanceof realm.Element ? cloneNode : null;
  let html: string | null = null;

  if (clone !== null) {
    pinImages(source, clone);
    dropScripts(clone);
    dropFormValues(clone);
    setBase(clone, source.baseURI);
    const serialized = `<!doctype html>\n${clone.outerHTML}`;
    html = serialized.length > CAPTURE_HTML_MAX_CHARS ? null : serialized;
  }

  return { html, title: source.title, url: source.URL } satisfies CapturedPage;
};
