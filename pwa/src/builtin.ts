/**
 * What the app adds to the diagram of EVERY project, with or without an extension (the user asked for it on
 * 2026-12-21: both started as the extension of example-extension/ and were liked enough to be the default):
 *
 *   colors   picked from ONE palette of the project, so a color used once is one click away everywhere:
 *              a row     the default row + a button opening the palette. The color is kept in `data.color` of
 *                        the column (the metadata) and shown as the background of the row. The button is not in
 *                        the row: ./builtin.diagram.css puts it in the menu shown next to a hovered row, after
 *                        "write a note"
 *              a table   the default table: the dot of its header already opens a palette of the colors of the
 *                        tables (kept in `color` of the table, the schema). Here it is given the colors of the
 *                        rows too
 *            The palette: no color, every color used in the project (by a header or by a row), any other color.
 *
 *   notes    written in markdown (the second half of this file):
 *              the tooltip of a note   rendered as markdown by <zero-md> (https://zerodevx.github.io/zero-md/)
 *              writing a note          a dialog of our own in place of the one of the diagram, taking most of
 *                                      the window: two tabs, "Markdown" (a textarea growing with its text,
 *                                      the one it opens on) and "Preview" (the note rendered)
 *
 * <zero-md> and the tabs (the vanilla-tabs skill, https://github.com/stopsopa/tabs) are loaded from their CDNs
 * when first needed. With no network notes still work: the tooltip shows the text as it is and the pencil opens
 * the dialog of the diagram.
 *
 * How it gets to a project (BUILTIN, the export of this file):
 *   - ./ProjectView.tsx gives the renderers to the <db-diagram> element when the extension has none of its own,
 *     and the css always (before the css of the extension);
 *   - ./main.tsx hands them to extensions as `defaultRenderRow` / `defaultRenderTable` / `defaultRenderNote` of
 *     "db-diagram": a view of a project calling "the default one" and adding to it keeps all of the above.
 *
 * The component itself (./wc/) knows nothing of it: `data` of a column is a place for its user, and the app is
 * one. So `color` of that `data` belongs to the app, an extension keeps its own keys next to it.
 */
import "./builtin.css";
import diagramCss from "./builtin.diagram.css?raw";
import { defaultRenderNote, defaultRenderRow, defaultRenderTable, h, rowExtra, setTip } from "./wc/index.ts";
import type {
  DbDiagramElement,
  DbMeta,
  DbPositions,
  DbSchema,
  Note,
  NoteRenderer,
  RowProps,
  RowRenderer,
  TableRenderer,
} from "./wc/index.ts";

// the documents as the app reads them: `data` of a column may hold the color of its row
type Types = {
  schema: DbSchema;
  positions: DbPositions;
  meta: DbMeta<undefined, { color?: string }>;
};

// the color at 50% of transparency
const half = (color: string) => `color-mix(in srgb, ${color} 50%, transparent)`;

// <input type="color"> takes only #rrggbb
const toHex = (color: string | undefined) => (color && /^#[0-9a-f]{6}$/i.test(color) ? color : "#2f6fed");

const unique = (colors: string[]) => [...new Set(colors.map((color) => color.toLowerCase()))];

// Every color used in the project: by the headers of the tables (schema) and by the rows (metadata).
// Read from the diagram the element is in, so it is always what the documents say now
function projectColors(inside: Element): string[] {
  const root = inside.getRootNode();
  if (!(root instanceof ShadowRoot)) return [];
  const diagram = root.host as DbDiagramElement<Types>;
  const colors: string[] = [];
  for (const table of diagram.schemas?.tables ?? []) {
    if (table.color) colors.push(table.color);
  }
  for (const table of Object.values(diagram.meta?.tables ?? {})) {
    for (const column of Object.values(table?.columns ?? {})) {
      if (column?.data?.color) colors.push(column.data.color);
    }
  }
  return unique(colors);
}

// ---- a table: the default one, its palette extended with the colors of the rows

const renderTable: TableRenderer<Types> = (props, table) => {
  defaultRenderTable<Types>(
    {
      ...props,
      palette: unique([...props.palette, ...projectColors(table)]),
      // the pencil of the header: our dialog (see "notes" below)
      onNote: (note) =>
        note === undefined ? editNote(props.table.name, props.note, props.onNote) : props.onNote(note),
    },
    table,
  );
};

// ---- a row: the default one + the button of its color and the palette it opens

type Parts = {
  // the props of the last call: listeners are added once and read what is current from here
  props: RowProps<Types>;
  row: HTMLElement;
  holder: HTMLElement;
  button: HTMLButtonElement;
  palette: HTMLElement | null;
  // the color while it is being chosen in the picker of the browser, the metadata gets it when the picker is done
  preview: string | null;
};

// by the place for additions of the default row: a row built again gets its parts again
const built = new WeakMap<HTMLElement, Parts>();

function paint(parts: Parts) {
  const color = parts.preview ?? parts.props.data?.color;
  parts.row.style.background = color ? half(color) : "";
  if (color) parts.button.style.setProperty("--row-color", color);
  else parts.button.style.removeProperty("--row-color");
}

// no color: no data at all, instead of an empty object for every column
function setColor(parts: Parts, color: string | undefined) {
  if (color === parts.props.data?.color) return;
  const rest = { ...parts.props.data };
  if (color) rest.color = color;
  else delete rest.color;
  // onData() puts the value in the metadata: the app then saves meta.json (or marks it as not saved)
  parts.props.onData(Object.keys(rest).length ? rest : undefined);
}

function build(row: HTMLElement, extra: HTMLElement, props: RowProps<Types>): Parts {
  const button = h("button", { type: "button", class: "color-button", "aria-label": "Color of the row" });
  // builtin.diagram.css keeps the button (and the palette) shown while the holder has the class "open": the mouse leaves
  // the row for the picker of the browser, and what is hidden would close it
  const holder = h("span", { class: "color-holder" }, button);
  const parts: Parts = { props, row, holder, button, palette: null, preview: null };
  setTip(button, "Color of the row");

  let root: Node | null = null;

  const close = () => {
    parts.palette?.remove();
    parts.palette = null;
    parts.preview = null;
    holder.classList.remove("open");
    root?.removeEventListener("pointerdown", outside, true);
    paint(parts);
  };

  // pressing anywhere else closes the palette
  const outside = (e: Event) => {
    if (!(e.target instanceof Node && holder.contains(e.target))) close();
  };

  const swatch = (color: string | undefined, tip: string) => {
    const on = color === parts.props.data?.color?.toLowerCase();
    // the classes of the palette of a table (db-diagram.css): the same look
    const one = h("button", {
      type: "button",
      class: `dbd-swatch${color ? "" : " dbd-swatch-none"}${on ? " dbd-on" : ""}`,
      style: color && `background: ${color}`,
      "aria-label": tip,
      onclick: () => {
        close();
        setColor(parts, color);
      },
    });
    setTip(one, tip);
    return one;
  };

  const open = () => {
    const wheel = h("input", { type: "color" });
    wheel.value = toHex(parts.props.data?.color);
    // "input": every move in the picker, only a preview. "change": the picker is done, the color is kept
    wheel.addEventListener("input", () => {
      parts.preview = wheel.value;
      paint(parts);
    });
    wheel.addEventListener("change", () => {
      const color = wheel.value;
      close();
      setColor(parts, color);
    });
    const any = h("label", { class: "dbd-swatch dbd-swatch-wheel" }, wheel);
    setTip(any, "Any color");

    parts.palette = h(
      "div",
      { class: "dbd-colors" },
      swatch(undefined, "No color"),
      ...projectColors(row).map((color) => swatch(color, color)),
      any,
    );
    holder.append(parts.palette);
    holder.classList.add("open");
    root = row.getRootNode();
    root.addEventListener("pointerdown", outside, true);
  };

  button.addEventListener("click", () => (parts.palette ? close() : open()));

  extra.append(holder);
  built.set(extra, parts);
  return parts;
}

// Called on every change with the same element of the row: the additions are created once, then only updated.
// props.data and props.onData() are typed by Types
const renderRow: RowRenderer<Types> = (props, row) => {
  defaultRenderRow<Types>(
    {
      ...props,
      // the pencil of the row: our dialog (see "notes" below)
      onNote: (note) =>
        note === undefined
          ? editNote(`${props.table.name}.${props.column.name}`, props.note, props.onNote)
          : props.onNote(note),
    },
    row,
  );
  const extra = rowExtra(row); // the place the default row has for additions
  if (!extra) return;

  const parts = built.get(extra) ?? build(row, extra, props);
  parts.props = props;
  paint(parts);
};

// ================================================================ notes in markdown

// typed as string: an address is not a module TypeScript could look into
const ZERO_MD: string = "https://cdn.jsdelivr.net/npm/zero-md@3?register";
const TABS_JS: string = "https://stopsopa.github.io/tabs/skills/vanilla-tabs/vanilla-tabs.esm.js";
const TABS_CSS = "https://stopsopa.github.io/tabs/skills/vanilla-tabs/vanilla-tabs.css";

// Registers the element <zero-md>. Loaded once, false: it could not be loaded (no network)
let markdownLoading: Promise<boolean> | undefined;

// an address of a CDN, not a chunk of the app (those are not allowed, see "Things found out the hard way" of
// ../CONTEXT.md): it is the same for every release
const loadMarkdown = () =>
  (markdownLoading ??= import(/* @vite-ignore */ ZERO_MD).then(
    () => true,
    () => false,
  ));

/*
  The look <zero-md> gives to the text, in place of its default one: that one follows the system (dark letters on
  white, or the opposite), and a note is always shown on white here (the tooltip, the dialog). A <template>
  inside of <zero-md> replaces its default stylesheets.
*/
const MARKDOWN_LOOK = `
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/github-markdown-css@5/github-markdown-light.min.css" />
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@highlightjs/cdn-assets@11/styles/github.min.css" />
  <style>
    /* every note in Inter (the user asked for it on 2026-12-21, with these settings). The font itself is loaded
       by builtin.css: a font of the page is known in every shadow root. Code keeps its monospace font */
    .markdown-body {
      font-family: "Inter", sans-serif;
      font-feature-settings: "liga" 1, "calt" 1, "zero", "ss01";
    }
    @supports (font-variation-settings: normal) {
      .markdown-body {
        font-family: "Inter var", sans-serif;
      }
    }
    .markdown-body :is(code, pre, kbd, samp, tt) {
      font-feature-settings: normal;
    }
  </style>
`;

// a text rendered as markdown
function markdown(text: string): HTMLElement {
  const source = h("script", { type: "text/markdown" });
  source.textContent = text;
  const look = document.createElement("template");
  look.innerHTML = MARKDOWN_LOOK;
  return h("zero-md" as "div", null, look, source);
}

// ---- the tooltip of a note

// the note each tooltip shows now: loading takes a moment, the note can change meanwhile
const shown = new WeakMap<HTMLElement, Note>();

const renderNote: NoteRenderer = (note, box) => {
  shown.set(box, note);
  // the way the diagram shows a note: until <zero-md> is there, and when it can't be
  defaultRenderNote(note, box);
  loadMarkdown().then((ready) => {
    if (ready && shown.get(box) === note)
      box.replaceChildren(h("div", { class: "note-markdown" }, markdown(note.note)));
  });
};

// ---- the dialog a note is written in

// the part of the vanilla-tabs library used here
type VanillaTabs = {
  bind(): () => void;
  active(options?: { root: Element }): string[];
  activeByIndex(element: Element, index: number): void;
  on(element: Element, callback: (detail: { index: number }) => void): () => void;
};

// null: could not be loaded
let tabsLoading: Promise<VanillaTabs | null> | undefined;

function loadTabs() {
  return (tabsLoading ??= (async () => {
    try {
      const module = await import(/* @vite-ignore */ TABS_JS);
      const tabs = module.default as VanillaTabs;
      document.head.append(h("link", { rel: "stylesheet", href: TABS_CSS }));
      // handling of clicks and of the keyboard, for all tabs of the page
      tabs.bind();
      return tabs;
    } catch {
      return null;
    }
  })());
}

type Save = (note?: Note | null) => void;

type Modal = HTMLElement & { show(): void; close(): void };

// the order of the tabs. "Markdown" is the first one and the one the dialog opens on (the user asked for it on
// 2026-12-21): the pencil is pressed to write, the note is read in its tooltip
const MARKDOWN = 0;
const PREVIEW = 1;

/*
  The dialog lives in the page, not in the diagram (a shadow root): the tabs library and the textarea-resize
  library of the app work on what the page can see. So its css is ./builtin.css (of the page) and not
  ./builtin.diagram.css, which goes to the diagram.
*/
let editor: { open: (subject: string, note: Note | undefined, save: Save) => void } | undefined;

function createEditor(tabs: VanillaTabs) {
  let onSave: Save = () => {};

  // grows with its text: the textarea-resize skill, a part of the diagram, watches the page for this attribute
  const textarea = h("textarea", {
    class: "note-editor-text",
    placeholder: "Markdown",
    "data-textareaautoresize": "note-editor",
  });
  const preview = h("div");

  // the markup of the vanilla-tabs skill: buttons and panels are matched by position
  const panels = h(
    "div",
    { "data-vanilla-tabs": "" },
    h("div", { "data-buttons": "" }, h("span", null, "Markdown"), h("span", null, "Preview")),
    h("div", { "data-tabs": "" }, h("div", null, textarea), h("div", null, preview)),
  );

  const save = () => {
    const text = textarea.value.trim();
    modal.close();
    // an empty text removes the note
    onSave(text ? { type: "markdown", note: text } : null);
  };

  // <popover-modal>: the modal of the diagram (the popover-vanilla-modal-dialog skill), registered by it
  const modal = h(
    "popover-modal" as "div",
    { class: "gcp-css note-editor", width: "92vw", animation: "fade" },
    panels,
    h("button", { type: "button", slot: "footer", class: "secondary", onclick: () => modal.close() }, "Cancel"),
    h("button", { type: "button", slot: "footer", onclick: save }, "Save"),
  ) as unknown as Modal;

  modal.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) save();
  });

  const show = () => {
    const text = textarea.value.trim();
    preview.replaceChildren(
      text
        ? markdown(text)
        : h("p", { class: "note-editor-empty" }, 'Nothing to show yet: write the note in the tab "Markdown".'),
    );
  };

  document.body.append(modal);
  tabs.active({ root: modal });
  // the preview is rendered when its tab is opened
  tabs.on(panels, ({ index }) => {
    if (index === PREVIEW) show();
  });

  return {
    open(subject: string, note: Note | undefined, save: Save) {
      onSave = save;
      modal.setAttribute("header", `Note of ${subject}`);
      textarea.value = note?.note ?? "";
      show();
      // always the text to write, also for a note which exists
      tabs.activeByIndex(panels, MARKDOWN);
      modal.show();
      setTimeout(() => textarea.focus(), 50);
    },
  };
}

// save: onNote of the props. With a note it sets it, with nothing it opens the dialog of the diagram
function editNote(subject: string, note: Note | undefined, save: Save) {
  Promise.all([loadTabs(), loadMarkdown()]).then(([tabs]) => {
    if (!tabs) return save();
    editor ??= createEditor(tabs);
    editor.open(subject, note, save);
  });
}

// ================================================================ what the app uses

// typed for any project: the renderers read only what is declared in Types above and pass the rest through
export const BUILTIN = {
  renderRow: renderRow as unknown as RowRenderer,
  renderTable: renderTable as unknown as TableRenderer,
  renderNote,
  // for the shadow root of the diagram
  css: diagramCss,
};
