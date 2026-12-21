/**
 * A document of <db-diagram> edited as its JSON: the modal dialog opened by the buttons "Schema", "Positions"
 * and "Meta" of the toolbar. It shows the document as it is now, as a text which can be read, copied and changed
 * by hand, for what the diagram has no control for (or for what is quicker to type).
 *
 *   createJsonDialog()   the dialog: a <popover-modal> (./popover/modal.js, the modal of the popover skills) with
 *                        a textarea, the place for what is wrong, Cancel and Apply.
 *                        Returns { element, open(title, value, onApply) }
 *
 * onApply(value) gets what the text parses to and decides: it returns a text saying what is wrong with it (shown
 * under the textarea, the dialog stays open with the text as it was typed), or null after it took the value
 * (the dialog closes). A text which is not a JSON at all is refused here, before onApply.
 *
 * The text is edited in <ace-editor> (the ace-editor-web-component skill, "cdn mode": the user asked for it on
 * 2026-12-21), a code editor with the colors and the checks of JSON. Nothing of it is in this package: the
 * element and Ace itself are loaded from their CDNs when the dialog is first opened. Until they are there, and
 * when they can't be (no network), the text is in a plain <textarea>: the dialog works either way.
 * A page which has registered <ace-editor> itself (a bundled copy) is left alone: its element is used.
 */

import { h } from "./dom.ts";
import "./popover/modal.js";
import type { ModalElement } from "./popover/modal.js";

// null: the value was taken
type Apply = (value: unknown) => string | null;

// typed as string: an address is not a module TypeScript could look into
const ACE_ELEMENT: string = "https://stopsopa.github.io/ace-editor-webcomponent/ace-web-component.js";
const ACE_MAIN = "https://cdnjs.cloudflare.com/ajax/libs/ace/1.43.3/ace.min.js";

// what is used of <ace-editor>: like a textarea
type AceElement = HTMLElement & { value: string };

// Registers <ace-editor>, once for the page. false: it could not be loaded
let aceLoading: Promise<boolean> | undefined;

const loadAce = () =>
  (aceLoading ??= (async () => {
    if (customElements.get("ace-editor")) return true;
    try {
      const module = (await import(/* @vite-ignore */ ACE_ELEMENT)) as { setDataMainAce: (url: string) => void };
      // no script tag to carry data-main-ace: where the element finds Ace itself
      module.setDataMainAce(ACE_MAIN);
      return true;
    } catch {
      return false;
    }
  })());

export function createJsonDialog() {
  let onApply: Apply = () => null;

  const textarea = h("textarea", {
    class: "dbd-json-text",
    spellcheck: "false",
    "aria-label": "JSON",
    "data-testid": "dbd-json-text",
  });
  // where the text is: the textarea, then <ace-editor> in its place once it is loaded. Both have `value`
  let field: HTMLTextAreaElement | AceElement = textarea;

  // No id: the element gives itself one which is unique in the page (there can be many diagrams)
  const useAce = () => {
    if (field !== textarea) return;
    const ace = h("ace-editor" as "div", {
      class: "dbd-json-ace",
      lang: "json",
      "tab-size": "2",
      "min-height-lines": "12",
      "data-testid": "dbd-json-text",
    }) as unknown as AceElement;
    // what was typed in the textarea meanwhile is kept
    ace.value = textarea.value;
    textarea.replaceWith(ace);
    field = ace;
  };
  const error = h("div", { class: "dbd-json-error", role: "alert", hidden: true, "data-testid": "dbd-json-error" });

  const fail = (text: string | null) => {
    error.textContent = text ?? "";
    error.hidden = !text;
  };

  const apply = () => {
    let value: unknown;
    try {
      value = JSON.parse(field.value);
    } catch (e) {
      return fail(`Not a valid JSON: ${e instanceof Error ? e.message : String(e)}`);
    }
    const problem = onApply(value);
    if (problem) return fail(problem);
    element.close();
  };

  const form = h("div", { class: "dbd-json-form" }, textarea, error);
  form.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) apply();
  });

  // the classes of the dialog of a note (db-diagram.css): the same look of the modal and of its two buttons
  const element = h(
    "popover-modal" as "div",
    { class: "dbd-note-dialog dbd-json-dialog", width: "860px", animation: "fade" },
    form,
    h(
      "button",
      {
        type: "button",
        slot: "footer",
        class: "dbd-note-cancel",
        "data-testid": "dbd-json-cancel",
        onclick: () => element.close(),
      },
      "Cancel",
    ),
    h(
      "button",
      { type: "button", slot: "footer", class: "dbd-note-save", "data-testid": "dbd-json-apply", onclick: apply },
      "Apply",
    ),
  ) as unknown as ModalElement;

  const open = (title: string, value: unknown, apply: Apply) => {
    onApply = apply;
    element.setAttribute("header", title);
    field.value = JSON.stringify(value, null, 2);
    fail(null);
    element.show();
    // after the modal did its own moving of the focus (to itself, it can't see into the shadow root it is in)
    setTimeout(() => {
      field.focus();
      if (field !== textarea) return;
      textarea.setSelectionRange(0, 0);
      textarea.scrollTop = 0;
    }, 50);
    void loadAce().then((loaded) => {
      if (!loaded || field !== textarea) return;
      useAce();
      if (element.open) field.focus();
    });
  };

  return { element, open };
}
