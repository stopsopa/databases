/**
 * The first screen: the projects this browser remembers (./store.ts), adding one, the example and how to
 * install the app.
 *
 * A card shows what is known without touching the disk (name and color are copies kept in the list). When the
 * directory is still accessible its project.json is read and the card says if something is wrong with it.
 */
import { useEffect, useId, useRef, useState } from "react";

import { CONFIG_FILE, parseConfig } from "./config.ts";
import { EXAMPLE_IDS, EXAMPLES } from "./example.ts";
import type { ExampleId } from "./example.ts";
import { access, message, readText } from "./fs.ts";
import { useInstall } from "./install.ts";
import InstallHint, { InstallIcon } from "./InstallHint.tsx";
import { listProjects, putProject, removeProject } from "./store.ts";
import type { Project } from "./store.ts";

type Props = {
  error?: string;
  onAdd: () => void;
  onExample: (id: ExampleId) => void;
  onOpen: (id: string) => void;
  onEdit: (id: string) => void;
};

export default function Dashboard(props: Props) {
  const { error, onAdd, onExample, onOpen, onEdit } = props;
  const [projects, setProjects] = useState<Project[]>();
  const [failed, setFailed] = useState<string>();
  // undefined: the browser doesn't offer installing (installed already, or this is the installed app)
  const install = useInstall();

  const refresh = () =>
    listProjects()
      .then(setProjects)
      .catch((e) => setFailed(message(e)));

  useEffect(() => {
    refresh();
  }, []);

  // the click is what lets the browser ask for access to the directory again
  const go = (project: Project, then: (id: string) => void) => async () => {
    setFailed(undefined);
    if (await access(project.handle, true)) then(project.id);
    else setFailed(`"${project.name}": the browser was not allowed to use the directory "${project.handle.name}"`);
  };

  return (
    <div className="dash gcp-css">
      <InstallHint />
      <header className="dash-header">
        <h1>DbDiagram</h1>
        <p>Database diagrams kept as JSON files in directories of your disk.</p>
      </header>

      {(error ?? failed) && <p className="app-error">{error ?? failed}</p>}

      <section>
        <div className="dash-title">
          <h2>Projects</h2>
          <button type="button" onClick={onAdd} interestfor="tip-add">
            Add a directory
          </button>
          <span id="tip-add" popover="hint" data-popover="" className="bottom gcp-tooltip">
            A directory with a {CONFIG_FILE} is added as it is, any other gets a form to set it up
          </span>
        </div>

        {projects && !projects.length && (
          <p className="dash-empty">
            No projects yet. Add a directory with your JSON files (or an empty one), or start with the example below.
          </p>
        )}

        <ul className="dash-cards">
          {projects?.map((project) => (
            <Card
              key={project.id}
              project={project}
              onOpen={go(project, onOpen)}
              onEdit={go(project, onEdit)}
              onRemove={async () => {
                await removeProject(project.id);
                await refresh();
              }}
            />
          ))}
        </ul>
      </section>

      <section>
        <h2>Example projects</h2>
        <p>
          Pick an empty directory: the files of the example are written there and it is added as a project. Each has a
          README.md explaining its files.
        </p>
        <ul className="dash-examples">
          {EXAMPLE_IDS.map((id) => (
            <li key={id}>
              <strong>{EXAMPLES[id].title}</strong>
              <span>{EXAMPLES[id].text}</span>
              <span>
                <button type="button" className="secondary" onClick={() => onExample(id)}>
                  {EXAMPLES[id].button}
                </button>{" "}
                <a href={EXAMPLES[id].url} target="_blank" rel="noreferrer">
                  See it on GitHub
                </a>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2>Install as an app</h2>
        <p>
          In Chrome: the "Install" icon <InstallIcon /> on the right of the address bar (or the menu ⋮, "Cast, save and
          share", "Install page as app"). The app then has a window and an icon of its own and starts with no network.
          The projects are remembered either way, by this browser profile.
        </p>
        {install && (
          <button type="button" data-testid="dash-install" onClick={install}>
            Install
          </button>
        )}
      </section>
    </div>
  );
}

type Status = { text: string; bad?: boolean };

function Card(props: { project: Project; onOpen: () => void; onEdit: () => void; onRemove: () => void }) {
  const { project, onOpen, onEdit, onRemove } = props;
  const [status, setStatus] = useState<Status>();
  const [name, setName] = useState(project.name);
  const [color, setColor] = useState(project.color);
  // ids of the popovers of this card: unique for each card
  const id = useId();
  const confirm = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let dead = false;
    (async (): Promise<Status> => {
      if (!(await access(project.handle, false))) return { text: "the first click asks for access to the directory" };
      const result = parseConfig(await readText(project.handle, CONFIG_FILE));
      if (!result.ok) return { text: `${CONFIG_FILE}: ${result.issues[0]}`, bad: true };
      // renamed or recolored outside of this browser: the copy of the list follows
      if (result.value.name !== project.name || result.value.color !== project.color) {
        await putProject({ ...project, name: result.value.name, color: result.value.color });
        if (!dead) {
          setName(result.value.name);
          setColor(result.value.color);
        }
      }
      return { text: "ready" };
    })()
      .catch((): Status => ({ text: "the directory can't be read (moved or removed?)", bad: true }))
      .then((next) => !dead && setStatus(next));
    return () => {
      dead = true;
    };
  }, [project]);

  return (
    <li className="dash-card" style={{ borderLeftColor: color }}>
      <div className="dash-card-text">
        <strong>{name}</strong>
        <span className="dash-card-dir">directory: {project.handle.name}</span>
        <span className={status?.bad ? "dash-card-status bad" : "dash-card-status"}>{status?.text ?? "\u00a0"}</span>
      </div>
      <div className="dash-card-buttons">
        <button type="button" data-testid="card-open" onClick={onOpen}>
          Open
        </button>
        {/* opened right in the click (a window opened later is blocked): the new window asks for access itself */}
        <button
          type="button"
          className="secondary"
          data-testid="card-new-window"
          onClick={() => window.open(`?p=${encodeURIComponent(project.id)}`, "_blank")}
        >
          <span className="gcp-icon" data-icon="open" />
          Open in new window
        </button>
        <button
          type="button"
          className="secondary"
          aria-label="Edit the settings"
          data-testid="card-edit"
          interestfor={`${id}-edit-tip`}
          onClick={onEdit}
        >
          <span className="gcp-icon" data-icon="edit" />
        </button>
        <span id={`${id}-edit-tip`} popover="hint" data-popover="" className="top gcp-tooltip">
          Edit the settings of the project
        </span>
        {/* the popover-react-popconfirm skill: the button opens the question next to itself, nothing is removed by it */}
        <button
          type="button"
          className="gcp-error"
          aria-label="Remove from the list"
          data-testid="card-remove"
          popoverTarget={`${id}-remove`}
          interestfor={`${id}-remove-tip`}
        >
          <span className="gcp-icon" data-icon="trash" />
        </button>
        <span id={`${id}-remove-tip`} popover="hint" data-popover="" className="top gcp-tooltip">
          Remove from the list
        </span>
        <div
          ref={confirm}
          id={`${id}-remove`}
          popover="auto"
          data-popover=""
          className="bottom-right popconfirm"
          data-testid="card-remove-confirm"
        >
          <p>
            Remove "{name}" from this list?
            <br />
            The files stay on the disk.
          </p>
          <div className="popconfirm-buttons">
            <button
              type="button"
              className="secondary"
              data-testid="card-remove-no"
              popoverTarget={`${id}-remove`}
              popoverTargetAction="hide"
              autoFocus
            >
              Cancel
            </button>
            <button
              type="button"
              className="gcp-error"
              data-testid="card-remove-yes"
              onClick={() => {
                confirm.current?.hidePopover();
                onRemove();
              }}
            >
              Remove
            </button>
          </div>
        </div>
      </div>
    </li>
  );
}
