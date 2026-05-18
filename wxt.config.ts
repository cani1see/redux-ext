import { defineConfig } from 'wxt';
import path from "path";

// See https://wxt.dev/api/config.html
export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  srcDir: "src",
  outDir: "dist",
  publicDir: "static",
  manifestVersion: 3,
  dev: {
    server: {
      port: 3335,
      strictPort: false,
    },
  },
  webExt: {
    chromiumArgs: ["--user-data-dir=./.wxt/chrome-data"],
  },
  manifest: ({ browser, manifestVersion, mode, command }) => {
    return {
      name: "wxt-dev-extension",
      permissions: [
        "storage",
        "tabs",
        "alarms",
        "cookies",
        "contextMenus",
        "identity",
        "scripting",
        "webNavigation",
        ...(browser !== "firefox" ? ["offscreen", "sidePanel"] : []),
      ],
      // Firefox-specific settings for MV3
      ...(browser === "firefox" && {
        // Override default CSP to exclude `upgrade-insecure-requests` (Firefox MV3 default),
        // which would upgrade custom provider HTTP URLs (e.g. LAN) to HTTPS.
        content_security_policy: {
          extension_pages: "script-src 'self' 'wasm-unsafe-eval'; object-src 'self';",
        },
        browser_specific_settings: {
          gecko: {
            strict_min_version: "112.0",
            data_collection_permissions: {
              required: ["none"],
              optional: ["technicalAndInteraction"],
            },
          },
        },
      }),
    }
  },
  vite: () => ({
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
  })
});
