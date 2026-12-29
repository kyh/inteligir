import { PluginSettingTab, Setting } from "obsidian";
import type { App } from "obsidian";

import type InteligirPlugin from "./main.ts";
import type { SyncState } from "./sync-runner.ts";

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

export class SettingsTab extends PluginSettingTab {
  readonly #plugin: InteligirPlugin;

  constructor(app: App, plugin: InteligirPlugin) {
    super(app, plugin);
    this.#plugin = plugin;
  }

  override display() {
    this.refresh();
  }

  refresh() {
    this.containerEl.empty();
    const { connection, runner } = this.#plugin;

    if (connection === null || runner === null) {
      this.#offerToConnect();
    } else {
      this.#showConnection(new URL(connection.site).host, runner.status);
    }
  }

  #offerToConnect() {
    let site = "";
    let key = "";

    new Setting(this.containerEl)
      .setName("Connect this vault")
      .setDesc(
        "Open your Inteligir site on this device and press Connect Obsidian there. Or make a device key on the site and paste both here.",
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

  #showConnection(host: string, state: SyncState) {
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
          `${unsynced.join(", ")}. A note syncs when it is text of 2 MB or less and its name works on every system.`,
        );
    }

    if (stuck.length > 0) {
      new Setting(this.containerEl)
        .setName("Couldn't be written here")
        .setDesc(`${stuck.join(", ")}. The next sync tries again.`);
    }
  }
}
