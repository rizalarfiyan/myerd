# Frontend architecture

[Documentation](README.md) · [Data contracts](data-contracts.md) · [Test plan](test-plan.md)

## System boundary

The application runs in one browser origin. The browser loads the bundled application and its workers. A user can then edit, lay out, save, restore, and export without an application server. A fresh offline installation is outside this requirement.

Vue 3 and Pinia run a single workspace. Vite builds the application with strict TypeScript and Bun manages the [dependencies](../package.json). PrimeVue uses an Aura preset, Tailwind CSS handles layout, and Tabler supplies UI icons. The document root owns the dark theme selector so popups and dialogs inherit the same colors as the workspace.

## Runtime data flow

```mermaid
flowchart LR
  subgraph Browser
    Editor["Monaco and Vue controls"] -->|edits| State["Pinia and application actions"]
    State -->|source revision| Parser["@dbml/parse worker"]
    Parser -->|diagnostics or schema| State
    State -->|valid snapshot| Plan["Reconcile and measure"]
    Plan -->|layout inputs and request ID| Worker["Dedicated arrangement worker"]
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

## Source map

| Location             | Owns                                                                                                                 |
| -------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `src/app/`           | Root view, PrimeVue plugin and theme setup                                                                           |
| `src/assets/styles/` | Fonts, shared tokens, Tailwind layers and integration styles                                                         |
| `src/components/`    | Workspace layout and reusable UI controls                                                                            |
| `src/features/`      | Projects, editor, diagram, import-export and settings. Each feature keeps its views, composables and state together. |
| `src/composables/`   | Workspace session, global keyboard shortcuts and notifications                                                       |
| `src/domain/`        | Pure project, schema and diagram types, identity, reconciliation and geometry                                        |
| `src/services/`      | Parser adapter and client, graph conversion, IndexedDB transactions                                                  |
| `src/workers/`       | Dedicated DBML and ELK worker entry points                                                                           |

The root provides one [workspace session](../src/composables/useWorkspaceSession.ts). Descendants inject its commands and read focused stores directly. The session coordinates project changes, parser revisions, layout cancellation, save scheduling and cleanup. The [parser client](../src/services/parser/client.ts) starts a worker while the workspace mounts and IndexedDB opens. Imports and editor validation share this client. A failed worker settles pending requests with diagnostics and the next parse starts a replacement. Monaco loads asynchronously and owns its editor instance. Diagram painting is shared between Konva and PNG export. The export uses the complete scene without selection or viewport clipping.

[Project records](../src/features/projects/composables/useProjectRecord.ts) assemble the version-one IndexedDB format from durable values. Replace shallow snapshots, positions, routes and layout options atomically. The drag composable keeps the preview outside the stores until release. A pending write only clears the dirty status when the session and change version still match. Preserve the previous valid source when saving an invalid draft.

## State ownership

| Store     | Authoritative state                                                       | Derived or transient data                        |
| --------- | ------------------------------------------------------------------------- | ------------------------------------------------ |
| Project   | Active ID, metadata, local project list and session number                | Save status and busy state                       |
| Editor    | Current DBML, source revision and last valid DBML                         | Parse status, diagnostics and cursor position    |
| Schema    | Last valid normalized snapshot with source ranges                         | Table, relationship and enum counts              |
| Diagram   | Table and card positions, hidden IDs, table colors and layout options     | Measured boxes, routes, bounds and layout status |
| Viewport  | Pan, scale, grid, minimap and relationship label visibility               | Viewport dimensions and pending fit              |
| Selection | Selected IDs, relationship and interaction mode                 | Focused column                                   |
| Settings  | Theme, editor options, scroll speed, parse debounce and import size limit | Effective theme in Monaco and the canvas         |

The autosave composable tracks changes for queued writes. The layout composable tracks the current request and checks the project, session and revision before applying a result.

DBML defines schema meaning. The schema store is its last successful interpretation. The repository owns the saved copy. A Konva stage draws a view, and an ELK graph exists for a layout request only. Keep schema snapshots shallowly reactive, compute derived views, and keep Monaco models, Konva nodes, timers, and worker handles outside deep reactivity. Dispose of listeners, timers, models, and worker clients when their owning session ends.

## Rendering strategy

- Measure the header and column labels with the same font metrics, padding, icon widths, and row heights used to draw them. Invalidate measurements when content or typography changes.
- Vue owns the stage and CSS grid. The [Konva scene](../src/features/diagram/rendering/scene.ts) owns four non-listening layers for group frames, relationships, elements and interaction. Canvas pointer handlers hit-test committed geometry in world coordinates.
- Keep visible tables and cards keyed by stable identity. Reuse matching appearances across source edits. Limit the shape cache to four million raster pixels, skip low zoom and oversized shapes, and release entries on culling or teardown.
- During a drag, temporarily group the movable selection on the interaction layer. Translate routes between moving members together and recalculate crossing links. Omit all affected links from the static layer. An [adjacency index](../src/domain/diagram/connections.ts) limits routing to the moving table’s references. Batch movement once per animation frame. The minimap uses committed positions. A dragged group frame moves on the interaction layer. Drop commits one update. Cancellation restores the original geometry.
- The virtualized explorer derives sections and rows from the full schema, including hidden tables. Selection and column highlighting live on the interaction layer and stay out of PNG output.
- Convert pointer coordinates through the inverse viewport transform. For screen coordinates relative to the stage, `world = (screen - pan) / scale`. For cursor zoom, compute the old world point first, then set `pan = screen - world * newScale`.
- Cull offscreen content and simplify detail at low zoom when profiling shows a need. Generate exports from the complete scene so display optimizations cannot truncate the PNG.

### Editor and interaction boundaries

The editor loads its [standalone imports](../src/features/editor/config/runtime.js) asynchronously. Check these internal ESM entry points and their public type declarations when upgrading Monaco. Contributions register before editor creation. Monarch processes task tags in comment and note states. The editor registers presets on first use and applies them without replacing the model. Navigation requests carry project session and source revision so a delayed mount cannot apply a stale selection.

Canvas commands share handlers across hotkeys and toolbar controls. A Konva animation repaints only the interaction layer for directly related paths. It stops during movement, when the document is hidden, when disabled and for reduced motion. The worker lays out movable nodes and translates their arrangement horizontally to avoid pinned rectangles, retaining pinned coordinates. The client derives routes from current anchors when pins are present.

## Design decisions and trade-offs

| Choice                                                          | Reason                                                           | Cost and mitigation                                                         |
| --------------------------------------------------------------- | ---------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Keep source and presentation separate                           | Comments and unfamiliar DBML attributes must survive edits.      | Reconcile stable keys on every successful parse. Document rename behavior.  |
| Debounce parsing and run parsing and layout in separate workers | The editor must remain usable during expensive layout work.      | Profile worker startup, graph transfer and rendering separately.            |
| Place additions locally                                         | Users rely on manual positions for review.                       | Edges may cross after edits. Offer explicit full layout.                    |
| Use IndexedDB for projects                                      | Work stays local and available across sessions without accounts. | Storage can fail or be cleared. Surface failures and offer source download. |

## Privacy and failure boundaries

Bundle fonts, worker scripts, editor assets, and rendering resources locally. Do not request database credentials. Keep schema text, filenames, diagnostic excerpts, and project identifiers out of telemetry and remote logs. Any future transfer of schema data requires explicit consent. Validate files before changing project state, enforce a configurable byte limit before parsing, and display names and notes as inert text. Never execute expressions or pass user content to raw HTML rendering.

Review dependencies and the lockfile for security issues during updates and before release. Test the [failure scenarios](acceptance-criteria.md) with blocked storage, worker errors, and disabled network access. Future synchronization can extend the repository boundary. Concurrent editing and conflict resolution require a separate design.

## Diagram projection and alignment

The [projection helpers](../src/domain/diagram/projection.ts) filter displayed columns and translate relationship row indices while retaining source identities. A folded group supplies a single layout box and external ports. Layout results translate all its members by a common offset. Drawing, navigation, hover, PNG and the minimap share the projected geometry.

The [snap index](../src/domain/diagram/snapping.ts) sorts stationary edges and centers at drag start. Each axis uses binary search against the moving selection bounds. Multiply world distances by zoom before comparing with the CSS pixel tolerance. Exclude frames containing moving tables. Only the interaction layer paints transient guides.

Layout and hover use different coordinate systems. The popover converts the visible world rectangle into a virtual DOM reference and uses Floating UI to flip, shift and position its arrow. The component loads on first use. Monaco and the appearance previews share local palette data.
