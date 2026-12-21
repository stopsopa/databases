/**
 * The three documents of an open project (schema, positions, meta) between the diagram and the disk.
 *
 *   const session = new Session(dir, config, hooks);
 *   const documents = await session.load();          // what is in the files now
 *   session.change("schema", value);                  // the diagram changed a document
 *   await session.save("schema");  await session.saveAll();
 *   session.start();  session.stop();                 // watching the files
 *
 * Saving, per document (`save` of project.json):
 *   "auto"     written 300 ms after the last change
 *   "manual"   kept in memory and marked `dirty` until save() / saveAll()
 *
 * Watching: the files are read again when the browser reports a change in the directory (FileSystemObserver,
 * Chrome 133+), when the window gets focus, and every 2 seconds anyway (the observer misses things on some
 * systems, and older browsers don't have it). A file is compared by its text with what the app last read or
 * wrote, so its own writes are not taken for changes. A file changed by somebody else:
 *   - the document has no changes of its own: it is given to the diagram at once (hooks.onDocument);
 *   - it has (manual saving): nothing is replaced, the document gets `conflict` and the user decides
 *     (takeDisk() / keepMine());
 *   - it is not a valid JSON (somebody is in the middle of typing): the last good one stays, `invalid` says why.
 * Other files (project.json, the files of the extension) are only reported: hooks.onFiles(paths).
 *
 * Everything touching the disk runs in one queue: a read never sees the middle of a write of this app.
 */

import { KINDS, pretty } from "./config.ts";
import type { Kind, ProjectConfig, SaveMode } from "./config.ts";
import { message, readText, writeText } from "./fs.ts";
import type { Dir } from "./fs.ts";

export type Documents = Partial<Record<Kind, unknown>>;

export type DocState = {
  file: string;
  mode: SaveMode;
  // there is such file on the disk
  exists: boolean;
  // changed in the app and not written yet
  dirty: boolean;
  saving: boolean;
  // when it was last written by the app
  savedAt?: number;
  // writing failed
  error?: string;
  // the file on the disk is not a valid JSON
  invalid?: string;
  // the file was changed by somebody else while the document has changes of its own
  conflict?: boolean;
};

export type Hooks = {
  // `docs` changed: draw the header again
  onState: () => void;
  // a document was changed on the disk and taken: give it to the diagram
  onDocument: (kind: Kind, value: unknown) => void;
  // other watched files changed
  onFiles: (paths: string[]) => void;
};

const AUTOSAVE_DELAY = 300;
const POLL = 2000;

// Chrome 133+, not in the types of TypeScript
type Observer = {
  observe(handle: FileSystemHandle, options?: { recursive?: boolean }): Promise<void>;
  disconnect(): void;
};

type ObserverClass = new (callback: () => void) => Observer;

export class Session {
  docs: Record<Kind, DocState>;

  private dir: Dir;
  private hooks: Hooks;
  private values: Documents = {};
  // the text of each file as the app last read or wrote it, undefined: no file
  private seen: Partial<Record<Kind, string>> = {};
  // the text found on the disk a conflict is about
  private theirs: Partial<Record<Kind, string>> = {};
  private timers: Partial<Record<Kind, ReturnType<typeof setTimeout>>> = {};
  private files = new Map<string, string | undefined>();
  private queue: Promise<unknown> = Promise.resolve();
  private stopWatching: (() => void) | undefined;
  private stopped = false;

  constructor(dir: Dir, config: ProjectConfig, hooks: Hooks) {
    this.dir = dir;
    this.hooks = hooks;
    this.docs = Object.fromEntries(
      KINDS.map((kind) => [
        kind,
        {
          file: config.documents[kind].file,
          mode: config.documents[kind].save,
          exists: false,
          dirty: false,
          saving: false,
        },
      ]),
    ) as Record<Kind, DocState>;
  }

  // one thing at a time on the disk
  private run<T>(work: () => Promise<T>): Promise<T> {
    const result = this.queue.then(work, work);
    this.queue = result.catch(() => undefined);
    return result;
  }

  private set(kind: Kind, patch: Partial<DocState>) {
    this.docs = { ...this.docs, [kind]: { ...this.docs[kind], ...patch } };
    if (!this.stopped) this.hooks.onState();
  }

  get dirty(): boolean {
    return KINDS.some((kind) => this.docs[kind].dirty);
  }

  // the documents as they are now in the app
  current(): Documents {
    return { ...this.values };
  }

  load(): Promise<Documents> {
    return this.run(async () => {
      for (const kind of KINDS) {
        const text = await readText(this.dir, this.docs[kind].file);
        this.seen[kind] = text;
        if (text === undefined) continue;
        try {
          this.values[kind] = JSON.parse(text);
          this.set(kind, { exists: true });
        } catch (e) {
          this.set(kind, { exists: true, invalid: message(e) });
        }
      }
      return this.current();
    });
  }

  // the diagram changed a document
  change(kind: Kind, value: unknown) {
    this.values[kind] = value;
    this.set(kind, { dirty: true });
    if (this.docs[kind].mode !== "auto") return;
    clearTimeout(this.timers[kind]);
    this.timers[kind] = setTimeout(() => void this.save(kind), AUTOSAVE_DELAY);
  }

  // a document given by the app itself (the starter schema): shown in the diagram and handled as its change
  replace(kind: Kind, value: unknown) {
    this.hooks.onDocument(kind, value);
    this.change(kind, value);
  }

  save(kind: Kind): Promise<void> {
    clearTimeout(this.timers[kind]);
    delete this.timers[kind];
    if (!this.docs[kind].dirty) return Promise.resolve();
    return this.run(async () => {
      const value = this.values[kind];
      if (value === undefined) return;
      const text = pretty(value);
      this.set(kind, { saving: true });
      try {
        await writeText(this.dir, this.docs[kind].file, text);
        this.seen[kind] = text;
        delete this.theirs[kind];
        // a change made while it was being written stays not saved
        const dirty = this.values[kind] !== value;
        this.set(kind, {
          saving: false,
          dirty,
          exists: true,
          savedAt: Date.now(),
          error: undefined,
          invalid: undefined,
          conflict: undefined,
        });
      } catch (e) {
        this.set(kind, { saving: false, error: message(e) });
      }
    });
  }

  async saveAll(): Promise<void> {
    for (const kind of KINDS) await this.save(kind);
  }

  // a conflict: the file of the disk wins, the changes of the app are dropped
  takeDisk(kind: Kind) {
    const text = this.theirs[kind];
    if (text === undefined) return;
    clearTimeout(this.timers[kind]);
    delete this.theirs[kind];
    try {
      this.values[kind] = JSON.parse(text);
      this.seen[kind] = text;
      this.set(kind, { dirty: false, conflict: undefined, invalid: undefined });
      this.hooks.onDocument(kind, this.values[kind]);
    } catch (e) {
      this.set(kind, { conflict: undefined, invalid: message(e) });
    }
  }

  // a conflict: the app wins, the next save replaces the file
  keepMine(kind: Kind) {
    delete this.theirs[kind];
    this.set(kind, { conflict: undefined });
  }

  // other files to report changes of (the text each has now is what a change is compared with)
  watchFiles(paths: string[]): Promise<void> {
    return this.run(async () => {
      this.files.clear();
      for (const path of paths) this.files.set(path, await readText(this.dir, path).catch(() => undefined));
    });
  }

  private check(): Promise<void> {
    return this.run(async () => {
      if (this.stopped) return;
      for (const kind of KINDS) {
        const doc = this.docs[kind];
        let text: string | undefined;
        try {
          text = await readText(this.dir, doc.file);
        } catch {
          // no access at the moment: the next round tries again
          continue;
        }
        if (text === this.seen[kind] || (doc.conflict && text === this.theirs[kind])) continue;
        if (text === undefined) {
          // removed: the document stays in the app, the next save creates the file again
          this.seen[kind] = undefined;
          this.set(kind, { exists: false });
          continue;
        }
        if (doc.dirty) {
          // an autosave is on its way: the app wins. Manual: the user decides
          if (doc.mode === "auto" && !doc.error) continue;
          this.theirs[kind] = text;
          this.set(kind, { conflict: true, exists: true });
          continue;
        }
        this.seen[kind] = text;
        try {
          this.values[kind] = JSON.parse(text);
        } catch (e) {
          this.set(kind, { exists: true, invalid: message(e) });
          continue;
        }
        this.set(kind, { exists: true, invalid: undefined });
        this.hooks.onDocument(kind, this.values[kind]);
      }

      const changed: string[] = [];
      for (const [path, known] of this.files) {
        const text = await readText(this.dir, path).catch(() => known);
        if (text === known) continue;
        this.files.set(path, text);
        changed.push(path);
      }
      if (changed.length && !this.stopped) this.hooks.onFiles(changed);
    });
  }

  start() {
    if (this.stopWatching || this.stopped) return;
    let soon: ReturnType<typeof setTimeout> | undefined;
    const check = () => {
      clearTimeout(soon);
      soon = setTimeout(() => void this.check(), 50);
    };

    const interval = setInterval(check, POLL);
    window.addEventListener("focus", check);

    let observer: Observer | undefined;
    const Observer = (window as unknown as { FileSystemObserver?: ObserverClass }).FileSystemObserver;
    if (Observer) {
      try {
        observer = new Observer(check);
        observer.observe(this.dir, { recursive: true }).catch(() => undefined);
      } catch {
        observer = undefined;
      }
    }

    this.stopWatching = () => {
      clearTimeout(soon);
      clearInterval(interval);
      window.removeEventListener("focus", check);
      observer?.disconnect();
    };
  }

  stop() {
    this.stopped = true;
    this.stopWatching?.();
    this.stopWatching = undefined;
    for (const kind of KINDS) clearTimeout(this.timers[kind]);
  }
}
