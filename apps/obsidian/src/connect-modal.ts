import { Modal, Setting } from "obsidian";
import type { App } from "obsidian";

const filesOf = (count: number) => (count === 1 ? "1 file" : `${String(count)} files`);

/** Asks before this vault goes to a site: a link alone, from any web page, must not send it. */
export class ConnectModal extends Modal {
  constructor(
    app: App,
    {
      device,
      files,
      onConnect,
      site,
    }: { device: string; files: number; onConnect: () => void; site: string },
  ) {
    super(app);
    const { host } = new URL(site);
    this.setTitle(`Sync “${app.vault.getName()}” with ${host}?`);

    this.contentEl.createEl("p", {
      text: `Every note and attachment in this vault goes to ${host}, where whoever runs the site and the agents you connect there can read it. Go on only if that is your site.`,
    });

    this.contentEl.createEl("p", {
      text:
        files === 0
          ? "The site has no files yet."
          : `The site has ${filesOf(files)}, which come into this vault. Nothing is deleted. A file that differs is kept twice.`,
    });

    this.contentEl.createEl("p", { text: `This device is called “${device}”.` });

    new Setting(this.contentEl)
      .addButton((button) =>
        button.setButtonText("Cancel").onClick(() => {
          this.close();
        }),
      )
      .addButton((button) =>
        button
          .setButtonText("Sync this vault")
          .setCta()
          .onClick(() => {
            this.close();
            onConnect();
          }),
      );
  }
}
