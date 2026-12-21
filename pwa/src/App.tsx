/**
 * The screens of the app and what decides which one is shown:
 *
 *   ?            <Dashboard />      the list of projects
 *   ?p=<id>      <ProjectView />    the diagram of a project
 *   ?p=<id>&e=1  <ProjectForm />    the settings of a project (its project.json)
 *   (no address) <ProjectForm />    a directory picked on the dashboard which is not a project yet: the form
 *                                   creating its project.json. Kept in state, a handle can't be in an address
 *
 * The address is the state (the queryparams-react skill, ./queryparams/), so the back button works.
 */
import { useCallback, useEffect, useState } from "react";

// the gcp-css skill: the look of buttons, inputs and tooltips. Nothing is styled outside of class "gcp-css"
import "./gcp/gcp-css.css";
// the look of the tooltips (class "gcp-tooltip"): a file of this repository, see its top comment
import "./gcp/gcp-tooltip.css";
// the popover-react-tooltip skill (./popover/popover-react.d.ts): placement of the tooltips, and the polyfill
// of interestfor. The same css file the diagram has in its shadow root
import "./wc/popover/popover.css";
import "interestfor";
import "./App.css";

import { CONFIG_FILE, defaultConfig, KINDS, parseConfig } from "./config.ts";
import type { ProjectConfig } from "./config.ts";
import Dashboard from "./Dashboard.tsx";
import { writeExample } from "./example.ts";
import type { ExampleId } from "./example.ts";
import { access, listJson, message, pickDirectory, readText, supported } from "./fs.ts";
import type { Dir } from "./fs.ts";
import ProjectForm from "./ProjectForm.tsx";
import ProjectView from "./ProjectView.tsx";
import { createUseQueryParams } from "./queryparams/react/useQueryParams.ts";
import { addProject, findProject, getProject, putProject } from "./store.ts";
import type { Project } from "./store.ts";
import { readFiles } from "./wc/io.ts";

const { useQueryParams } = createUseQueryParams({
  project: {
    default: "",
    key: "p",
    history: "push",
    encode: (value: string) => value,
    decode: (value: string) => value,
  },
  edit: {
    default: false,
    key: "e",
    history: "push",
    encode: (value: boolean) => (value ? "1" : "0"),
    decode: (value: string) => value === "1",
  },
});

// files which are JSON but never a document of the diagram
const NOT_DOCUMENTS = [CONFIG_FILE, "package.json", "package-lock.json", "tsconfig.json"];

/**
 * The config a directory with no project.json starts with: its JSON files (the root and one level down) are
 * looked through and the ones recognised as a schema / positions / meta become the files of the project.
 * readFiles() of the component does the recognising: by the name of a file first, then by its content.
 */
async function guessConfig(dir: Dir): Promise<ProjectConfig> {
  const config = defaultConfig(dir.name);
  const found = new Set<string>();
  for (const { path, file } of await listJson(dir)) {
    if (NOT_DOCUMENTS.includes(file.name)) continue;
    const { documents } = await readFiles([file]);
    const kinds = KINDS.filter((kind) => documents[kind]);
    if (kinds.length !== 1 || found.has(kinds[0])) continue;
    found.add(kinds[0]);
    config.documents[kinds[0]].file = path;
  }
  // the others go next to the schema which was found
  if (found.has("schema")) {
    const directory = config.documents.schema.file.split("/").slice(0, -1).join("/");
    for (const kind of KINDS) {
      if (!found.has(kind) && directory) config.documents[kind].file = `${directory}/${kind}.json`;
    }
  }
  return config;
}

type Draft = { handle: Dir; config: ProjectConfig; notice?: string };

export default function App() {
  const { params, setParams } = useQueryParams();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState<string>();

  const open = useCallback((id: string) => setParams({ project: id, edit: false }), [setParams]);
  const home = useCallback(() => setParams({ project: null, edit: null }), [setParams]);

  // a directory was picked: an existing project is opened, one with a project.json is added, any other gets the form
  const add = async (handle: Dir) => {
    const existing = await findProject(handle);
    if (existing) return open(existing.id);
    const text = await readText(handle, CONFIG_FILE);
    const result = parseConfig(text);
    if (result.ok) return open((await addProject(handle, result.value.name, result.value.color)).id);
    setDraft({
      handle,
      config: await guessConfig(handle),
      notice:
        text === undefined
          ? undefined
          : `The ${CONFIG_FILE} of this directory is not valid (${result.issues.join("; ")}). Saving this form replaces it.`,
    });
  };

  const guarded = (work: () => Promise<unknown>) => () => {
    setError(undefined);
    work().catch((e) => setError(message(e)));
  };

  const onAdd = guarded(async () => {
    const handle = await pickDirectory();
    if (handle) await add(handle);
  });

  const onExample = (id: ExampleId) =>
    guarded(async () => {
      const handle = await pickDirectory();
      if (!handle) return;
      const result = parseConfig(await writeExample(handle, id));
      if (!result.ok) throw new Error(`the example is broken: ${result.issues.join("; ")}`);
      open((await addProject(handle, result.value.name, result.value.color)).id);
    })();

  if (!supported()) return <Unsupported />;

  if (draft) {
    return (
      <ProjectForm
        key="new"
        dir={draft.handle}
        initial={draft.config}
        heading={`New project in "${draft.handle.name}"`}
        notice={draft.notice}
        submit="Create the project"
        onCancel={() => setDraft(null)}
        onSaved={async (config) => {
          const project = await addProject(draft.handle, config.name, config.color);
          setDraft(null);
          open(project.id);
        }}
      />
    );
  }

  if (params.project) {
    return (
      <Opened
        key={params.project}
        id={params.project}
        edit={params.edit}
        onHome={home}
        onEdit={(edit) => setParams({ edit })}
      />
    );
  }

  return (
    <Dashboard
      error={error}
      onAdd={onAdd}
      onExample={onExample}
      onOpen={open}
      onEdit={(id) => setParams({ project: id, edit: true })}
    />
  );
}

// One project of the address: found in the list, given access to, then shown or edited
function Opened(props: { id: string; edit: boolean; onHome: () => void; onEdit: (edit: boolean) => void }) {
  const { id, edit, onHome, onEdit } = props;
  // undefined: looking for it, null: there is no such project
  const [project, setProject] = useState<Project | null>();
  // undefined: checking
  const [allowed, setAllowed] = useState<boolean>();

  useEffect(() => {
    let dead = false;
    (async () => {
      const found = (await getProject(id)) ?? null;
      const granted = found ? await access(found.handle, false) : false;
      if (dead) return;
      setProject(found);
      setAllowed(granted);
    })().catch(() => !dead && setProject(null));
    return () => {
      dead = true;
    };
  }, [id]);

  if (project === undefined || (project && allowed === undefined)) return <Message>Loading...</Message>;

  if (project === null) {
    return (
      <Message>
        <p>This project is not on the list of this browser any more.</p>
        <button type="button" onClick={onHome}>
          Dashboard
        </button>
      </Message>
    );
  }

  if (!allowed) {
    return (
      <Message>
        <h1 className="app-message-title">{project.name}</h1>
        <p>
          The browser has to be allowed to read and write the directory "{project.handle.name}" again. Choosing "Allow
          on every visit" stops it from asking.
        </p>
        <button type="button" onClick={async () => setAllowed(await access(project.handle, true))}>
          Give access
        </button>{" "}
        <button type="button" className="secondary" onClick={onHome}>
          Dashboard
        </button>
      </Message>
    );
  }

  if (edit) return <Edit project={project} onDone={() => onEdit(false)} />;

  return <ProjectView project={project} onDashboard={onHome} onEdit={() => onEdit(true)} />;
}

// the settings of an existing project: its project.json in the form
function Edit(props: { project: Project; onDone: () => void }) {
  const { project, onDone } = props;
  const [loaded, setLoaded] = useState<{ config: ProjectConfig; notice?: string }>();

  useEffect(() => {
    let dead = false;
    (async () => {
      const result = parseConfig(await readText(project.handle, CONFIG_FILE));
      const next = result.ok
        ? { config: result.value }
        : {
            config: { ...(await guessConfig(project.handle)), name: project.name, color: project.color },
            notice: `The ${CONFIG_FILE} of this project can't be used (${result.issues.join("; ")}). Saving this form writes a new one.`,
          };
      if (!dead) setLoaded(next);
    })().catch((e) => !dead && setLoaded({ config: defaultConfig(project.name), notice: message(e) }));
    return () => {
      dead = true;
    };
  }, [project]);

  if (!loaded) return <Message>Loading...</Message>;

  return (
    <ProjectForm
      dir={project.handle}
      initial={loaded.config}
      heading={`Settings of "${project.name}"`}
      notice={loaded.notice}
      submit="Save"
      onCancel={onDone}
      onSaved={async (config) => {
        await putProject({ ...project, name: config.name, color: config.color });
        onDone();
      }}
    />
  );
}

function Message(props: { children: React.ReactNode }) {
  return <div className="app-message gcp-css">{props.children}</div>;
}

function Unsupported() {
  return (
    <div className="app-message">
      <h1 className="app-message-title">DbDiagram</h1>
      <p>
        This app works with directories of your disk, which only Chrome and Edge allow a page to do (File System Access
        API), and only on https or localhost. Open it in one of them.
      </p>
      <p>
        Brave has it turned off by default: turn it on at brave://flags/#file-system-access-api and restart the browser.
      </p>
    </div>
  );
}
