import { vaultToolsContract } from "@repo/contract/vault/engine-contract";
import { savePageContract } from "@repo/contract/vault/owner-contract";
import { mcp } from "@orpc/mcp";

const HINTS = {
  read: { idempotentHint: true, openWorldHint: false, readOnlyHint: true },
  change: { destructiveHint: false, openWorldHint: false },
  fetch: { destructiveHint: false, openWorldHint: true },
  destroy: { destructiveHint: true, openWorldHint: false },
} as const;

const tagTool = (effect: keyof typeof HINTS, name: string, title: string, description: string) =>
  mcp.tool({ annotations: { ...HINTS[effect], title }, description, name, title });

const { notes, syncStatus } = vaultToolsContract;

/** The vault's calls as an assistant's tools. */
export const vaultTools = {
  notes: {
    create: notes.create.meta(
      tagTool(
        "change",
        "create_note",
        "Create note",
        "Write a new note as Obsidian Markdown. Missing folders are made. Refused when the path is taken: edit that note instead.",
      ),
    ),
    delete: notes.delete.meta(
      tagTool(
        "destroy",
        "delete_note",
        "Delete note",
        "Delete one file from every device. Only when the person asked for it. They can bring it back in Obsidian, under Settings, Sync, Deleted files.",
      ),
    ),
    edit: notes.edit.meta(
      tagTool(
        "change",
        "edit_note",
        "Edit note",
        "Replace passages of a note. Each old text must match exactly one place, as read_note answered it. An empty old text adds the new text at the end. Refused when the note changed since `version` was read: read it again and retry.",
      ),
    ),
    list: notes.list.meta(
      tagTool(
        "read",
        "list_notes",
        "List notes",
        "List files, attachments included, the last changed first.",
      ),
    ),
    move: notes.move.meta(
      tagTool(
        "change",
        "move_note",
        "Move note",
        "Rename or move one file. Links to it in other notes are not rewritten: a link by name still works after a move between folders, and one to a renamed note needs editing.",
      ),
    ),
    read: notes.read.meta(
      tagTool(
        "read",
        "read_note",
        "Read note",
        "Read a note or another text file whole. Its `version` is what edit_note needs. A very long file is answered in parts: ask again from `next`.",
      ),
    ),
    search: notes.search.meta(
      tagTool(
        "read",
        "search_notes",
        "Search notes",
        "Find files whose name and text together hold every word, best match first, with the lines that matched.",
      ),
    ),
  },
  syncStatus: syncStatus.meta(
    tagTool(
      "read",
      "read_sync_status",
      "Read sync status",
      "Whether this copy is level with the person's devices, and whether it takes changes.",
    ),
  ),
};

/** The one tool the site answers by itself: it reads the page before the vault hears of it. */
export const savePageTool = savePageContract.meta(
  tagTool(
    "fetch",
    "save_page",
    "Save page",
    "Save a web page into the Bookmarks folder by its link: its text as Markdown, with its images. A link saved before answers the note it has. A page that can't be read, such as one behind a sign-in, is saved as its link alone.",
  ),
);
