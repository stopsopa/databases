/**
 * The entry of the app (the PWA): a tool keeping database diagrams as JSON files in directories of the disk.
 * See ../../PWA.md for the whole picture, ./App.tsx for the screens.
 */
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

// importing it registers <db-diagram>
import * as component from "./wc/index.ts";
import App from "./App.tsx";
import { BUILTIN } from "./builtin.ts";
// a link opened while the app is running: this window takes it, no new one
import "./launch.ts";

// What the files a project brings (view.ts) get when they import "db-diagram": public/db-diagram.js reads it
// from here, so they work with the same instance of the component as the app. Before anything is rendered.
// The "default" renderers they get are the ones of the app (./builtin.ts: colors, notes in markdown), so a view
// calling the default one and adding to it keeps what the app adds to every project
(globalThis as unknown as { __dbDiagram: unknown }).__dbDiagram = {
  ...component,
  defaultRenderRow: BUILTIN.renderRow,
  defaultRenderTable: BUILTIN.renderTable,
  defaultRenderNote: BUILTIN.renderNote,
};

// starting with no network (public/sw.js). Not in the dev server: it would cache the modules of Vite
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js").catch(() => undefined);
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
