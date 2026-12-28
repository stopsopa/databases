/**
 * The screens of the app and what decides which one is shown:
 *
 *   ?            <Dashboard />      the list of projects
 *   ?p=<id>      <ProjectView />    the diagram of a project
 *   ?p=<id>&e=1  <ProjectForm />    the settings of a project (its project.json)
 *   (no address) <ProjectForm />    a directory picked on the dashboard which is not a project yet: the form
 *                                   creating its project.json. Kept in state, a handle can't be in an address
 *   ?link=<link> <Linked />         a link web+dbdiagram://... (./link.ts) brought here: a known project is
 *                                   opened (the address becomes ?p=<id>), for any other its directory is
 *                                   picked first
 *
 * The address is the state (the queryparams-react skill, ./queryparams/), so the back button works.
 * Over every screen: <UrlBar />, the address bar of the app (./UrlBar.tsx).
 */
import { useCallback, useEffect, useMemo, useState } from "react";

// the gcp-css skill: the look of buttons, inputs and tooltips. Nothing is styled outside of class "gcp-css"
import "./gcp/gcp-css.css";
// the look of the tooltips (class "gcp-tooltip"): a file of this repository, see its top comment
import "./gcp/gcp-tooltip.css";
// the icons of buttons (<span class="gcp-icon" data-icon="...">): the list of the app
import "./gcp-icons.css";
// the popover-react-tooltip skill (./popover/popover-react.d.ts): placement of the tooltips, and the polyfill
// of interestfor. The same css file the diagram has in its shadow root
import "./wc/popover/popover.css";
import "interestfor";
// the alert-webcomponent skill: registers <alert-box>, the boxes saying what needs attention
import "./alert/alert-box.js";
import "./App.css";

import { CONFIG_FILE, defaultConfig, KINDS, parseConfig, pretty } from "./config.ts";
import type { ProjectConfig } from "./config.ts";
import Dashboard from "./Dashboard.tsx";
import { writeExample } from "./example.ts";
import type { ExampleId } from "./example.ts";
import { access, listJson, message, pickDirectory, readText, supported } from "./fs.ts";
import type { Dir } from "./fs.ts";
import { applyLink, baseName, hasOptions, parseLink } from "./link.ts";
import type { Link } from "./link.ts";
import ProjectForm from "./ProjectForm.tsx";
import ProjectView from "./ProjectView.tsx";
import UrlBar from "./UrlBar.tsx";
import { createUseQueryParams } from "./queryparams/react/useQueryParams.ts";
import { addProject, findLinked, findProject, getProject, putProject } from "./store.ts";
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
  // the whole link web+dbdiagram://..., as the browser gives it to the handler of the protocol
  link: {
    default: "",
    key: "link",
    history: "replace",
    encode: (value: string) => value,
    decode: (value: string) => value,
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

// path: the path of the directory a link gave, kept with the project when it is created
type Draft = { handle: Dir; config: ProjectConfig; notice?: string; path?: string };

// the address bar over whatever screen is shown
export default function App() {
  return (
    <>
      <UrlBar />
      <Screens />
    </>
  );
}

function Screens() {
  const { params, setParams } = useQueryParams();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState<string>();

  const link = useMemo(() => (params.link ? parseLink(params.link) : null), [params.link]);

  // a link opened this project and asks for settings (name, color, files...): they wait here until the project
  // is given access to, then its form shows them (<Edit from>). State, not the address: asked for once
  const [pending, setPending] = useState<{ id: string; link: Link } | null>(null);

  const open = useCallback((id: string) => setParams({ project: id, edit: false, link: null }), [setParams]);
  const openLinked = useCallback(
    (id: string, from: Link) => {
      setPending(hasOptions(from) ? { id, link: from } : null);
      open(id);
    },
    [open],
  );
  // the form of an open project is left: saved or cancelled
  const done = useCallback(() => {
    setPending(null);
    setParams({ edit: false });
  }, [setParams]);
  const home = useCallback(() => setParams({ project: null, edit: null, link: null }), [setParams]);

  // a directory was picked: an existing project is opened, one with a project.json is added, any other gets
  // the form. from: the link the directory was picked for, its parameters fill the form
  const add = async (handle: Dir, from?: Link) => {
    const existing = await findProject(handle);
    if (existing) {
      // remembered, for the next link with this path
      if (from?.dir && existing.path !== from.dir) await putProject({ ...existing, path: from.dir });
      return from ? openLinked(existing.id, from) : open(existing.id);
    }
    const text = await readText(handle, CONFIG_FILE);
    const result = parseConfig(text);
    if (result.ok) {
      const added = await addProject(handle, result.value.name, result.value.color, from?.dir);
      return from ? openLinked(added.id, from) : open(added.id);
    }
    const guessed = await guessConfig(handle);
    const applied = from ? applyLink(guessed, from) : { config: guessed, ignored: [] };
    const notices: string[] = [];
    if (text !== undefined) {
      notices.push(
        `The ${CONFIG_FILE} of this directory is not valid (${result.issues.join("; ")}). Saving this form replaces it.`,
      );
    }
    if (from) notices.push("Filled in from the link.");
    if (applied.ignored.length) notices.push(`Not used from the link: ${applied.ignored.join("; ")}.`);
    setDraft({
      handle,
      config: applied.config,
      notice: notices.length ? notices.join(" ") : undefined,
      path: from?.dir,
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

  // the directory of a link: the path can't be given to the dialog, so it goes to the clipboard to be pasted there
  const onLinkPick = guarded(async () => {
    if (!link) return;
    if (link.dir) await navigator.clipboard.writeText(link.dir).catch(() => undefined);
    const handle = await pickDirectory();
    if (!handle) return;
    if (link.dir && baseName(link.dir) !== handle.name) {
      throw new Error(`The link is about the directory "${baseName(link.dir)}", "${handle.name}" was picked.`);
    }
    await add(handle, link);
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
          const project = await addProject(draft.handle, config.name, config.color, draft.path);
          setDraft(null);
          open(project.id);
        }}
      />
    );
  }

  if (link) return <Linked link={link} error={error} onOpen={openLinked} onPick={onLinkPick} onCancel={home} />;

  if (params.project) {
    return (
      <Opened
        key={params.project}
        id={params.project}
        edit={params.edit}
        onHome={home}
        from={pending?.id === params.project ? pending.link : undefined}
        onEdit={(edit) => setParams({ edit })}
        onDone={done}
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

/**
 * A link brought the user here (./link.ts). The project it is about is looked for in the list: found = opened.
 * Not found (or the link is about a directory this browser never saw): the user picks the directory, which
 * a page can't do for them, with the path of the link shown and copied to the clipboard.
 */
function Linked(props: {
  link: Link;
  error?: string;
  onOpen: (id: string, from: Link) => void;
  onPick: () => void;
  onCancel: () => void;
}) {
  const { link, error, onOpen, onPick, onCancel } = props;
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    let dead = false;
    (async () => {
      // a link with nothing to look for only opens the app
      if (!link.name && !link.dir) return onCancel();
      const found = await findLinked(link.name, link.dir);
      if (dead) return;
      if (found) {
        // found by its name: the path is remembered, for a link which has only the path
        if (link.dir && !found.path) await putProject({ ...found, path: link.dir });
        onOpen(found.id, link);
      } else {
        setMissing(true);
      }
    })().catch(() => !dead && setMissing(true));
    return () => {
      dead = true;
    };
  }, [link, onOpen, onCancel]);

  if (!missing) return <Message>Loading...</Message>;

  // at the very top of the window: the dialog picking a directory opens in the middle of it, and the path to
  // pick has to stay readable above the dialog
  return (
    <Message top>
      <h1 className="app-message-title">{link.name ? `Open "${link.name}"` : "Open a project"}</h1>
      {link.dir ? (
        <>
          <p>A link asks for the project in the directory:</p>
          <p>
            <code className="app-path" data-testid="link-dir">
              {link.dir}
            </code>
          </p>
          <alert-box type="important" alert="You have to pick this directory yourself, once" data-testid="link-alert">
            A browser doesn't let a page open a directory by its path: only you can give it, in the dialog of the
            browser. The button below copies the path to the clipboard and opens that dialog: paste the path there
            (macOS: cmd + shift + G first). The next link to this directory opens the project with no question.
          </alert-box>
        </>
      ) : (
        <alert-box type="important" alert="You have to pick its directory yourself" data-testid="link-alert">
          A link asks for this project and it is not on the list of this browser. A browser gives a page a directory
          only when you pick it, in the dialog the button below opens.
        </alert-box>
      )}
      <p>
        A directory with a {CONFIG_FILE} is opened right away, any other gets the form of a new project, filled in from
        the link.
      </p>
      {error && (
        <alert-box type="caution" alert="Not this directory" data-testid="link-error">
          {error}
        </alert-box>
      )}
      <button type="button" data-testid="link-pick" onClick={onPick}>
        Pick the directory
      </button>{" "}
      <button type="button" className="secondary" data-testid="link-cancel" onClick={onCancel}>
        Dashboard
      </button>
    </Message>
  );
}

// One project of the address: found in the list, given access to, then shown or edited
// from: the link which opened it, when it asks for settings. onDone: the form was left
function Opened(props: {
  id: string;
  edit: boolean;
  from?: Link;
  onHome: () => void;
  onEdit: (edit: boolean) => void;
  onDone: () => void;
}) {
  const { id, edit, from, onHome, onEdit, onDone } = props;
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

  if (edit || from) return <Edit project={project} from={from} onDone={onDone} />;

  return <ProjectView project={project} onDashboard={onHome} onEdit={() => onEdit(true)} />;
}

// the settings of an existing project: its project.json in the form
/**
 * from: a link asking for settings of this project (./link.ts). They are put over its project.json and shown
 * in the form, for the user to save or to cancel: a link alone never writes a project.json. When they change
 * nothing the form is not shown at all (onDone).
 */
function Edit(props: { project: Project; from?: Link; onDone: () => void }) {
  const { project, from, onDone } = props;
  const [loaded, setLoaded] = useState<{ config: ProjectConfig; notice?: string }>();

  useEffect(() => {
    let dead = false;
    (async () => {
      const result = parseConfig(await readText(project.handle, CONFIG_FILE));
      let config: ProjectConfig;
      const notices: string[] = [];
      if (result.ok) {
        config = result.value;
      } else {
        config = { ...(await guessConfig(project.handle)), name: project.name, color: project.color };
        notices.push(
          `The ${CONFIG_FILE} of this project can't be used (${result.issues.join("; ")}). Saving this form writes a new one.`,
        );
      }
      if (from) {
        const applied = applyLink(config, from);
        // the link asks for what the project already has: nothing to show
        if (result.ok && pretty(applied.config) === pretty(config)) return void (!dead && onDone());
        config = applied.config;
        notices.push(
          `The link which opened this project asks for other settings than its ${CONFIG_FILE} has: they are filled in below. "Save" writes them to ${CONFIG_FILE}, "Cancel" opens the project as it is.`,
        );
        if (applied.ignored.length) notices.push(`Not used from the link: ${applied.ignored.join("; ")}.`);
      }
      if (!dead) setLoaded({ config, notice: notices.length ? notices.join(" ") : undefined });
    })().catch((e) => !dead && setLoaded({ config: defaultConfig(project.name), notice: message(e) }));
    return () => {
      dead = true;
    };
  }, [project, from, onDone]);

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

// top: at the top of the window, not lowered towards its middle
function Message(props: { children: React.ReactNode; top?: boolean }) {
  return <div className={props.top ? "app-message top gcp-css" : "app-message gcp-css"}>{props.children}</div>;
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
