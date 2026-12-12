/**
 * <Code />: a piece of code shown read only in <ace-editor> (the ace-editor-web-component skill, ../ace/).
 * Used in the "How to build it" tab of the demo pages (./HowTo.tsx).
 *
 *   import source from "./howto/main.ts?raw";      // the text of a file, see "How to" in CONTEXT.md
 *
 *   <Code file="src/main.ts" lang="typescript" value={source} />
 *
 *   lang     a mode of Ace: html, javascript, typescript, tsx, css, json, sh, text...
 *   file     optional: the name of the file the code belongs to, shown above it
 *
 * The editor grows with its content. It initializes when it gets layout, so nothing of Ace is loaded until
 * the tab with the code is opened.
 */

import { setDataMainAce } from "../ace/ace-web-component.js";

// the main script of Ace, loaded once per page by the first editor. Modes and themes come from the same place
setDataMainAce("https://cdnjs.cloudflare.com/ajax/libs/ace/1.43.3/ace.min.js");

export function Code(props: { value: string; lang: string; file?: string }) {
  const { value, lang, file } = props;
  return (
    <figure className="howto-code">
      {file && <figcaption>{file}</figcaption>}
      <ace-editor lang={lang} readonly value={value.replace(/\s+$/, "")} />
    </figure>
  );
}
