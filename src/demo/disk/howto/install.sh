# a new project: Vite + React + TypeScript
npm create vite@latest my-diagram -- --template react-ts
cd my-diagram
npm install

# two directories of https://github.com/stopsopa/databases, as they are, next to each other:
npx degit stopsopa/databases/src/wc src/wc                 # the web component <db-diagram>, does all the work
npx degit stopsopa/databases/src/dbdiagram src/dbdiagram   # <DbDiagram />, the thin React wrapper of it

# the one npm package the web component needs (the polyfill of its tooltips outside of Chrome / Edge)
npm install interestfor

npm run dev
