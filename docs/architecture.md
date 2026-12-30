# Frontend architecture

[Documentation](README.md) · [Data contracts](data-contracts.md) · [Test plan](test-plan.md)

## System boundary

The proposed application runs in one browser origin. The browser loads the bundled application and its workers. A user can then edit, lay out, save, restore, and export without an application server. A fresh offline installation is outside this requirement.

Use the existing Vue 3, Vue Router, Pinia, TypeScript, Vite, and Bun setup. Use strict TypeScript, the Composition API, and Vue single-file components with `<script setup>`. The first implementation groups the application state in a single Pinia workspace store. The store responsibilities below describe the logical boundaries. Check the [manifest](../package.json) for the installed stack.

## Runtime data flow

```mermaid
flowchart LR
  subgraph Browser
    Editor["Monaco and Vue controls"] -->|edits| State["Pinia and application actions"]
    State -->|source revision| Parser["@dbml/core adapter"]
    Parser -->|diagnostics or schema| State
    State -->|valid snapshot| Plan["Reconcile and measure"]
    Plan -->|graph and request ID| Worker["Dedicated ELK worker"]
    Worker -->|positions and routes| Guard["Check freshness"]
    Guard -->|current result| State
    Plan -->|incremental positions| State
    State -->|view model| Canvas["vue-konva and Konva"]
    Canvas -->|gestures| State
    State <-->|load and save| Repo["IndexedDB repository"]
    State -->|source or scene| Export["DBML and PNG downloads"]
  end
```

The source save path runs independently of parsing. The diagram can update incrementally without calling the worker. See [revision handling](data-contracts.md#source-revisions) for the conditions on each update.

## Boundaries and proposed source map

| Layer             | Suggested location | Owns                                                                                                    | Boundary                                                                    |
| ----------------- | ------------------ | ------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Presentation      | `src/features/`    | Vue workspace, Tailwind CSS, dialogs, Monaco with Monarch, vue-konva, input, file pickers               | Sends user intent to actions. Keeps UI instances local.                     |
| Application state | `src/stores/`      | Pinia stores, orchestration, scheduling, status, active project lifetime                                | Coordinates services and accepts or rejects asynchronous results.           |
| Domain            | `src/domain/`      | Schema and diagram types, identity, reconciliation, coordinate math                                     | Pure TypeScript. No Vue, DOM, storage, parser, renderer, or ELK imports.    |
| Services          | `src/services/`    | DBML adapter, normalization, measurements, graph translation, worker client, file validation and export | Accepts plain inputs. Maps library outputs and errors to application types. |
| Worker            | `src/workers/`     | Dedicated worker entry point running elkjs                                                              | Receives serializable requests. Cannot mutate stores or the canvas.         |
| Persistence       | `src/persistence/` | IndexedDB repository, versioned records, migrations, preference storage                                 | Returns plain records and explicit failures. Owns transactions.             |

Wire adapters at startup. Keep dependency direction toward the domain. Pass snapshots into services so tests can substitute the parser, worker, or repository without mounting a workspace. Keep the existing router concerned with navigation. Project content stays out of URLs.

## State ownership

| Store     | Authoritative state                                                                                         | Derived or transient data                                  |
| --------- | ----------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Project   | Active ID, project metadata, local project list, change and committed versions                              | Dirty flag, save and load status                           |
| Editor    | Current DBML, source revision, diagnostics, parse status, last successful revision                          | Monaco markers and cursor display                          |
| Schema    | Last valid immutable normalized snapshot with source ranges                                                 | Table and column lookups, counts, adjacency                |
| Diagram   | World positions, visual overrides, per-project layout settings, arrangement revision, active layout request | Measured sizes, ports, routes, drag preview, layout status |
| Viewport  | Pan, scale, grid visibility, later minimap visibility                                                       | Viewport dimensions and visible bounds                     |
| Selection | Selected table or relationship IDs, hover, interaction mode                                                 | Highlighted scene elements                                 |
| Settings  | Theme, editor and shortcut preferences, appearance and layout defaults                                      | Effective settings after applying project overrides        |

DBML defines schema meaning. The schema store is its last successful interpretation. The repository owns the saved copy. A Konva stage draws a view, and an ELK graph exists for a layout request only. Keep schema snapshots shallowly reactive, compute derived views, and keep Monaco models, Konva nodes, timers, and worker handles outside deep reactivity. Dispose of listeners, timers, models, and worker clients when their owning session ends.

## Rendering strategy

- Measure the header and column labels with the same font metrics, padding, icon widths, and row heights used to draw them. Invalidate measurements when content or typography changes.
- Separate grid, relationships, tables, and interaction overlays into layers. Disable listening on decorative shapes. Keep selectable line hit areas interactive.
- Key table components by stable identity. Batch redraws per frame. During a drag, update only the preview and incident edges. Commit once at drag end.
- Convert pointer coordinates through the inverse viewport transform. For screen coordinates relative to the stage, `world = (screen - pan) / scale`. For cursor zoom, compute the old world point first, then set `pan = screen - world * newScale`.
- Cull offscreen content and simplify detail at low zoom when profiling shows a need. Generate exports from the complete scene so display optimizations cannot truncate the PNG.

## Design decisions and trade-offs

| Choice                                           | Reason                                                           | Cost and mitigation                                                                                  |
| ------------------------------------------------ | ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Keep source and presentation separate            | Comments and unfamiliar DBML attributes must survive edits.      | Reconcile stable keys on every successful parse. Document rename behavior.                           |
| Parse after debounce, isolate layout in a worker | The editor must remain usable during expensive layout work.      | Graph transfer and parsing can still cost time. Profile both and move parsing to a worker if needed. |
| Place additions locally                          | Users rely on manual positions for review.                       | Edges may cross after edits. Offer explicit full layout.                                             |
| Use IndexedDB for projects                       | Work stays local and available across sessions without accounts. | Storage can fail or be cleared. Surface failures and offer source download.                          |

## Privacy and failure boundaries

Bundle fonts, worker scripts, editor assets, and rendering resources locally. Do not request database credentials. Keep schema text, filenames, diagnostic excerpts, and project identifiers out of telemetry and remote logs. Any future transfer of schema data requires explicit consent. Validate files before changing project state, enforce a configurable byte limit before parsing, and display names and notes as inert text. Never execute expressions or pass user content to raw HTML rendering.

Review dependencies and the lockfile for security issues during updates and before release. Test the [failure scenarios](acceptance-criteria.md) with blocked storage, worker errors, and disabled network access. Future synchronization can extend the repository boundary. Concurrent editing and conflict resolution require a separate design.
