// It fixes the id of a build loaded by hand to the store's: biedbnmohmigikheljajjdmhhdgnibom.
const PUBLIC_KEY =
  "MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAu0GHduwaVv8j7rtr0m1ebrepnTSPCbM6Tv/fZfsGn4Km+W3GF0t+b3NK/SzmihZI/NyLynzIAR57vh2L3vueNMAv3AML80OaHsfAUkl95cJNcZPxLwsuOk+yhAsj5S61G9o4J7XS9v+j0dJ12aHF96Peipbneeeqq5/GLGIyFP9qwOa4FjeCmziO80k5//VmW+KO+VrZdqqOg4Y+eQ+0rXTob1UxWE/gzCscRxz7EckBkXUZmg4cqDw3uZcDLkNvwVfXk8kGZ4CXz+7R4KYSrBolAXFHwxOlNFH+oRaTui3AdQN5WfkOofiKxGXecge6d2xfKVXPKgsdFhIiEdE83wIDAQAB";

export const ACTION_TITLE = "Save page";

const ICON_SIZES = [16, 32, 48, 128] as const;

const icons = Object.fromEntries(
  ICON_SIZES.map((size) => [String(size), `icons/icon-${size}.png`]),
);

const manifestOf = (version: string) => ({
  action: { default_icon: icons, default_title: ACTION_TITLE },
  background: { service_worker: "background.js", type: "module" as const },
  commands: { _execute_action: {} },
  description: "Save the page you're on, with its text and images, to your own Inteligir site.",
  icons,
  manifest_version: 3,
  minimum_chrome_version: "148",
  name: "Inteligir",
  // Everyone's site is their own, so its address is asked for once it is known.
  optional_host_permissions: ["https://*/*"],
  options_ui: { open_in_tab: true, page: "options.html" },
  permissions: ["activeTab", "alarms", "contextMenus", "scripting", "storage", "unlimitedStorage"],
  version,
});

export const extensionManifest = (version: string, { store }: { store: boolean }) => {
  const manifest = manifestOf(version);

  // The store gives the id itself, and refuses a key.
  return store
    ? manifest
    : {
        ...manifest,
        key: PUBLIC_KEY,
        optional_host_permissions: [...manifest.optional_host_permissions, "http://localhost/*"],
      };
};
