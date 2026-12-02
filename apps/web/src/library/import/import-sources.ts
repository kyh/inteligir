export const IMPORT_SOURCES = [
  "raindrop",
  "bookmarks",
  "markdown",
  "mymind",
  "x-likes",
  "instagram",
  "reddit",
  "youtube",
] as const;

export type ImportSource = (typeof IMPORT_SOURCES)[number];

interface ImportPick {
  readonly accept: string;
  readonly label: string;
  readonly title: string;
  readonly hint: string;
}

export const IMPORT_PICKS: Readonly<Record<ImportSource, ImportPick>> = {
  bookmarks: {
    accept: ".html,.htm,text/html",
    hint: "The HTML file any browser exports its bookmarks as.",
    label: "Import browser bookmarks…",
    title: "Browser bookmarks",
  },
  instagram: {
    accept: ".zip,.json,application/zip,application/json",
    hint: "Your saved posts from Instagram's download of your information, in JSON, its collections as folders.",
    label: "Import Instagram saved posts…",
    title: "Instagram saved",
  },
  markdown: {
    accept: ".zip,application/zip",
    hint: "Markdown files in a zip, their folders kept.",
    label: "Import a zip of notes…",
    title: "A zip of notes",
  },
  mymind: {
    accept: ".zip,.csv,application/zip,text/csv",
    hint: "The export mymind saves: its links as saved pages and its notes as notes, tags kept.",
    label: "Import from mymind…",
    title: "mymind",
  },
  raindrop: {
    accept: ".csv,text/csv",
    hint: "The CSV Raindrop exports, its collections as folders.",
    label: "Import from Raindrop…",
    title: "Raindrop",
  },
  reddit: {
    accept: ".zip,.csv,application/zip,text/csv",
    hint: "Your saved posts and comments from Reddit's data download.",
    label: "Import Reddit saved posts…",
    title: "Reddit saved",
  },
  "x-likes": {
    accept: ".zip,.js,application/zip,text/javascript",
    hint: "The posts you liked, from the archive of your data X emails you.",
    label: "Import X likes…",
    title: "X likes",
  },
  youtube: {
    accept: ".zip,.csv,application/zip,text/csv",
    hint: "Your playlists from a Google Takeout of YouTube, Watch later and Liked videos among them, each as a folder.",
    label: "Import YouTube playlists…",
    title: "YouTube playlists",
  },
};
