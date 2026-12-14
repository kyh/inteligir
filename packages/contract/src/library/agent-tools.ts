export const LIBRARY_TOOLS = {
  check_feed: "webWrite",
  create_folder: "add",
  create_note: "add",
  delete_items: "repeatableChange",
  delete_routine: "repeatableChange",
  delete_tag: "repeatableChange",
  delete_view: "repeatableChange",
  edit_item: "change",
  find_related: "read",
  follow_feed: "webWrite",
  list_feeds: "read",
  list_items: "read",
  list_routines: "read",
  list_tags_and_folders: "read",
  organize_items: "repeatableChange",
  pause_routine: "repeatableChange",
  purge_items: "repeatableChange",
  read_item: "read",
  refresh_item: "webWrite",
  rename_tag: "repeatableChange",
  restore_items: "restore",
  save_link: "webWrite",
  save_links: "webWrite",
  save_routine: "repeatableChange",
  save_view: "repeatableChange",
  search_library: "read",
  set_filing_rules: "repeatableChange",
  set_list: "change",
  unfollow_feed: "repeatableChange",
} as const;

export type LibraryToolName = keyof typeof LIBRARY_TOOLS;

export const isLibraryToolName = (name: string): name is LibraryToolName =>
  Object.hasOwn(LIBRARY_TOOLS, name);

const WEB_TOOLS = ["web_search", "web_fetch"] as const;

export type WebToolName = (typeof WEB_TOOLS)[number];

export const isWebToolName = (name: string): name is WebToolName =>
  WEB_TOOLS.some((tool) => tool === name);
