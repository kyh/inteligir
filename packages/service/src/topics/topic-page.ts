import { stringify } from "yaml";
import { z } from "zod";

// WARNING: the model's provider takes no limits on numbers or lengths in a schema.
const paragraphSchema = z.object({
  sentences: z.array(z.object({ notes: z.array(z.number()), text: z.string() })),
});

/** A page as the model answers it: plain words, each sentence with the numbers of its notes. */
export const topicPageSchema = z.object({
  introduction: paragraphSchema,
  sections: z.array(z.object({ heading: z.string(), paragraphs: z.array(paragraphSchema) })),
});

type TopicPage = z.infer<typeof topicPageSchema>;

// WARNING: the model read strangers' web pages, so none of its words may load, link or run in Obsidian.
const MARKS = /[\\`*_[\]<>#|~$^]|==|%%|:\/\//gu;

const LIST_MARK = /^(?<before>\d*)(?<mark>[-+.)])/u;

const plain = (text: string) =>
  text
    .replaceAll(/[\s\p{Cc}]+/gu, " ")
    .trim()
    .replaceAll(MARKS, (mark) => mark.replaceAll(/./gu, String.raw`\$&`))
    .replace(LIST_MARK, String.raw`$<before>\$<mark>`);

const noteLink = (path: string) => {
  const target = path.replace(/\.md$/iu, "");
  const name = target.slice(target.lastIndexOf("/") + 1);

  // WARNING: a link can't hold these, so a note named with one is told in words.
  return /[#^[\]|]|%%/u.test(target) ? plain(name) : `[[${target}|${name}]]`;
};

/**
 * A page's text as a note, where a footnote on each sentence links the notes it rests on. A sentence
 * that names none of `paths` is left out, and null is answered when that leaves nothing.
 */
export const topicNote = (
  { introduction, sections }: TopicPage,
  { paths, topic, written }: { paths: readonly string[]; topic: string; written: string },
) => {
  const cited: string[] = [];

  const footnote = (path: string) => {
    const at = cited.indexOf(path);

    return `[^${String(at === -1 ? cited.push(path) : at + 1)}]`;
  };

  const paragraph = ({ sentences }: z.infer<typeof paragraphSchema>) =>
    sentences
      .flatMap(({ notes, text }) => {
        const rests = new Set(notes.flatMap((number) => paths[number - 1] ?? []));
        const words = plain(text);

        return rests.size === 0 || words === ""
          ? []
          : [`${words}${[...rests].map(footnote).join("")}`];
      })
      .join(" ");

  const blocks = [
    paragraph(introduction),
    ...sections.flatMap(({ heading, paragraphs }) => {
      const told = paragraphs.map(paragraph).filter((text) => text !== "");

      return told.length === 0 ? [] : [`## ${plain(heading)}`, ...told];
    }),
  ].filter((block) => block !== "");

  if (cited.length === 0) {
    return null;
  }

  const properties = stringify({ topic, written }, { lineWidth: 0 });
  const notes = cited.map((path, index) => `[^${String(index + 1)}]: ${noteLink(path)}`);

  return `---\n${properties}---\n\n${[...blocks, notes.join("\n")].join("\n\n")}\n`;
};
