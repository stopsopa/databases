/**
 * The backend of the demo: keeps the three JSON documents of <DbDiagram /> in three separate files on the disk.
 *
 *   data/schema.json      structure of the tables and relations (DbSchema)
 *   data/positions.json   top left corner of each table (DbPositions), doesn't exist until a table was moved
 *   data/meta.json        metadata of tables and columns (DbMeta): their notes and data of the application,
 *                         doesn't exist until there is something to keep (a note was written)
 *
 * Endpoints:
 *
 *   GET    /api/diagram     -> { "schema": <content of schema.json or null>, "positions": <... or null>,
 *                                "meta": <... or null> }
 *   PUT    /api/schema      body: DbSchema     -> writes data/schema.json
 *   PUT    /api/positions   body: DbPositions  -> writes data/positions.json
 *   PUT    /api/meta        body: DbMeta       -> writes data/meta.json
 *   DELETE /api/positions                      -> removes data/positions.json (back to the cascade layout)
 *
 * PUT validates the body with the same validators the component uses (src/wc/schema.ts) and answers 400
 * with the list of issues when it is not valid, nothing is written then. GET returns the files as they are,
 * not validated: the component is the one showing what is wrong with a file edited by hand.
 *
 * It is a plain (req, res, next) middleware with no dependencies, so the same code is mounted in both servers:
 *
 *   vite.config.ts   server.middlewares.use(createApi())   (xx dev)
 *   server.ts        app.use(createApi())                  (xx prod)
 *
 * The directory is ./data of the directory the server was started in (both servers are started from the root of
 * the project), override with the env var DATA_DIR or with the argument: createApi("/some/where").
 */

import fs from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import path from "node:path";
import { formatIssue, validateMeta, validatePositions, validateSchema } from "./src/wc/schema.ts";
import type { Result } from "./src/wc/schema.ts";

const th = (msg: string) => new Error(`api.ts error: ${msg}`);

const BODY_LIMIT = 5 * 1024 * 1024;

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    req.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size > BODY_LIMIT) {
        reject(th(`body is bigger than ${BODY_LIMIT} bytes`));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

function send(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}

// content of the file parsed, null when the file doesn't exist. Not parsable file: the error as a string,
// which then fails the validation in the browser with a readable message
function readJson(file: string): unknown {
  if (!fs.existsSync(file)) return null;
  const text = fs.readFileSync(file, "utf8");
  try {
    return JSON.parse(text);
  } catch (e) {
    return `${path.basename(file)} is not a valid JSON: ${(e as Error).message}`;
  }
}

export function createApi(dir: string = path.resolve(process.env.DATA_DIR || "data")) {
  const files = {
    schema: path.join(dir, "schema.json"),
    positions: path.join(dir, "positions.json"),
    meta: path.join(dir, "meta.json"),
  };

  async function put(
    req: IncomingMessage,
    res: ServerResponse,
    file: string,
    validate: (v: unknown) => Result<unknown>,
  ) {
    let json: unknown;
    try {
      json = JSON.parse(await readBody(req));
    } catch (e) {
      return send(res, 400, { error: `body is not a valid JSON: ${(e as Error).message}` });
    }
    const result = validate(json);
    if (!result.ok) return send(res, 400, { error: "validation failed", issues: result.issues.map(formatIssue) });

    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(file, `${JSON.stringify(result.value, null, 2)}\n`);
    send(res, 200, { ok: true, file: path.relative(process.cwd(), file) });
  }

  return function api(req: IncomingMessage, res: ServerResponse, next: (err?: unknown) => void) {
    const url = (req.url || "").split("?")[0];
    if (!url.startsWith("/api/")) return next();

    const route = `${req.method} ${url}`;

    Promise.resolve()
      .then(() => {
        if (route === "GET /api/diagram") {
          return send(res, 200, {
            schema: readJson(files.schema),
            positions: readJson(files.positions),
            meta: readJson(files.meta),
          });
        }
        if (route === "PUT /api/schema") return put(req, res, files.schema, validateSchema);
        if (route === "PUT /api/positions") return put(req, res, files.positions, validatePositions);
        if (route === "PUT /api/meta") return put(req, res, files.meta, validateMeta);
        if (route === "DELETE /api/positions") {
          fs.rmSync(files.positions, { force: true });
          return send(res, 200, { ok: true });
        }
        send(res, 404, { error: `no such endpoint: ${route}` });
      })
      .catch((e: unknown) => send(res, 500, { error: e instanceof Error ? e.message : String(e) }));
  };
}
