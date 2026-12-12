/**
 * What the "How to build it" tab of a demo page (./DemoPage.tsx) is written with: the full setup of the demo
 * from scratch, in steps. What to install or load, every file, in the order somebody would create them.
 *
 *   <HowTo lead="What is built and with what.">
 *     <Step title="Create the project">
 *       <p>Some explanation.</p>
 *       <Code lang="sh" value={install} />
 *     </Step>
 *     <Step title="The page">
 *       <Code file="index.html" lang="html" value={html} />
 *     </Step>
 *   </HowTo>
 *
 * The code lives in real files next to the demo (src/demo/<demo>/howto/), imported as text with "?raw": see
 * "How to" in CONTEXT.md.
 */

import { Children } from "react";
import type { ReactNode } from "react";
import "./HowTo.css";

export function HowTo(props: { lead: ReactNode; children: ReactNode }) {
  return (
    <article className="howto">
      <p className="howto-lead">{props.lead}</p>
      <ol>
        {Children.map(props.children, (step) => (
          <li>{step}</li>
        ))}
      </ol>
    </article>
  );
}

export function Step(props: { title: ReactNode; children: ReactNode }) {
  return (
    <section>
      <h2>{props.title}</h2>
      {props.children}
    </section>
  );
}
