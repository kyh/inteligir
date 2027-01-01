import { refusalText } from "@repo/contract/client/orpc-error";
import { Plugin, setTooltip } from "obsidian";

import { ConnectModal } from "./connect-modal.ts";
import {
  forgetConnection,
  keepConnection,
  offerSchema,
  readConnection,
  saveConnection,
} from "./connection.ts";
import type { Connection, Offer } from "./connection.ts";
import { deleteMemory } from "./device-memory.ts";
import { MissingModal } from "./missing-modal.ts";
import { RELATED_VIEW, RelatedView } from "./related-view.ts";
import { say } from "./say.ts";
import { SearchModal } from "./search-modal.ts";
import { SettingsTab, stateText } from "./settings-tab.ts";
import { MEANING_OFF, NOT_CONNECTED, siteClient, whyNoAnswer } from "./site.ts";
import { SyncRunner } from "./sync-runner.ts";
import type { SyncState } from "./sync-runner.ts";
import { TopicModal } from "./topic-modal.ts";

const SYNC_NOW = "Sync now";

export default class InteligirPlugin extends Plugin {
  connection: Connection | null = null;
  runner: SyncRunner | null = null;

  #settings: SettingsTab | null = null;
  #statusBar: HTMLElement | null = null;
  #ribbonIcon: HTMLElement | null = null;
  #askedAbout = "";
  #asking: MissingModal | null = null;

  override onload() {
    this.#settings = new SettingsTab(this.app, this);
    this.addSettingTab(this.#settings);
    this.#statusBar = this.addStatusBarItem();

    // WARNING: a phone shows no status bar, so this is where its state is seen there.
    this.#ribbonIcon = this.addRibbonIcon("refresh-cw", SYNC_NOW, () => {
      if (this.runner === null) {
        say(NOT_CONNECTED);
      } else {
        void this.runner.sync();
      }
    });

    this.registerObsidianProtocolHandler("inteligir", ({ key = "", site = "" }) => {
      void this.considerOffer({ key, site });
    });

    this.addCommand({
      callback: () => {
        void this.runner?.sync();
      },
      id: "sync-now",
      name: SYNC_NOW,
    });

    this.addCommand({
      callback: () => {
        if (this.runner === null) {
          say(NOT_CONNECTED);
        } else {
          new SearchModal(this.app, this.runner.site).open();
        }
      },
      id: "search-by-meaning",
      name: "Search by meaning",
    });

    this.addCommand({
      callback: () => {
        void this.offerTopicPage();
      },
      id: "write-topic-page",
      name: "Write topic page",
    });

    this.registerView(
      RELATED_VIEW,
      (leaf) => new RelatedView(leaf, () => this.runner?.site ?? null),
    );

    this.addCommand({
      callback: () => {
        void this.showRelated();
      },
      id: "show-related-notes",
      name: "Show related notes",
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

    this.#settings?.look();
    this.lookForRelated();
  }

  async showRelated() {
    await this.app.workspace.ensureSideLeaf(RELATED_VIEW, "right", { active: true });
  }

  async offerTopicPage() {
    if (this.runner === null) {
      say(NOT_CONNECTED);

      return;
    }

    const { runner } = this;
    const selected = this.app.workspace.activeEditor?.editor?.getSelection() ?? "";

    try {
      const overview = await runner.site.meaning.overview();

      if (overview.on) {
        new TopicModal(this.app, { overview, runner, topic: selected }).open();
      } else {
        say(MEANING_OFF);
      }
    } catch (error) {
      say(error instanceof Error ? whyNoAnswer(error) : "");
    }
  }

  lookForRelated() {
    for (const view of this.#relatedViews()) {
      void view.look();
    }
  }

  #relatedViews() {
    return this.app.workspace
      .getLeavesOfType(RELATED_VIEW)
      .map(({ view }) => view)
      .filter((view) => view instanceof RelatedView);
  }

  #showText(text: string) {
    this.#statusBar?.setText(text);

    if (this.#ribbonIcon !== null) {
      setTooltip(this.#ribbonIcon, text === "" ? SYNC_NOW : text);
    }
  }

  #show(state: SyncState) {
    this.#showText(`Inteligir: ${stateText(state)}`);
    this.#settings?.refresh();

    if (state.kind === "synced") {
      for (const view of this.#relatedViews()) {
        view.synced();
      }

      const { missing } = state.outcome;
      const asked = missing.join("\n");

      if (asked !== this.#askedAbout) {
        this.#asking?.close();

        if (missing.length > 0) {
          this.askAboutMissing(missing);
        }
      }

      this.#askedAbout = asked;
    }
  }

  askAboutMissing(paths: readonly string[]) {
    this.#asking = new MissingModal(this.app, {
      onBringBack: () => {
        void this.runner?.bringBack(paths);
      },
      onDelete: () => {
        void this.runner?.deleteEverywhere(paths);
      },
      paths,
    });
    this.#asking.open();
  }

  async considerOffer(given: Offer) {
    if (this.connection !== null && this.runner?.status.kind !== "let-go") {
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
          void this.#connect(offer.data, device);
        },
        site: offer.data.site,
      }).open();
    } catch (error) {
      const why = error instanceof Error ? refusalText(error, "") : "";
      say(why === "" ? `Couldn't reach ${new URL(offer.data.site).host}.` : why);
    }
  }

  async #connect(offer: Offer, device: string) {
    await this.disconnect();
    this.connection = saveConnection(this.app, offer, device);
    this.#run();
  }

  async sendAttachments(on: boolean) {
    if (this.connection === null || this.runner === null) {
      return;
    }

    this.connection = { ...this.connection, attachments: on };
    keepConnection(this.app, this.connection);
    this.runner.sendsAttachments = on;
    await this.runner.sync();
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
    this.#showText("");
    forgetConnection(this.app, connection);
    this.#settings?.look();
    this.lookForRelated();
    await deleteMemory(connection.id);
  }
}
