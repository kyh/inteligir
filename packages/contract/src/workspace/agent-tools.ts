export const WORKSPACE_TOOLS = {
  create_folder: "add",
  create_note: "add",
  delete_automation: "repeatableChange",
  delete_files: "repeatableChange",
  delete_property: "change",
  delete_routine: "repeatableChange",
  delete_view: "repeatableChange",
  duplicate_file: "add",
  edit_file: "change",
  find_related: "read",
  list_automations: "read",
  list_files: "read",
  list_versions: "read",
  list_properties: "read",
  list_reminders: "read",
  list_routines: "read",
  list_folders: "read",
  organize_files: "repeatableChange",
  pause_routine: "repeatableChange",
  publish_file: "webWrite",
  purge_files: "repeatableChange",
  read_ai_reading: "read",
  read_file: "read",
  read_publication: "read",
  read_version: "read",
  read_view: "read",
  refresh_file: "webWrite",
  run_routine: "webWrite",
  restore_files: "restore",
  restore_version: "change",
  save_automation: "repeatableChange",
  save_link: "webWrite",
  save_links: "webWrite",
  save_property: "change",
  save_routine: "repeatableChange",
  save_view: "repeatableChange",
  unpublish_file: "repeatableChange",
  search_workspace: "read",
  set_ai_reading: "repeatableChange",
  set_filing_rules: "repeatableChange",
} as const;

export type WorkspaceToolName = keyof typeof WORKSPACE_TOOLS;

/**
 * Tools a connected assistant and the command line have and the built-in agent doesn't: it holds
 * the guide and the filing rules in its prompt, and its own switch would stop the turn that
 * presses it, which nothing could undo.
 */
export const CONNECTOR_TOOLS = {
  read_agent: "read",
  read_filing_rules: "read",
  read_guide: "read",
  set_agent: "repeatableChange",
} as const;

export const isWorkspaceToolName = (name: string): name is WorkspaceToolName =>
  Object.hasOwn(WORKSPACE_TOOLS, name);

const WEB_TOOLS = ["web_search", "web_fetch"] as const;

export type WebToolName = (typeof WEB_TOOLS)[number];

export const isWebToolName = (name: string): name is WebToolName =>
  WEB_TOOLS.some((tool) => tool === name);
