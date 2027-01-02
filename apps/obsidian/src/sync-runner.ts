import { isORPCError, refusalText } from "@repo/contract/client/orpc-error";
import type { DeviceClient } from "@repo/contract/vault/device-contract";
import { createDeviceSync } from "@repo/vault-sync/device-sync";
import type { DeviceSync, SyncOutcome } from "@repo/vault-sync/device-sync";
import { Component } from "obsidian";
import type { App } from "obsidian";

import type { Connection } from "./connection.ts";
import { readKey } from "./connection.ts";
import { openMemory } from "./device-memory.ts";
import { keepAwake } from "./keep-awake.ts";
import { siteClient } from "./site.ts";
import { vaultFiles } from "./vault-files.ts";

const SETTLE_MS = 2000;

// WARNING: only while Obsidian is on the screen: each ask wakes the site's database, which is paid for.
const LOOK_MS = 20_000;

export type SyncState =
  | { readonly kind: "failed"; readonly why: string }
  | { readonly kind: "let-go"; readonly why: string }
  | { readonly kind: "synced"; readonly at: Date; readonly outcome: SyncOutcome }
  | { readonly kind: "syncing" };

const failureOf = (error: Error) => {
  if (isORPCError(error) && error.defined) {
    const kind = error.code === "UNAUTHORIZED" ? "let-go" : "failed";

    return {
      kind,
      why: refusalText(error, "The site turned this device away."),
    } satisfies SyncState;
  }

  return { kind: "failed", why: "Couldn't reach the site. Trying again soon." } satisfies SyncState;
};

/** Keeps this vault level with the site for as long as it is loaded. */
export class SyncRunner extends Component {
  sendsAttachments: boolean;
  status: SyncState;

  readonly site: DeviceClient;
  readonly #app: App;
  readonly #connection: Connection;
  readonly #onState: (state: SyncState) => void;
  #device: DeviceSync | null = null;
  #askedAgain = false;
  #round: Promise<void> | null = null;
  #waiting: number | null = null;

  constructor(app: App, connection: Connection, onState: (state: SyncState) => void) {
    super();
    this.sendsAttachments = connection.attachments;
    this.status = { kind: "syncing" };
    this.#app = app;
    this.#connection = connection;
    this.#onState = onState;
    this.site = siteClient({ key: readKey(app, connection), site: connection.site });
  }

  override onload() {
    void this.#start();
  }

  async #start() {
    const { device, id } = this.#connection;
    const { close, memory } = await openMemory(id);
    this.register(close);

    this.#device = await createDeviceSync({
      device,
      files: vaultFiles(this.#app),
      memory,
      sendsAttachments: () => this.sendsAttachments,
      site: this.site,
    });

    this.#watch(this.#device);
    await this.sync();
  }

  #watch(device: DeviceSync) {
    const { vault } = this.#app;

    const changed = () => {
      this.#waiting ??= window.setTimeout(() => {
        this.#waiting = null;
        void this.sync();
      }, SETTLE_MS);
    };

    const gone = async (path: string) => {
      const name = path.lastIndexOf("/") + 1;

      // WARNING: iCloud takes a file it moved off this device away, and leaves this in its place.
      if (!(await vault.adapter.exists(`${path.slice(0, name)}.${path.slice(name)}.icloud`))) {
        await device.sawDeleted(path);
      }

      changed();
    };

    this.registerEvent(vault.on("create", changed));
    this.registerEvent(vault.on("modify", changed));
    this.registerEvent(
      vault.on("delete", ({ path }) => {
        void gone(path);
      }),
    );
    this.registerEvent(
      vault.on("rename", (_file, from) => {
        void gone(from);
      }),
    );

    this.registerDomEvent(document, "visibilitychange", () => {
      void this.sync();
    });
    this.registerDomEvent(window, "online", () => {
      void this.sync();
    });
    this.registerInterval(
      window.setInterval(() => {
        if (!document.hidden) {
          void this.sync();
        }
      }, LOOK_MS),
    );
    this.register(() => {
      window.clearTimeout(this.#waiting ?? undefined);
    });
  }

  #say(state: SyncState) {
    this.status = state;
    this.#onState(state);
  }

  /** Makes this vault level with the site as both are now, and answers once it is. */
  async sync() {
    if (this.#device === null || this.status.kind === "let-go") {
      return;
    }

    // WARNING: a note changed while a round runs may have been passed already, so another follows it.
    this.#askedAgain = this.#round !== null;
    this.#round ??= this.#runRounds(this.#device);
    await this.#round;
  }

  async #runRounds(device: DeviceSync) {
    try {
      const outcome = await keepAwake(device.sync);

      if (outcome.isUnfinished) {
        this.#askedAgain = true;
        this.#say({ kind: "syncing" });
      } else {
        this.#say({ at: new Date(), kind: "synced", outcome });
      }
    } catch (error) {
      this.#say(failureOf(error instanceof Error ? error : new Error("The sync broke")));
    }

    if (this.#askedAgain && this.status.kind !== "let-go") {
      this.#askedAgain = false;
      await this.#runRounds(device);
    } else {
      this.#round = null;
    }
  }

  async deleteEverywhere(paths: readonly string[]) {
    await this.#device?.deleteEverywhere(paths);
    await this.sync();
  }

  async bringBack(paths: readonly string[]) {
    await this.#device?.bringBack(paths);
    await this.sync();
  }
}
