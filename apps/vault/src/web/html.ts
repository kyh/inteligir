/** Markup that is safe to send as it is. */
export class Html {
  readonly markup: string;

  constructor(markup: string) {
    this.markup = markup;
  }
}

type Part = Html | Html[] | string;

const ENTITIES = new Map([
  ['"', "&quot;"],
  ["&", "&amp;"],
  ["'", "&#39;"],
  ["<", "&lt;"],
  [">", "&gt;"],
]);

const markupOf = (part: Part): string => {
  if (part instanceof Html) {
    return part.markup;
  }

  return Array.isArray(part)
    ? part.map(markupOf).join("")
    : part.replaceAll(/["&'<>]/gu, (character) => ENTITIES.get(character) ?? "");
};

/** A template whose text is markup and whose values are text: each is escaped, unless it is Html. */
export const html = (strings: TemplateStringsArray, ...parts: readonly Part[]) =>
  new Html(strings.map((text, index) => `${text}${markupOf(parts[index] ?? "")}`).join(""));
