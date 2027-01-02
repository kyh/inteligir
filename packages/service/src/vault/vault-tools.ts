import { vaultToolsContract } from "@repo/contract/vault/tools-contract";
import { mcp } from "@orpc/mcp";
import { implement } from "@orpc/server";

import { saveLink } from "../pages/save-web-page.ts";
import { listAccessKeys } from "./access-keys.ts";
import {
  createNote,
  deleteNote,
  editNote,
  listNotes,
  moveNote,
  readNote,
  relatedNotes,
  searchNotes,
} from "./notes.ts";
import { sayRefusals } from "./say-refusals.ts";
import { countFiles } from "./vault-store.ts";

const HINTS = {
  read: { idempotentHint: true, openWorldHint: false, readOnlyHint: true },
  change: { destructiveHint: false, openWorldHint: false },
  fetch: { destructiveHint: false, openWorldHint: true },
  destroy: { destructiveHint: true, openWorldHint: false },
} as const;

const tagTool = (effect: keyof typeof HINTS, name: string, title: string, description: string) =>
  mcp.tool({ annotations: { ...HINTS[effect], title }, description, name, title });

const { notes, savePage, syncStatus } = vaultToolsContract;

const vaultTools = {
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
        "Delete one file from every device. Only when the person asked for it. They can bring it back in Obsidian, from its trash or under Settings, File recovery.",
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
        "List files, the last changed first. Pictures, PDFs and other attachments are listed too, but only text can be read.",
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
    related: notes.related.meta(
      tagTool(
        "read",
        "find_related_notes",
        "Find related notes",
        "Notes about the same things as one note, the nearest first, whether or not they link to it or share its words. Works once the person has turned on search by meaning, in the Inteligir plugin's settings in Obsidian. While `ready` is false some notes are still being read, and more may turn up: ask again in a minute.",
      ),
    ),
    search: notes.search.meta(
      tagTool(
        "read",
        "search_notes",
        "Search notes",
        "Find files whose name and text together hold every word, best match first, with the lines that matched. Once the person has turned on search by meaning, it also finds notes that say the same in other words, so ask in a phrase or a question.",
      ),
    ),
  },
  savePage: savePage.meta(
    tagTool(
      "fetch",
      "save_page",
      "Save page",
      "Save a web page into the Bookmarks folder by its link: its text as Markdown, with its images. A link saved before answers the note it has. A page that can't be read, such as one behind a sign-in, is saved as its link alone.",
    ),
  ),
  syncStatus: syncStatus.meta(
    tagTool(
      "read",
      "read_sync_status",
      "Read sync status",
      "The person's devices with Obsidian connected, and when each last synced. A device takes changes from here only while Obsidian's window is showing on it, so an old time can mean the window is covered. A change made on a device reaches here while Obsidian is open on it.",
    ),
  ),
};

interface ToolContext {
  readonly userId: string;
}

const os = implement(vaultTools).$context<ToolContext>().use(sayRefusals);

/** The vault's calls as an assistant's tools. */
export const vaultToolsRouter = {
  notes: {
    create: os.notes.create.handler(
      async ({ context, input }) => await createNote(context.userId, input.path, input.text),
    ),
    delete: os.notes.delete.handler(
      async ({ context, input }) => await deleteNote(context.userId, input.path),
    ),
    edit: os.notes.edit.handler(
      async ({ context, input }) => await editNote(context.userId, input.path, input),
    ),
    list: os.notes.list.handler(
      async ({ context, input }) => await listNotes(context.userId, input.folder, input.limit),
    ),
    move: os.notes.move.handler(
      async ({ context, input }) => await moveNote(context.userId, input.from, input.to),
    ),
    read: os.notes.read.handler(
      async ({ context, input }) => await readNote(context.userId, input.path, input.from),
    ),
    related: os.notes.related.handler(
      async ({ context, input }) => await relatedNotes(context.userId, input.path, input.limit),
    ),
    search: os.notes.search.handler(async ({ context, input }) => ({
      hits: await searchNotes(context.userId, input),
    })),
  },
  savePage: os.savePage.handler(
    async ({ context, input }) => await saveLink(context.userId, input),
  ),
  syncStatus: os.syncStatus.handler(async ({ context }) => {
    const keys = await listAccessKeys(context.userId);

    return {
      devices: keys
        .filter(({ kind }) => kind === "sync")
        .map(({ name, usedAt }) => ({ lastSyncedAt: usedAt?.toISOString() ?? null, name })),
      files: await countFiles(context.userId),
    };
  }),
};
