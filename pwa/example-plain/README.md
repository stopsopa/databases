# Example project of the DbDiagram app: the plain one

The smallest project there is: the three JSON files of a diagram and a `project.json` saying where they are.
No extension: the diagram is drawn and edited the way the app does it for every project (with a color of
a row and notes in markdown, see the README of the other example). The other example,
[../example-extension/](../example-extension/), adds types and a view of its own.

## Get it into the app

Open https://stopsopa.github.io/databases/pwa/ in Chrome (how to install it: the README of the other example),
then any of the two:

- On the dashboard press **"Create the plain example in a directory..."** and pick an empty directory.
- Or copy this directory (`npx degit stopsopa/databases/pwa/example-plain my-diagram`), press **"Add a directory"**
  and pick it.

## What is in it

```
project.json            the setup of the project
data/
  schema.json           the structure: tables, columns, relations
  positions.json        where each table is
  meta.json             notes
```

```json
{
  "version": 1,
  "name": "Example: a blog",
  "color": "#1a73e8",
  "variant": "compact",
  "documents": {
    "schema": { "file": "data/schema.json", "save": "auto" },
    "positions": { "file": "data/positions.json", "save": "auto" },
    "meta": { "file": "data/meta.json", "save": "auto" }
  }
}
```

Every path is relative to `project.json`. `save`: `auto` writes a document after every change, `manual` waits for
its button in the header. All of it can be changed in the app ("Edit").

## Starting your own from it

Replace `data/schema.json` with yours (or draw it in the app), change `name` and `color`. `positions.json` and
`meta.json` can be deleted: the app creates them when a table is moved and when a note is written.

To extend the diagram later, add `extension` to `project.json`: the form of the project has "Create from
template" for each of its files, and [../example-extension/README.md](../example-extension/README.md) explains them.
