/**
 * Icons of the buttons of <db-diagram>: inline svg, drawn with a stroke in the color of the text around
 * (currentColor), sized by css (.dbd-svg, 1em by default so they follow the font size).
 *
 *   button.append(icon("undo"));
 *
 * They are decoration (aria-hidden): a button with only an icon in it needs aria-label and a tooltip.
 * A new icon: add its paths to ICONS, drawn in the 24 x 24 box with a 2px stroke like the others.
 * An icon made of filled shapes (from a set of solid icons): { fill: [paths] } in place of the list, then its
 * paths are filled with the color of the text and have no stroke.
 */

import { s } from "./dom.ts";

type Shape = string[] | { fill: string[] };

const ICONS = {
  undo: ["M9 14 4 9l5-5", "M4 9h10.5a5.5 5.5 0 0 1 0 11H11"],
  redo: ["m15 14 5-5-5-5", "M20 9H9.5a5.5 5.5 0 0 0 0 11H13"],
  // arrow down to a tray: download
  save: ["M12 3v12", "m7 10 5 5 5-5", "M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"],
  // arrow up from a tray: upload
  load: ["M12 15V3", "m7 8 5-5 5 5", "M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"],
  plus: ["M12 5v14", "M5 12h14"],
  // a table with a plus in its corner
  table: ["M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7", "M3 9h9", "M9 9v12", "M18 2v6", "M15 5h6"],
  // an arrow into the top left corner
  corner: ["M4 4v9", "M4 4h9", "m4 4 16 16"],
  zoom: ["M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Z", "m20 20-4-4"],
  chevron: ["m6 9 6 6 6-6"],
  close: ["M18 6 6 18", "m6 6 12 12"],
  // a pencil over a sheet: "edit as JSON", the buttons "Schema", "Positions", "Meta" of the toolbar.
  // bxs:edit of Boxicons Solid (MIT, https://github.com/box-icons/boxicons), picked by the user on 2026-12-21
  edit: {
    fill: [
      "m18.988 2.012l3 3L19.701 7.3l-3-3zM8 16h3l7.287-7.287l-3-3L8 13z",
      "M19 19H8.158c-.026 0-.053.01-.079.01c-.033 0-.066-.009-.1-.01H5V5h6.847l2-2H5c-1.103 0-2 .896-2 2v14c0 1.104.897 2 2 2h14a2 2 0 0 0 2-2v-8.668l-2 2z",
    ],
  },
  pencil: ["M12 20h9", "M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"],
  // an arrow going around, counterclockwise
  reset: ["M3 12a9 9 0 1 0 3-6.7L3 8", "M3 3v5h5"],
} satisfies Record<string, Shape>;

export type IconName = keyof typeof ICONS;

const paths = (shape: Shape) =>
  Array.isArray(shape)
    ? shape.map((d) => s("path", { d }))
    : shape.fill.map((d) => s("path", { d, fill: "currentColor", stroke: "none" }));

export function icon(name: IconName): SVGSVGElement {
  return s(
    "svg",
    {
      class: "dbd-svg",
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    ...paths(ICONS[name]),
  );
}
