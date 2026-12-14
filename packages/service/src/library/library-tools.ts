import { LIBRARY_TOOLS, isLibraryToolName } from "@repo/contract/library/agent-tools";
import type { LibraryToolName } from "@repo/contract/library/agent-tools";
import { libraryContract } from "@repo/contract/rpc/library-contract";
import { ProcedureContract } from "@orpc/contract";
import type { AnyProcedureContract } from "@orpc/contract";
import { getMcpToolMeta, mcp } from "@orpc/mcp";
import type { McpToolMeta } from "@orpc/mcp";
import { walkProcedureContractsSync } from "@orpc/server";
import type { AnyProcedure } from "@orpc/server";

const { agent, feeds, guide, items, organize, routines, search, tags, views } = libraryContract;

const HINTS = {
  read: { openWorldHint: false, readOnlyHint: true },
  add: { destructiveHint: false, openWorldHint: false },
  change: { destructiveHint: true, openWorldHint: false },
  repeatableChange: { destructiveHint: true, idempotentHint: true, openWorldHint: false },
  webWrite: { destructiveHint: false, idempotentHint: true, openWorldHint: true },
  restore: { destructiveHint: false, idempotentHint: true, openWorldHint: false },
} as const;

const tagTool = (
  name: LibraryToolName | "read_filing_rules" | "read_guide",
  title: string,
  description: string,
  extra?: McpToolMeta["_meta"],
) => {
  const effect = isLibraryToolName(name) ? LIBRARY_TOOLS[name] : "read";

  const meta = {
    annotations: { ...HINTS[effect], title },
    description,
    name,
    title,
  };

  return mcp.tool(extra === undefined ? meta : { ...meta, _meta: extra });
};

export const libraryTools = {
  ...libraryContract,
  agent: {
    ...agent,
    rules: agent.rules.meta(
      tagTool(
        "read_filing_rules",
        "Read the filing rules",
        "Answers the person's filing rules: their own words on where new saves go and how they are tagged, which the library follows when it files a save. null when they wrote none.",
      ),
    ),
    setRules: agent.setRules.meta(
      tagTool(
        "set_filing_rules",
        "Set the filing rules",
        "Replaces the person's filing rules, their own words on where new saves go and how they are tagged, which the library follows when it files each new save. Write the whole rules, keeping what still holds of the ones there; empty clears them.",
      ),
    ),
  },
  feeds: {
    ...feeds,
    check: feeds.check.meta(
      tagTool(
        "check_feed",
        "Check a feed now",
        "Checks a followed feed for new posts now instead of waiting for its next hourly check; new posts are saved within a minute.",
      ),
    ),
    follow: feeds.follow.meta(
      tagTool(
        "follow_feed",
        "Follow a feed",
        "Follows a feed: a site or its RSS, Atom or JSON feed, a YouTube channel or playlist, or an Are.na channel. Its newest posts are saved as links within the hour and new ones as they appear, filed under the parent given or left in no folder. Following one already followed only changes where its posts are filed.",
      ),
    ),
    list: feeds.list.meta(
      tagTool(
        "list_feeds",
        "List followed feeds",
        "Lists the feeds the library follows: each one's id, title, kind, address, where its posts are filed, how many it has saved, when it was last checked and why that check failed, if it did.",
      ),
    ),
    unfollow: feeds.unfollow.meta(
      tagTool(
        "unfollow_feed",
        "Unfollow a feed",
        "Stops following a feed. The posts it already saved stay in the library.",
      ),
    ),
  },
  guide: guide.meta(
    tagTool(
      "read_guide",
      "Read the writing guide",
      "Answers how this library's notes are written, as markdown: the exact spelling of each block beyond plain markdown (links between items, dates, formulas, callouts, tabs, toggles, columns, charts, canvases and HTML), how an item's text reads, and how items are saved, filed and tagged. A block spelled wrong is kept as literal text with no error, so read this before create_note or edit_item writes one.",
    ),
  ),
  items: {
    ...items,
    createFolder: items.createFolder.meta(
      tagTool(
        "create_folder",
        "Create a folder or list",
        "Creates an empty folder, or a list whose notes are grouped by a select property, titled and filed under a parent folder or at the top. A note or save goes into it with organize_items.",
      ),
    ),
    createNote: items.createNote.meta(
      tagTool(
        "create_note",
        "Create a note",
        "Creates a note from markdown, optionally titled, tagged and filed under a parent: a folder, list or note by its id, or a folder path made when new. A link to another item is written [Title](mention:id), or [[Title]] for the one item so titled.",
      ),
    ),
    delete: items.delete.meta(
      tagTool(
        "delete_items",
        "Move items to Deleted",
        "Moves items to Deleted, where the person can restore them. The answer names the ids that matched nothing.",
      ),
    ),
    purge: items.purge.meta(
      tagTool(
        "purge_items",
        "Delete items forever",
        "Deletes items in Deleted forever, with their files: they leave Deleted and stop counting toward storage. Undo this turn brings them back to Deleted for seven days; after that they are gone. Purge only what the person asked to delete forever, such as emptying Deleted.",
      ),
    ),
    refresh: items.refresh.meta(
      tagTool(
        "refresh_item",
        "Read an item again",
        "Reads a saved page again from the web, or a picture's, PDF's or recording's text again, in the background, replacing what was read before. The person's own note on it stays.",
      ),
    ),
    related: items.related.meta(
      tagTool(
        "find_related",
        "Find related items",
        "Finds the items closest in meaning to one item, closest first, by what they say rather than by shared words or tags.",
      ),
    ),
    restore: items.restore.meta(
      tagTool(
        "restore_items",
        "Restore items",
        "Brings items back from Deleted to where they were. A saved link whose address a live item now holds stays in Deleted, answered under addressHeld.",
      ),
    ),
    saveLinks: items.saveLinks.meta(
      tagTool(
        "save_links",
        "Save many links",
        "Saves up to 100 web addresses in one write, each optionally titled, tagged, filed, with a note and the date it was first saved: the way to bring in bookmarks or a list of links exported from elsewhere. Pages are read in the background; an address already held is answered unchanged.",
      ),
    ),
    setList: items.setList.meta(
      tagTool(
        "set_list",
        "Set a list's properties",
        "Sets a list's properties (text, url or select with its options) and the select it groups its notes by, replacing its settings; renames move the values its items hold. Set an item's values with organize_items.",
      ),
    ),
    edit: items.edit.meta(
      tagTool(
        "edit_item",
        "Edit an item",
        "Changes an item's note by exact passages of its markdown, as read_item returned it. Each old text must stand exactly once in the note as it is now, and an empty old text adds its new text after the note; other passages, and anything written there meanwhile, are left as they are. A saved page's article is the page as it was read, and no edit changes it. New text links another item as [Title](mention:id), or [[Title]] for the one item so titled.",
      ),
    ),
    list: items.list.meta(
      tagTool(
        "list_items",
        "List items",
        "Lists items by folder, tag, kind, pin, inbox, site, saved date or highlights, or those in Deleted, newest saved first unless sorted otherwise, 50 at most per page, with a cursor for the next. An item's tags include each #tag written in its text, which organize_items cannot remove: only edit_item takes one out of the text.",
      ),
    ),
    organize: items.organize.meta(
      tagTool(
        "organize_items",
        "Organize items",
        "Adds and removes tags, files under a parent (a folder, list or note by its id, or a folder path made when new), pins or unpins, marks inbox items done or snoozes them, sets list properties such as a status, and renames, for one or more items in one write. A #tag written in an item's text, which its answer and list_items name among the item's tags, stays after a remove: only edit_item takes one out of the text.",
      ),
    ),
    read: items.read.meta(
      tagTool(
        "read_item",
        "Read an item",
        "Reads an item: its fields, a page of its text as markdown from a block position, and the items it links to and from. Links to other items are written [Title](mention:id). Its tags are those organize_items adds and removes; a #tag written in its text, which list_items also names among an item's tags, changes only by edit_item.",
        { "anthropic/maxResultSizeChars": 100_000 },
      ),
    ),
    saveLink: items.saveLink.meta(
      tagTool(
        "save_link",
        "Save a link",
        "Saves a web address as an item, optionally titled, tagged, filed and with a note; the page is read in the background. A link the library already holds answers that item unchanged; tag or file it with organize_items.",
      ),
    ),
  },
  organize: {
    ...organize,
    outline: organize.outline.meta(
      tagTool(
        "list_tags_and_folders",
        "List tags and folders",
        "Lists the folders and lists as a tree, every tag, each with how many items it holds, and the saved views.",
      ),
    ),
  },
  tags: {
    ...tags,
    remove: tags.remove.meta(
      tagTool(
        "delete_tag",
        "Delete a tag",
        "Takes a tag off every item that has it, including each #tag written in an item's text, where the word stays without its #. Tags nested under it stay. The answer counts the items changed.",
      ),
    ),
    rename: tags.rename.meta(
      tagTool(
        "rename_tag",
        "Rename a tag",
        "Renames a tag on every item that has it, with the tags nested under it, including each #tag written in an item's text. Renaming to a tag that already exists merges the two. The answer counts the items changed.",
      ),
    ),
  },
  routines: {
    ...routines,
    list: routines.list.meta(
      tagTool(
        "list_routines",
        "List routines",
        "Lists the routines: jobs the agent runs on its own on a schedule, with nobody watching. Each one's id, name, instruction, when it runs and in which time zone, whether it is paused, when it runs next, and how its last run went.",
      ),
    ),
    remove: routines.remove.meta(
      tagTool(
        "delete_routine",
        "Delete a routine",
        "Deletes a routine for good, with its record of past runs. What its runs already wrote stays in the library.",
      ),
    ),
    save: routines.save.meta(
      tagTool(
        "save_routine",
        "Create or change a routine",
        "Creates a routine: an instruction the agent carries out on its own, daily at a time on chosen weekdays or every few hours. Each run is a conversation of its own that changes the library directly, with nobody to answer questions, so write the instruction to stand alone. Given a routine's id, it changes that routine instead, replacing every field, so pass the ones to keep as list_routines gave them. A routine keeps its paused state across a change.",
      ),
    ),
    setPaused: routines.setPaused.meta(
      tagTool(
        "pause_routine",
        "Pause or resume a routine",
        "Pauses a routine so it stops running until resumed, or resumes it. A resumed routine runs at its next time from now and skips the runs it missed.",
      ),
    ),
  },
  views: {
    ...views,
    remove: views.remove.meta(
      tagTool(
        "delete_view",
        "Delete a saved view",
        "Deletes a saved view. The items it showed stay as they are.",
      ),
    ),
    save: views.save.meta(
      tagTool(
        "save_view",
        "Save a view",
        "Saves a named view in the sidebar: a scope (everything, the inbox, a tag or a folder), with optional kinds, search words and filters for site, saved within a day, week, month or year, and highlights. Given a saved view's id, it replaces that view.",
      ),
    ),
  },
  search: search.meta(
    tagTool(
      "search_library",
      "Search the library",
      "Searches item titles, notes and saved articles, with optional kind, tag, folder, site, highlight and saved-date filters, best matches first, with a cursor for the next page.",
    ),
  ),
};

/** The MCP tool meta on a walked or routed procedure; `ProcedureContract`'s `instanceof` admits both. */
export const toolMetaOf = (procedure: AnyProcedureContract | AnyProcedure) =>
  procedure instanceof ProcedureContract ? getMcpToolMeta(procedure) : undefined;

export interface TaggedRow {
  readonly path: readonly string[];
  readonly tool: McpToolMeta;
}

export const TAGGED_ROWS: readonly TaggedRow[] = (() => {
  const rows: TaggedRow[] = [];
  walkProcedureContractsSync(libraryTools, (contract, path) => {
    const tool = toolMetaOf(contract);

    if (tool !== undefined) {
      rows.push({ path, tool });
    }
  });

  return rows;
})();
