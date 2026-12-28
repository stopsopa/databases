/**
 * Types of ./alert-box.js, the <alert-box> element of the alert-webcomponent skill (the file is copied as it
 * is, https://stopsopa.github.io/alert-webcomponent/): the tag for JSX. Importing "./alert/alert-box.js"
 * registers the element.
 */
import type { DetailedHTMLProps, HTMLAttributes } from "react";

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "alert-box": DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> & {
        type?: "note" | "tip" | "important" | "warning" | "caution";
        // replaces the label of the type
        alert?: string;
        // icon, label and message in one line: for a short sentence
        "data-oneline"?: "";
      };
    }
  }
}
