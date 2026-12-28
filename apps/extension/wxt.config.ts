import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "wxt";

export default defineConfig({
  // Node runs the tests on these files as they are, so each names what it imports.
  imports: false,
  manifest: {
    action: { default_title: "Save page" },
    description: "Save the page you're on, with its text and images, to your own Inteligir site.",
    name: "Inteligir",
    // Everyone's site is their own, so its address is asked for once it is known.
    optional_host_permissions: ["https://*/*", "http://localhost/*"],
    permissions: [
      "activeTab",
      "alarms",
      "contextMenus",
      "scripting",
      "storage",
      "unlimitedStorage",
    ],
  },
  srcDir: "src",
  vite: () => ({
    plugins: [react(), tailwindcss()],
  }),
});
