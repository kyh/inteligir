import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

import { RefusalError } from "../refusal-error.ts";
import type { VaultServer } from "../vault-server.ts";

const TEXT_MAX = 200_000;

const path = z
  .string()
  .describe("The file's path in the vault, spelled as the other tools answered it.");

const folder = z.string().default("").describe("Only this folder. Leave out for the whole vault.");

const limit = (fallback: number, max: number) =>
  z.int().min(1).max(max).default(fallback).describe("How many to answer.");

const version = z.string().describe("A version from list_versions.");

const reads = { idempotentHint: true, openWorldHint: false, readOnlyHint: true } as const;
const changes = { destructiveHint: false, openWorldHint: false, readOnlyHint: false } as const;
const destroys = { ...changes, destructiveHint: true } as const;

type Answer = Record<string, z.infer<ReturnType<typeof z.json>>>;

const answer = async (call: () => Answer | Promise<Answer>) => {
  try {
    const structured = await call();

    return {
      content: [{ text: JSON.stringify(structured), type: "text" as const }],
      structuredContent: structured,
    };
  } catch (error) {
    if (error instanceof RefusalError) {
      return { content: [{ text: error.message, type: "text" as const }], isError: true };
    }

    // The error may quote a note or its name, which the host's log must not hold.
    console.error("[connector] a tool failed", { name: error instanceof Error ? error.name : "" });

    return {
      content: [{ text: "The server failed. Try again.", type: "text" as const }],
      isError: true,
    };
  }
};

/** The vault's tools. An assistant that may only read is given only the ones that read. */
export const registerVaultTools = (
  server: McpServer,
  vault: VaultServer,
  { by, mayChange }: { by: string; mayChange: boolean },
) => {
  server.registerTool(
    "search_notes",
    {
      annotations: { ...reads, title: "Search notes" },
      description:
        "Find files whose name and text together hold every word, best match first, with the lines that matched.",
      inputSchema: z.object({ folder, limit: limit(20, 100), query: z.string().min(1) }),
    },
    async (input) =>
      await answer(() => ({
        hits: vault
          .search(input.folder, input.query, input.limit)
          .map((hit) => ({ lines: [...hit.lines], path: hit.path })),
      })),
  );

  server.registerTool(
    "list_notes",
    {
      annotations: { ...reads, title: "List notes" },
      description: "List files, attachments included, the last changed first.",
      inputSchema: z.object({ folder, limit: limit(100, 1000) }),
    },
    async (input) =>
      await answer(() => {
        const { files, total } = vault.list(input.folder, input.limit);

        return {
          files: files.map((file) => ({
            bytes: file.bytes,
            modified: file.modifiedAt.toISOString(),
            path: file.path,
          })),
          total,
        };
      }),
  );

  server.registerTool(
    "read_note",
    {
      annotations: { ...reads, title: "Read note" },
      description:
        "Read a note or another text file whole. Its `version` is what edit_note needs. A very long file is answered in parts: ask again from `next`.",
      inputSchema: z.object({
        from: z.int().min(0).default(0).describe("The character to start at."),
        path,
      }),
    },
    async (input) =>
      await answer(() => {
        const read = vault.read(input.path);
        const end = input.from + TEXT_MAX;

        return {
          next: end < read.text.length ? end : null,
          path: read.path,
          text: read.text.slice(input.from, end),
          version: read.version,
        };
      }),
  );

  server.registerTool(
    "list_versions",
    {
      annotations: { ...reads, title: "List versions" },
      description:
        "The recorded versions of one file, deleted ones included, or of the whole vault when no path is given. Newest first, each with who changed it.",
      inputSchema: z.object({ limit: limit(20, 200), path: path.optional() }),
    },
    async (input) =>
      await answer(async () => {
        const versions = await vault.versions(input.path ?? null, input.limit);

        return { versions: versions.map((row) => ({ ...row })) };
      }),
  );

  server.registerTool(
    "read_version",
    {
      annotations: { ...reads, title: "Read version" },
      description: "Read a file as it was in a version.",
      inputSchema: z.object({ path, version }),
    },
    async (input) =>
      await answer(async () => {
        const read = await vault.readVersion(input.path, input.version);

        return { ...read, text: read.text.slice(0, TEXT_MAX) };
      }),
  );

  server.registerTool(
    "read_sync_status",
    {
      annotations: { ...reads, title: "Read sync status" },
      description:
        "Whether this copy is level with the person's devices, and whether it takes changes.",
      inputSchema: z.object({}),
    },
    async () =>
      await answer(() => {
        const status = vault.syncStatus();

        return {
          lastSyncedAt: vault.lastSyncedAt()?.toISOString() ?? null,
          mode: vault.mode(),
          reason: status.kind === "paused" ? status.reason : null,
          status: status.kind,
        };
      }),
  );

  if (!mayChange) {
    return;
  }

  server.registerTool(
    "create_note",
    {
      annotations: { ...changes, title: "Create note" },
      description:
        "Write a new note as Obsidian Markdown. Missing folders are made. Refused when the path is taken: edit that note instead.",
      inputSchema: z.object({
        path: z.string().describe("Where it goes, such as Projects/Garden.md."),
        text: z.string(),
      }),
    },
    async (input) => await answer(async () => await vault.create(by, input.path, input.text)),
  );

  server.registerTool(
    "edit_note",
    {
      annotations: { ...changes, title: "Edit note" },
      description:
        "Replace passages of a note. Each old text must match exactly one place, as read_note answered it. An empty old text adds the new text at the end. Refused when the note changed since `version` was read: read it again and retry.",
      inputSchema: z.object({
        edits: z
          .array(z.object({ newText: z.string(), oldText: z.string() }))
          .min(1)
          .max(100),
        path,
        version: z.string().describe("The version read_note answered."),
      }),
    },
    async (input) =>
      await answer(async () => await vault.edit(by, input.path, input.version, input.edits)),
  );

  server.registerTool(
    "move_note",
    {
      annotations: { ...changes, title: "Move note" },
      description:
        "Rename or move one file. Links to it in other notes are not rewritten: a link by name still works after a move between folders, and one to a renamed note needs editing.",
      inputSchema: z.object({
        from: path,
        to: z.string().describe("The new path, with its extension."),
      }),
    },
    async (input) => await answer(async () => await vault.move(by, input.from, input.to)),
  );

  server.registerTool(
    "delete_note",
    {
      annotations: { ...destroys, title: "Delete note" },
      description:
        "Delete one file from every device. Only when the person asked for it. restore_version brings it back.",
      inputSchema: z.object({ path }),
    },
    async (input) => await answer(async () => await vault.delete(by, input.path)),
  );

  server.registerTool(
    "restore_version",
    {
      annotations: { ...destroys, title: "Restore version" },
      description:
        "Put one file back as it was in a version, over what is there now. The version a file was deleted in doesn't hold it: use the one before.",
      inputSchema: z.object({ path, version }),
    },
    async (input) => await answer(async () => await vault.restore(by, input.path, input.version)),
  );

  server.registerTool(
    "restore_vault",
    {
      annotations: { ...destroys, title: "Restore the whole vault" },
      description:
        "Take every file back to a version of the whole vault, removing files made since. Only when the person asked for exactly that.",
      inputSchema: z.object({ version }),
    },
    async (input) => await answer(async () => await vault.restoreEverything(by, input.version)),
  );
};
