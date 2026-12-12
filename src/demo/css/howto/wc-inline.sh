# a new project: Vite + TypeScript, no framework
npm create vite@latest my-diagram -- --template vanilla-ts
cd my-diagram
npm install

# the web component: the directory src/wc/ of https://github.com/stopsopa/databases, as it is
npx degit stopsopa/databases/src/wc src/wc

# the one npm package it needs (the polyfill of its tooltips for browsers other than Chrome / Edge)
npm install interestfor

npm run dev
