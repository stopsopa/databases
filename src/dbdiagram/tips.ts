/**
 * Texts of the tooltips of <DbDiagram /> which are the same wherever they are shown, and how an element
 * points to one (popover-react-tooltip skill, never the title attribute).
 *
 * Each text is rendered once per diagram by <Tips /> (./parts.tsx) with the id `${tid}${key}`: tid is the prefix
 * of the instance (given to renderRow / renderTable in their props), key is a key of TIPS. To show one:
 *
 *   <button interestfor={`${tid}removeColumn`}>          a button
 *   <span {...hint(`${tid}edit`)}>                       any other element
 *
 * A text of your own: render <Tip id="..."> (./parts.tsx) next to the element and point to its id the same way.
 */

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
    "Default value, double click to edit.\nEmpty: no default. NULL, true, 42 are read as such, quote them ('42') for text",
  link: "Drag onto the column this one references",
  grip: "Drag up or down to change the order of columns",
  note: "Write a note",
  point: "Drag to move. Ctrl / cmd / alt + click or double click to remove",
  straighten: "Remove all points of the line",
  removeRelation: "Remove the relation (Delete)",
  relation: "Drag the line to lead it through a point",
};

export type TipKey = keyof typeof TIPS;

// what makes an element which is not a button show a tooltip on hover (buttons use interestfor={id})
export const hint = (id: string) => ({ popoverTarget: id, "data-popover-hover": "" });
