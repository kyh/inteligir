import type { DeviceClient } from "@repo/contract/vault/device-contract";
import { ItemView } from "obsidian";
import type { WorkspaceLeaf } from "obsidian";

import { noteName, openNote } from "./open-note.ts";
import { NOT_CONNECTED, whyNoAnswer } from "./site.ts";

export const RELATED_VIEW = "inteligir-related";

interface Related {
  readonly passage: string;
  readonly path: string;
}

/** Lists the notes on what the open one is about, beside it. */
export class RelatedView extends ItemView {
  override icon = "waypoints";

  readonly #siteNow: () => DeviceClient | null;
  #isStale = true;
  #asks = 0;

  constructor(leaf: WorkspaceLeaf, siteNow: () => DeviceClient | null) {
    super(leaf);
    this.#siteNow = siteNow;
  }

  // oxlint-disable-next-line class-methods-use-this -- Obsidian asks the view for it
  override getViewType() {
    return RELATED_VIEW;
  }

  // oxlint-disable-next-line class-methods-use-this -- Obsidian asks the view for it
  override getDisplayText() {
    return "Related notes";
  }

  override async onOpen() {
    this.registerEvent(
      this.app.workspace.on("file-open", () => {
        void this.look();
      }),
    );
    this.registerEvent(
      this.app.vault.on("modify", ({ path }) => {
        this.#isStale ||= path === this.app.workspace.getActiveFile()?.path;
      }),
    );
    await this.look();
  }

  override onResize() {
    this.synced();
  }

  /** Looks again where the last answer may have changed since. */
  synced() {
    if (this.#isStale) {
      void this.look();
    }
  }

  async look() {
    this.#asks += 1;
    const ask = this.#asks;

    // WARNING: each ask wakes the site's database, which is paid for.
    if (!this.containerEl.isShown()) {
      this.#isStale = true;

      return;
    }

    const site = this.#siteNow();
    const note = this.app.workspace.getActiveFile();
    this.#isStale = false;

    if (site === null) {
      this.#say(NOT_CONNECTED);

      return;
    }

    if (note?.extension !== "md") {
      this.#say("Open a note to see those related to it.");

      return;
    }

    try {
      const { notes, ready } = await site.notes.related({ path: note.path });

      if (ask === this.#asks) {
        this.#isStale = !ready;
        this.#show(notes, ready);
      }
    } catch (error) {
      if (ask === this.#asks) {
        this.#isStale = true;
        this.#say(error instanceof Error ? whyNoAnswer(error) : "");
      }
    }
  }

  #say(text: string) {
    this.contentEl.empty();
    this.contentEl.createDiv({ cls: "pane-empty", text });
  }

  #show(notes: readonly Related[], ready: boolean) {
    if (notes.length === 0) {
      this.#say(ready ? "No related notes." : "Your site is still reading your notes.");

      return;
    }

    this.contentEl.empty();
    const list = this.contentEl.createDiv({ cls: "search-result-container" });

    for (const { passage, path } of notes) {
      const item = list.createDiv({ cls: "tree-item search-result" });

      const title = item.createDiv({
        cls: "tree-item-self search-result-file-title is-clickable",
      });

      title.createDiv({ cls: "tree-item-inner", text: noteName(path) });

      const match = item
        .createDiv({ cls: "search-result-file-matches" })
        .createDiv({ cls: "search-result-file-match", text: passage });

      for (const part of [title, match]) {
        part.addEventListener("click", (event) => {
          void openNote(this.app, path, event);
        });
      }
    }
  }
}
