import { defineConfig } from "vite";

// The second build of "xx build": the web component alone (src/wc/) as ONE file, build/db-diagram.js. An ES
// module with everything inside (the css, the interestfor polyfill), for pages with no build step:
//
//   <script type="module" src="https://stopsopa.github.io/databases/cdn/db-diagram.js"></script>
//   import { defaultRenderRow } from "https://stopsopa.github.io/databases/cdn/db-diagram.js";
//
// build/ is not published. The file gets to the pages through cdn/: hardlinks.md links it there as
// cdn/db-diagram.js and "xx build" copies cdn/ to dist/cdn/.
export default defineConfig({
  publicDir: false,
  build: {
    outDir: "build",
    emptyOutDir: true,
    lib: {
      entry: "src/wc/index.ts",
      formats: ["es"],
      fileName: () => "db-diagram.js",
    },
  },
});
