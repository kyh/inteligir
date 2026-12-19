import { FILL_LIMITS } from "@repo/contract/items/link-fill";

const PARAGRAPH_SECONDS = 45;

const PARAGRAPH_CHARS = 700;

const SENTENCE = /[^.!?。！？]+(?:[.!?。！？]+["')\]]*|$)/gu;

const STAMPED = /^\[?(?<stamp>(?:\d{1,2}:)?\d{1,2}:\d{2})\]?\s*[-–—:]?\s*(?<words>.*)$/u;

const pad = (value: number) => String(value).padStart(2, "0");

export const timestampOf = (seconds: number) => {
  const whole = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor((whole % 3600) / 60);
  const rest = whole % 60;

  return hours > 0
    ? `${String(hours)}:${pad(minutes)}:${pad(rest)}`
    : `${String(minutes)}:${pad(rest)}`;
};

const oneLine = (text: string) => text.replaceAll(/\s+/gu, " ").trim();

const withinCap = (paragraphs: readonly string[]) => {
  const kept: string[] = [];
  let room: number = FILL_LIMITS.articleBytes;

  for (const paragraph of paragraphs) {
    room -= paragraph.length;

    if (room < 0) {
      break;
    }

    if (paragraph !== "") {
      kept.push(paragraph);
    }
  }

  return kept;
};

const textParagraphs = (text: string) => {
  const paragraphs: string[] = [];
  let open = "";

  for (const sentence of oneLine(text).match(SENTENCE) ?? []) {
    const next = oneLine(`${open} ${sentence}`);

    if (open !== "" && next.length > PARAGRAPH_CHARS) {
      paragraphs.push(open);
      open = oneLine(sentence);
    } else {
      open = next;
    }
  }

  return [...paragraphs, open];
};

export interface SpokenSegment {
  readonly text: string;
  readonly startSecond: number;
}

/** A recording's words as paragraphs about 45 s long, each led by the time it starts. */
export const spokenParagraphs = (segments: readonly SpokenSegment[], text: string) => {
  if (segments.length === 0) {
    return withinCap(textParagraphs(text));
  }

  const paragraphs: string[] = [];
  let start = 0;
  let open = "";

  for (const segment of segments) {
    const words = oneLine(segment.text);

    if (words === "") {
      continue;
    }

    if (open !== "" && segment.startSecond - start >= PARAGRAPH_SECONDS) {
      paragraphs.push(`${timestampOf(start)} ${open}`);
      open = "";
    }

    if (open === "") {
      start = segment.startSecond;
    }

    open = oneLine(`${open} ${words}`);
  }

  return withinCap(open === "" ? paragraphs : [...paragraphs, `${timestampOf(start)} ${open}`]);
};

/** A model's transcript, paragraphs apart by blank lines and led by `[m:ss]`, in the shape spokenParagraphs writes. */
export const stampedParagraphs = (transcript: string, none: string) => {
  if (transcript.trim() === none) {
    return [];
  }

  return withinCap(
    transcript.split(/\n\s*\n/u).map((part) => {
      const paragraph = oneLine(part);
      const stamped = STAMPED.exec(paragraph);

      return stamped?.groups === undefined
        ? paragraph
        : oneLine(`${stamped.groups.stamp ?? ""} ${stamped.groups.words ?? ""}`);
    }),
  );
};
