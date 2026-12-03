import type { LibraryToolName } from "@repo/contract/library/agent-tools";
import { libraryContract } from "@repo/contract/rpc/library-contract";
import { getMcpToolMeta, mcp } from "@orpc/mcp";
import type { McpToolMeta } from "@orpc/mcp";
import { walkProcedureContractsSync } from "@orpc/server";

const { feeds, guide, items, organize, routines, search, tags } = libraryContract;

const READ = { openWorldHint: false, readOnlyHint: true } as const;
const ADDS = { destructiveHint: false, openWorldHint: false } as const;
const CHANGES = { destructiveHint: true, openWorldHint: false } as const;

type ToolTag = McpToolMeta & { readonly name: LibraryToolName };

const tagTool = ({ annotations, ...meta }: ToolTag) =>
  mcp.tool({ ...meta, annotations: { ...annotations, title: meta.title } });

export const libraryTools = {
  ...libraryContract,
  feeds: {
    ...feeds,
    follow: feeds.follow.meta(
      tagTool({
        annotations: { destructiveHint: false, idempotentHint: true, openWorldHint: true },
        description:
          "Follows a feed: a site or its RSS, Atom or JSON feed, a YouTube channel or playlist, or an Are.na channel. Its newest posts are saved as links within the hour and new ones as they appear, filed under the parent given or left in no folder. Following one already followed only changes where its posts are filed.",
        name: "follow_feed",
        title: "Follow a feed",
      }),
    ),
    list: feeds.list.meta(
      tagTool({
        annotations: READ,
        description:
          "Lists the feeds the library follows: each one's id, title, kind, address, where its posts are filed, how many it has saved, when it was last checked and why that check failed, if it did.",
        name: "list_feeds",
        title: "List followed feeds",
      }),
    ),
    unfollow: feeds.unfollow.meta(
      tagTool({
        annotations: { ...CHANGES, idempotentHint: true },
        description: "Stops following a feed. The posts it already saved stay in the library.",
        name: "unfollow_feed",
        title: "Unfollow a feed",
      }),
    ),
  },
  guide: guide.meta(
    mcp.tool({
      annotations: { ...READ, title: "Read the writing guide" },
      description:
        "Answers how this library's notes are written, as markdown: the exact spelling of each block beyond plain markdown (links between items, dates, formulas, callouts, tabs, toggles, columns, charts, canvases and HTML), how an item's text reads, and how items are saved, filed and tagged. A block spelled wrong is kept as literal text with no error, so read this before create_note or edit_item writes one.",
      name: "read_guide",
      title: "Read the writing guide",
    }),
  ),
  items: {
    ...items,
    createNote: items.createNote.meta(
      tagTool({
        annotations: ADDS,
        description:
          "Creates a note from markdown, optionally titled, tagged and filed under a parent: a folder, list or note by its id, or a folder path made when new. A link to another item is written [Title](mention:id), or [[Title]] for the one item so titled.",
        name: "create_note",
        title: "Create a note",
      }),
    ),
    delete: items.delete.meta(
      tagTool({
        annotations: { ...CHANGES, idempotentHint: true },
        description:
          "Moves items to Deleted, where the person can restore them. The answer names the ids that matched nothing.",
        name: "delete_items",
        title: "Move items to Deleted",
      }),
    ),
    edit: items.edit.meta(
      tagTool({
        annotations: CHANGES,
        description:
          "Changes an item's note by exact passages of its markdown, as read_item returned it. Each old text must stand exactly once in the note as it is now, and an empty old text adds its new text after the note; other passages, and anything written there meanwhile, are left as they are. A saved page's article is the page as it was read, and no edit changes it. New text links another item as [Title](mention:id), or [[Title]] for the one item so titled.",
        name: "edit_item",
        title: "Edit an item",
      }),
    ),
    list: items.list.meta(
      tagTool({
        annotations: READ,
        description:
          "Lists items by folder, tag, kind or pin, newest saved first unless sorted otherwise, 50 at most per page, with a cursor for the next. An item's tags include each #tag written in its text, which organize_items cannot remove: only edit_item takes one out of the text.",
        name: "list_items",
        title: "List items",
      }),
    ),
    organize: items.organize.meta(
      tagTool({
        annotations: { ...CHANGES, idempotentHint: true },
        description:
          "Adds and removes tags, files under a parent (a folder, list or note by its id, or a folder path made when new), pins or unpins, and renames, for one or more items in one write. A #tag written in an item's text, which its answer and list_items name among the item's tags, stays after a remove: only edit_item takes one out of the text.",
        name: "organize_items",
        title: "Organize items",
      }),
    ),
    read: items.read.meta(
      tagTool({
        _meta: { "anthropic/maxResultSizeChars": 100_000 },
        annotations: READ,
        description:
          "Reads an item: its fields, a page of its text as markdown from a block position, and the items it links to and from. Links to other items are written [Title](mention:id). Its tags are those organize_items adds and removes; a #tag written in its text, which list_items also names among an item's tags, changes only by edit_item.",
        name: "read_item",
        title: "Read an item",
      }),
    ),
    saveLink: items.saveLink.meta(
      tagTool({
        annotations: { destructiveHint: false, idempotentHint: true, openWorldHint: true },
        description:
          "Saves a web address as an item, optionally titled, tagged, filed and with a note; the page is read in the background. A link the library already holds answers that item unchanged; tag or file it with organize_items.",
        name: "save_link",
        title: "Save a link",
      }),
    ),
  },
  organize: {
    ...organize,
    outline: organize.outline.meta(
      tagTool({
        annotations: READ,
        description:
          "Lists the folders and lists as a tree, and every tag, each with how many items it holds.",
        name: "list_tags_and_folders",
        title: "List tags and folders",
      }),
    ),
  },
  tags: {
    ...tags,
    remove: tags.remove.meta(
      tagTool({
        annotations: { ...CHANGES, idempotentHint: true },
        description:
          "Takes a tag off every item that has it, including each #tag written in an item's text, where the word stays without its #. Tags nested under it stay. The answer counts the items changed.",
        name: "delete_tag",
        title: "Delete a tag",
      }),
    ),
    rename: tags.rename.meta(
      tagTool({
        annotations: { ...CHANGES, idempotentHint: true },
        description:
          "Renames a tag on every item that has it, with the tags nested under it, including each #tag written in an item's text. Renaming to a tag that already exists merges the two. The answer counts the items changed.",
        name: "rename_tag",
        title: "Rename a tag",
      }),
    ),
  },
  routines: {
    ...routines,
    list: routines.list.meta(
      tagTool({
        annotations: READ,
        description:
          "Lists the routines: jobs the agent runs on its own on a schedule or after new saves, with nobody watching. Each one's id, name, instruction, when it runs and in which time zone, whether it is paused, when it runs next, and how its last run went.",
        name: "list_routines",
        title: "List routines",
      }),
    ),
    remove: routines.remove.meta(
      tagTool({
        annotations: { ...CHANGES, idempotentHint: true },
        description:
          "Deletes a routine for good, with its record of past runs. What its runs already wrote stays in the library.",
        name: "delete_routine",
        title: "Delete a routine",
      }),
    ),
    save: routines.save.meta(
      tagTool({
        annotations: { ...CHANGES, idempotentHint: true },
        description:
          "Creates a routine: an instruction the agent carries out on its own, daily at a time on chosen weekdays, every few hours, or after new links, pages or files are saved. Each run is a conversation of its own that changes the library directly, with nobody to answer questions, so write the instruction to stand alone. Given a routine's id, it changes that routine instead, replacing every field, so pass the ones to keep as list_routines gave them. A routine keeps its paused state across a change.",
        name: "save_routine",
        title: "Create or change a routine",
      }),
    ),
    setPaused: routines.setPaused.meta(
      tagTool({
        annotations: { ...CHANGES, idempotentHint: true },
        description:
          "Pauses a routine so it stops running until resumed, or resumes it. A resumed routine runs at its next time from now and skips the runs it missed.",
        name: "pause_routine",
        title: "Pause or resume a routine",
      }),
    ),
  },
  search: search.meta(
    tagTool({
      annotations: READ,
      description:
        "Searches item titles, notes and saved articles, with optional kind, tag, folder and saved-date filters, best matches first, with a cursor for the next page.",
      name: "search_library",
      title: "Search the library",
    }),
  ),
};

export interface TaggedRow {
  readonly path: readonly string[];
  readonly tool: McpToolMeta;
}

export const TAGGED_ROWS: readonly TaggedRow[] = (() => {
  const rows: TaggedRow[] = [];
  walkProcedureContractsSync(libraryTools, (contract, path) => {
    const tool = getMcpToolMeta(contract);

    if (tool !== undefined) {
      rows.push({ path, tool });
    }
  });

  return rows;
})();
