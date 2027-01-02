import type { MeaningOverview } from "@repo/contract/vault/device-contract";
import { PluginSettingTab, Setting } from "obsidian";
import type { App } from "obsidian";

import type InteligirPlugin from "./main.ts";
import { say } from "./say.ts";
import { whyNoAnswer } from "./site.ts";
import type { SyncState } from "./sync-runner.ts";

const READING_LOOK_MS = 2000;

export const stateText = (state: SyncState) => {
  switch (state.kind) {
    case "failed":
    case "let-go": {
      return state.why;
    }

    case "synced": {
      return `Synced at ${state.at.toLocaleTimeString([], { timeStyle: "short" })}`;
    }

    case "syncing": {
      return "Syncing…";
    }

    default: {
      return state satisfies never;
    }
  }
};

const readText = ({ notes, problem, read }: MeaningOverview) => {
  if (problem !== null) {
    return problem;
  }

  return read < notes
    ? `Read ${String(read)} of ${String(notes)} notes so far.`
    : "Every note is read.";
};

export class SettingsTab extends PluginSettingTab {
  readonly #plugin: InteligirPlugin;
  #meaning: MeaningOverview | null = null;
  #meaningProblem = "";
  #isOpen = false;
  #lookingAgain: number | null = null;

  constructor(app: App, plugin: InteligirPlugin) {
    super(app, plugin);
    this.#plugin = plugin;
  }

  override display() {
    this.#isOpen = true;
    this.look();
  }

  /** Shows the connection as it is now, and asks the site what it is set to when someone looks on. */
  look() {
    this.refresh();

    if (this.#isOpen) {
      void this.#lookAtMeaning();
    }
  }

  override hide() {
    this.#isOpen = false;
    window.clearTimeout(this.#lookingAgain ?? undefined);
    super.hide();
  }

  async #lookAtMeaning() {
    const site = this.#plugin.runner?.site;
    window.clearTimeout(this.#lookingAgain ?? undefined);

    if (site === undefined) {
      this.#meaning = null;

      return;
    }

    try {
      this.#meaning = await site.meaning.overview();
      this.#meaningProblem = "";
    } catch (error) {
      this.#meaning = null;
      this.#meaningProblem = error instanceof Error ? whyNoAnswer(error) : "";
    }

    if (!this.#isOpen) {
      return;
    }

    this.refresh();
    const { notes, problem, read } = this.#meaning ?? { notes: 0, problem: null, read: 0 };

    if (read < notes && problem === null) {
      this.#lookingAgain = window.setTimeout(() => {
        void this.#lookAtMeaning();
      }, READING_LOOK_MS);
    }
  }

  async #turnMeaning(on: boolean) {
    try {
      await this.#plugin.runner?.site.meaning.turn({ on });
    } catch (error) {
      say(error instanceof Error ? whyNoAnswer(error) : "");
    }

    await this.#lookAtMeaning();
    this.#plugin.lookForRelated();
  }

  refresh() {
    this.containerEl.empty();
    const { connection, runner } = this.#plugin;

    if (connection === null || runner === null) {
      this.#offerToConnect();
    } else {
      const { attachments, site } = connection;
      this.#showConnection(new URL(site).host, runner.status, attachments);
    }
  }

  #offerToConnect() {
    let site = "";
    let key = "";

    new Setting(this.containerEl)
      .setName("Connect this vault")
      .setDesc(
        "On this device, open your Inteligir site, name the device and press Connect. Or paste the site and the key it shows here.",
      );

    new Setting(this.containerEl).setName("Site").addText((text) =>
      text.setPlaceholder("https://").onChange((value) => {
        site = value;
      }),
    );

    new Setting(this.containerEl).setName("Device key").addText((text) => {
      text.inputEl.type = "password";

      text.setPlaceholder("sync_").onChange((value) => {
        key = value;
      });
    });

    new Setting(this.containerEl).addButton((button) =>
      button
        .setButtonText("Connect")
        .setCta()
        .onClick(async () => {
          await this.#plugin.considerOffer({ key, site });
        }),
    );
  }

  #showMeaning() {
    const meaning = this.#meaning;

    const setting = new Setting(this.containerEl)
      .setName("Search by meaning")
      .setDesc(
        "Finds notes by what they are about, for you and your agents, and shows the notes related to the one you have open. For this, your site sends the text of every note to an AI model of OpenAI's, through its Vercel account, which pays for it.",
      );

    if (meaning === null) {
      if (this.#meaningProblem !== "") {
        new Setting(this.containerEl).setDesc(this.#meaningProblem);
      }

      return;
    }

    setting.addToggle((toggle) =>
      toggle.setValue(meaning.on).onChange(async (on) => {
        await this.#turnMeaning(on);
      }),
    );

    if (meaning.on) {
      new Setting(this.containerEl)
        .setName("Related notes")
        .setDesc(readText(meaning))
        .addButton((button) =>
          button.setButtonText("Show in the sidebar").onClick(async () => {
            await this.#plugin.showRelated();
          }),
        );
    }
  }

  #showConnection(host: string, state: SyncState, attachments: boolean) {
    new Setting(this.containerEl)
      .setName(`Connected to ${host}`)
      .setDesc(stateText(state))
      .addButton((button) =>
        button.setButtonText("Sync now").onClick(async () => {
          await this.#plugin.runner?.sync();
        }),
      )
      .addButton((button) =>
        button.setButtonText("Disconnect").onClick(async () => {
          await this.#plugin.disconnect();
        }),
      );

    new Setting(this.containerEl)
      .setName("Sync attachments")
      .setDesc(
        "Sends the pictures, PDFs and other files of this device to your site, up to 5 MB each, and on to your other devices.",
      )
      .addToggle((toggle) =>
        toggle.setValue(attachments).onChange(async (on) => {
          await this.#plugin.sendAttachments(on);
        }),
      );

    this.#showMeaning();

    if (state.kind !== "synced") {
      return;
    }

    const { missing, stuck, unsynced } = state.outcome;

    if (missing.length > 0) {
      new Setting(this.containerEl)
        .setName("Gone from this device")
        .setDesc(`${String(missing.length)}, still on the site`)
        .addButton((button) =>
          button
            .setButtonText("Choose what happens")
            .setCta()
            .onClick(() => {
              this.#plugin.askAboutMissing(missing);
            }),
        );
    }

    if (unsynced.length > 0) {
      new Setting(this.containerEl)
        .setName("On this device alone")
        .setDesc(
          `${unsynced.join(", ")}. Text syncs up to 2 MB and an attachment up to 5 MB, when its name works on every system.`,
        );
    }

    if (stuck.length > 0) {
      new Setting(this.containerEl)
        .setName("Couldn't be written here")
        .setDesc(`${stuck.join(", ")}. The next sync tries again.`);
    }
  }
}
