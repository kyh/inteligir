export const IMPORT_SOURCES = ["raindrop", "markdown"] as const;

export type ImportSource = (typeof IMPORT_SOURCES)[number];

interface ImportPick {
  readonly accept: string;
  readonly label: string;
  readonly title: string;
  readonly hint: string;
}

export const IMPORT_PICKS: Readonly<Record<ImportSource, ImportPick>> = {
  markdown: {
    accept: ".zip,application/zip",
    hint: "Markdown files in a zip, their folders kept.",
    label: "Import a zip of notes…",
    title: "A zip of notes",
  },
  raindrop: {
    accept: ".csv,text/csv",
    hint: "The CSV Raindrop exports, its collections as folders.",
    label: "Import from Raindrop…",
    title: "Raindrop",
  },
};
