/**
 * The tab "Install the skill" of the home page (../Demos.tsx): the component is distributed also as two skills
 * for AI agents (skills/ in the root of the repository), this is how to install each of them.
 *
 *   - the checkbox "Install globally (-g)" adds -g to the end of every command shown. Its state comes from
 *     the home page, which keeps it in the address (?g=1)
 *   - the filter of the home page ("vanilla" / "react" over the tabs) decides which skills are listed
 *   - every command and the name of every skill has a button copying it to the clipboard. Its tooltip is the
 *     one of the popover-react-tooltip skill (interestfor + popover="hint" data-popover, see
 *     ../popover/popover-react.d.ts), it says "Copied" for a moment after the click
 *   - the checkbox is styled by the gcp-css skill (../gcp/gcp-css.css), the tooltip has its look (gcp-tooltip)
 *
 * A new skill in skills/: add it to SKILLS below.
 */

import { useId, useRef, useState } from "react";
import { Icon } from "../Icon.tsx";
import type { IconName, Shown } from "../Icon.tsx";
import "./Install.css";

const REPOSITORY = "stopsopa/databases";
const GITHUB = `https://github.com/${REPOSITORY}`;

type Skill = {
  icon: IconName;
  // the name of the skill: its directory in skills/, and what the agent is told to use
  name: string;
  text: string;
};

const SKILLS: Skill[] = [
  {
    icon: "js",
    name: "dbdiagram-vanilla",
    text: "The web component <db-diagram> in a plain html page or with any framework: one file loaded from the CDN, nothing to install. Also how to take its source (src/wc/) into a project with a bundler and TypeScript.",
  },
  {
    icon: "react",
    name: "dbdiagram-react",
    text: "The React component <DbDiagram />: src/wc/ and src/dbdiagram/ copied into a React project, props and callbacks, rows and tables written as React components.",
  },
];

// shown: the filter of the home page, a skill of a kind which is not ticked is not listed.
// global / onGlobal: the checkbox "Install globally", kept in the address by the home page
export default function Install(props: { shown: Shown; global: boolean; onGlobal: (global: boolean) => void }) {
  const { shown, global } = props;
  const id = useId();
  const both = shown.js && shown.react;
  // -g goes to the end of every command
  const command = (rest: string) => `npx skills add ${REPOSITORY} ${rest}${global ? " -g" : ""}`;

  return (
    <div className="install">
      <h2>Install the agent skills</h2>

      {/* the markup of the gcp-css skill, "option-row": the control in the first div, its texts in the second */}
      <div className="gcp-css">
        <div className="option-row">
          <div>
            <input
              type="checkbox"
              id={`${id}-global`}
              data-testid="install-global"
              checked={global}
              onChange={(e) => props.onGlobal(e.target.checked)}
            />
          </div>
          <div>
            <label htmlFor={`${id}-global`}>Install globally (-g)</label>
            <div className="helper-text">Adds -g at the end of every npx skills add command below.</div>
          </div>
        </div>
      </div>

      <p>
        The component is distributed also as skills for AI agents: a directory with a <code>SKILL.md</code> which
        teaches your coding agent (Claude Code, Codex, Cursor ...) to add the diagram to your project and to work with
        it. There are two, one for each way of using the component (the checkboxes over the tabs pick which are listed):
        install the one the project needs, then ask the agent to draw a database.
      </p>

      {SKILLS.filter((skill) => shown[skill.icon]).map((skill) => (
        <section key={skill.name} className="install-skill">
          <h3>
            <Icon icon={skill.icon} />
            {skill.name}
          </h3>
          <p>{skill.text}</p>
          <ul>
            <Line label="name of the skill (to tell your agent to use it):" value={skill.name} />
            <Line label="in your project (asks for which agents):" value={command(`--skill ${skill.name}`)} />
            <Line
              label="for Claude Code, no questions:"
              value={command(`--skill ${skill.name} -a claude-code universal -y`)}
            />
            <li className="install-github">
              GitHub: <a href={`${GITHUB}/tree/main/skills/${skill.name}`}>skills/{skill.name}/</a>{" "}
              <a href={`${GITHUB}/blob/main/skills/${skill.name}/SKILL.md`}>SKILL.md</a>
            </li>
          </ul>
        </section>
      ))}

      {both && (
        <section className="install-skill">
          <h3>
            <Icon icon="js" />
            <Icon icon="react" />
            both in one go
          </h3>
          <ul>
            <Line label="in your project (asks for which agents):" value={command("--all")} />
            <Line label="for Claude Code, no questions:" value={command("-a claude-code universal --all -y")} />
          </ul>
        </section>
      )}

      <p className="install-note">
        A command installs for the current project (run it in the root of that project). <code>-g</code> installs
        globally, for all projects of the current user. <code>-a claude-code universal</code>: the agents to install
        for, <code>-y</code>: no questions.
      </p>
    </div>
  );
}

// how long the tooltip of the button says "Copied"
const COPIED_MS = 1500;

/**
 * One thing to copy: what it is, the text in a read only input (selected on focus) and the copy button.
 */
function Line(props: { label: string; value: string }) {
  const { label, value } = props;
  const id = useId();
  const tip = useRef<HTMLSpanElement>(null);
  const timer = useRef<number>(undefined);
  const [copied, setCopied] = useState(false);

  const copy = async (button: HTMLButtonElement) => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // no clipboard (not https / not allowed): nothing was copied, the tooltip keeps saying "Copy"
      return;
    }
    setCopied(true);
    // a press on a touch screen doesn't hover: show the tooltip next to the button anyway
    if (!tip.current?.matches(":popover-open")) tip.current?.showPopover({ source: button });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), COPIED_MS);
  };

  return (
    <>
      <li className="install-label">{label}</li>
      <li className="install-line">
        <input
          type="text"
          readOnly
          value={value}
          size={value.length}
          aria-label={label}
          onFocus={(e) => e.target.select()}
        />
        {/* the tooltip of the popover-react-tooltip skill: a button points to it with interestfor */}
        <button
          type="button"
          className="install-copy"
          interestfor={`${id}-tip`}
          aria-label="Copy to the clipboard"
          onClick={(e) => copy(e.currentTarget)}
        >
          <svg
            viewBox="0 0 24 24"
            width="16"
            height="16"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="9" y="9" width="12" height="12" rx="2" />
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
          </svg>
        </button>
        <span ref={tip} id={`${id}-tip`} popover="hint" data-popover="" className="top gcp-tooltip" role="status">
          {copied ? "Copied" : "Copy to the clipboard"}
        </span>
      </li>
    </>
  );
}
