// static server of the production build (./dist) + the api of the demo (api.ts), run with: node server.ts
// node >= 22.18 strips the types natively, no build step needed

import express from "express";
import fs from "node:fs";
import path from "node:path";
import { createApi } from "./api.ts";

const dist = path.join(import.meta.dirname, "dist");
const index = path.join(dist, "index.html");
const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || "0.0.0.0";

if (!fs.existsSync(index)) {
  console.error(`server.ts error: ${index} doesn't exist, build the project first: xx build`);
  process.exit(1);
}

const app = express();

// the backend of the demo: /api/*, reads and writes ./data/*.json
app.use(createApi());

app.use(express.static(dist));

// SPA fallback: every other GET gets index.html
app.get("/{*path}", (_req, res) => {
  res.sendFile(index);
});

app.listen(port, host, () => {
  console.log(`serving ${dist} on http://${host}:${port}`);
});
