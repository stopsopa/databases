# a new project: Vite + React + TypeScript
npm create vite@latest my-diagram -- --template react-ts
cd my-diagram
npm install

# two directories of https://github.com/stopsopa/databases, as they are, next to each other:
npx degit stopsopa/databases/src/wc src/wc                 # the web component <db-diagram>, does all the work
npx degit stopsopa/databases/src/dbdiagram src/dbdiagram   # <DbDiagram />, the thin React wrapper of it

# what these two commands download:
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
#
#   src/dbdiagram/
#     DbDiagram.tsx           <DbDiagram />
#     RowView.tsx             <RowView />: the default row, for a custom row to wrap
#     TableView.tsx           <TableView />: the same for a table
#     types.ts                the types of the props

# the one npm package the web component needs (the polyfill of its tooltips outside of Chrome / Edge)
npm install interestfor

npm run dev
