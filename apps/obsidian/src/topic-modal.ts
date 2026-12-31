import type { MeaningOverview } from "@repo/contract/vault/device-contract";
import { TOPIC_MAX } from "@repo/contract/vault/device-contract";
import { Modal, Setting } from "obsidian";
import type { App } from "obsidian";

import { noteName, openNote } from "./open-note.ts";
import { say } from "./say.ts";
import { whyNoAnswer } from "./site.ts";
import type { SyncRunner } from "./sync-runner.ts";

/** Asks for a topic, has the site write a page on it, and opens that. */
export class TopicModal extends Modal {
  readonly #overview: MeaningOverview;
  readonly #runner: SyncRunner;
  #isOpen = true;
  #topic: string;

  constructor(
    app: App,
    { overview, runner, topic }: { overview: MeaningOverview; runner: SyncRunner; topic: string },
  ) {
    super(app);
    this.#overview = overview;
    this.#runner = runner;
    this.#topic = topic.replaceAll(/\s+/gu, " ").trim().slice(0, TOPIC_MAX);
    this.setTitle("Write a topic page");
    this.#ask("");
  }

  override onClose() {
    this.#isOpen = false;
    this.contentEl.empty();
  }

  #ask(problem: string) {
    this.contentEl.empty();

    this.contentEl.createEl("p", {
      text: "Your site brings together what your notes say on a topic, on one page in Topics. Each sentence links to the notes behind it.",
    });

    this.contentEl.createEl("p", {
      text: "For this, it sends the names of the notes nearest to the topic, and what they say on it, to Claude, an AI model of Anthropic's, through its Vercel account, which pays for it.",
    });

    const { notes, read } = this.#overview;

    if (read < notes) {
      this.contentEl.createEl("p", {
        text: `The site has read ${String(read)} of ${String(notes)} notes so far. The page would miss what the others say.`,
      });
    }

    new Setting(this.contentEl).setName("Topic").addText((text) => {
      text.inputEl.maxLength = TOPIC_MAX;

      text.inputEl.addEventListener("keydown", (event) => {
        if (event.key === "Enter" && !event.isComposing) {
          void this.#write(false);
        }
      });

      text.setValue(this.#topic).onChange((value) => {
        this.#topic = value;
      });
    });

    if (problem !== "") {
      this.contentEl.createEl("p", { text: problem });
    }

    new Setting(this.contentEl).addButton((button) =>
      button
        .setButtonText("Write the page")
        .setCta()
        .onClick(() => {
          void this.#write(false);
        }),
    );
  }

  async #write(again: boolean) {
    const topic = this.#topic.trim();

    if (topic === "") {
      return;
    }

    this.contentEl.empty();

    this.contentEl.createEl("p", {
      text: `Writing about “${topic}”. This can take a minute or two. You can close this and carry on: the page comes into Topics.`,
    });

    try {
      const { path, written } = await this.#runner.site.topics.write({ again, topic });

      if (written) {
        await this.#show(path);
      } else {
        this.#offerAgain(path);
      }
    } catch (error) {
      this.#sayProblem(error instanceof Error ? whyNoAnswer(error) : "");
    }
  }

  async #show(path: string) {
    await this.#runner.sync();

    if (this.#isOpen) {
      this.close();
      await openNote(this.app, path);
    } else {
      say(`“${noteName(path)}” is written. It is in Topics.`);
    }
  }

  #sayProblem(problem: string) {
    if (this.#isOpen) {
      this.#ask(problem);
    } else {
      say(problem);
    }
  }

  #offerAgain(path: string) {
    if (!this.#isOpen) {
      say(`There is a page called “${noteName(path)}” already.`);

      return;
    }

    this.contentEl.empty();

    this.contentEl.createEl("p", {
      text: `There is a page called “${noteName(path)}” already. Writing it again replaces all of it, with any changes of yours.`,
    });

    new Setting(this.contentEl)
      .addButton((button) =>
        button.setButtonText("Write it again").onClick(() => {
          void this.#write(true);
        }),
      )
      .addButton((button) =>
        button
          .setButtonText("Open it")
          .setCta()
          .onClick(() => {
            this.close();
            void openNote(this.app, path);
          }),
      );
  }
}
