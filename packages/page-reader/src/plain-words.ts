const DROPPED: ReadonlySet<string> = new Set([
  "script",
  "style",
  "noscript",
  "template",
  "iframe",
  "object",
  "svg",
  "button",
  "form",
  "select",
  "textarea",
]);

const INLINE: ReadonlySet<string> = new Set([
  "a",
  "abbr",
  "b",
  "cite",
  "code",
  "em",
  "i",
  "kbd",
  "mark",
  "q",
  "s",
  "small",
  "span",
  "strong",
  "sub",
  "sup",
  "time",
  "u",
]);

const WORDS_MAX = 192 * 1024;

const ELEMENT_NODE = 1;
const TEXT_NODE = 3;

const END = Symbol("a block's end");

/** A page's words alone, a paragraph to each block, for a page too deep or odd to read as an article. */
export const plainWords = (root: Element) => {
  const paragraphs: string[] = [];
  let current = "";
  let room = WORDS_MAX;

  const flush = () => {
    const text = current.replaceAll(/\s+/gu, " ").trim();
    current = "";
    room -= text.length;

    if (text !== "" && room >= 0) {
      paragraphs.push(text);
    }
  };

  // A stack of its own: such a page can be deeper than a recursive walk's.
  const pending: (Node | typeof END)[] = [...root.childNodes].toReversed();

  for (let node = pending.pop(); node !== undefined; node = pending.pop()) {
    if (room < 0) {
      break;
    }

    if (node === END) {
      flush();
      continue;
    }

    if (node.nodeType === TEXT_NODE) {
      current += node.nodeValue ?? "";
    }

    const tag = node.nodeName.toLowerCase();

    if (node.nodeType !== ELEMENT_NODE || DROPPED.has(tag)) {
      continue;
    }

    if (!INLINE.has(tag)) {
      flush();
      pending.push(END);
    }

    pending.push(...[...node.childNodes].toReversed());
  }

  flush();

  return paragraphs;
};
