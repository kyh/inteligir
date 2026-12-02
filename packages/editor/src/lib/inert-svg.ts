const SVG_NS = "http://www.w3.org/2000/svg";

const REFUSED_ELEMENTS = new Set([
  "animate",
  "animateMotion",
  "animateTransform",
  "foreignObject",
  "script",
  "set",
  "style",
]);

const OUTSIDE_URL = /url\(\s*(?!['"]?#)/iu;

interface Named {
  readonly localName: string;
  readonly value: string;
}

/** An attribute that runs code or reaches outside the drawing: a handler, an href or a url(). */
export const refusedAttribute = ({ localName, value }: Named) =>
  localName.toLowerCase().startsWith("on") ||
  (localName === "href" && !value.trim().startsWith("#")) ||
  OUTSIDE_URL.test(value);

/** An element outside the SVG namespace, or one that scripts, styles, animates or embeds HTML. */
export const refusedElement = (namespace: string | null, localName: string) =>
  namespace !== SVG_NS || REFUSED_ELEMENTS.has(localName);

export const inertSvg = (markup: string) => {
  const parsed = new DOMParser().parseFromString(markup, "image/svg+xml");
  const root = parsed.documentElement;

  if (
    root.namespaceURI !== SVG_NS ||
    root.localName !== "svg" ||
    parsed.querySelectorAll("parsererror").length > 0
  ) {
    return null;
  }

  for (const element of [root, ...root.querySelectorAll("*")]) {
    if (refusedElement(element.namespaceURI, element.localName)) {
      element.remove();
      continue;
    }

    for (const name of element.getAttributeNames()) {
      const attribute = element.getAttributeNode(name);

      if (attribute !== null && refusedAttribute(attribute)) {
        element.removeAttributeNode(attribute);
      }
    }
  }

  return document.importNode(root, true);
};
