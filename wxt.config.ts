import { defineConfig } from "wxt";
import tailwindcss from "@tailwindcss/vite";

// See https://wxt.dev/api/config.html
export default defineConfig({
  modules: ["@wxt-dev/module-react", "@wxt-dev/auto-icons"],
  srcDir: "src",
  autoIcons: {
    baseIconPath: "assets/icon.svg",
    developmentIndicator: false,
  },
  vite: () => ({
    plugins: [tailwindcss()],
  }),
  manifest: {
    permissions: [
      "storage",
      "tabs",
      "declarativeNetRequest",
      "declarativeNetRequestWithHostAccess",
      "declarativeNetRequestFeedback",
    ],
    host_permissions: ["https://*/*", "<all_urls>"],
    web_accessible_resources: [
      {
        resources: [
          "icon.png",
          "icon_marked.png"
        ],
        matches: ["<all_urls>"],
      },
    ],
  },
});
