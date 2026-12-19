export const WORKSPACE_TOOLS = {
  create_folder: "add",
  create_note: "add",
  delete_items: "repeatableChange",
  delete_routine: "repeatableChange",
  delete_view: "repeatableChange",
  edit_item: "change",
  find_related: "read",
  list_items: "read",
  list_routines: "read",
  list_folders: "read",
  organize_items: "repeatableChange",
  pause_routine: "repeatableChange",
  purge_items: "repeatableChange",
  read_item: "read",
  refresh_item: "webWrite",
  restore_items: "restore",
  save_link: "webWrite",
  save_links: "webWrite",
  save_routine: "repeatableChange",
  save_view: "repeatableChange",
  search_workspace: "read",
  set_filing_rules: "repeatableChange",
  set_list: "change",
} as const;

export type WorkspaceToolName = keyof typeof WORKSPACE_TOOLS;

export const isWorkspaceToolName = (name: string): name is WorkspaceToolName =>
  Object.hasOwn(WORKSPACE_TOOLS, name);

const WEB_TOOLS = ["web_search", "web_fetch"] as const;

export type WebToolName = (typeof WEB_TOOLS)[number];

export const isWebToolName = (name: string): name is WebToolName =>
  WEB_TOOLS.some((tool) => tool === name);
