// What the name "db-diagram" resolves to for the files a project brings (see the import map in index.html):
// the web component the app itself runs, put on globalThis by src/main.tsx before any of them is loaded.
// One export for each runtime export of src/wc/index.ts: an export added there is added here too.
// defaultRenderRow / defaultRenderTable / defaultRenderNote are the ones of the app (src/builtin.ts), which
// call the ones of the component and add the colors and the notes in markdown.
const api = globalThis.__dbDiagram;

if (!api) throw new Error('db-diagram.js: the app has not started yet (globalThis.__dbDiagram is not set)');

export const TAG = api.TAG;
export const DbDiagramElement = api.DbDiagramElement;
export const defaultRenderRow = api.defaultRenderRow;
export const rowExtra = api.rowExtra;
export const editable = api.editable;
export const defaultRenderTable = api.defaultRenderTable;
export const tableExtra = api.tableExtra;
export const defaultRenderNote = api.defaultRenderNote;
export const defaultGenerateName = api.defaultGenerateName;
export const setTip = api.setTip;
export const TIPS = api.TIPS;
export const h = api.h;
export const s = api.s;
export const icon = api.icon;
export const VARIANTS = api.VARIANTS;
