# fe-myerd

MyERD is a local-first DBML editor built with Vue 3, TypeScript, Pinia, and Vite. Edit
a schema in Monaco and arrange the resulting diagram on the Konva canvas. The parser
and ELK layout engine run in separate Web Workers.

## Try the editor

Run `bun install` and `bun run dev`. Open the local URL printed by Vite.

- The first visit opens an editable E-commerce example. Click the project name to create a blank project, switch projects, duplicate, rename, or delete.
- Edit the DBML. Use Ctrl/Cmd + F to find and replace. Use Ctrl + Space to request snippets.
- Hover a column for constraints, notes and enum values. Double-click it to select its DBML declaration. Use the header chevron to collapse or expand a table.
- Shift or Ctrl/Cmd + click to select multiple items, or drag a rectangle across them. Press **P** to pin the selection, **C** to collapse or expand tables, and **R** to toggle relationship highlighting.
- Drag a table to reposition it. Pan with Space + drag or the middle button. Scroll to pan, Shift + scroll to pan horizontally, or Ctrl/Cmd + scroll to zoom around the pointer.
- Focus the canvas and press **?** for shortcuts. Use **F** to fit, **0** for 100%, and **Ctrl/Cmd + Shift + F** to open the table explorer. Search tables or columns, group by schema or DBML table group, and use the eye buttons to hide or show tables. Select a match to reveal it on the canvas.
- Click the fixed bottom-right minimap to jump or drag its viewport to pan. Press **M** to toggle the minimap.
- Set DBML header and relationship colors, hover a column or table group label to read its note, and drag standalone notes to reposition them. See the [annotated example](tests/fixtures/annotated.ts).
- In Monaco, use **Ctrl/Cmd + D** to select the next match, **Ctrl/Cmd + Shift + L** for all matches, **Alt + click** for another cursor, and **Ctrl/Cmd + /** for line comments.
- Open **Settings** to adjust layout, font size, indentation, line numbers, wrapping, theme, scroll speed, and parse and import limits. Choose **Appearance** for independent Monaco presets and **Highlighting** for comment tags and relationship animation. Click **Auto layout** for the configured direction or its arrow for Left to right, Pipeline, Snowflake, and Compact.
- Use **More diagram tools** to insert a note or a group containing selected tables. Confirm manual layout changes to move unpinned tables.
- Click **Import** to open a UTF-8 DBML file as a separate project. The default limit is 5 MB.
- **Export** downloads the current source or a PNG of all visible tables, including those offscreen. DBML files contain no workspace positions.

IndexedDB stores drafts and view settings in the current browser profile and origin. Wait for
**Saved locally** before closing the tab. A syntax error keeps the previous diagram visible.
Export your source before clearing site data or changing browsers. No account or API server is required.

Start with the [documentation index](docs/README.md) or go directly to the
[product requirements](docs/prd.md), [architecture](docs/architecture.md), and
[MVP acceptance criteria](docs/acceptance-criteria.md).

## Contributing

Read the [source map](docs/architecture.md#source-map) before adding a feature.

- Use typed Vue single-file components with `<script setup lang="ts">`. Keep templates focused on display and events. Move reusable interaction logic into composables and pure rules into the domain.
- Put feature-specific code in its feature folder. Share a component when callers need the same behavior. Prefer `@/` for cross-feature imports and relative imports within a feature.
- Use PrimeVue controls, Tailwind utilities, and named imports from `@tabler/icons-vue`. Give icon buttons accessible labels and check both themes.
- ESLint rejects nested ternaries and limits each function or Vue template expression to two. Use guard clauses, named computed values, or lookup tables when logic grows.
- Dispose of listeners, timers, workers, and library instances with their owning scope. Keep private browser handles out of Pinia.
- Run the verification checks below. Include a compatibility test when changing the stored project record.

## Recommended IDE Setup

[VS Code](https://code.visualstudio.com/) + [Vue (Official)](https://marketplace.visualstudio.com/items?itemName=Vue.volar) (and disable Vetur).

This project replaces its workspace TypeScript package with [typescript-native-bridge](https://github.com/johnsoncodehk/typescript-native-bridge). Command-line tools use the bridge automatically. To use it in VS Code after installing dependencies, accept the prompt to use the workspace TypeScript version. If the prompt does not appear, run **TypeScript: Select TypeScript Version** and choose **Use Workspace Version**.

## Recommended Browser Setup

- Chromium-based browsers (Chrome, Edge, Brave, etc.):
  - [Vue.js devtools](https://chromewebstore.google.com/detail/vuejs-devtools/nhdogjmejiglipccpnnnanhbledajbpd)
  - [Turn on Custom Object Formatter in Chrome DevTools](http://bit.ly/object-formatters)
- Firefox:
  - [Vue.js devtools](https://addons.mozilla.org/en-US/firefox/addon/vue-js-devtools/)
  - [Turn on Custom Object Formatter in Firefox DevTools](https://fxdx.dev/firefox-devtools-custom-object-formatters/)

## Type Support for `.vue` Imports in TS

TypeScript cannot handle type information for `.vue` imports by default, so we replace the `tsc` CLI with `vue-tsc` for type checking. In editors, we need [Volar](https://marketplace.visualstudio.com/items?itemName=Vue.volar) to make the TypeScript language service aware of `.vue` types.

## Customize configuration

See [Vite Configuration Reference](https://vite.dev/config/).

## Project Setup

```sh
bun install
```

### Compile and Hot-Reload for Development

```sh
bun dev
```

### Type-Check, Compile and Minify for Production

```sh
bun run build
```

### Lint with [ESLint](https://eslint.org/)

```sh
bun lint
```

## Serving the production build

Build and run the nginx image with Docker:

```sh
docker build -t myerd .
docker run --rm -p 8080:80 myerd
```

Open http://localhost:8080.

nginx serves `index.html` for paths without a matching file, so direct visits to app routes work without changing `index.html`.

Vite loads Monaco Core separately from the UI and the DBML integration. The build emits Brotli copies of large JS and CSS assets. Enable precompressed file negotiation on the static host to serve the adjacent `.br` file to clients accepting Brotli. Return the original content type, `Content-Encoding: br`, and `Vary: Accept-Encoding`. Keep the original assets as fallbacks. Cache hashed assets independently of `index.html`.

The DBML worker uses `@dbml/parse`. Imports reuse its validated snapshot and DBML downloads preserve the source, including comments and invalid drafts. Compatibility tests use `@dbml/core` outside the browser build. TanStack Hotkeys devtools load only during development.

## Verification

```sh
bun run test
bun run build
bunx playwright install chromium
bun run test:e2e
bun run benchmark
```

The browser tests use the production build and start a local preview on port 4173.
Set `CHROMIUM_PATH` to an existing Chromium executable to use a custom browser installation.
The benchmark runs a single sample at 100, 500, and 1,000 tables. Its timings are smoke
checks. See the [benchmark protocol](docs/test-plan.md#benchmark-protocol) for release measurements.
