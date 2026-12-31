const PASSAGE_MAX = 2000;

const FRONTMATTER = /^---\r?\n(?:[\s\S]*?\r?\n)?---(?:\r?\n|$)/u;

const HEADING = /^#{1,6}\s/u;

const FENCE = /^\s*(?:```|~~~)/u;

const HALF_CHARACTER = /\p{Surrogate}$/u;

const paragraphsOf = (text: string) => {
  const blocks: string[] = [];
  let lines: string[] = [];
  let fenced = false;

  const close = () => {
    const block = lines.join("\n").trim();
    lines = [];

    if (block !== "") {
      blocks.push(block);
    }
  };

  for (const line of text.split(/\r?\n/u)) {
    if (!fenced && (line.trim() === "" || HEADING.test(line))) {
      close();
    }

    fenced = FENCE.test(line) ? !fenced : fenced;
    lines.push(line);
  }

  close();

  return blocks;
};

const cutOf = (text: string) => {
  const start = text.slice(0, PASSAGE_MAX);

  const cut = ["\n", ". ", " "]
    .map((mark) => start.lastIndexOf(mark) + mark.length)
    .find((at) => at > PASSAGE_MAX / 2);

  // WARNING: half a character can't be stored, so a cut never falls inside one.
  return cut ?? (HALF_CHARACTER.test(start) ? PASSAGE_MAX - 1 : PASSAGE_MAX);
};

const piecesOf = (block: string) => {
  const pieces: string[] = [];
  let rest = block;

  while (rest.length > PASSAGE_MAX) {
    const cut = cutOf(rest);
    pieces.push(rest.slice(0, cut));
    rest = rest.slice(cut);
  }

  return [...pieces, rest].flatMap((piece) => {
    const trimmed = piece.trim();

    return trimmed === "" ? [] : [trimmed];
  });
};

/**
 * A note in parts short enough to have one meaning each: whole paragraphs, a heading with what comes
 * under it. A note with no words has one empty part, for its name.
 */
export const passagesOf = (note: string) => {
  const passages: string[] = [];
  let passage = "";

  for (const block of paragraphsOf(note.replace(FRONTMATTER, "")).flatMap(piecesOf)) {
    const joined = passage === "" ? block : `${passage}\n\n${block}`;
    const startsPart = HEADING.test(block) && passage.length > PASSAGE_MAX / 4;

    if (joined.length > PASSAGE_MAX || startsPart) {
      passages.push(passage);
      passage = block;
    } else {
      passage = joined;
    }
  }

  return [...passages, passage];
};
