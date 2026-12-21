/**
 * The form of a project, the same for creating and for editing: every field of project.json (./config.ts).
 * Saving it writes project.json to the directory, and a starter schema when the file of the schema doesn't
 * exist yet.
 *
 * A path is typed, or picked ("Pick..." opens the directory, the path of the picked file relative to it is
 * filled in; a file outside of the directory is refused). "Create from template" writes the file of the example
 * project to the path (the default one when nothing was typed), never over an existing file.
 */
import { useId, useState } from "react";

import { COLORS, CONFIG_FILE, EXTENSION_DEFAULTS, EXTENSION_KEYS, KINDS, pretty, STARTER_SCHEMA } from "./config.ts";
import { validateConfig } from "./config.ts";
import type { ExtensionKey, Kind, ProjectConfig, SaveMode } from "./config.ts";
import { template } from "./example.ts";
import { message, pathIssue, pickFile, readText, writeText } from "./fs.ts";
import type { Dir } from "./fs.ts";
import { VARIANTS } from "./wc/index.ts";
import type { Variant } from "./wc/index.ts";

type Props = {
  dir: Dir;
  initial: ProjectConfig;
  heading: string;
  notice?: string;
  submit: string;
  onSaved: (config: ProjectConfig) => void | Promise<void>;
  onCancel: () => void;
};

const DOCUMENT_HELP: Record<Kind, string> = {
  schema: "The structure: tables, columns, relations",
  positions: "Where each table is, and the points of the lines",
  meta: "Notes, the colors of rows and the data an extension keeps with tables and columns",
};

const EXTENSION_HELP: Record<ExtensionKey, string> = {
  types: "A .ts file with the types of what the project keeps with tables and columns",
  view: "A .ts file exporting renderRow / renderTable / renderNote / css",
  css: "A .css file: the css of the diagram",
};

const JSON_TYPE = { description: "JSON", accept: { "application/json": [".json"] } };
const CODE_TYPE = { description: "TypeScript / JavaScript", accept: { "text/plain": [".ts", ".js"] } };
const CSS_TYPE = { description: "CSS", accept: { "text/css": [".css"] } };

export default function ProjectForm(props: Props) {
  const { dir, initial, heading, notice, submit, onSaved, onCancel } = props;
  const id = useId();

  const [name, setName] = useState(initial.name);
  const [color, setColor] = useState(initial.color);
  const [variant, setVariant] = useState<Variant>(initial.variant);
  const [documents, setDocuments] = useState(initial.documents);
  const [extension, setExtension] = useState<Record<ExtensionKey, string>>({
    types: initial.extension?.types ?? "",
    view: initial.extension?.view ?? "",
    css: initial.extension?.css ?? "",
  });
  const [issues, setIssues] = useState<string[]>([]);
  const [info, setInfo] = useState<string>();
  const [busy, setBusy] = useState(false);

  const setDocument = (kind: Kind, patch: Partial<{ file: string; save: SaveMode }>) =>
    setDocuments((all) => ({ ...all, [kind]: { ...all[kind], ...patch } }));

  const setPath = (key: ExtensionKey, value: string) => setExtension((all) => ({ ...all, [key]: value }));

  const guarded = (work: () => Promise<void>) => () => {
    setIssues([]);
    setInfo(undefined);
    work().catch((e) => setIssues([message(e)]));
  };

  const pick = (type: { description: string; accept: Record<string, string[]> }, set: (path: string) => void) =>
    guarded(async () => {
      const path = await pickFile(dir, type);
      if (path === null) return;
      if (path === undefined) throw new Error(`The file has to be inside of the directory "${dir.name}"`);
      set(path);
    });

  const create = (key: ExtensionKey) =>
    guarded(async () => {
      const path = extension[key].trim() || EXTENSION_DEFAULTS[key];
      const issue = pathIssue(path);
      if (issue) throw new Error(`"${path}": the path ${issue}`);
      setPath(key, path);
      if ((await readText(dir, path)) !== undefined) return setInfo(`${path} already exists: left as it is`);
      await writeText(dir, path, template(key));
      setInfo(`${path} was created from the example`);
    });

  const save = guarded(async () => {
    const result = validateConfig({
      version: 1,
      name,
      color,
      variant,
      documents,
      extension: Object.fromEntries(EXTENSION_KEYS.map((key) => [key, extension[key].trim()])),
    });
    if (!result.ok) return setIssues(result.issues);
    setBusy(true);
    try {
      const config = result.value;
      await writeText(dir, CONFIG_FILE, pretty(config));
      if ((await readText(dir, config.documents.schema.file)) === undefined) {
        await writeText(dir, config.documents.schema.file, pretty(STARTER_SCHEMA));
      }
      await onSaved(config);
    } finally {
      setBusy(false);
    }
  });

  return (
    <form
      className="form gcp-css"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <h1>{heading}</h1>
      <p className="form-lead">
        Everything below is kept in <code>{CONFIG_FILE}</code> in the directory "{dir.name}". Every path is relative to
        it and can't leave it.
      </p>
      {notice && <p className="app-error">{notice}</p>}

      <fieldset>
        <legend>Project</legend>
        <div className="input-wrapper">
          <input type="text" id={`${id}-name`} placeholder=" " value={name} onChange={(e) => setName(e.target.value)} />
          <label htmlFor={`${id}-name`}>Name</label>
          <div className="helper-text">Shown in the header of the project and on the dashboard</div>
        </div>

        <div className="form-row">
          <span className="form-label">Color</span>
          {/* not controls of gcp-css: plain swatches */}
          <span className="form-colors no-gcp-css">
            {COLORS.map((value) => (
              <button
                key={value}
                type="button"
                className={value === color.toLowerCase() ? "form-color on" : "form-color"}
                style={{ background: value }}
                aria-label={`Color ${value}`}
                onClick={() => setColor(value)}
              />
            ))}
            <input type="color" value={color} aria-label="Any other color" onChange={(e) => setColor(e.target.value)} />
          </span>
          <span className="form-hint">To tell projects apart: the header of the project and its card</span>
        </div>

        <div className="form-row">
          <span className="form-label">Look</span>
          {/* gcp-css, a radio without a row: the input inside of its label */}
          <div className="form-radios">
            {VARIANTS.map((value) => (
              <label key={value}>
                <input
                  type="radio"
                  id={`${id}-variant-${value}`}
                  data-testid={`form-variant-${value}`}
                  name={`${id}-variant`}
                  checked={variant === value}
                  onChange={() => setVariant(value)}
                />
                {value}
              </label>
            ))}
          </div>
        </div>
      </fieldset>

      <fieldset>
        <legend>Documents</legend>
        <p className="form-hint">
          The three JSON files of the diagram. With "save automatically" a document is written after every change,
          without it only when its save button (or "Save all") is pressed.
        </p>
        {KINDS.map((kind) => (
          <div className="form-file" key={kind}>
            <div className="input-wrapper">
              <input
                type="text"
                id={`${id}-${kind}`}
                placeholder=" "
                value={documents[kind].file}
                onChange={(e) => setDocument(kind, { file: e.target.value })}
              />
              <label htmlFor={`${id}-${kind}`}>{kind}</label>
              <div className="helper-text">{DOCUMENT_HELP[kind]}</div>
            </div>
            <button
              type="button"
              className="secondary"
              onClick={pick(JSON_TYPE, (file) => setDocument(kind, { file }))}
            >
              Pick...
            </button>
            {/* gcp-css, a checkbox without a row: the input inside of its label */}
            <label className="form-auto">
              <input
                type="checkbox"
                id={`${id}-${kind}-auto`}
                data-testid={`form-auto-${kind}`}
                checked={documents[kind].save === "auto"}
                onChange={(e) => setDocument(kind, { save: e.target.checked ? "auto" : "manual" })}
              />
              save automatically
            </label>
          </div>
        ))}
      </fieldset>

      <fieldset>
        <legend>Extension (optional)</legend>
        <p className="form-hint">
          Files of the directory extending the diagram: own types, own rendering of rows and tables, own css. Written in
          TypeScript, the app writes a .js next to each (the types removed) and runs that, again after every change of
          the file. <strong>These files are code and they run in this app.</strong>
        </p>
        {EXTENSION_KEYS.map((key) => (
          <div className="form-file" key={key}>
            <div className="input-wrapper">
              <input
                type="text"
                id={`${id}-${key}`}
                placeholder={EXTENSION_DEFAULTS[key]}
                value={extension[key]}
                onChange={(e) => setPath(key, e.target.value)}
              />
              <label htmlFor={`${id}-${key}`}>{key}</label>
              <div className="helper-text">{EXTENSION_HELP[key]}</div>
            </div>
            <button
              type="button"
              className="secondary"
              onClick={pick(key === "css" ? CSS_TYPE : CODE_TYPE, (path) => setPath(key, path))}
            >
              Pick...
            </button>
            <button type="button" className="secondary" onClick={create(key)}>
              Create from template
            </button>
          </div>
        ))}
      </fieldset>

      {info && <p className="app-info">{info}</p>}
      {issues.length > 0 && (
        <ul className="app-error">
          {issues.map((issue) => (
            <li key={issue}>{issue}</li>
          ))}
        </ul>
      )}

      <div className="form-buttons">
        <button type="submit" disabled={busy}>
          {submit}
        </button>
        <button type="button" className="secondary" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
