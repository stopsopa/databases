import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";
import { defineConfig, globalIgnores } from "eslint/config";

export default defineConfig([
  // products of the build + files of skills copied as they are, not ours to lint
  // + the code shown in the "How to build it" tabs: files of other projects, not of this one
  globalIgnores([
    "dist",
    "build",
    "cdn",
    "bash/hardlink",
    "src/wc/popover",
    "src/wc/textarea",
    "src/demo/tabs",
    "src/demo/ace/ace-web-component.js",
    "src/demo/queryparams",
    "src/demo/*/howto",
    // the PWA: what is hardlinked there from the directories above (hardlinks.md), its static files, and
    // the example project (files of the user's directory, their import of "db-diagram" doesn't resolve here)
    "pwa/src/wc",
    "pwa/src/queryparams",
    "pwa/public",
    "pwa/example-extension",
  ]),
  {
    files: ["**/*.{ts,tsx}"],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
    },
  },
]);
