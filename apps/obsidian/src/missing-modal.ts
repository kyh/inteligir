import { Modal, Setting } from "obsidian";
import type { App } from "obsidian";

const SHOWN = 10;

/** Asks about notes that are gone from this device, before they are deleted anywhere else. */
export class MissingModal extends Modal {
  constructor(
    app: App,
    {
      onBringBack,
      onDelete,
      paths,
    }: { onBringBack: () => void; onDelete: () => void; paths: readonly string[] },
  ) {
    super(app);
    const one = paths.length === 1;
    this.setTitle(
      one ? "A note is gone from this device" : `${String(paths.length)} notes are gone`,
    );

    this.contentEl.createEl("p", {
      text: one
        ? "Delete it on your other devices too, or bring it back here?"
        : "Delete them on your other devices too, or bring them back here?",
    });

    const list = this.contentEl.createEl("ul");

    for (const path of paths.slice(0, SHOWN)) {
      list.createEl("li", { text: path });
    }

    if (paths.length > SHOWN) {
      list.createEl("li", { text: `and ${String(paths.length - SHOWN)} more` });
    }

    new Setting(this.contentEl)
      .addButton((button) =>
        button.setButtonText("Delete everywhere").onClick(() => {
          this.close();
          onDelete();
        }),
      )
      .addButton((button) =>
        button
          .setButtonText(one ? "Bring it back" : "Bring them back")
          .setCta()
          .onClick(() => {
            this.close();
            onBringBack();
          }),
      );
  }
}
