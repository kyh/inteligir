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
    accept: ".zip,.md,.markdown,.csv,.html,.htm",
    hint: "A zip of a folder of notes, or a workspace export, with its folders, folder notes and attachments kept. Or one Markdown, CSV or web page file: a CSV becomes a folder with a note for each row.",
    label: "Import notes or files…",
    title: "Notes and files",
  },
  raindrop: {
    accept: ".csv,text/csv",
    hint: "The CSV Raindrop exports, its collections as folders.",
    label: "Import from Raindrop…",
    title: "Raindrop",
  },
};
