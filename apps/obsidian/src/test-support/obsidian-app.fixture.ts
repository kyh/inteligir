// oxlint-disable max-classes-per-file, class-methods-use-this, no-empty-function, typescript/no-extraneous-class -- the shape of Obsidian's own module, which the plugin extends
/**
 * Plays Obsidian in a browser page, for `pnpm e2e`: a vault in memory, and as much of Obsidian's
 * interface as the plugin uses. The page gives it `siteRequest`, which asks a site from outside the
 * browser as Obsidian does, loads the plugin's built file after it, then calls `startObsidian`.
 */

interface SiteRequest {
  readonly body: string;
  readonly headers: Record<string, string>;
  readonly method: string;
  readonly url: string;
}

interface SiteResponse {
  readonly body: string;
  readonly headers: Record<string, string>;
  readonly status: number;
}

declare global {
  var siteRequest: (request: SiteRequest) => Promise<SiteResponse>;
  var module: PluginModule;
  var obsidianApp: ReturnType<typeof openObsidian>;
  var startObsidian: typeof openObsidian;
}

interface StandInFile {
  bytes: Uint8Array<ArrayBuffer>;
  path: string;
  readonly stat: { mtime: number; size: number };
}

type Listener = (file: { readonly path: string }, from?: string) => void;

Object.assign(HTMLElement.prototype, {
  createEl(this: HTMLElement, tag: string, options?: { readonly text?: string }) {
    const child = document.createElement(tag);
    child.textContent = options?.text ?? "";
    this.append(child);

    return child;
  },
  empty(this: HTMLElement) {
    this.replaceChildren();
  },
  setText(this: HTMLElement, text: string) {
    this.textContent = text;
  },
});

const memoryVault = () => {
  const files = new Map<string, StandInFile>();
  const folders = new Set<string>();
  const listeners = new Map<string, Set<Listener>>();
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();

  const say = (event: string, file: { readonly path: string }, from?: string) => {
    for (const listener of listeners.get(event) ?? []) {
      listener(file, from);
    }
  };

  const put = (path: string, bytes: Uint8Array<ArrayBuffer>) => {
    const event = files.has(path) ? "modify" : "create";
    const file = { bytes, path, stat: { mtime: Date.now(), size: bytes.length } };
    files.set(path, file);
    say(event, file);
  };

  const remove = (path: string) => {
    files.delete(path);
    say("delete", { path });
  };

  const textOf = (path: string) => {
    const file = files.get(path);

    return file === undefined ? null : decoder.decode(file.bytes);
  };

  const vault = {
    adapter: {
      exists: async (path: string) => await Promise.resolve(files.has(path) || folders.has(path)),
      stat: async (path: string) => await Promise.resolve(files.get(path)?.stat ?? null),
    },
    create: async (path: string, text: string) => {
      put(path, encoder.encode(text));
      await Promise.resolve();
    },
    createBinary: async (path: string, bytes: ArrayBuffer) => {
      put(path, new Uint8Array(bytes));
      await Promise.resolve();
    },
    createFolder: async (path: string) => {
      folders.add(path);
      await Promise.resolve();
    },
    getFileByPath: (path: string) => files.get(path) ?? null,
    getFiles: () => [...files.values()],
    getFolderByPath: (path: string) => (folders.has(path) ? { path } : null),
    getName: () => "Garden",
    on: (event: string, listener: Listener) => {
      const heard = listeners.get(event) ?? new Set();
      listeners.set(event, heard.add(listener));

      return () => {
        heard.delete(listener);
      };
    },
    process: async (file: StandInFile, change: (text: string) => string) => {
      put(file.path, encoder.encode(change(decoder.decode(file.bytes))));
      await Promise.resolve();
    },
    readBinary: async (file: StandInFile) =>
      await Promise.resolve(new Uint8Array(file.bytes).buffer),
    rename: async (file: StandInFile, to: string) => {
      files.delete(file.path);
      files.set(to, { ...file, path: to });
      say("rename", { path: to }, file.path);
      await Promise.resolve();
    },
  };

  return {
    remove,
    textOf,
    vault,
    write: (path: string, text: string) => {
      put(path, encoder.encode(text));
    },
  };
};

class Component {
  readonly #cleanups: (() => void)[];

  constructor() {
    this.#cleanups = [];
  }

  addChild<T extends Component>(child: T) {
    child.onload();

    return child;
  }

  onload() {
    this.register(() => {});
  }

  register(cleanup: () => void) {
    this.#cleanups.push(cleanup);
  }

  registerDomEvent(target: EventTarget, event: string, listener: () => void) {
    target.addEventListener(event, listener);
    this.register(() => {
      target.removeEventListener(event, listener);
    });
  }

  registerEvent(stop: () => void) {
    this.register(stop);
  }

  registerInterval(id: number) {
    this.register(() => {
      window.clearInterval(id);
    });
  }

  removeChild(child: Component) {
    child.unload();
  }

  unload() {
    for (const cleanup of this.#cleanups.splice(0)) {
      cleanup();
    }
  }
}

type Stored = Record<string, string> | null;

const memoryStorage = () => {
  const local = new Map<string, Stored>();
  const secrets = new Map<string, string>();

  return {
    loadLocalStorage: (name: string) => local.get(name) ?? null,
    saveLocalStorage: (name: string, value: Stored) => {
      local.set(name, value);
    },
    secretStorage: {
      getSecret: (name: string) => secrets.get(name) ?? null,
      setSecret: (name: string, value: string) => {
        secrets.set(name, value);
      },
    },
  };
};

type App = ReturnType<typeof makeApp>;

const protocols = new Map<string, (params: Record<string, string>) => void>();
const commands = new Map<string, () => void>();

class Plugin extends Component {
  readonly app: App;

  constructor(app: App) {
    super();
    this.app = app;
  }

  addCommand({ callback, name }: { callback: () => void; name: string }) {
    commands.set(name, callback);
    this.register(() => {
      commands.delete(name);
    });
  }

  addSettingTab({ display }: { display: () => void }) {
    this.register(display);
  }

  addStatusBarItem() {
    this.register(() => {});

    return document.body.createEl("footer");
  }

  registerObsidianProtocolHandler(name: string, handler: (params: Record<string, string>) => void) {
    protocols.set(name, handler);
    this.register(() => {
      protocols.delete(name);
    });
  }
}

class Modal {
  readonly contentEl: HTMLElement;
  readonly #dialog: HTMLElement;
  readonly #title: HTMLElement;

  constructor() {
    this.#dialog = document.body.createEl("section");
    this.#dialog.hidden = true;
    this.#dialog.setAttribute("role", "dialog");
    this.#title = this.#dialog.createEl("h2");
    this.contentEl = this.#dialog.createEl("div");
  }

  close() {
    this.#dialog.remove();
  }

  open() {
    this.#dialog.hidden = false;
  }

  setTitle(title: string) {
    this.#title.setText(title);
  }
}

const buttonOf = (parent: HTMLElement) => {
  const element = parent.createEl("button");

  const button = {
    onClick: (handler: () => void) => {
      element.addEventListener("click", handler);

      return button;
    },
    setButtonText: (text: string) => {
      element.setText(text);

      return button;
    },
    setCta: () => button,
  };

  return button;
};

const textOf = (parent: HTMLElement) => {
  const inputEl = document.createElement("input");
  parent.append(inputEl);

  const text = {
    inputEl,
    onChange: (handler: (value: string) => void) => {
      inputEl.addEventListener("input", () => {
        handler(inputEl.value);
      });

      return text;
    },
    setPlaceholder: (placeholder: string) => {
      inputEl.placeholder = placeholder;

      return text;
    },
  };

  return text;
};

class Setting {
  readonly #row: HTMLElement;

  constructor(parent: HTMLElement) {
    this.#row = parent.createEl("div");
  }

  addButton(make: (button: ReturnType<typeof buttonOf>) => void) {
    make(buttonOf(this.#row));

    return this;
  }

  addText(make: (text: ReturnType<typeof textOf>) => void) {
    make(textOf(this.#row));

    return this;
  }

  setDesc(text: string) {
    this.#row.createEl("p", { text });

    return this;
  }

  setName(text: string) {
    this.#row.createEl("h3", { text });

    return this;
  }
}

class PluginSettingTab {
  readonly containerEl: HTMLElement;

  constructor() {
    this.containerEl = document.body.createEl("aside");
  }
}

class Notice {
  constructor(text: string) {
    document.body.createEl("p", { text });
  }
}

interface AskedRequest {
  readonly body: ArrayBuffer;
  readonly contentType: string | undefined;
  readonly headers: Record<string, string>;
  readonly method: string;
  readonly url: string;
}

const requestUrl = async ({ body, contentType, headers, method, url }: AskedRequest) => {
  const answer = await globalThis.siteRequest({
    body: new TextDecoder().decode(body),
    headers: contentType === undefined ? headers : { ...headers, "content-type": contentType },
    method,
    url,
  });

  return {
    arrayBuffer: new TextEncoder().encode(answer.body).buffer,
    headers: answer.headers,
    status: answer.status,
  };
};

const obsidian = { Component, Modal, Notice, Plugin, PluginSettingTab, Setting, requestUrl };

const makeApp = () => {
  const { remove, textOf: read, vault, write } = memoryVault();

  return {
    ...memoryStorage(),
    fileManager: {
      trashFile: async ({ path }: { path: string }) => {
        remove(path);
        await Promise.resolve();
      },
    },
    page: { read, remove, write },
    vault,
    workspace: {
      onLayoutReady: (ready: () => void) => {
        ready();
      },
    },
  };
};

type PluginClass = new (app: App) => Plugin;

interface PluginModule {
  exports: { default?: PluginClass };
}

const openObsidian = (notes: Record<string, string>) => {
  const { default: Loaded } = globalThis.module.exports;

  if (Loaded === undefined) {
    throw new Error("The plugin's file exports no plugin");
  }

  const app = makeApp();

  for (const [path, text] of Object.entries(notes)) {
    app.page.write(path, text);
  }

  new Loaded(app).onload();

  return {
    ...app.page,
    openLink: (link: string) => {
      const { host, searchParams } = new URL(link);
      protocols.get(host)?.(Object.fromEntries(searchParams));
    },
    runCommand: (name: string) => {
      commands.get(name)?.();
    },
  };
};

const module: PluginModule = { exports: {} };

Object.assign(globalThis, {
  exports: module.exports,
  module,
  require: () => obsidian,
  startObsidian: openObsidian,
});
