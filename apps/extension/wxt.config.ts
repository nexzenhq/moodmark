import { defineConfig } from "wxt";
import tailwindcss from "@tailwindcss/vite";
import { excalidrawFontFiles, trimExcalidraw } from "./scripts/vite/excalidraw";

/**
 * Pins the Chrome extension ID in development (magkmjlafjmgcopcgogdncjkafhfekoo)
 * so Google sign-in's redirect URI stays registered. Public key only; the
 * Chrome Web Store assigns its own ID, which needs its own redirect URI.
 */
const DEV_CHROME_KEY =
  "MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA/DtbDXRKFecJTPz1AkKwNDHM1woEi9RW/DSze69B+Q3VWOxen+OIxORUHDTXwpzdns//VIytSA6UCQtj7FGkn/fnuclgfyMW/Mz0yC1hhABXkjmvuWGtSnY4XQdnm6oYi2w8APyHZFsPVi9oyzL9xBOwxoVvIPaWeSnAgcRoXXd+hoN3/YSbhucK3VWOghALL7OlDrfT/82jem0tAh2o6COyoVu11nWEGvU+UUcoMBb3CEFXxhcy6XlKcE6KP8/exAv/OxWEWNw7qsQ89l0Y2yzeI1DB0H7L1lrcFYBHZj6xjuepRYD2qIx7LHGwAIs4pZ7a9HNO7/JFO4vxdWmyaQIDAQAB";

// See https://wxt.dev/api/config.html
export default defineConfig({
  modules: ["@wxt-dev/module-react", "@wxt-dev/auto-icons"],
  srcDir: "src",
  autoIcons: {
    baseIconPath: "assets/icon.svg",
    developmentIndicator: false,
  },
  vite: () => ({
    plugins: [tailwindcss(), trimExcalidraw()],
  }),
  hooks: {
    "build:publicAssets": (_wxt, files) => {
      files.push(...excalidrawFontFiles());
    },
  },
  manifest: ({ browser, mode }) => ({
    // WXT would otherwise use the workspace package name, @moodmark/extension.
    name: "Moodmark",
    ...(browser !== "firefox" &&
      mode === "development" && { key: DEV_CHROME_KEY }),
    // A fixed add-on ID keeps Firefox's sign-in redirect URI stable.
    ...(browser === "firefox" && {
      browser_specific_settings: { gecko: { id: "moodmark@nexzen.sh" } },
    }),
    permissions: [
      "storage",
      "unlimitedStorage",
      "tabs",
      "scripting",
      "contextMenus",
      "declarativeNetRequest",
      "declarativeNetRequestWithHostAccess",
      "declarativeNetRequestFeedback",
      // Drive sync: Google sign-in and the periodic sync.
      "identity",
      "alarms",
    ],
    host_permissions: ["https://*/*", "<all_urls>"],
    web_accessible_resources: [
      {
        resources: ["icon.png", "icon_marked.png"],
        matches: ["<all_urls>"],
      },
    ],
  }),
});
