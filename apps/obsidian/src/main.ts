import { refusalText } from "@repo/contract/client/orpc-error";
import { Notice, Plugin } from "obsidian";

import { ConnectModal } from "./connect-modal.ts";
import { forgetConnection, offerSchema, readConnection, saveConnection } from "./connection.ts";
import type { Connection, Offer } from "./connection.ts";
import { deleteMemory } from "./device-memory.ts";
import { MissingModal } from "./missing-modal.ts";
import { SettingsTab, stateText } from "./settings-tab.ts";
import { siteClient } from "./site.ts";
import { SyncRunner } from "./sync-runner.ts";
import type { SyncState } from "./sync-runner.ts";

const say = (text: string) => new Notice(text);

export default class InteligirPlugin extends Plugin {
  connection: Connection | null = null;
  runner: SyncRunner | null = null;

  #settings: SettingsTab | null = null;
  #statusBar: HTMLElement | null = null;
  #askedAbout = "";

  override onload() {
    this.#settings = new SettingsTab(this.app, this);
    this.addSettingTab(this.#settings);
    this.#statusBar = this.addStatusBarItem();

    this.registerObsidianProtocolHandler("inteligir", ({ key = "", site = "" }) => {
      void this.considerOffer({ key, site });
    });

    this.addCommand({
      callback: () => {
        void this.runner?.sync();
      },
      id: "sync-now",
      name: "Sync now",
    });

    // WARNING: before the layout is ready Obsidian hasn't listed the files, and all would look deleted.
    this.app.workspace.onLayoutReady(() => {
      this.connection = readConnection(this.app);
      this.#run();
    });
  }

  #run() {
    if (this.connection !== null) {
      this.runner = this.addChild(
        new SyncRunner(this.app, this.connection, (state) => {
          this.#show(state);
        }),
      );
    }

    this.#settings?.refresh();
  }

  #show(state: SyncState) {
    this.#statusBar?.setText(`Inteligir: ${stateText(state)}`);
    this.#settings?.refresh();

    if (state.kind === "synced") {
      const { missing } = state.outcome;
      const asked = missing.join("\n");

      if (missing.length > 0 && asked !== this.#askedAbout) {
        this.askAboutMissing(missing);
      }

      this.#askedAbout = asked;
    }
  }

  askAboutMissing(paths: readonly string[]) {
    new MissingModal(this.app, {
      onBringBack: () => {
        void this.runner?.bringBack(paths);
      },
      onDelete: () => {
        void this.runner?.deleteEverywhere(paths);
      },
      paths,
    }).open();
  }

  async considerOffer(given: Offer) {
    if (this.connection !== null) {
      say(
        `This vault is connected to ${new URL(this.connection.site).host} already. Disconnect it in the plugin's settings first.`,
      );

      return;
    }

    const offer = offerSchema.safeParse(given);

    if (!offer.success) {
      say("That isn't a site and a device key. Make a new one on your site's dashboard.");

      return;
    }

    try {
      const { device, files } = await siteClient(offer.data).about();

      new ConnectModal(this.app, {
        device,
        files,
        onConnect: () => {
          this.connection = saveConnection(this.app, offer.data, device);
          this.#run();
        },
        site: offer.data.site,
      }).open();
    } catch (error) {
      const why = error instanceof Error ? refusalText(error, "") : "";
      say(why === "" ? `Couldn't reach ${new URL(offer.data.site).host}.` : why);
    }
  }

  async disconnect() {
    const { connection, runner } = this;

    if (connection === null) {
      return;
    }

    if (runner !== null) {
      // oxlint-disable-next-line unicorn/prefer-dom-node-remove -- a component of Obsidian's, not a node
      this.removeChild(runner);
    }

    this.connection = null;
    this.runner = null;
    this.#statusBar?.setText("");
    forgetConnection(this.app, connection);
    this.#settings?.refresh();
    await deleteMemory(connection.id);
  }
}
