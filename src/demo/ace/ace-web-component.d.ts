/**
 * Types of ./ace-web-component.js (a copy of a file of the ace-editor-web-component skill, plain JavaScript):
 * what this project uses of it, and the <ace-editor> tag for JSX.
 */
import "react";

export function setDataMainAce(url: string): void;

export default class AceEditorComponent extends HTMLElement {
  value: string;
}

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "ace-editor": DetailedHTMLProps<HTMLAttributes<AceEditorComponent>, AceEditorComponent> & {
        lang?: string;
        value?: string;
        readonly?: boolean;
        theme?: string;
        "tab-size"?: number | string;
        "min-height-lines"?: number | string;
        "min-height-px"?: number | string;
      };
    }
  }
}
