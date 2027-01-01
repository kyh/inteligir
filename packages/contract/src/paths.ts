export const LOGIN_PATH = "/auth/login";

/** What the site promises about people's data, and what it asks of them. */
export const PRIVACY_PATH = "/privacy";

export const TERMS_PATH = "/terms";

/** Where the owner lets an assistant in. */
export const CONNECT_PATH = "/auth/connect";

export const DASHBOARD_PATH = "/dashboard";

/** Where the owner reads and edits their notes. A note's own page is below it, at its path. */
export const NOTES_PATH = "/dashboard/notes";

/** Where the owner lets agents in, and sees which are. */
export const AGENTS_PATH = "/dashboard/agents";

/** Where the owner sets up what saves pages: connected accounts and save keys. */
export const BOOKMARKS_PATH = "/dashboard/bookmarks";

/** Where an agent connects, as an MCP server. */
export const MCP_PATH = "/mcp";

/** Where a page is saved into the vault with a key. */
export const SAVE_PATH = "/api/save";

/** Where the Obsidian plugin keeps a device level with the vault here. */
export const SYNC_PATH = "/api/sync";

/** Where a phone's share menu brings a link. */
export const SHARE_PATH = "/share";

/** Where X sends the owner back to, once they have let this site read their bookmarks. */
export const X_CALLBACK_PATH = "/api/connections/x";
