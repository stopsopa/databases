/*
 * COPY of popover-react.d.ts of the popover-react-tooltip skill (https://github.com/stopsopa/popover),
 * unchanged below this comment. Types only: `interestfor` on a <button> / <a>, `popoverTarget` on any element.
 *
 * In this project the tooltips of the DEMO PAGES are the ones of that skill (the diagram has its own, in
 * src/wc/tips.ts, from the vanilla flavour of the same skill). Its other two files are not copied a second time:
 *   popover.css    src/wc/popover/popover.css, the same universal file, imported for the page by src/demo/Demos.tsx
 *   interestfor    the npm package, imported by src/demo/Demos.tsx
 *   popover.js     not loaded: every tooltip of the demo pages sits on a <button>, which needs only interestfor
 * How to find the places using it: search for "interestfor=" in src/demo.
 */
/**
 * TypeScript + React only: attributes React passes to the DOM, but its types do not know (yet).
 * Copy this file into your project (anywhere tsconfig.json "include" covers), nothing to import.
 *
 *   <button interestfor="id">                    native, interest invokers (Chrome / Edge 142+, polyfill elsewhere)
 *   <span popoverTarget="id">                    natively only on <button> / <input>, on any element with popover.js
 *   <span popoverTarget="id" data-popover-hover> data-* attributes need no types
 *
 * Demo: https://stopsopa.github.io/popover/
 */
import "react";

declare module "react" {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- module augmentation: the name has to match the one of React
  interface HTMLAttributes<T> {
    /** interest invokers: https://developer.mozilla.org/en-US/docs/Web/API/Popover_API/Using_interest_invokers */
    interestfor?: string;
    /** natively only on <button> / <input>. With popover.js on any element */
    popoverTarget?: string;
    popoverTargetAction?: "hide" | "show" | "toggle";
  }
}
