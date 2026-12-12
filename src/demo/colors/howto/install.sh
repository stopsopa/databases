# a new project: Vite + TypeScript, no framework
npm create vite@latest my-diagram -- --template vanilla-ts
cd my-diagram
npm install

# the web component: the directory src/wc/ of https://github.com/stopsopa/databases, as it is
npx degit stopsopa/databases/src/wc src/wc

# what this command downloads:
#
#   src/wc/
#     index.ts                the entry: importing it registers <db-diagram>, exports everything a page needs
#     db-diagram.ts           the element itself
#     db-diagram.css          all its styles
#     schema.ts               the types of the JSON documents (DbSchema, DbPositions, DbMeta) + their validators
#     types.ts                the types of custom rows and tables
#     table.ts  row.ts  note.ts          how a table, a row and a note are drawn by default
#     edit.ts  layout.ts  meta.ts       changes of the schema, geometry, the metadata document
#     io.ts  zip.ts                      "Save" and "Load"
#     dom.ts  icons.ts  tips.ts          helpers: creating elements, icons, tooltips
#     react.d.ts              the <db-diagram> tag for JSX, types only
#     popover/                modal.d.ts  modal.js  popover.css  popover.ts
#     textarea/               addCss.ts  textareaResize.ts

# the one npm package it needs (the polyfill of its tooltips for browsers other than Chrome / Edge)
npm install interestfor

npm run dev
