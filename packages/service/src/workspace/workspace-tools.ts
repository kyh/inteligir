import { CONNECTOR_TOOLS, WORKSPACE_TOOLS } from "@repo/contract/workspace/agent-tools";
import { workspaceContract } from "@repo/contract/rpc/workspace-contract";
import { ProcedureContract } from "@orpc/contract";
import type { AnyProcedureContract } from "@orpc/contract";
import { getMcpToolMeta, mcp } from "@orpc/mcp";
import type { McpToolMeta } from "@orpc/mcp";
import { walkProcedureContractsSync } from "@orpc/server";
import type { AnyProcedure } from "@orpc/server";

const {
  agent,
  aiReading,
  automations,
  guide,
  files,
  listing,
  organize,
  properties,
  routines,
  search,
  views,
} = workspaceContract;

const HINTS = {
  read: { openWorldHint: false, readOnlyHint: true },
  add: { destructiveHint: false, openWorldHint: false },
  change: { destructiveHint: true, openWorldHint: false },
  repeatableChange: { destructiveHint: true, idempotentHint: true, openWorldHint: false },
  webWrite: { destructiveHint: false, idempotentHint: true, openWorldHint: true },
  restore: { destructiveHint: false, idempotentHint: true, openWorldHint: false },
} as const;

const EFFECTS = { ...WORKSPACE_TOOLS, ...CONNECTOR_TOOLS };

const tagTool = (
  name: keyof typeof EFFECTS,
  title: string,
  description: string,
  extra?: McpToolMeta["_meta"],
) => {
  const meta = {
    annotations: { ...HINTS[EFFECTS[name]], title },
    description,
    name,
    title,
  };

  return mcp.tool(extra === undefined ? meta : { ...meta, _meta: extra });
};

export const workspaceTools = {
  ...workspaceContract,
  agent: {
    ...agent,
    rules: agent.rules.meta(
      tagTool(
        "read_filing_rules",
        "Read the filing rules",
        "Answers the person's filing rules: their own words on which folder a file belongs in. The built-in agent follows them when it files, and the browser extension when it suggests a folder for a save. null when they wrote none.",
      ),
    ),
    setEnabled: agent.setEnabled.meta(
      tagTool(
        "set_agent",
        "Turn the built-in agent on or off",
        "Turns the workspace's built-in agent on or off. Off, it answers nobody: a turn under way stops, and routines don't run until it is on again. Change it only when the person asks.",
      ),
    ),
    status: agent.status.meta(
      tagTool(
        "read_agent",
        "Check the built-in agent",
        "Answers whether the workspace's built-in agent is on, how many turns it has left today, routine runs included, and when that count starts over, as ms since 1970.",
      ),
    ),
    setRules: agent.setRules.meta(
      tagTool(
        "set_filing_rules",
        "Set the filing rules",
        "Replaces the person's filing rules, their own words on which folder a file belongs in, which the built-in agent follows when it files and the browser extension when it suggests a folder for a save. Write the whole rules, keeping what still holds of the ones there; empty clears them.",
      ),
    ),
  },
  aiReading: {
    setEnabled: aiReading.setEnabled.meta(
      tagTool(
        "set_ai_reading",
        "Turn AI reading on or off",
        "Turns AI reading on or off. On, models read what the person saves and searches for, so search matches by meaning and finds the words in pictures, recordings and YouTube videos. Off, search matches words only and new pictures and recordings go unread; turning it on again reads what was passed over. It decides what is sent to model providers, so change it only when the person asks.",
      ),
    ),
    status: aiReading.status.meta(
      tagTool(
        "read_ai_reading",
        "Check AI reading",
        "Answers whether AI reading is on: whether models read files and searches, so search matches by meaning and finds the words in pictures, recordings and YouTube videos.",
      ),
    ),
  },
  guide: guide.meta(
    tagTool(
      "read_guide",
      "Read the writing guide",
      "Answers how this workspace's notes are written, as markdown: the exact spelling of each block beyond plain markdown (links between files, dates, formulas, callouts, tabs, toggles, columns, charts, canvases and HTML), how a file's text reads, and how pages are saved and files are filed. A block spelled wrong is kept as literal text with no error, so read this before create_note or edit_file writes one.",
    ),
  ),
  files: {
    ...files,
    createFolder: files.createFolder.meta(
      tagTool(
        "create_folder",
        "Create a folder",
        "Creates an empty folder, titled and filed under a parent folder or at the top. Files go into it with organize_files; save_view gives it a table, board or other view of its files.",
      ),
    ),
    createNote: files.createNote.meta(
      tagTool(
        "create_note",
        "Create a note",
        "Creates a note from markdown, optionally titled and filed under a parent: a folder by its id, or a folder path made when new. A link to another file is written [Title](mention:id), or [[Title]] for the one file so titled.",
      ),
    ),
    delete: files.delete.meta(
      tagTool(
        "delete_files",
        "Move files to Deleted",
        "Moves files to Deleted, where the person can restore them. A folder goes with everything in it, and restore_files on it brings back what went with it. The answer names every file that went, and the ids that matched nothing.",
      ),
    ),
    purge: files.purge.meta(
      tagTool(
        "purge_files",
        "Delete files forever",
        "Deletes files in Deleted forever, with their attachments, and a folder with everything deleted with it: they leave Deleted and stop counting toward storage. Undo this turn brings them back to Deleted for seven days; after that they are gone. Purge only what the person asked to delete forever, such as emptying Deleted.",
      ),
    ),
    duplicate: files.duplicate.meta(
      tagTool(
        "duplicate_file",
        "Copy a file or folder",
        "Copies a note or file with its text, properties and attachments, or a folder with everything in it, beside the original or under another parent, optionally retitled. To make a note from a template note, copy the template into the folder it belongs in and give it its title. Saved links are not copied: the workspace keeps one file per address.",
      ),
    ),
    refresh: files.refresh.meta(
      tagTool(
        "refresh_file",
        "Read a file again",
        "Reads a saved page again from the web, or a picture's, PDF's or recording's text again, in the background, replacing what was read before. The person's own note on it stays.",
      ),
    ),
    related: files.related.meta(
      tagTool(
        "find_related",
        "Find related files",
        "Finds the files closest in meaning to one file, closest first, by what they say rather than by shared words.",
      ),
    ),
    restore: files.restore.meta(
      tagTool(
        "restore_files",
        "Restore files",
        "Brings files back from Deleted to where they were, and with a folder what was deleted with it. A saved link whose address a live file now holds stays in Deleted, answered under addressHeld.",
      ),
    ),
    saveLinks: files.saveLinks.meta(
      tagTool(
        "save_links",
        "Save many links",
        "Saves up to 100 web addresses in one write, each optionally titled, filed, with a note and the date it was first saved: the way to bring in bookmarks or a list of links exported from elsewhere. Pages are read in the background; an address already held is answered unchanged.",
      ),
    ),
    edit: files.edit.meta(
      tagTool(
        "edit_file",
        "Edit a file",
        "Changes a file's note by exact passages of its markdown, as read_file returned it. Each old text must stand exactly once in the note as it is now, and an empty old text adds its new text after the note; other passages, and anything written there meanwhile, are left as they are. The text read from a PDF, picture or recording is the file as it was read, and no edit changes it; a saved page's article is its Article attachment. New text links another file as [Title](mention:id), or [[Title]] for the one file so titled.",
      ),
    ),
    list: files.list.meta(
      tagTool(
        "list_files",
        "List files",
        "Lists files by folder, kind, pin, site or saved date, or those in Deleted, newest saved first unless sorted otherwise, 50 at most per page, with a cursor for the next.",
      ),
    ),
    organize: files.organize.meta(
      tagTool(
        "organize_files",
        "Organize files",
        "Files under a parent (a folder by its id, or a folder path made when new), pins or unpins, sets properties such as a status, and renames, for one or more files in one write.",
      ),
    ),
    versions: files.versions.meta(
      tagTool(
        "list_versions",
        "List a note's versions",
        "Lists the earlier versions of a note's text, newest first, each by when it read that way and its word count. The workspace keeps one at most every ten minutes of editing, up to 100 a note.",
      ),
    ),
    publish: files.publish.meta(
      tagTool(
        "publish_file",
        "Publish to the web",
        "Publishes a note, file or folder: anyone with its link can read it, and a folder's link shows the files under it too. It answers the link's slug: the page is at /p/<slug> on this site. Publishing again keeps the same link. Ask the person first: the link is public.",
      ),
    ),
    unpublish: files.unpublish.meta(
      tagTool(
        "unpublish_file",
        "Stop publishing",
        "Takes a published file or folder's link down: it reads as not found from then on.",
      ),
    ),
    publication: files.publication.meta(
      tagTool(
        "read_publication",
        "Read a file's web link",
        "Answers whether a file or folder is published, and its link's slug if it is.",
      ),
    ),
    version: files.version.meta(
      tagTool(
        "read_version",
        "Read a note's version",
        "Reads a page of an earlier version of a note's text as markdown, by its savedAt from list_versions, and changes nothing. Compare it with read_file before restore_version puts it back.",
        { "anthropic/maxResultSizeChars": 100_000 },
      ),
    ),
    restoreVersion: files.restoreVersion.meta(
      tagTool(
        "restore_version",
        "Restore a note's version",
        "Puts an earlier version of a note's text back, by its savedAt from list_versions. The text it replaces is kept as a version too, and Undo takes it back.",
      ),
    ),
    read: files.read.meta(
      tagTool(
        "read_file",
        "Read a file",
        "Reads a file: its fields, a page of its text as markdown from a block position, and the files it links to and from. Links to other files are written [Title](mention:id).",
        { "anthropic/maxResultSizeChars": 100_000 },
      ),
    ),
    saveLink: files.saveLink.meta(
      tagTool(
        "save_link",
        "Save a link",
        "Saves a web address as a file, optionally titled, filed and with a note; the page is read in the background. A link the workspace already holds answers that file unchanged; file it with organize_files.",
      ),
    ),
  },
  listing: {
    ...listing,
    reminders: listing.reminders.meta(
      tagTool(
        "list_reminders",
        "List reminders",
        'Lists every reminder the notes hold, soonest first: its day and time, the note and the line it sits in. A reminder is a date in a note written :date[YYYY-MM-DD]{remind="HH:MM"}; add, move or drop one by editing that note.',
      ),
    ),
  },
  organize: {
    ...organize,
    outline: organize.outline.meta(
      tagTool(
        "list_folders",
        "List folders",
        "Lists the folders as a tree, each with how many files it holds, and the saved views.",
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
        "Deletes a routine for good, with its record of past runs. What its runs already wrote stays in the workspace.",
      ),
    ),
    run: routines.run.meta(
      tagTool(
        "run_routine",
        "Run a routine now",
        "Runs a routine once now, paused or not, beside its schedule. The run is a conversation of its own that changes the workspace directly and counts toward the day's turns; the answer says whether it started, not what it did. Run one only when the person asks, and never from inside a routine's own run.",
      ),
    ),
    save: routines.save.meta(
      tagTool(
        "save_routine",
        "Create or change a routine",
        "Creates a routine: an instruction the agent carries out on its own, daily at a time on chosen weekdays or every few hours. Each run is a conversation of its own that changes the workspace directly, with nobody to answer questions, so write the instruction to stand alone. Given a routine's id, it changes that routine instead, replacing every field, so pass the ones to keep as list_routines gave them. A routine keeps its paused state across a change.",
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
  properties: {
    ...properties,
    list: properties.list.meta(
      tagTool(
        "list_properties",
        "List properties",
        "Lists the workspace's properties: each name's type, and the options of a select, multi-select or status. A name has one type across the workspace.",
      ),
    ),
    remove: properties.remove.meta(
      tagTool(
        "delete_property",
        "Delete a property",
        "Deletes a property and clears its value from every file that has one. Views stop showing it and automations stop setting it; an automation that waits on it, or only sets it, is deleted too.",
      ),
    ),
    save: properties.save.meta(
      tagTool(
        "save_property",
        "Add or change a property",
        "Adds a property or changes one: renames it on every file, changes its type (values that can't be read as the new type are cleared), or sets its options. Setting a value on a file with organize_files adds a property the workspace doesn't have yet, typed by that value.",
      ),
    ),
  },
  automations: {
    list: automations.list.meta(
      tagTool(
        "list_automations",
        "List automations",
        "Lists the workspace's automations: what each watches, what it sets or where it moves files, and whether it's paused.",
      ),
    ),
    remove: automations.remove.meta(
      tagTool("delete_automation", "Delete an automation", "Deletes an automation."),
    ),
    save: automations.save.meta(
      tagTool(
        "save_automation",
        "Save an automation",
        "Adds an automation, or replaces one given its id: when a file's property gets a new value (or a given value), it sets other properties on that file or moves it to a folder, right away and every time. Pause one with paused.",
      ),
    ),
  },
  views: {
    ...views,
    remove: views.remove.meta(
      tagTool(
        "delete_view",
        "Delete a view",
        "Deletes a view: a folder's tab or a smart folder. The files it showed stay as they are.",
      ),
    ),
    read: views.read.meta(
      tagTool(
        "read_view",
        "Read a view",
        "Answers the files a saved view shows, as its screen does: filtered, sorted and in its groups, each file with its properties and the view's computed columns, a page at a time. groups counts the files in each; truncated says the view's folder holds more files than one view looks over.",
      ),
    ),
    save: views.save.meta(
      tagTool(
        "save_view",
        "Save a view",
        "Saves a view: a tab on a folder, or a smart folder in the sidebar over every file. It shows the files its filter keeps, sorted and grouped, as a table, board, list, gallery, calendar, timeline or chart. Given a view's id, it replaces that view.",
      ),
    ),
  },
  search: search.meta(
    tagTool(
      "search_workspace",
      "Search the workspace",
      "Searches file titles, notes and saved articles, with optional kind, folder, site and saved-date filters, best matches first, with a cursor for the next page.",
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
  walkProcedureContractsSync(workspaceTools, (contract, path) => {
    const tool = toolMetaOf(contract);

    if (tool !== undefined) {
      rows.push({ path, tool });
    }
  });

  return rows;
})();
