import type { Assistants, ConsentRequest } from "../auth/assistants.ts";
import type { BackupStatus } from "../history/backup.ts";
import type { Settings } from "../settings.ts";
import type { SyncStatus } from "../sync/sync-supervisor.ts";
import type { VaultServer } from "../vault-server.ts";
import { html } from "./html.ts";
import type { Html } from "./html.ts";

const NOTHING = html``;

const page = (title: string, body: Html) =>
  html`<!doctype html>
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="robots" content="noindex" />
        <title>${title}</title>
        <link rel="stylesheet" href="/style.css" />
        <script type="module" src="/passkey-page.js"></script>
      </head>
      <body>
        <main>${body}</main>
      </body>
    </html>`;

const problemLine = (message = "") => html`<p class="bad" role="alert" data-problem>${message}</p>`;

export const setupPage = () =>
  page(
    "Set up",
    html`<h1>Set up your vault server</h1>
      <form data-passkey="register">
        <p>
          Type the setup code you set as <code>SETUP_CODE</code> on this server, then make a
          passkey. The code works once.
        </p>
        <label>Setup code <input name="code" type="password" autocomplete="off" required /></label>
        <button class="main">Make a passkey</button>
        ${problemLine()}
      </form>`,
  );

export const signInPage = ({
  connecting,
  setupOpen,
}: {
  connecting: boolean;
  setupOpen: boolean;
}) =>
  page(
    "Sign in",
    html`<h1>${connecting ? "Sign in to connect your assistant" : "Sign in"}</h1>
      <form data-passkey="sign-in">
        <button class="main">Use your passkey</button>
        ${problemLine()}
      </form>
      ${
        setupOpen
          ? html`<p class="quiet"><a href="/setup">Use a setup code</a></p>`
          : html`<p class="quiet">
              Lost your passkey? Set a new <code>SETUP_CODE</code>, 16 characters or more, in this
              server's settings and restart it. This page then takes the code.
            </p>`
      }`,
  );

export const consentPage = (request: ConsentRequest) => {
  if (request.kind === "refused") {
    return page(
      "Connect",
      html`<h1>Can't connect</h1>
        <p>${request.sentence}</p>`,
    );
  }

  const { assistant, offlineAccess, redirectTo, scopes } = request;
  const offline = offlineAccess ? " offline_access" : "";

  const publisher =
    assistant.verifiedDomain === null
      ? html`It calls itself ${assistant.name}, and nothing has checked that name. Allow it only if
        you just started connecting it.`
      : html`Published by <strong>${assistant.verifiedDomain}</strong>.`;

  return page(
    "Connect",
    html`<h1>Let ${assistant.name} into your vault?</h1>
      <p>${publisher} Access goes to <strong>${redirectTo}</strong>.</p>
      <form data-passkey="consent">
        <fieldset>
          <legend>What it can do</legend>
          ${
            scopes.includes("vault")
              ? html`<label class="choice">
                  <input type="radio" name="access" value="vault:read vault${offline}" checked />
                  Read, change and delete notes
                </label>`
              : NOTHING
          }
          <label class="choice">
            <input
              type="radio"
              name="access"
              value="vault:read${offline}"
              ${scopes.includes("vault") ? "" : "checked"}
            />
            Only read notes
          </label>
        </fieldset>
        <div class="row">
          <button class="main" value="allow">Allow</button>
          <button value="deny">Don't allow</button>
        </div>
        ${problemLine()}
      </form>`,
  );
};

const timeOf = (at: Date | null) =>
  at === null
    ? "never"
    : html`<time datetime="${at.toISOString()}"
        >${at.toISOString().slice(0, 16).replace("T", " ")} UTC</time
      >`;

const button = (action: string, label: string) =>
  html`<form method="post" action="${action}"><button>${label}</button></form>`;

const syncSentence = (status: SyncStatus) => {
  switch (status.kind) {
    case "synced": {
      return html`<p>Up to date with Obsidian.</p>`;
    }

    case "catching-up": {
      return html`<p>Catching up with Obsidian.</p>
        ${status.problem === null ? NOTHING : html`<p class="bad">${status.problem}</p>`}`;
    }

    case "paused": {
      return html`<p class="bad"><strong>Syncing is paused.</strong> ${status.reason}</p>`;
    }

    case "not-set-up":
    case "stopped": {
      return html`<p>Syncing is stopped.</p>`;
    }

    default: {
      return status satisfies never;
    }
  }
};

const signInToObsidian = ({ email = "", message = "", needsCode = false }: HomeNotice) =>
  html`<section>
    <h2>Sign in to Obsidian</h2>
    <p class="quiet">
      Your password goes to Obsidian's own sync client on this server and isn't kept. The client
      keeps a sign-in token.
    </p>
    <form method="post" action="/obsidian/sign-in">
      <label
        >Email <input name="email" type="email" value="${email}" autocomplete="off" required
      /></label>
      <label>Password <input name="password" type="password" autocomplete="off" required /></label>
      <label>
        Two-factor code${needsCode ? "" : ", if you use one"}
        <input
          name="code"
          inputmode="numeric"
          autocomplete="one-time-code"
          ${needsCode ? "required" : ""}
        />
      </label>
      <button class="main">Sign in</button>
      ${problemLine(message)}
    </form>
  </section>`;

const pickVault = (
  vaults: readonly { readonly id: string; readonly name: string }[],
  message: string | null,
) =>
  html`<section>
    <h2>Pick a vault</h2>
    <p class="quiet">It downloads here, read-only until you say otherwise.</p>
    <form method="post" action="/obsidian/vault">
      <label>
        Vault
        <select name="vault" required>
          ${vaults.map(({ id, name }) => html`<option value="${id}">${name}</option>`)}
        </select>
      </label>
      <label>
        Encryption password, if the vault has one
        <input name="password" type="password" autocomplete="off" />
      </label>
      <button class="main">Use this vault</button>
      ${problemLine(message ?? "")}
    </form>
  </section>`;

const syncSection = (vault: VaultServer, vaultName: string) => {
  const status = vault.syncStatus();
  const twoWay = vault.mode() === "two-way";

  return html`<section>
    <h2>Vault: ${vaultName}</h2>
    ${syncSentence(status)}
    <p class="quiet">Last synced: ${timeOf(vault.lastSyncedAt())}</p>
    ${
      status.kind === "paused"
        ? html`<p>
              Replace this server's copy with what Obsidian has now. Changes made here that hadn't
              synced stay in the history alone.
            </p>
            ${button("/sync/download-again", "Download the vault again")}
            <p>
              Or carry on from here. Deletions made here that are still waiting reach every device.
            </p>
            ${button("/sync/resume", "Check again and resume")}`
        : NOTHING
    }
    ${
      twoWay
        ? html`<p>Two-way: changes and deletions made here reach all your devices.</p>
            ${button("/sync/read-only", "Make it read-only")}`
        : html`<p>Read-only: assistants can read notes, and nothing here is sent to Obsidian.</p>
            <p>
              Two-way sync lets assistants change, move and delete notes, on every device that syncs
              this vault. The server keeps earlier versions, and an assistant can restore one.
            </p>
            ${button("/sync/two-way", "Turn on two-way sync")}`
    }
  </section>`;
};

const backupSection = (status: BackupStatus) =>
  html`<section>
    <h2>Backup</h2>
    ${
      status.kind === "off"
        ? html`<p class="bad">
              Backup is off. If this server's disk is lost, so are the earlier versions of your
              notes.
            </p>
            <p>
              To copy them to a private GitHub repository, set <code>BACKUP_REPO</code> and
              <code>BACKUP_TOKEN</code> in this server's settings and restart it.
            </p>`
        : html`<p>Last copied to GitHub: ${timeOf(status.lastPushedAt)}</p>
            ${status.problem === null ? NOTHING : html`<p class="bad">${status.problem}</p>`}`
    }
  </section>`;

const accessOf = (changes: boolean, twoWay: boolean) => {
  if (!changes) {
    return "only reads";
  }

  return twoWay ? "reads and changes" : "only reads until two-way sync is on";
};

const assistantsSection = (
  assistants: Awaited<ReturnType<Assistants["list"]>>,
  connectorUrl: string,
  twoWay: boolean,
) =>
  html`<section>
    <h2>Assistants</h2>
    <p>In Claude, add a custom connector with this address: <code>${connectorUrl}</code></p>
    <ul>
      ${assistants.map(
        ({ changes, id, name }) =>
          html`<li class="row">
            <span>${name} <span class="quiet">${accessOf(changes, twoWay)}</span></span>
            <form method="post" action="/assistants/disconnect">
              <input type="hidden" name="id" value="${id}" />
              <button aria-label="Disconnect ${name}">Disconnect</button>
            </form>
          </li>`,
      )}
    </ul>
  </section>`;

const saveKeysSection = (keys: ReturnType<Settings["listSaveKeys"]>, twoWay: boolean) =>
  html`<section>
    <h2>Save keys</h2>
    <p class="quiet">A key lets one app save pages into Bookmarks. It can't read anything.</p>
    ${
      twoWay
        ? NOTHING
        : html`<p>Saving is off while the vault is read-only. Two-way sync turns it on.</p>`
    }
    <ul>
      ${keys.map(
        (key) =>
          html`<li class="row">
            <span>
              ${key.name}
              <span class="quiet">
                last used ${timeOf(key.used_at === null ? null : new Date(key.used_at))}
              </span>
            </span>
            <form method="post" action="/save-keys/delete">
              <input type="hidden" name="id" value="${key.id}" />
              <button aria-label="Delete ${key.name}">Delete</button>
            </form>
          </li>`,
      )}
    </ul>
    <form method="post" action="/save-keys">
      <label>Name of the app that will use it <input name="name" maxlength="60" required /></label>
      <button>Make a key</button>
    </form>
  </section>`;

const accountSection = () =>
  html`<section>
    <h2>Your sign-in</h2>
    <form data-passkey="register">
      <button>Add another passkey</button>
      ${problemLine()}
    </form>
    ${button("/sign-out", "Sign out")}
  </section>`;

export interface HomeNotice {
  readonly email?: string;
  readonly madeKey?: string;
  readonly message?: string;
  readonly needsCode?: boolean;
}

export const homePage = async ({
  assistants,
  connectorUrl,
  notice,
  settings,
  vault,
}: {
  assistants: Assistants;
  connectorUrl: string;
  notice: HomeNotice;
  settings: Settings;
  vault: VaultServer;
}) => {
  const { madeKey, message = null } = notice;
  const vaultName = vault.setup.vaultName();

  if (!vault.setup.signedIn()) {
    return page(
      "Vault server",
      html`<h1>Vault server</h1>
        ${signInToObsidian(notice)} ${accountSection()}`,
    );
  }

  if (vaultName === null) {
    return page(
      "Vault server",
      html`<h1>Vault server</h1>
        ${pickVault(await vault.setup.listVaults(), message)} ${accountSection()}`,
    );
  }

  const twoWay = vault.mode() === "two-way";

  return page(
    "Vault server",
    html`<h1>Vault server</h1>
      ${message === null ? NOTHING : html`<p class="bad" role="alert">${message}</p>`}
      ${
        madeKey === undefined
          ? NOTHING
          : html`<section role="status">
              <p>Your new save key. Copy it now, because it isn't shown again.</p>
              <p><code>${madeKey}</code></p>
            </section>`
      }
      ${syncSection(vault, vaultName)} ${backupSection(vault.backupStatus())}
      ${assistantsSection(await assistants.list(), connectorUrl, twoWay)}
      ${saveKeysSection(settings.listSaveKeys(), twoWay)} ${accountSection()}`,
  );
};
