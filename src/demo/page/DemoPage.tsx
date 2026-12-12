/**
 * The frame of every demo page: two tabs (the vanilla-tabs skill, ../tabs/).
 *
 *   "Demo"               the component of this project, working
 *   "How to build it"    the full setup of what the first tab shows, from scratch, the code in <ace-editor>
 *
 *   export default function DemoWc() {
 *     return (
 *       <DemoPage howto={<HowToWc />}>
 *         ...the demo: fills the tab
 *       </DemoPage>
 *     );
 *   }
 *
 * Every demo is rendered in it, a new one too: see "Demos" in CONTEXT.md. `howto` is built with ./HowTo.tsx.
 * The second tab is lazy: rendered (and Ace loaded) when it is opened for the first time.
 */

import type { ReactNode } from "react";
import { Tab, Tabs } from "../tabs/Tabs.tsx";
import "../tabs/vanilla-tabs.css";
import "./DemoPage.css";

export function DemoPage(props: { children: ReactNode; howto: ReactNode }) {
  return (
    <Tabs className="demo-page">
      <Tab label="Demo" className="demo-page-demo">
        {props.children}
      </Tab>
      <Tab label="How to build it" className="demo-page-howto" lazy>
        {props.howto}
      </Tab>
    </Tabs>
  );
}
