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
  readonly extension: string;
  path: string;
  readonly stat: { mtime: number; size: number };
}

type Listener = (file: { readonly path: string }, from?: string) => void;

interface ElementOptions {
  readonly cls?: string;
  readonly text?: string;
}

Object.assign(HTMLElement.prototype, {
  addClass(this: HTMLElement, name: string) {
    this.classList.add(name);
  },
  createDiv(this: HTMLElement, options?: ElementOptions) {
    return this.createEl("div", options);
  },
  createEl(this: HTMLElement, tag: string, options?: ElementOptions) {
    const child = document.createElement(tag);
    child.className = options?.cls ?? "";
    child.textContent = options?.text ?? "";
    this.append(child);

    return child;
  },
  empty(this: HTMLElement) {
    this.replaceChildren();
  },
  isShown(this: HTMLElement) {
    return this.checkVisibility();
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

    const file = {
      bytes,
      extension: path.slice(path.lastIndexOf(".") + 1),
      path,
      stat: { mtime: Date.now(), size: bytes.length },
    };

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
    modifyBinary: async (file: StandInFile, bytes: ArrayBuffer) => {
      put(file.path, new Uint8Array(bytes));
      await Promise.resolve();
    },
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
    attach: (path: string, bytes: string) => {
      put(
        path,
        Uint8Array.from({ length: Number(bytes) }, (_, index) => (index * 31) % 251),
      );
    },
    hashOf: async (path: string) => {
      const bytes = files.get(path)?.bytes;

      return bytes === undefined
        ? null
        : new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)).join(" ");
    },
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

type ViewMaker = (leaf: Leaf) => ItemView;

const views = new Map<string, ViewMaker>();
const protocols = new Map<string, (params: Record<string, string>) => void>();
const commands = new Map<string, () => void>();
const settingTabs = new Set<{ display: () => void }>();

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

  addRibbonIcon(_icon: string, title: string, onClick: () => void) {
    const icon = document.body.createEl("button");
    icon.ariaLabel = title;
    icon.addEventListener("click", onClick);

    return icon;
  }

  addSettingTab(tab: { display: () => void }) {
    settingTabs.add(tab);
    this.register(() => {
      settingTabs.delete(tab);
    });
  }

  addStatusBarItem() {
    this.register(() => {});

    return document.body.createEl("footer");
  }

  registerView(type: string, make: ViewMaker) {
    views.set(type, make);
    this.register(() => {
      views.delete(type);
    });
  }

  registerObsidianProtocolHandler(name: string, handler: (params: Record<string, string>) => void) {
    protocols.set(name, handler);
    this.register(() => {
      protocols.delete(name);
    });
  }
}

let loadedApp: App | null = null;

interface Leaf {
  readonly app: App | null;
  view: ItemView | null;
}

class ItemView extends Component {
  readonly app: App | null;
  readonly containerEl: HTMLElement;
  readonly contentEl: HTMLElement;

  constructor({ app }: Leaf) {
    super();
    this.app = app;
    this.containerEl = document.body.createEl("nav");
    this.contentEl = this.containerEl.createEl("div");
  }

  async onOpen() {
    await Promise.resolve();
  }
}

class Modal {
  readonly app: App;
  readonly contentEl: HTMLElement;
  readonly #dialog: HTMLElement;
  readonly #title: HTMLElement;

  constructor(app: App) {
    this.app = app;
    this.#dialog = document.body.createEl("section");
    this.#dialog.hidden = true;
    this.#dialog.setAttribute("role", "dialog");
    this.#title = this.#dialog.createEl("h2");
    this.contentEl = this.#dialog.createEl("div");
  }

  close() {
    this.#dialog.remove();
    this.onClose();
  }

  onClose() {}

  open() {
    this.#dialog.hidden = false;
  }

  setTitle(title: string) {
    this.#title.setText(title);
  }
}

abstract class SuggestModal<T> extends Modal {
  readonly inputEl: HTMLInputElement;
  readonly #results: HTMLElement;
  emptyStateText: string;

  constructor(app: App) {
    super(app);
    this.emptyStateText = "";
    this.inputEl = this.contentEl.createEl("input");
    this.#results = this.contentEl.createEl("div");
    const close = this.contentEl.createEl("button", { text: "Close" });
    close.addEventListener("click", () => {
      this.close();
    });
    this.inputEl.addEventListener("input", () => {
      void this.#suggest();
    });
  }

  abstract getSuggestions(query: string): Promise<T[]>;

  abstract onChooseSuggestion(choice: T, event: MouseEvent): void;

  override open() {
    super.open();
    void this.#suggest();
  }

  abstract renderSuggestion(choice: T, el: HTMLElement): void;

  setPlaceholder(placeholder: string) {
    this.inputEl.placeholder = placeholder;
  }

  async #suggest() {
    const choices = await this.getSuggestions(this.inputEl.value);
    this.#results.empty();

    if (choices.length === 0) {
      this.#results.setText(this.emptyStateText);
    }

    for (const choice of choices) {
      const row = this.#results.createEl("div");
      row.setAttribute("role", "option");
      this.renderSuggestion(choice, row);
      row.addEventListener("click", (event) => {
        this.close();
        this.onChooseSuggestion(choice, event);
      });
    }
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
    setValue: (value: string) => {
      inputEl.value = value;

      return text;
    },
  };

  return text;
};

const toggleOf = (parent: HTMLElement) => {
  const box = parent.createEl("input");
  box.type = "checkbox";

  const toggle = {
    onChange: (handler: (on: boolean) => void) => {
      box.addEventListener("change", () => {
        handler(box.checked);
      });

      return toggle;
    },
    setValue: (on: boolean) => {
      box.checked = on;

      return toggle;
    },
  };

  return toggle;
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

  addToggle(make: (toggle: ReturnType<typeof toggleOf>) => void) {
    make(toggleOf(this.#row));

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

  hide() {
    this.containerEl.empty();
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

const Platform = { isMobile: false };

const setTooltip = (element: HTMLElement, tooltip: string) => {
  element.ariaLabel = tooltip;
};

const Keymap = { isModEvent: (event: MouseEvent) => event.ctrlKey || event.metaKey };

const obsidian = {
  Component,
  ItemView,
  Keymap,
  Modal,
  Notice,
  Platform,
  Plugin,
  PluginSettingTab,
  Setting,
  SuggestModal,
  requestUrl,
  setTooltip,
};

const openWorkspace = (vault: ReturnType<typeof memoryVault>["vault"]) => {
  const leaves = new Map<string, Leaf>();
  const listeners = new Set<() => void>();
  let active: string | null = null;

  const show = (path: string) => {
    active = path;

    for (const listener of listeners) {
      listener();
    }
  };

  return {
    ensureSideLeaf: async (type: string) => {
      const leaf: Leaf = leaves.get(type) ?? { app: loadedApp, view: null };
      leaves.set(type, leaf);

      if (leaf.view === null) {
        leaf.view = views.get(type)?.(leaf) ?? null;
        await leaf.view?.onOpen();
      }
    },
    getActiveFile: () => (active === null ? null : vault.getFileByPath(active)),
    getLeavesOfType: (type: string) =>
      [...leaves].flatMap(([of, leaf]) => (of === type ? [leaf] : [])),
    on: (_event: "file-open", listener: () => void) => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
    onLayoutReady: (ready: () => void) => {
      ready();
    },
    openLinkText: async (path: string) => {
      show(path);
      await Promise.resolve();
    },
  };
};

const makeApp = () => {
  const { attach, hashOf, remove, textOf: read, vault, write } = memoryVault();

  return {
    ...memoryStorage(),
    fileManager: {
      trashFile: async ({ path }: { path: string }) => {
        remove(path);
        await Promise.resolve();
      },
    },
    page: { attach, hashOf, read, remove, write },
    vault,
    workspace: openWorkspace(vault),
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

  loadedApp = app;
  new Loaded(app).onload();

  return {
    ...app.page,
    openNote: async (path: string) => {
      await app.workspace.openLinkText(path);
    },
    openSettings: () => {
      for (const tab of settingTabs) {
        tab.display();
      }
    },
    openedNote: () => app.workspace.getActiveFile()?.path ?? null,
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
  sleep: async (ms: number) => {
    // oxlint-disable-next-line promise/avoid-new -- a page's timers take a callback
    await new Promise((resolve) => {
      window.setTimeout(resolve, ms);
    });
  },
  startObsidian: openObsidian,
});
