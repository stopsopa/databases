/**
 * An open project: the header (name and color of the project, the save buttons, Edit, Dashboard) and the
 * diagram taking everything under it.
 *
 * The <db-diagram> element is created here by hand, not rendered by React: when a file of the extension
 * changes it is replaced with a new one (given the documents as they are in the app, so nothing not saved is
 * lost; the history of undo and the place of the canvas are). The documents themselves are with ./documents.ts.
 */
import { useEffect, useReducer, useRef, useState } from "react";

import { BUILTIN } from "./builtin.ts";
import { CONFIG_FILE, KINDS, parseConfig, STARTER_SCHEMA } from "./config.ts";
import type { Kind, ProjectConfig } from "./config.ts";
import { Session } from "./documents.ts";
import type { DocState, Documents } from "./documents.ts";
import { loadExtension } from "./extension.ts";
import type { Extension } from "./extension.ts";
import { message, readText } from "./fs.ts";
import { putProject } from "./store.ts";
import type { Project } from "./store.ts";
import type { DbDiagramElement } from "./wc/index.ts";

type Props = { project: Project; onDashboard: () => void; onEdit: () => void };

// the property and the event of <db-diagram> each document goes through
const CHANNEL = { schema: "schemas", positions: "positions", meta: "meta" } as const;

// black or white, whichever reads on the color
function textOn(color: string): string {
  const value = parseInt(color.slice(1), 16);
  const brightness = ((value >> 16) * 299 + ((value >> 8) & 255) * 587 + (value & 255) * 114) / 1000;
  return brightness > 150 ? "#202124" : "#ffffff";
}

function label(doc: DocState): string {
  if (doc.saving) return "saving...";
  if (doc.error) return "not saved: error";
  if (doc.conflict) return "changed on the disk";
  if (doc.dirty) return "not saved";
  if (doc.mode === "auto") return doc.savedAt ? "auto: saved" : "auto";
  return "saved";
}

type Live = { session: Session; element: DbDiagramElement; config: ProjectConfig };

export default function ProjectView(props: Props) {
  const { project, onDashboard, onEdit } = props;
  const host = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState<Live | null>(null);
  // the session keeps its own state: this only draws the header again
  const [, redraw] = useReducer((count: number) => count + 1, 0);
  const [reload, setReload] = useState(0);
  const [config, setConfig] = useState<ProjectConfig>();
  const [fatal, setFatal] = useState<string[]>();
  const [problems, setProblems] = useState<string[]>([]);
  const [configChanged, setConfigChanged] = useState(false);
  // where the user wanted to go while something was not saved
  const [leaving, setLeaving] = useState<"dashboard" | "edit">();

  useEffect(() => {
    let dead = false;
    let session: Session | undefined;
    let element: DbDiagramElement | undefined;
    const dir = project.handle;

    const mount = (extension: Extension, documents: Documents, current: ProjectConfig) => {
      element?.remove();
      const next = document.createElement("db-diagram");
      next.variant = current.variant;
      // a long note: its tooltip is at most 80% of the window high and scrolls inside (the default of the
      // component is "as high as its text", which went off the screen)
      next.noteMaxHeight = "80vh";
      // before the documents: a tooltip of a note is filled when the note is first drawn
      // what the extension doesn't draw is drawn the way of the app (./builtin.ts), not of the bare component
      next.renderNote = extension.renderNote ?? BUILTIN.renderNote;
      next.renderRow = extension.renderRow ?? BUILTIN.renderRow;
      next.renderTable = extension.renderTable ?? BUILTIN.renderTable;
      next.css = [BUILTIN.css, ...extension.css];
      next.schemas = documents.schema;
      next.positions = documents.positions;
      next.meta = documents.meta;
      for (const kind of KINDS) next.on(CHANNEL[kind], (value) => session?.change(kind, value));
      host.current!.append(next);
      element = next;
      if (session) setLive({ session, element: next, config: current });
    };

    (async () => {
      const result = parseConfig(await readText(dir, CONFIG_FILE));
      if (dead) return;
      if (!result.ok) return setFatal(result.issues);
      const current = result.value;

      const mine = new Session(dir, current, {
        onState: redraw,
        onDocument: (kind, value) => {
          if (element) element[CHANNEL[kind]] = value as never;
        },
        onFiles: (paths) => {
          if (paths.includes(CONFIG_FILE)) {
            // the whole project again. Not behind the back of somebody with changes not saved
            if (mine.dirty) setConfigChanged(true);
            else setReload((count) => count + 1);
            return;
          }
          loadExtension(dir, current).then((extension) => {
            if (dead) return;
            setProblems(extension.errors);
            // only the css file: no need for a new element
            if (element && paths.every((path) => path === current.extension?.css)) {
              element.css = [BUILTIN.css, ...extension.css];
            } else {
              mount(extension, mine.current(), current);
            }
          });
        },
      });
      session = mine;

      const documents = await mine.load();
      const extension = await loadExtension(dir, current);
      if (dead) return;

      setConfig(current);
      setProblems(extension.errors);
      mount(extension, documents, current);
      await mine.watchFiles([CONFIG_FILE, ...extension.watch]);
      if (dead) return;
      mine.start();
      redraw();

      // the copy of the list follows project.json, and the dashboard lists the project opened last first
      putProject({ ...project, name: current.name, color: current.color, opened: Date.now() }).catch(() => undefined);
    })().catch((e) => !dead && setFatal([message(e)]));

    return () => {
      dead = true;
      session?.stop();
      element?.remove();
      setLive(null);
    };
  }, [project, reload]);

  const session = live?.session;
  const dirty = session?.dirty ?? false;

  // closing the window with something not saved: the browser asks
  useEffect(() => {
    if (!dirty) return;
    const ask = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [dirty]);

  // cmd / ctrl + S: save all
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "s" || !(e.metaKey || e.ctrlKey) || e.altKey) return;
      e.preventDefault();
      live?.session.saveAll();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [live]);

  const go = (where: "dashboard" | "edit") => (where === "dashboard" ? onDashboard() : onEdit());

  const leave = (where: "dashboard" | "edit") => () => {
    if (live?.session.dirty) setLeaving(where);
    else go(where);
  };

  const createSchema = () => {
    if (!live) return;
    live.session.replace("schema", STARTER_SCHEMA);
    live.session.save("schema");
  };

  const color = config?.color ?? project.color;
  const name = config?.name ?? project.name;
  const docs = session?.docs;

  // the name of the project in the tab of the browser (and in the title of the window of the installed app),
  // to tell open projects apart. Leaving the project gives the title of the app back
  useEffect(() => {
    const before = document.title;
    document.title = `${name} - DbDiagram`;
    return () => {
      document.title = before;
    };
  }, [name]);

  return (
    <div className="view">
      <header className="view-header gcp-css" style={{ borderBottomColor: color }}>
        <div className="view-name" style={{ background: color, color: textOn(color) }}>
          {name}
        </div>
        <span className="view-tool">DbDiagram</span>
        {/* gcp-small of the gcp-css skill: the smaller buttons, for every button of the header */}
        <div className="view-buttons gcp-small">
          {docs &&
            KINDS.map((kind) => (
              <SaveButton key={kind} kind={kind} doc={docs[kind]} onSave={() => session?.save(kind)} />
            ))}
          {docs && (
            <>
              <button type="button" disabled={!dirty} onClick={() => session?.saveAll()} interestfor="tip-save-all">
                Save all
              </button>
              <span id="tip-save-all" popover="hint" data-popover="" className="bottom gcp-tooltip">
                Writes every document which is not saved (ctrl / cmd + S)
              </span>
            </>
          )}
          <span className="view-separator" />
          <button type="button" className="secondary" onClick={leave("edit")}>
            Edit
          </button>
          <button type="button" className="secondary" onClick={leave("dashboard")}>
            Dashboard
          </button>
        </div>
      </header>

      <div className="view-bars gcp-css">
        {leaving && (
          <div className="view-bar warn">
            <span>There are changes which are not saved.</span>
            <button
              type="button"
              onClick={async () => {
                await session?.saveAll();
                if (!session?.dirty) go(leaving);
              }}
            >
              Save all and leave
            </button>
            <button type="button" className="secondary" onClick={() => go(leaving)}>
              Leave without saving
            </button>
            <button type="button" className="secondary" onClick={() => setLeaving(undefined)}>
              Stay
            </button>
          </div>
        )}
        {configChanged && (
          <div className="view-bar warn">
            <span>{CONFIG_FILE} was changed on the disk. Loading it again drops the changes which are not saved.</span>
            <button
              type="button"
              onClick={() => {
                setConfigChanged(false);
                setReload((count) => count + 1);
              }}
            >
              Load the project again
            </button>
            <button type="button" className="secondary" onClick={() => setConfigChanged(false)}>
              Not now
            </button>
          </div>
        )}
        {fatal && (
          <div className="view-bar bad">
            <span>
              This project can't be opened. {CONFIG_FILE}: {fatal.join("; ")}
            </span>
            <button type="button" onClick={onEdit}>
              Edit the project
            </button>
          </div>
        )}
        {docs &&
          KINDS.map((kind) => {
            const doc = docs[kind];
            return (
              <Bars key={kind}>
                {doc.conflict && (
                  <div className="view-bar warn">
                    <span>
                      {doc.file} was changed on the disk, and {kind} has changes here which are not saved.
                    </span>
                    <button type="button" onClick={() => session?.takeDisk(kind)}>
                      Load the file (drop mine)
                    </button>
                    <button type="button" className="secondary" onClick={() => session?.keepMine(kind)}>
                      Keep mine
                    </button>
                  </div>
                )}
                {doc.invalid && (
                  <div className="view-bar bad">
                    <span>
                      {doc.file} is not a valid JSON ({doc.invalid}): the last good one is shown.
                    </span>
                  </div>
                )}
                {doc.error && (
                  <div className="view-bar bad">
                    <span>
                      {doc.file} could not be written: {doc.error}
                    </span>
                    <button type="button" onClick={() => session?.save(kind)}>
                      Try again
                    </button>
                  </div>
                )}
                {kind === "schema" && !doc.exists && !doc.dirty && (
                  <div className="view-bar warn">
                    <span>{doc.file} doesn't exist.</span>
                    <button type="button" onClick={createSchema}>
                      Create a starter schema
                    </button>
                  </div>
                )}
              </Bars>
            );
          })}
        {problems.map((problem) => (
          <div className="view-bar bad" key={problem}>
            <span>Extension: {problem}</span>
          </div>
        ))}
      </div>

      <div className="view-diagram" ref={host} />
    </div>
  );
}

const Bars = (props: { children: React.ReactNode }) => <>{props.children}</>;

function SaveButton(props: { kind: Kind; doc: DocState; onSave: () => void }) {
  const { kind, doc, onSave } = props;
  const state = doc.error ? "bad" : doc.dirty || doc.conflict ? "dirty" : "clean";
  return (
    <>
      <button
        type="button"
        className={`view-save ${state}${state === "clean" ? " secondary" : ""}`}
        onClick={onSave}
        interestfor={`tip-save-${kind}`}
      >
        <span className="view-save-dot" />
        {kind}
        <small>{label(doc)}</small>
      </button>
      <span id={`tip-save-${kind}`} popover="hint" data-popover="" className="bottom gcp-tooltip">
        {doc.file}:{" "}
        {doc.mode === "auto" ? "saved automatically after every change" : "saved when you press this button"}
      </span>
    </>
  );
}
