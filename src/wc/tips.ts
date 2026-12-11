/**
 * Tooltips of <db-diagram>: the texts used in many places, and the mechanism.
 *
 *   setTip(button, TIPS.undo);                       a text
 *   setTip(pencil, { note });                        a note, rendered by renderNote of the diagram
 *   setTip(row, column.comment, { where: "left" });  undefined / null / "": no tooltip
 *
 * Never the title attribute. One element per diagram (a popover="hint" in its shadow root) shows them all:
 * installTooltips() watches the pointer and the keyboard focus over the elements marked by setTip(), fills
 * that element with the content of the one in question and opens it next to it. Placement is the css of
 * ./popover/popover.css (the classes: top, bottom, left, right, top-left...).
 *
 * Why not popover.js / the interestfor polyfill of the popover skills, which the React version used: they look
 * elements up in the document, and a shadow root is closed to that. Here the same native Popover API is called
 * directly.
 */

import type { Note } from "./schema.ts";

export const TIPS = {
  undo: "Undo (ctrl / cmd + Z)",
  redo: "Redo (ctrl / cmd + shift + Z)",
  fit: "Align the canvas to the top left corner of all tables",
  zoom: "Reset the zoom",
  dismiss: "Dismiss",
  color: "Color of the table",
  colorNone: "Default color",
  colorAny: "Any color",
  removeTable: "Remove the table",
  removeColumn: "Remove the column",
  pk: "Primary key",
  nullable: "Nullable",
  notNull: "NOT NULL",
  edit: "Double click to edit",
  default:
    'Default value of the column (optional): double click to set or change it.\nLeave it empty for no default. Text goes in quotes: "new". Without quotes 42, true and NULL are a number, a boolean and null',
  link: "Drag onto the column this one references",
  grip: "Drag up or down to change the order of columns",
  note: "Write a note",
  point: "Drag to move. Ctrl / cmd / alt + click or double click to remove",
  straighten: "Remove all points of the line",
  removeRelation: "Remove the relation (Delete)",
  relation: "Drag the line to lead it through a point",
};

export type TipContent = string | { note: Note };

type Tip = { content: TipContent; where: string };

const tips = new WeakMap<Element, Tip>();

const MARK = "data-tip";

export function setTip(el: Element, content: TipContent | null | undefined, options: { where?: string } = {}) {
  if (content === null || content === undefined || content === "") {
    tips.delete(el);
    el.removeAttribute(MARK);
    return;
  }
  tips.set(el, { content, where: options.where ?? "top" });
  if (!el.hasAttribute(MARK)) el.setAttribute(MARK, "");
}

const SHOW_DELAY = 300;
const HIDE_DELAY = 150;

/**
 * root: where the marked elements are (the shadow root). box: the popover="hint" element showing the tooltips.
 * fillNote: puts a note into the box. Returns the function removing the listeners.
 */
export function installTooltips(root: ShadowRoot, box: HTMLElement, fillNote: (note: Note, box: HTMLElement) => void) {
  let anchor: Element | null = null;
  let showTimer: ReturnType<typeof setTimeout> | undefined;
  let hideTimer: ReturnType<typeof setTimeout> | undefined;

  const isOpen = () => box.matches(":popover-open");

  const hide = () => {
    clearTimeout(showTimer);
    clearTimeout(hideTimer);
    anchor = null;
    if (isOpen()) box.hidePopover();
  };

  const show = (el: Element) => {
    const tip = tips.get(el);
    if (!tip || !el.isConnected) return hide();
    if (isOpen()) box.hidePopover();
    const isNote = typeof tip.content !== "string";
    box.className = `${tip.where} dbd-tip${isNote ? " dbd-tip-note" : ""}`;
    box.replaceChildren();
    if (typeof tip.content === "string") box.textContent = tip.content;
    else fillNote(tip.content.note, box);
    try {
      // source: the element the popover is anchored to
      box.showPopover({ source: el as HTMLElement });
    } catch {
      box.showPopover();
    }
  };

  const marked = (target: EventTarget | null) => (target instanceof Element ? target.closest(`[${MARK}]`) : null);

  const over = (e: Event) => {
    // back over the tooltip itself (the one of a note can be scrolled): it stays
    if (e.target instanceof Node && box.contains(e.target)) return clearTimeout(hideTimer);
    const el = marked(e.target);
    if (!el) return;
    clearTimeout(hideTimer);
    if (el === anchor) return;
    clearTimeout(showTimer);
    anchor = el;
    // moving from one element to its neighbour while a tooltip is shown: no waiting
    showTimer = setTimeout(() => show(el), isOpen() ? 0 : SHOW_DELAY);
  };

  const out = (e: Event) => {
    if (!anchor) return;
    const to = (e as PointerEvent).relatedTarget;
    if (to instanceof Node && (anchor.contains(to) || box.contains(to))) return;
    clearTimeout(showTimer);
    clearTimeout(hideTimer);
    hideTimer = setTimeout(hide, HIDE_DELAY);
  };

  const focusIn = (e: Event) => {
    const el = marked(e.target);
    if (el && el === e.target && el.matches(":focus-visible")) {
      anchor = el;
      show(el);
    }
  };

  // a press is the start of something else (a drag, an edit): the tooltip is in the way
  const events: [string, EventListener][] = [
    ["pointerover", over],
    ["pointerout", out],
    ["pointerdown", hide],
    ["focusin", focusIn],
    ["focusout", hide],
  ];
  for (const [type, listener] of events) root.addEventListener(type, listener);
  return () => {
    hide();
    for (const [type, listener] of events) root.removeEventListener(type, listener);
  };
}
