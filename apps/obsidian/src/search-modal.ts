import type { DeviceClient } from "@repo/contract/vault/device-contract";
import { SuggestModal } from "obsidian";
import type { App } from "obsidian";

import { noteName, openNote } from "./open-note.ts";
import { whyNoAnswer } from "./site.ts";

const TYPING_MS = 300;

interface Hit {
  readonly lines: readonly string[];
  readonly path: string;
}

const whyNot = async (site: DeviceClient) => {
  try {
    const { on } = await site.meaning.overview();

    return on ? null : "Search by meaning is off. Turn it on in the plugin's settings.";
  } catch (error) {
    return error instanceof Error ? whyNoAnswer(error) : "";
  }
};

/** Finds notes by what they are about, and opens the one chosen. */
export class SearchModal extends SuggestModal<Hit> {
  readonly #site: DeviceClient;
  readonly #why: Promise<string | null>;
  #found: Hit[] = [];

  constructor(app: App, site: DeviceClient) {
    super(app);
    this.#site = site;
    this.#why = whyNot(site);
    this.setPlaceholder("What is the note about?");
    this.emptyStateText = "Describe it in your own words.";
  }

  override async getSuggestions(query: string) {
    const why = await this.#why;

    if (why !== null || query.trim() === "") {
      this.emptyStateText = why ?? "Describe it in your own words.";
      this.#found = [];

      return this.#found;
    }

    await sleep(TYPING_MS);

    if (query === this.inputEl.value) {
      const found = await this.#search(query);

      if (query === this.inputEl.value) {
        this.#found = found;
      }
    }

    return this.#found;
  }

  async #search(query: string) {
    try {
      const { hits } = await this.#site.notes.search({ query });
      this.emptyStateText = "No note is about that.";

      return hits;
    } catch (error) {
      this.emptyStateText = error instanceof Error ? whyNoAnswer(error) : "";

      return [];
    }
  }

  // oxlint-disable-next-line class-methods-use-this -- Obsidian asks the modal for it
  override renderSuggestion({ lines, path }: Hit, el: HTMLElement) {
    el.addClass("mod-complex");
    const content = el.createDiv({ cls: "suggestion-content" });
    content.createDiv({ cls: "suggestion-title", text: noteName(path) });
    content.createDiv({ cls: "suggestion-note", text: lines[0] ?? "" });
  }

  override onChooseSuggestion({ path }: Hit, event: KeyboardEvent | MouseEvent) {
    void openNote(this.app, path, event);
  }
}
