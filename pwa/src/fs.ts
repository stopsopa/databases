/**
 * Everything the app does with the disk: the File System Access API (Chrome / Edge) behind a few functions
 * working with a directory handle and a path relative to it ("data/schema.json").
 *
 * A page gets access to the directory the user picked and to nothing above it, so a path only goes down:
 * no "..", no absolute paths (pathIssue() says what is wrong with one).
 */

export type Dir = FileSystemDirectoryHandle;

type Mode = { mode: "read" | "readwrite" };

// not in the types of TypeScript
type Permissions = {
  queryPermission(options: Mode): Promise<PermissionState>;
  requestPermission(options: Mode): Promise<PermissionState>;
};

type FileType = { description: string; accept: Record<string, string[]> };

type Pickers = {
  showDirectoryPicker?: (options?: Mode & { id?: string }) => Promise<Dir>;
  showOpenFilePicker?: (options?: {
    startIn?: FileSystemHandle;
    types?: FileType[];
  }) => Promise<FileSystemFileHandle[]>;
};

const pickers = () => window as unknown as Pickers;

// false: this browser can't work with directories (Firefox, Safari), or the page is not https / localhost
export const supported = () => typeof pickers().showDirectoryPicker === "function";

const named = (e: unknown, ...names: string[]) => e instanceof DOMException && names.includes(e.name);

// what is wrong with a path of project.json, undefined when nothing
export function pathIssue(path: string): string | undefined {
  if (!path.trim()) return "is empty";
  if (path.startsWith("/") || /^[a-zA-Z]:/.test(path)) return "has to be relative to the directory of the project";
  if (path.includes("\\")) return "has to be written with forward slashes";
  const parts = path.split("/");
  if (parts.includes("..")) return 'can\'t leave the directory of the project (no "..")';
  if (parts.some((part) => !part || part === ".")) return "has an empty part";
  return undefined;
}

/**
 * Is the directory readable and writable? ask: true asks the user when it is not (has to be called from
 * a click), false only checks.
 */
export async function access(dir: Dir, ask: boolean): Promise<boolean> {
  const handle = dir as unknown as Permissions;
  const options: Mode = { mode: "readwrite" };
  try {
    if ((await handle.queryPermission(options)) === "granted") return true;
    return ask ? (await handle.requestPermission(options)) === "granted" : false;
  } catch {
    return false;
  }
}

// null: the user closed the dialog
export async function pickDirectory(): Promise<Dir | null> {
  try {
    return await pickers().showDirectoryPicker!({ mode: "readwrite", id: "dbdiagram-project" });
  } catch (e) {
    if (named(e, "AbortError")) return null;
    throw e;
  }
}

/**
 * The user picks a file of the directory: its path relative to the directory, null when the dialog was
 * closed, undefined when the file is not inside of the directory.
 */
export async function pickFile(dir: Dir, type: FileType): Promise<string | null | undefined> {
  let file: FileSystemFileHandle;
  try {
    [file] = await pickers().showOpenFilePicker!({ startIn: dir, types: [type] });
  } catch (e) {
    if (named(e, "AbortError")) return null;
    throw e;
  }
  const parts = await dir.resolve(file);
  return parts ? parts.join("/") : undefined;
}

async function fileHandle(dir: Dir, path: string, create: boolean): Promise<FileSystemFileHandle> {
  const issue = pathIssue(path);
  if (issue) throw new Error(`"${path}": the path ${issue}`);
  const parts = path.split("/");
  const name = parts.pop()!;
  let current = dir;
  for (const part of parts) current = await current.getDirectoryHandle(part, { create });
  return current.getFileHandle(name, { create });
}

// undefined: there is no such file
export async function readText(dir: Dir, path: string): Promise<string | undefined> {
  try {
    const handle = await fileHandle(dir, path, false);
    return await (await handle.getFile()).text();
  } catch (e) {
    if (named(e, "NotFoundError", "TypeMismatchError")) return undefined;
    throw e;
  }
}

// missing directories of the path are created. The file is replaced in one step (a half written one never shows)
export async function writeText(dir: Dir, path: string, text: string): Promise<void> {
  const handle = await fileHandle(dir, path, true);
  const writable = await handle.createWritable();
  await writable.write(text);
  await writable.close();
}

// every *.json of the directory and of the directories right in it (not deeper), for finding the documents
export async function listJson(dir: Dir): Promise<{ path: string; file: File }[]> {
  const found: { path: string; file: File }[] = [];
  const scan = async (current: Dir, prefix: string, deeper: boolean) => {
    for await (const [name, handle] of current.entries()) {
      if (name.startsWith(".") || name === "node_modules") continue;
      if (handle.kind === "file") {
        if (name.toLowerCase().endsWith(".json")) {
          found.push({ path: prefix + name, file: await (handle as FileSystemFileHandle).getFile() });
        }
      } else if (deeper) {
        await scan(handle as Dir, `${prefix}${name}/`, false);
      }
    }
  };
  await scan(dir, "", true);
  return found.sort((a, b) => a.path.localeCompare(b.path));
}

export const message = (e: unknown) => (e instanceof Error ? e.message : String(e));
