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
 */

import { h } from "./dom.ts";
import "./popover/modal.js";
import type { ModalElement } from "./popover/modal.js";

// null: the value was taken
type Apply = (value: unknown) => string | null;

export function createJsonDialog() {
  let onApply: Apply = () => null;

  const textarea = h("textarea", {
    class: "dbd-json-text",
    spellcheck: "false",
    "aria-label": "JSON",
    "data-testid": "dbd-json-text",
  });
  const error = h("div", { class: "dbd-json-error", role: "alert", hidden: true, "data-testid": "dbd-json-error" });

  const fail = (text: string | null) => {
    error.textContent = text ?? "";
    error.hidden = !text;
  };

  const apply = () => {
    let value: unknown;
    try {
      value = JSON.parse(textarea.value);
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
    textarea.value = JSON.stringify(value, null, 2);
    fail(null);
    element.show();
    // after the modal did its own moving of the focus (to itself, it can't see into the shadow root it is in)
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(0, 0);
      textarea.scrollTop = 0;
    }, 50);
  };

  return { element, open };
}
