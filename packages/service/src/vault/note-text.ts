import { RefusalError } from "./refusal-error.ts";

export interface Replacement {
  readonly oldText: string;
  readonly newText: string;
}

const countOf = (text: string, passage: string) => text.split(passage).length - 1;

const replaceOnce = (text: string, { newText, oldText }: Replacement) => {
  if (oldText === "") {
    const gap = text === "" || text.endsWith("\n") ? "" : "\n";

    return `${text}${gap}${newText}`;
  }

  const found = countOf(text, oldText);
  const quoted = oldText.length > 80 ? `${oldText.slice(0, 80)}…` : oldText;

  if (found === 0) {
    throw new RefusalError(`The note doesn't hold this passage: "${quoted}". Read it again.`);
  }

  if (found > 1) {
    throw new RefusalError(
      `The note holds this passage ${String(found)} times: "${quoted}". Quote more of it.`,
    );
  }

  const at = text.indexOf(oldText);

  return `${text.slice(0, at)}${newText}${text.slice(at + oldText.length)}`;
};

/** Each replacement in turn, on what the one before it left. An empty `oldText` adds at the end. */
export const replaceIn = (text: string, replacements: readonly Replacement[]) => {
  let next = text;

  for (const replacement of replacements) {
    next = replaceOnce(next, replacement);
  }

  return next;
};
