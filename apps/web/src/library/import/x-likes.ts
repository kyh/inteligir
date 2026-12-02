import { z } from "zod";

import { bookmarkRow } from "./bookmark-plan.ts";
import type { BookmarkParse, BookmarkRow } from "./bookmark-plan.ts";
import { bookmarkReader } from "./bookmark-reader.ts";
import { exportFiles } from "./export-files.ts";
import type { ExportFile } from "./export-files.ts";

type LikesParse = BookmarkParse<"not-likes">;

const LIKES_FILE = /(?:^|\/)like(?:-part\d+)?\.js(?:on)?$/iu;

const TWITTER_EPOCH_MS = 1_288_834_974_657n;

const SEQUENCE_SPAN = 4_194_304n;

const TITLE_MAX = 120;

const likesSchema = z.array(
  z.object({
    like: z.object({
      fullText: z.string().optional(),
      tweetId: z.string().regex(/^\d{1,20}$/u),
    }),
  }),
);

const isLikesFile = (path: string) => LIKES_FILE.test(path);

const arrayOf = (text: string) => {
  const start = text.indexOf("[");

  if (start === -1) {
    return null;
  }

  try {
    const parsed = likesSchema.safeParse(JSON.parse(text.slice(start)));

    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
};

const postedAt = (tweetId: string) => {
  const ms = BigInt(tweetId) / SEQUENCE_SPAN + TWITTER_EPOCH_MS;

  return ms > TWITTER_EPOCH_MS ? new Date(Number(ms)).toISOString() : null;
};

const titleOf = (text: string) => {
  const line = text.replaceAll(/\s+/gu, " ").trim();

  return line.length > TITLE_MAX ? `${line.slice(0, TITLE_MAX - 1).trimEnd()}…` : line;
};

export const parseXLikes = (files: readonly ExportFile[] | null) => {
  const likes = (files ?? []).map(({ text }) => arrayOf(text));

  if (likes.every((each) => each === null)) {
    return { ok: false, reason: "not-likes" } satisfies LikesParse;
  }

  const rows = likes.flatMap((each) =>
    (each ?? []).map(
      ({ like }) =>
        bookmarkRow({
          created: postedAt(like.tweetId),
          excerpt: like.fullText ?? "",
          folder: ["X likes"],
          title: titleOf(like.fullText ?? ""),
          url: `https://x.com/i/web/status/${like.tweetId}`,
        }) satisfies BookmarkRow,
    ),
  );

  return rows.length === 0
    ? ({ ok: false, reason: "empty" } satisfies LikesParse)
    : ({ ok: true, rows, skipped: 0 } satisfies LikesParse);
};

export const readXLikes = bookmarkReader({
  parse: async (file) => parseXLikes(await exportFiles(file, isLikesFile)),
  unreadable: {
    empty: "This archive has no likes in it.",
    "not-likes":
      "This isn't an X archive with likes in it. On X, open Settings › Your account › Download an archive of your data, then choose the zip it emails you, or the like.js inside its data folder.",
  },
});
