/**
 * Smoke test of the PWA in a real, headless Chrome: xx pwa_test
 *
 * Starts the dev server of the app (pwa/vite.config.ts) and Chrome, and drives the page through the DevTools
 * protocol, with no package for it. The one thing which can't be automated is the dialog picking a directory,
 * so the project lives in the private file system of the browser (OPFS): the same kind of handle, the same
 * code of the app from there on. What is checked is listed at the bottom, one line per check.
 *
 *   CHROME=/path/to/chrome   another browser binary (default: Google Chrome of macOS, then the usual linux names)
 *   CHROME_ARGS="--a --b"    more arguments for it (Brave: --enable-features=FileSystemAccessAPI)
 *   SHOT=/path/shot.png      also saves a screenshot of the open project, the palette of a row open
 *   SHOT_NOTE=/path/n.png    and one of the dialog of a note
 *   SHOT_HEADER=/path/h.png  and one of the menu of a hovered header of a table
 *   SHOT_TIP=/path/t.png     and one of the tooltip of a note
 *   SHOT_JSON=/path/j.png    and one of the dialog of a document as JSON
 */
/* eslint-disable @typescript-eslint/no-explicit-any -- messages of the DevTools protocol */
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createServer } from "vite";

const CANDIDATES = [
  process.env.CHROME,
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium-browser",
  "/usr/bin/chromium",
];

const chromePath = CANDIDATES.find((candidate) => candidate && fs.existsSync(candidate));
if (!chromePath) throw new Error("smoke.ts error: Chrome was not found, give its path in the env var CHROME");

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const server = await createServer({
  configFile: path.join(import.meta.dirname, "../vite.config.ts"),
  server: { port: 5199, strictPort: false },
  logLevel: "error",
});
await server.listen();
const address = server.httpServer!.address() as { port: number };
const base = `http://localhost:${address.port}/`;

// more arguments for the browser, separated with spaces
const extra = (process.env.CHROME_ARGS ?? "").split(" ").filter(Boolean);

const profile = fs.mkdtempSync(path.join(os.tmpdir(), "dbdiagram-smoke-"));
const chrome = spawn(
  chromePath,
  [
    "--headless=new",
    "--remote-debugging-port=0",
    `--user-data-dir=${profile}`,
    "--window-size=1300,800",
    ...extra,
    "about:blank",
  ],
  { stdio: ["ignore", "ignore", "pipe"] },
);

let failed = 0;

try {
  // Chrome prints the address of the protocol on stderr
  const endpoint = await new Promise<string>((resolve, reject) => {
    let text = "";
    chrome.stderr.on("data", (chunk) => {
      text += chunk;
      const found = /DevTools listening on (ws:\/\/\S+)/.exec(text);
      if (found) resolve(found[1]);
    });
    setTimeout(() => reject(new Error("smoke.ts error: Chrome didn't start in 15 s")), 15_000);
  });

  const socket = new WebSocket(endpoint);
  await new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = reject;
  });

  let last = 0;
  const waiting = new Map<number, { resolve: (value: any) => void; reject: (e: Error) => void }>();
  const errors: string[] = [];
  socket.onmessage = (event) => {
    const data = JSON.parse(String(event.data));
    if (data.method === "Runtime.exceptionThrown")
      errors.push(JSON.stringify(data.params.exceptionDetails).slice(0, 500));
    const entry = waiting.get(data.id);
    if (!entry) return;
    waiting.delete(data.id);
    if (data.error) entry.reject(new Error(data.error.message));
    else entry.resolve(data.result);
  };
  const send = (method: string, params: object = {}, sessionId?: string) =>
    new Promise<any>((resolve, reject) => {
      const id = ++last;
      waiting.set(id, { resolve, reject });
      socket.send(JSON.stringify({ id, method, params, sessionId }));
    });

  const { targetId } = await send("Target.createTarget", { url: base });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  await send("Runtime.enable", {}, sessionId);
  await send("Page.enable", {}, sessionId);

  // runs the body of an async function in the page, returns what it returns
  const page = async (body: string) => {
    const result = await send(
      "Runtime.evaluate",
      { expression: `(async () => { ${body} })()`, awaitPromise: true, returnByValue: true },
      sessionId,
    );
    if (result.exceptionDetails) {
      throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
    }
    return result.result.value;
  };

  const until = async (what: string, body: string, timeout = 8000) => {
    const end = Date.now() + timeout;
    for (;;) {
      const value = await page(body).catch(() => undefined);
      if (value) return value;
      if (Date.now() > end) throw new Error(`timeout waiting for: ${what}`);
      await sleep(100);
    }
  };

  const check = async (what: string, work: () => Promise<unknown>) => {
    try {
      await work();
      console.log(`  ok    ${what}`);
    } catch (e) {
      failed += 1;
      console.log(`  FAIL  ${what}\n        ${(e as Error).message}`);
    }
  };

  // the project of the test: files written over the ones of the example
  const FIXTURES = {
    "project.json": {
      version: 1,
      name: "Example: with an extension",
      color: "#2e7d32",
      variant: "compact",
      documents: {
        schema: { file: "data/schema.json", save: "auto" },
        positions: { file: "data/positions.json", save: "auto" },
        meta: { file: "data/meta.json", save: "manual" },
      },
      extension: { types: "extension/types.ts", view: "extension/view.ts", css: "extension/theme.css" },
    },
    "data/schema.json": {
      version: 1,
      tables: [
        {
          name: "users",
          columns: [
            { name: "id", type: "int", primaryKey: true, autoIncrement: true },
            { name: "email", type: "varchar(255)", unique: true, extra: { pii: true } },
            { name: "name", type: "varchar(120)" },
          ],
        },
        {
          name: "orders",
          color: "#e08a00",
          columns: [
            { name: "id", type: "int", primaryKey: true, autoIncrement: true },
            { name: "user_id", type: "int" },
            { name: "total", type: "decimal(10,2)", default: 0 },
            { name: "created_at", type: "datetime" },
          ],
        },
      ],
      relations: [{ from: { table: "orders", column: "user_id" }, to: { table: "users", column: "id" } }],
    },
    "data/positions.json": { version: 1, tables: { users: { x: 40, y: 40 }, orders: { x: 360, y: 120 } } },
    "data/meta.json": {
      version: 1,
      tables: {
        users: {
          columns: {
            email: { data: { color: "#ff8800" }, note: { type: "markdown", note: "# Title\n\nsome **bold** text" } },
          },
        },
      },
    },
  };

  // helpers living in the page
  const HELPERS = `
    const dir = async () => (await navigator.storage.getDirectory()).getDirectoryHandle("example", { create: true });
    const fsx = await import("/src/fs.ts");
    const read = async (path) => fsx.readText(await dir(), path);
    const write = async (path, text) => fsx.writeText(await dir(), path, text);
    const diagram = () => document.querySelector("db-diagram");
    const header = () => document.querySelector(".view-header").textContent;
  `;

  await until("the dashboard", `return !!document.querySelector(".dash")`);

  await check("the dashboard starts with no projects", async () => {
    await until("the empty list", `return !!document.querySelector(".dash-empty")`);
  });

  // the browser offering to install the app: its event can't be made to happen, a made up one stands for it
  await check("the hint pointing at the Install icon shows when the browser offers installing", async () => {
    const before = await page(`return document.querySelector('[data-testid="install-hint"]').matches(":popover-open")`);
    if (before) throw new Error("the hint is shown with nothing offered");
    await page(`
      window.__prompted = 0;
      const event = new Event("beforeinstallprompt");
      event.prompt = async () => { window.__prompted += 1; };
      dispatchEvent(event);
    `);
    await until(
      "the hint and the button of the dashboard",
      `return document.querySelector('[data-testid="install-hint"]').matches(":popover-open")
         && !!document.querySelector('[data-testid="dash-install"]')`,
    );
    await page(`document.querySelector('[data-testid="install-hint-dismiss"]').click()`);
    await until(
      "the hint gone, the button of the dashboard still there",
      `return !document.querySelector('[data-testid="install-hint"]').matches(":popover-open")
         && !!document.querySelector('[data-testid="dash-install"]')`,
    );
    await page(`document.querySelector('[data-testid="dash-install"]').click()`);
    await until(
      "the dialog of the browser asked for, the button gone",
      `return window.__prompted === 1 && !document.querySelector('[data-testid="dash-install"]')`,
    );
  });

  await check("the example is written to a directory and becomes a project", async () => {
    await page(`${HELPERS}
      const { writeExample } = await import("/src/example.ts");
      const { parseConfig } = await import("/src/config.ts");
      const { addProject } = await import("/src/store.ts");
      const written = parseConfig(await writeExample(await dir(), "extension"));
      if (!written.ok) throw new Error(written.issues.join("; "));
      // the extension of the example is what is tested. Its data and its settings are replaced with the ones
      // of this test: the directory of the example is also used as a project, so they change
      for (const [path, value] of Object.entries(${JSON.stringify(FIXTURES)})) await write(path, JSON.stringify(value, null, 2));
      const config = parseConfig(await read("project.json"));
      if (!config.ok) throw new Error(config.issues.join("; "));
      const project = await addProject(await dir(), config.value.name, config.value.color);
      history.pushState(null, "", "?p=" + project.id);
      dispatchEvent(new PopStateEvent("popstate"));
    `);
    await until("the diagram", `return !!document.querySelector("db-diagram")`);
  });

  await check("the plain example is a valid project with no extension", async () => {
    const ok = await page(`
      const { writeExample } = await import("/src/example.ts");
      const { parseConfig } = await import("/src/config.ts");
      const plain = await (await navigator.storage.getDirectory()).getDirectoryHandle("plain", { create: true });
      const config = parseConfig(await writeExample(plain, "plain"));
      return config.ok && !config.value.extension;
    `);
    if (!ok) throw new Error("project.json of example-plain is not valid, or has an extension");
  });

  const BAR = `const bar = document.querySelector('[data-testid="urlbar-input"]');`;

  await check("the address bar shows the open project as a link of the protocol, by its name", async () => {
    await until(
      "the link",
      `${BAR} return bar.value === "web+dbdiagram://open?name=" + encodeURIComponent("Example: with an extension").replaceAll("%20", "+")`,
    );
  });

  await check("the header shows the name of the project and its save buttons", async () => {
    await until(
      "name + buttons",
      `${HELPERS} return header().includes("Example: with an extension") && document.querySelectorAll(".view-save").length === 3`,
    );
  });

  await check("the title of the tab is the name of the project", async () => {
    await until("the title", `return document.title === "Example: with an extension - DbDiagram"`);
  });

  await check("the tables of schema.json are drawn", async () => {
    await until("2 tables", `${HELPERS} return diagram().schemas?.tables.length === 2`);
  });

  await check("view.ts was transpiled to view.js next to it, with no types left", async () => {
    await until(
      "view.js",
      `${HELPERS} const text = await read("extension/view.js");
       return !!text && text.startsWith("// Generated from view.ts") && !text.includes("RowRenderer") && text.includes('from "db-diagram"')`,
    );
    await until("types.js", `${HELPERS} return (await read("extension/types.js")) !== undefined`);
  });

  await check("the extension draws: a PII mark for every row, kept in extra of the column in schema.json", async () => {
    await until(
      "7 marks, 1 set",
      `${HELPERS} const marks = [...diagram().shadowRoot.querySelectorAll(".pii")];
       return marks.length === 7 && marks.filter((mark) => mark.classList.contains("on")).length === 1`,
    );
    await page(`${HELPERS} diagram().shadowRoot.querySelectorAll(".dbd-row")[2].querySelector(".pii").click();`);
    await until(
      "schema.json",
      `${HELPERS} const schema = JSON.parse(await read("data/schema.json"));
       return schema.tables[0].columns[2].extra?.pii === true`,
    );
    await page(`${HELPERS} diagram().shadowRoot.querySelectorAll(".dbd-row")[2].querySelector(".pii").click();`);
    await until(
      "no extra left",
      `${HELPERS} const schema = JSON.parse(await read("data/schema.json"));
       return !("extra" in schema.tables[0].columns[2])`,
    );
  });

  // colors and notes in markdown are not of the extension: the app adds them to every project (src/builtin.ts),
  // here through defaultRenderRow the view of the extension calls
  await check("the app draws: a color button for every row, kept out of the row by its css", async () => {
    await until(
      "7 buttons, hidden",
      `${HELPERS} const buttons = [...diagram().shadowRoot.querySelectorAll(".color-button")];
       return buttons.length === 7 && buttons.every((button) => getComputedStyle(button).display === "none")`,
    );
  });

  await check("a hovered row shows the button in its menu, after the note button", async () => {
    const at = await page(`${HELPERS}
      const row = diagram().shadowRoot.querySelectorAll(".dbd-row")[2];
      const box = row.getBoundingClientRect();
      return { x: box.left + 30, y: box.top + box.height / 2 };
    `);
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: at.x, y: at.y }, sessionId);
    await until(
      "the button in the menu",
      `${HELPERS}
       const row = diagram().shadowRoot.querySelectorAll(".dbd-row")[2];
       const button = row.querySelector(".color-button").getBoundingClientRect();
       const note = row.querySelector(".dbd-note-button").getBoundingClientRect();
       const table = row.getBoundingClientRect();
       return button.width > 0 && button.left >= table.right && Math.abs(button.left - note.right) < 2`,
    );
  });

  await check("a hovered header of a table shows remove and the note button in a menu, not in itself", async () => {
    const HEADER = `const head = diagram().shadowRoot.querySelector(".dbd-header");
      const [remove] = [...head.querySelectorAll(":scope > .dbd-icon:not(.dbd-note-button)")];
      const note = head.querySelector(":scope > .dbd-note-button");`;
    await until(
      "nothing in a header which is not hovered",
      `${HELPERS} ${HEADER}
       return [remove, note].every((button) => getComputedStyle(button).display === "none")`,
    );
    const at = await page(`${HELPERS}
      const box = diagram().shadowRoot.querySelector(".dbd-header").getBoundingClientRect();
      return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
    `);
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: at.x, y: at.y }, sessionId);
    await until(
      "the menu of the header",
      `${HELPERS} ${HEADER}
       const table = head.getBoundingClientRect();
       const first = remove.getBoundingClientRect();
       const second = note.getBoundingClientRect();
       return first.width > 0 && first.left >= table.right && Math.abs(second.left - first.right) < 2`,
    );
    if (process.env.SHOT_HEADER) {
      const { data } = await send("Page.captureScreenshot", { format: "png" }, sessionId);
      fs.writeFileSync(process.env.SHOT_HEADER, Buffer.from(data, "base64"));
    }
    // a note which exists: its pencil is in the header, also when nothing is hovered
    await page(`${HELPERS}
      const before = diagram().meta;
      diagram().meta = { ...before, tables: { ...before.tables, users: { ...before.tables.users, note: { type: "text", note: "of the table" } } } };
      window.__metaBefore = before;
    `);
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 2, y: 2 }, sessionId);
    await until(
      "the pencil in the header",
      `${HELPERS} ${HEADER}
       const table = head.getBoundingClientRect();
       const box = note.getBoundingClientRect();
       return note.classList.contains("dbd-on") && box.width > 0 && box.right <= table.right
         && getComputedStyle(remove).display === "none"`,
    );
    await page(`${HELPERS} diagram().meta = window.__metaBefore;`);
  });

  // the labels of the swatches of an open palette: the colors it offers
  const OFFERED = `[...holder.querySelectorAll(".dbd-colors .dbd-swatch")].map((swatch) => swatch.getAttribute("aria-label"))`;

  await check("the palette of a row offers the colors of the project: of the rows and of the headers", async () => {
    const offered = await page(`${HELPERS}
      const holder = diagram().shadowRoot.querySelectorAll(".dbd-row")[2].querySelector(".color-holder");
      holder.querySelector(".color-button").click();
      return ${OFFERED};
    `);
    // #ff8800: the row users.email (meta.json), #e08a00: the header of orders (schema.json)
    for (const color of ["#ff8800", "#e08a00"]) {
      if (!offered.includes(color)) throw new Error(`${color} is not offered: ${JSON.stringify(offered)}`);
    }
  });

  // with the palette of a row open
  if (process.env.SHOT) {
    const { data } = await send("Page.captureScreenshot", { format: "png" }, sessionId);
    fs.writeFileSync(process.env.SHOT, Buffer.from(data, "base64"));
  }

  await check("the open palette stays when the mouse leaves the row, and closes on a press elsewhere", async () => {
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 900, y: 600 }, sessionId);
    await sleep(300);
    const shown = `${HELPERS}
      const holder = diagram().shadowRoot.querySelectorAll(".dbd-row")[2].querySelector(".color-holder");
      return !!holder.querySelector(".dbd-colors") && getComputedStyle(holder.querySelector(".color-button")).display !== "none"`;
    if (!(await page(shown))) throw new Error("the palette or its button is gone");
    await send(
      "Input.dispatchMouseEvent",
      { type: "mousePressed", x: 900, y: 600, button: "left", clickCount: 1 },
      sessionId,
    );
    await send(
      "Input.dispatchMouseEvent",
      { type: "mouseReleased", x: 900, y: 600, button: "left", clickCount: 1 },
      sessionId,
    );
    await until(
      "the palette closed",
      `${HELPERS} return !diagram().shadowRoot.querySelector(".color-holder .dbd-colors")`,
    );
  });

  await check("the palette of a header of a table offers the colors of the rows too", async () => {
    const offered = await page(`${HELPERS}
      const holder = diagram().shadowRoot.querySelector(".dbd-header .dbd-color");
      holder.querySelector(".dbd-color-dot").click();
      const all = ${OFFERED};
      holder.querySelector(".dbd-color-dot").click();
      return all;
    `);
    if (!offered.includes("#ff8800")) throw new Error(`#ff8800 is not offered: ${JSON.stringify(offered)}`);
  });

  // the next three need the network: <zero-md> and the tabs come from their CDNs
  await check("the tooltip of a note is rendered as markdown (<zero-md>)", async () => {
    await until(
      "zero-md in the tooltip",
      `${HELPERS} const box = diagram().shadowRoot.querySelector(".dbd-tip-note .note-markdown");
       return !!customElements.get("zero-md") && !!box?.querySelector("zero-md") && getComputedStyle(box).textAlign === "left"`,
      15000,
    );
  });

  await check("the tooltip of a long note is at most half of the window wide, 80% high, and scrolls", async () => {
    await page(`${HELPERS}
      const before = diagram().meta;
      const users = before.tables.users;
      const note = { type: "markdown", note: "# Long\\n\\n" + "a note which goes on and on ".repeat(600) };
      window.__metaBefore = before;
      diagram().meta = {
        ...before,
        tables: { ...before.tables, users: { ...users, columns: { ...users.columns, email: { ...users.columns.email, note } } } },
      };
    `);
    await until(
      "the long note rendered",
      `${HELPERS} return diagram().shadowRoot.querySelector(".dbd-tip-note zero-md")?.shadowRoot?.textContent.includes("goes on and on")`,
    );
    const size = await page(`${HELPERS}
      const tip = diagram().shadowRoot.querySelector(".dbd-tip-note");
      tip.showPopover();
      await new Promise((done) => setTimeout(done, 300));
      const width = tip.getBoundingClientRect().width;
      const height = tip.getBoundingClientRect().height;
      const scrolls = tip.scrollHeight > tip.clientHeight && ["auto", "scroll"].includes(getComputedStyle(tip).overflowY);
      tip.hidePopover();
      diagram().meta = window.__metaBefore;
      return { width, height, scrolls, window: innerWidth, viewport: innerHeight };
    `);
    if (size.height > size.viewport * 0.8 + 1 || !size.scrolls) {
      throw new Error(
        `the tooltip is ${size.height}px high in a window of ${size.viewport}px: ${JSON.stringify(size)}`,
      );
    }
    if (size.width > size.window / 2 + 1 || size.width < size.window / 4) {
      throw new Error(`the tooltip is ${size.width}px wide in a window of ${size.window}px`);
    }
    await until(
      "the note of the test back",
      `${HELPERS} return diagram().shadowRoot.querySelector(".dbd-tip-note zero-md")?.shadowRoot?.textContent.includes("bold")`,
    );
  });

  if (process.env.SHOT_TIP) {
    await page(`${HELPERS} diagram().shadowRoot.querySelector(".dbd-tip-note").showPopover();`);
    await sleep(1500);
    const { data } = await send("Page.captureScreenshot", { format: "png" }, sessionId);
    fs.writeFileSync(process.env.SHOT_TIP, Buffer.from(data, "base64"));
    await page(`${HELPERS} diagram().shadowRoot.querySelector(".dbd-tip-note").hidePopover();`);
  }

  await check("a click in the tooltip of a note doesn't open the dialog: only the pencil does", async () => {
    await page(`${HELPERS} diagram().shadowRoot.querySelector(".dbd-tip-note .note-markdown").click();`);
    await sleep(400);
    const opened = await page(`return !!document.querySelector("popover-modal.note-editor")`);
    if (opened) throw new Error("the dialog of a note was opened");
  });

  const EDITOR = `const modal = document.querySelector("popover-modal.note-editor");
      const buttons = modal ? [...modal.querySelectorAll("[data-buttons] > span")] : [];
      const textarea = modal?.querySelector("textarea");`;

  await check(
    "the pencil of a row opens the big dialog with two tabs, on Markdown also for an existing note",
    async () => {
      await page(
        `${HELPERS} diagram().shadowRoot.querySelectorAll(".dbd-row")[1].querySelector(".dbd-note-button").click();`,
      );
      await until(
        "the dialog",
        `${EDITOR}
       return !!modal && modal.matches(":popover-open") && buttons.map((b) => b.textContent).join() === "Markdown,Preview"
         && buttons[0].classList.contains("active") && textarea.value.startsWith("# Title")`,
        15000,
      );
      // the other tab: the note rendered
      await page(`${EDITOR} buttons[1].click();`);
      await until(
        "the preview",
        `${EDITOR} return buttons[1].classList.contains("active") && !!modal.querySelector("[data-tabs] zero-md")`,
      );
      const wide = await page(
        `${EDITOR} return modal.shadowRoot.querySelector("[part=dialog]").getBoundingClientRect().width / innerWidth`,
      );
      if (wide < 0.85) throw new Error(`the dialog takes only ${Math.round(wide * 100)}% of the width of the window`);
      if (process.env.SHOT_NOTE) {
        // the preview is loaded from a CDN, give it a moment to draw
        await sleep(1500);
        const { data } = await send("Page.captureScreenshot", { format: "png" }, sessionId);
        fs.writeFileSync(process.env.SHOT_NOTE, Buffer.from(data, "base64"));
      }
      await page(`${EDITOR} modal.close();`);
    },
  );

  await check("a new note is written in the tab Markdown and saved as markdown", async () => {
    await page(
      `${HELPERS} diagram().shadowRoot.querySelectorAll(".dbd-row")[2].querySelector(".dbd-note-button").click();`,
    );
    await until(
      "the tab Markdown",
      `${EDITOR} return modal.matches(":popover-open") && buttons[0].classList.contains("active") && textarea.value === ""`,
    );
    await page(`${EDITOR}
      textarea.value = "written *here*";
      [...modal.querySelectorAll("button[slot=footer]")].find((b) => b.textContent === "Save").click();
    `);
    await until(
      "the note in the metadata",
      `${HELPERS} const note = diagram().meta.tables.users.columns.name?.note;
       return note?.type === "markdown" && note.note === "written *here*"`,
    );
  });

  await check(
    "the toolbar of the diagram edits a document as JSON: a wrong one is refused, a good one applied",
    async () => {
      const JSON_DIALOG = `const root = diagram().shadowRoot;
      const modal = root.querySelector(".dbd-json-dialog");
      const text = root.querySelector('[data-testid="dbd-json-text"]');
      const error = root.querySelector('[data-testid="dbd-json-error"]');
      const apply = root.querySelector('[data-testid="dbd-json-apply"]');`;
      await page(`${HELPERS} diagram().shadowRoot.querySelector('[data-testid="dbd-edit-schema"]').click();`);
      await until(
        "the dialog with the schema",
        `${HELPERS} ${JSON_DIALOG}
       return modal.matches(":popover-open") && JSON.parse(text.value).tables.length === diagram().schemas.tables.length`,
      );
      // needs the network: <ace-editor> and Ace come from their CDNs, the textarea is there only until then
      await until(
        "<ace-editor> in place of the textarea, with the same text",
        `${HELPERS} ${JSON_DIALOG}
       return text.tagName === "ACE-EDITOR" && !!text.getEditor?.() && JSON.parse(text.value).tables.length > 0`,
        15000,
      );
      if (process.env.SHOT_JSON) {
        await sleep(500);
        const { data } = await send("Page.captureScreenshot", { format: "png" }, sessionId);
        fs.writeFileSync(process.env.SHOT_JSON, Buffer.from(data, "base64"));
      }
      // not a JSON, then a JSON which is not a schema: said under the text, nothing changes, the dialog stays
      for (const wrong of ["{ nope", '{"version":1,"tables":"none","relations":[]}']) {
        await page(`${HELPERS} ${JSON_DIALOG} text.value = ${JSON.stringify(wrong)}; apply.click();`);
        await until(
          `refused: ${wrong}`,
          `${HELPERS} ${JSON_DIALOG} return !error.hidden && error.textContent.length > 0 && modal.matches(":popover-open")`,
        );
      }
      await page(`${HELPERS} ${JSON_DIALOG}
      const schema = structuredClone(diagram().schemas);
      schema.tables[0].comment = "edited as JSON";
      text.value = JSON.stringify(schema);
      apply.click();
    `);
      await until(
        "the schema of the diagram and its file",
        `${HELPERS} ${JSON_DIALOG}
       return !modal.matches(":popover-open") && diagram().schemas.tables[0].comment === "edited as JSON"
         && (await read("data/schema.json")).includes("edited as JSON")`,
      );
    },
  );

  await check("a file changed on the disk shows in the diagram at once", async () => {
    await page(`${HELPERS}
      const schema = JSON.parse(await read("data/schema.json"));
      schema.tables.push({ name: "from_disk", columns: [{ name: "id", type: "int", primaryKey: true }] });
      await write("data/schema.json", JSON.stringify(schema, null, 2));
    `);
    await until("3 tables", `${HELPERS} return diagram().schemas.tables.length === 3`);
  });

  await check('a change of a document saved "auto" is written to its file', async () => {
    await page(`${HELPERS}
      const positions = JSON.parse(await read("data/positions.json"));
      positions.tables.users.x = 77;
      // what the diagram does when a table is dropped: the event of the document
      diagram().positions = positions;
      diagram().dispatchEvent(new CustomEvent("positions", { detail: positions }));
    `);
    await until(
      "positions.json",
      `${HELPERS} return JSON.parse(await read("data/positions.json")).tables.users.x === 77`,
    );
  });

  await check('a change of a document saved "manual" waits for its button', async () => {
    await page(`${HELPERS}
      window.__meta = await read("data/meta.json");
      // any color: the picker of the browser in the palette of the first row
      const holder = diagram().shadowRoot.querySelector(".color-holder");
      holder.querySelector(".color-button").click();
      const wheel = holder.querySelector('input[type="color"]');
      wheel.value = "#00ff00";
      wheel.dispatchEvent(new Event("change"));
    `);
    await until("the dirty mark", `return !!document.querySelector(".view-save.dirty")`);
    await sleep(700);
    const same = await page(`${HELPERS} return (await read("data/meta.json")) === window.__meta`);
    if (!same) throw new Error("meta.json was written without the button");
  });

  await check("a conflict: the file changes on the disk while the document is not saved", async () => {
    await page(`${HELPERS} await write("data/meta.json", JSON.stringify({ version: 1, tables: {} }, null, 2));`);
    await until(
      "the conflict bar",
      `return document.querySelector(".view-bars").textContent.includes("was changed on the disk")`,
    );
    await page(`[...document.querySelectorAll(".view-bar button")].find((b) => b.textContent === "Keep mine").click()`);
  });

  await check('"Save all" writes it', async () => {
    await page(
      `[...document.querySelectorAll(".view-buttons button")].find((b) => b.textContent === "Save all").click()`,
    );
    await until("meta.json", `${HELPERS} return (await read("data/meta.json")).includes("#00ff00")`);
    await until("nothing dirty", `return !document.querySelector(".view-save.dirty")`);
  });

  await check("a change of view.ts loads the extension again", async () => {
    await page(`${HELPERS}
      const text = await read("extension/view.ts");
      await write("extension/view.ts", text.replace('class: "pii"', 'class: "pii reloaded"'));
    `);
    await until("the new rows", `${HELPERS} return diagram().shadowRoot.querySelectorAll(".pii.reloaded").length > 0`);
  });

  await check("a broken view.ts is reported, the diagram stays", async () => {
    await page(`${HELPERS} await write("extension/view.ts", "export const renderRow = (;");`);
    await until(
      "the error bar",
      `return document.querySelector(".view-bars").textContent.includes("Extension: extension/view.ts")`,
    );
    await until("the diagram", `${HELPERS} return diagram().schemas.tables.length === 3`);
    // with no view of the project the rows are the ones of the app
    await until(
      "the rows of the app",
      `${HELPERS} const root = diagram().shadowRoot;
       return root.querySelectorAll(".color-button").length > 0 && root.querySelectorAll(".pii").length === 0`,
    );
  });

  // links (src/link.ts): the address the browser opens for web+dbdiagram://..., the protocol itself needs
  // the installed app
  const linked = (query: string) => `${base}?link=${encodeURIComponent(`web+dbdiagram://open?${query}`)}`;

  await check("a link with the name of a known project opens it", async () => {
    await send("Page.navigate", { url: linked("name=Example%3A+with+an+extension&color=%232e7d32") }, sessionId);
    await until(
      "the project, the link gone from the address",
      `return !!document.querySelector("db-diagram") && location.search.startsWith("?p=") && !location.search.includes("link=")`,
    );
  });

  await check(
    "a link asking for other settings of a known project shows its form with them, saved by hand",
    async () => {
      await send("Page.navigate", { url: linked("name=Example%3A+with+an+extension&color=%23123456") }, sessionId);
      await until(
        "the form with the color of the link and the notice",
        `return document.querySelector(".form .app-error")?.textContent.includes("The link which opened this project")
         && document.querySelector('.form input[type="color"]')?.value === "#123456"`,
      );
      const before = await page(`${HELPERS} return read("project.json")`);
      if (!before.includes("#2e7d32")) throw new Error("project.json was changed by the link alone");
      await page(
        `[...document.querySelectorAll(".form-buttons button")].find((b) => b.textContent === "Cancel").click()`,
      );
      await until("the project as it is", `return !!document.querySelector("db-diagram")`);
    },
  );

  await check("a link to a directory the app doesn't know asks to pick it, showing its path", async () => {
    await send("Page.navigate", { url: linked("name=Shop&dir=%2Ftmp%2Fnowhere%2Fshop%2F") }, sessionId);
    await until(
      "the path and the button",
      `return document.querySelector('[data-testid="link-dir"]')?.textContent === "/tmp/nowhere/shop"
         && !!document.querySelector('[data-testid="link-pick"]')
         && !!document.querySelector('alert-box[data-testid="link-alert"]')?.shadowRoot`,
    );
    await page(`document.querySelector('[data-testid="link-cancel"]').click()`);
    await until("the dashboard", `return !!document.querySelector(".dash") && location.search === ""`);
  });

  await check("the parameters of a link fill the config of a new project, wrong ones are listed", async () => {
    const result = await page(`
      const { applyLink, parseLink } = await import("/src/link.ts");
      const { defaultConfig, validateConfig } = await import("/src/config.ts");
      const link = parseLink("web+dbdiagram://open?name=Shop&dir=/a/shop&color=2E7D32&variant=comfortable"
        + "&schema=db/schema.json&meta_save=manual&view=extension/view.ts&positions=../up.json&nope=1");
      const { config, ignored } = applyLink(defaultConfig("shop"), link);
      return { config, ignored, valid: validateConfig(config).ok };
    `);
    const { config, ignored, valid } = result;
    const got = [
      config.name,
      config.color,
      config.variant,
      config.documents.schema.file,
      config.documents.meta.save,
      config.extension?.view,
      config.documents.positions.file,
    ].join();
    const expected = "Shop,#2e7d32,comfortable,db/schema.json,manual,extension/view.ts,positions.json";
    if (got !== expected) throw new Error(`the config is: ${got}`);
    if (!valid) throw new Error("the config is not valid");
    if (ignored.length !== 2) throw new Error(`ignored: ${JSON.stringify(ignored)}`);
  });

  await check("the project is remembered: on the dashboard after a reload", async () => {
    await send("Page.navigate", { url: base }, sessionId);
    await until(
      "the card",
      `return document.querySelector(".dash-card")?.textContent.includes("Example: with an extension")
         && !!document.querySelector('.dash-card [data-testid="card-new-window"]')`,
    );
    await until("the title of the app", `return document.title === "DbDiagram"`);
  });

  await check("the address bar: the dashboard, what it accepts, a foreign address refused in red", async () => {
    await until("the link of the dashboard", `${BAR} return bar.value === "web+dbdiagram://open"`);
    const pages = await page(`
      const { pageOfAddress } = await import("/src/address.ts");
      const here = new URL("https://stopsopa.github.io/databases/pwa/?p=1");
      return [
        "web+dbdiagram://open",
        "web+dbdiagram://open?p=abc",
        "web+dbdiagram://open?name=Shop&dir=/a/shop",
        "?p=abc&e=1",
        "http://localhost:5174/?p=abc",
        "https://stopsopa.github.io/databases/pwa/?p=xyz",
        "https://github.com/stopsopa",
        "plain text",
      ].map((text) => {
        const result = pageOfAddress(text, here);
        return result.ok ? result.search : "refused";
      });
    `);
    const expected = [
      "",
      "?p=abc",
      "?link=" + encodeURIComponent("web+dbdiagram://open?name=Shop&dir=/a/shop"),
      "?p=abc&e=1",
      "?p=abc",
      "?p=xyz",
      "refused",
      "refused",
    ];
    if (JSON.stringify(pages) !== JSON.stringify(expected)) throw new Error(`got: ${JSON.stringify(pages)}`);
    // typed as React sees it: the native setter of the value, then the event
    await page(`${BAR}
      bar.focus();
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(bar, "https://github.com/stopsopa");
      bar.dispatchEvent(new Event("input", { bubbles: true }));
      bar.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    `);
    await until(
      "the red input and its tooltip, the window where it was",
      `${BAR} return bar.classList.contains("app_urlbar_refused")
         && document.querySelector('[data-testid="urlbar-error"]').matches(":popover-open")
         && location.search === ""`,
    );
    await page(`${BAR} bar.blur();`);
    await until("back to the link of the page", `${BAR} return bar.value === "web+dbdiagram://open"`);
  });

  await check("the bin of a card asks before removing, Cancel keeps the project", async () => {
    await page(`document.querySelector('[data-testid="card-remove"]').click()`);
    await until(
      "the question",
      `return document.querySelector('[data-testid="card-remove-confirm"]').matches(":popover-open")`,
    );
    await page(`document.querySelector('[data-testid="card-remove-no"]').click()`);
    await until(
      "the question closed, the card still there",
      `return !document.querySelector('[data-testid="card-remove-confirm"]').matches(":popover-open")
         && !!document.querySelector(".dash-card") && !!document.querySelector('[data-testid="card-edit"] .gcp-icon')`,
    );
  });

  await check("no error was thrown in the page", async () => {
    if (errors.length) throw new Error(errors.join("\n        "));
  });

  socket.close();
} finally {
  chrome.kill();
  await server.close();
  await sleep(200);
  fs.rmSync(profile, { recursive: true, force: true });
}

console.log(failed ? `\n  ${failed} failed\n` : "\n  all good\n");
process.exit(failed ? 1 : 0);
