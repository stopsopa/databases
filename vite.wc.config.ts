import { defineConfig } from "vite";

// The second build of "xx build": the web component alone (src/wc/) as ONE file, dist/db-diagram.js. An ES
// module with everything inside (the css, the interestfor polyfill), for pages with no build step:
//
//   <script type="module" src="https://<host>/db-diagram.js"></script>
//   import { defaultRenderRow } from "https://<host>/db-diagram.js";
//
// It is added to what vite.config.ts built (emptyOutDir: false), so it has to run after it.
export default defineConfig({
  publicDir: false,
  build: {
    outDir: "dist",
    emptyOutDir: false,
    lib: {
      entry: "src/wc/index.ts",
      formats: ["es"],
      fileName: () => "db-diagram.js",
    },
  },
});
