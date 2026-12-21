# databases

`<db-diagram>`: a component drawing a relational database, tables and relations between columns on an infinite
canvas, in the fashion of the designer of phpMyAdmin. Editable (drag, rename, add, relate, notes, undo, save /
load) and fully driven by three JSON documents: schema, positions, meta (notes and data of your own).

It is a web component with no framework inside, and a thin React wrapper of it, `<DbDiagram />`.

- Demos: **https://stopsopa.github.io/databases/**
- The app (PWA, install it from there in Chrome / Edge): **https://stopsopa.github.io/databases/pwa/**

## Demos and how to use it

**https://stopsopa.github.io/databases/**

Every demo there has a "How to build it" tab with the full code of that example, from scratch.

## The app

**https://stopsopa.github.io/databases/pwa/** (Chrome / Edge)

The component as a tool, installable as an app: a project is a directory of your disk with the JSON files of
a diagram, the app reads, edits and saves them in place and remembers the projects. A project can extend the
diagram with TypeScript files of its own. How: [pwa/example-extension/README.md](pwa/example-extension/README.md), the plan and the
design: [PWA.md](PWA.md).

## In short

A plain html page, nothing to install:

```html
<div style="height: 600px">
  <db-diagram></db-diagram>
</div>

<script type="module">
  import "https://stopsopa.github.io/databases/cdn/db-diagram.js";

  const diagram = document.querySelector("db-diagram");
  diagram.schemas = { version: 1, tables: [], relations: [] };
  diagram.addEventListener("schemas", (e) => console.log(e.detail));
</script>
```

React, or TypeScript with a bundler: copy the source.

```sh
npx degit stopsopa/databases/src/wc src/wc                 # the web component
npx degit stopsopa/databases/src/dbdiagram src/dbdiagram   # the React wrapper, only for React
npm install interestfor
```

## Skills for AI agents

Two skills teaching an agent how to use the component in another project:

- [dbdiagram-vanilla](skills/dbdiagram-vanilla/SKILL.md): the web component in a plain html page
- [dbdiagram-react](skills/dbdiagram-react/SKILL.md): `<DbDiagram />` in a React project

Install one of them:

```sh
npx skills add stopsopa/databases --skill dbdiagram-vanilla -a claude-code universal -y
npx skills add stopsopa/databases --skill dbdiagram-react -a claude-code universal -y
```

Install them all in one go:

```sh
npx skills add stopsopa/databases -a claude-code universal --all -y
```

## Working on this repository

[CONTEXT.md](CONTEXT.md), and for the app: [pwa/DEV.md](pwa/DEV.md)
