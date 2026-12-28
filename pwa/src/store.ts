/**
 * The list of projects of the dashboard, kept in IndexedDB of the browser: it is the one storage which can keep
 * a handle of a directory (the thing giving access to it again after the app was closed).
 *
 * Only what is needed to find a project and to draw its card is here. Everything else is in project.json of the
 * directory (./config.ts): name and color are copies of what was last read from it, to draw the card before
 * the user gives access to the directory again.
 *
 * A handle can't be exported, so the list belongs to this browser profile: on another machine a project is
 * added again by picking its directory.
 */

import type { Dir } from "./fs.ts";

export type Project = {
  id: string;
  handle: Dir;
  name: string;
  color: string;
  // the absolute path of the directory, known only when a link gave it (./link.ts): a handle doesn't tell it.
  // What the next link with the same `dir` finds the project by
  path?: string;
  // timestamps, the dashboard lists the project opened last first
  added: number;
  opened: number;
};

const DB = "dbdiagram-app";
const STORE = "projects";

let opening: Promise<IDBDatabase> | undefined;

const open = () =>
  (opening ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: "id" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  }));

async function run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise<T>((resolve, reject) => {
    const transaction = db.transaction(STORE, mode);
    const request = work(transaction.objectStore(STORE));
    transaction.oncomplete = () => resolve(request.result);
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}

export const listProjects = async () =>
  (await run<Project[]>("readonly", (store) => store.getAll())).sort((a, b) => b.opened - a.opened);

export const getProject = (id: string) => run<Project | undefined>("readonly", (store) => store.get(id));

export const putProject = (project: Project) => run("readwrite", (store) => store.put(project));

// from the list only: nothing in the directory is touched
export const removeProject = (id: string) => run("readwrite", (store) => store.delete(id));

export async function addProject(handle: Dir, name: string, color: string, path?: string): Promise<Project> {
  const now = Date.now();
  const project: Project = { id: crypto.randomUUID(), handle, name, color, added: now, opened: now };
  if (path) project.path = path;
  await putProject(project);
  return project;
}

// the project already keeping this directory, if any
export async function findProject(handle: Dir): Promise<Project | undefined> {
  for (const project of await listProjects()) {
    if (await project.handle.isSameEntry(handle)) return project;
  }
  return undefined;
}

/**
 * The project a link (./link.ts) is about: the one remembered with the path of the link, then the one of that
 * name. A project remembered with another path is not it, also when it has the same name.
 */
export async function findLinked(name?: string, path?: string): Promise<Project | undefined> {
  const projects = await listProjects();
  const byPath = path ? projects.find((project) => project.path === path) : undefined;
  if (byPath) return byPath;
  if (name) return projects.find((project) => project.name === name && (!path || !project.path));
  return undefined;
}
