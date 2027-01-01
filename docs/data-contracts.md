# Data contracts and lifecycle

[Documentation](README.md) · [Architecture](architecture.md) · [Acceptance criteria](acceptance-criteria.md)

This is a proposed implementation contract for v1. It describes application data independently of parser and renderer APIs. The [roadmap](roadmap.md#open-decisions) lists product choices that affect these contracts.

## Schema snapshot

Normalize a successful parse into one immutable snapshot. Keep source ranges where available. A range uses one-based line and column coordinates with an exclusive end, converted once at the parser boundary.

| Record       | Required meaning                                                                                                                                                  |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Schema       | Project definition, namespaces, tables, enums, references, indexes, notes, and source revision                                                                    |
| Table        | Stable key, schema name, declared name, optional alias, ordered columns, ordered key definitions, indexes, and note                                               |
| Column       | Stable key, name, type including arguments, explicit or unspecified nullability, default expression as data, uniqueness, auto-increment, note, and key membership |
| Key or index | Owning table, optional name, ordered column keys or expressions, primary and unique flags, and supported options                                                  |
| Reference    | Identity, optional name, operator, ordered left and right column keys, foreign-key side when defined, and relationship settings                                   |
| Enum         | Qualified name, ordered values, and notes                                                                                                                         |
| Diagnostic   | Severity, message, optional range, and source revision                                                                                                            |

Resolve aliases to declared tables before building references. Resolve both endpoints against the correct namespace. Reject dangling endpoints and mismatched composite arity with actionable diagnostics. Derive foreign-key indicators from resolved key membership. Preserve the declared operand order for [cardinality](prd.md#relationship-semantics). Keep original source even if an attribute cannot be normalized. Warn about unsupported semantics. If they prevent a reliable interpretation, retain the previous snapshot.

## Identity and reconciliation

Use collision-safe structured keys, such as serialized tuples of identifier components. A table key includes its resolved namespace and declared name. A column key adds its declared column name. Preserve identifier boundaries for quoted names containing dots. Respect parser identifier semantics. Never use array position, source offset, alias, or a parser-generated object identity as a table key.

For relationships, include the operator, ordered endpoint keys, and declared name when available. Disambiguate otherwise identical references with a deterministic occurrence number. Treat a composite reference as one logical relationship with paired columns by ordinal.

On each valid snapshot, compare identities with the previous diagram or the restored record.

| Change                                              | Rule                                                                                                                                              |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Same key, different columns, alias, or source order | Keep top-left world coordinates and visual overrides. Remeasure affected nodes and reconnect anchors.                                             |
| Added table                                         | Place at a free position near a connected neighbor, or beyond the occupied bounds if isolated. Use deterministic ordering and configured spacing. |
| Removed table or reference                          | Remove obsolete geometry, selection, and overrides. A failed parse never triggers removal.                                                        |
| Qualified name changes                              | Proposed v1 rule treats this as removal and addition. Avoid guessing which renamed table owns an old position.                                    |
| Empty valid schema                                  | Clear the scene and counts. Do not dispatch a layout request.                                                                                     |

When new dimensions create an overlap between existing tables, keep their positions. Let the user resolve it manually or run full layout.

## Source revisions

1. Allocate a new session token on every project open, even when reopening the same ID. Reset transient state and invalidate prior jobs.
2. On each edit, replace the source, increment the source revision, mark the project dirty, and invalidate any pending layout. Schedule parsing and saving with [independent debounces](test-plan.md#performance-targets).
3. Parse the captured text with `@dbml/parse` and normalize it. Accept diagnostics and results only for the active session and current source revision.
4. On error, update Monaco markers and validity status. Preserve the last valid schema, positions, and counts. With no prior success, show an empty state. Avoid a fabricated source location for errors without ranges.
5. On success, replace the schema and its revision together, clear obsolete diagnostics, and reconcile. Mark changed persisted fields dirty even if the text was saved earlier. Select a layout mode below.

For example, revision 8 may be the newest saved text while revision 7 still supplies the visible diagram. A successful parse of revision 9 supersedes both the old markers and the visible snapshot. A late failure from revision 8 cannot restore those markers.

## Layout protocol

| Mode        | Trigger                                                            | Behavior                                                                                                                            |
| ----------- | ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| Initial     | A nonempty valid schema has no matching saved or current positions | Show provisional non-overlapping positions, request full layout, and fit the first successful result if the user has not navigated. |
| Incremental | At least one existing position matches                             | Keep survivors fixed, place additions, and reroute affected lines locally. Restoring complete positions needs no layout job.        |
| Full        | User explicitly requests auto-layout on a current valid diagram    | Allow every visible node to move. Replace positions and routes as one result.                                                       |

Measure every table before building a graph. Create one node per table with width and height in world units. Create fixed ports at the centers of referenced column rows on the appropriate table edges. Use separate port IDs per side where needed. Start with layered layout, rightward direction, orthogonal routing, and fixed port positions. Expose direction, node spacing, layer spacing, and padding. Aim to minimize crossings without promising an optimal arrangement.

Represent each logical relationship as an edge with its endpoint mapping. For composite references, the adapter may expand ordered pairs into separate routed segments with a shared logical ID. Selecting any segment selects the entire reference. Keep parallel routes distinguishable and route self-loops outside the node. During a drag or after restore, produce local orthogonal paths from current anchors. Discard cached paths whose endpoints or dimensions changed.

### Worker messages

| Message | Plain serializable fields                                                                                                                                      |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Request | Project ID, session token, request ID, schema revision, arrangement revision, effective configuration, arrangement mode, measured boxes, references and groups |
| Success | Same identifiers and revisions, duration in milliseconds, world positions keyed by table, and edge sections with start, bends, and end keyed by route          |
| Failure | Same identifiers and revisions, elapsed duration if known, error code, and safe message                                                                        |

The dedicated layout worker receives measured boxes, visible references, group membership, configuration and arrangement mode. It builds the ELK graph and loads elkjs only for layered layout. Other arrangements use the [placement helpers](../src/domain/diagram/arrange.ts) and local orthogonal paths. Keep the current request token on the application side. A new request supersedes the previous one. A source edit, drag start, layout option change, measurement change, or project switch invalidates pending work. Track arrangement changes independently of text revisions. Panning and zooming affect the viewport only.

Apply a reply only when the session and project match, the request remains current, the schema revision still matches valid current text, and the arrangement revision is unchanged. Check that all required positions exist, coordinates are finite, and returned routes refer to known IDs before applying anything. Drop obsolete successes **and** failures without changing current progress or save state.

On a current error, malformed result, or worker crash, retain the previous or provisional diagram, end the busy state, and offer retry with a fresh worker if needed. Never fall back to synchronous ELK on the UI thread.

## Local records and writes

Version-one records can include `pinned` (table or card IDs), `collapsed` (table IDs), `showGroups` and `showNotes`. Missing lists are empty and visibility defaults to true. Remove deleted IDs only after successful parsing. A column may carry a qualified `enumId` and its parser range for inspection and navigation. Layout requests include pinned rectangles and collapsed dimensions.

Version-one records accept an optional `hidden` array of stable table IDs. An absent array means every table is visible. Source changes prune removed IDs. The optional `notePositions` map stores world coordinates by standalone note identity. Old records default to an empty map. Source changes preserve positions for matching names and drop removed cards. Each project stores its own viewport, table visibility and positions. Editor preferences belong to the browser profile.

Normalize three- or six-digit hex colors to six digits for table headers, references, groups and sticky notes. The source remains unchanged. Group records carry the declared name, ordered member table keys and optional note. Group bounds, wrapped card lines, canvas caches and active search results are transient.

| Location                                | Data                                                                                                                                                                                                       |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| IndexedDB projects, keyed by project ID | Record version, ID, title, created and updated timestamps, original draft text, optional last valid source, table positions and visual overrides by key, viewport, grid visibility, project layout options |
| IndexedDB workspace                     | Last opened project ID, nullable                                                                                                                                                                           |
| Preferences                             | Theme, editor preferences, appearance, shortcuts, layout defaults. Small values may use localStorage with fallback defaults.                                                                               |
| Memory only                             | Parsed snapshots, diagnostics, session tokens, selection, dimensions, routes, worker graphs, editor history, and runtime handles                                                                           |

For an invalid or pending draft, the proposed record includes the previous valid source if it differs from the draft. On reopen, rebuild that snapshot first, reconcile saved positions, then validate the draft without replacing its text. Remove the redundant recovery copy after a successful current parse. If it cannot be parsed after an upgrade, keep the draft available for correction or export.

Track a project change version for all durable changes, including viewport and drag commits. Serialize writes per project. Capture an immutable record and its version at write start. After transaction completion, mark only that version committed. If a newer version exists, leave the dirty indicator on and schedule the next write. Explicit Save flushes the debounce. A failed transaction retains the draft in memory and the prior committed record on disk.

Flush changes before switching projects. On confirmed deletion, cancel queued writes and drain in-flight writes before deleting the project and clearing its active pointer in one transaction. Ignore callbacks from closed sessions. When a last-opened pointer is missing or invalid, show the picker.

Version the database and stored record format. Apply ordered migrations transactionally and validate the result before commit. On failure, abort the upgrade, keep the previous data, and surface recovery guidance. Avoid destructive resets and refuse to overwrite an unknown newer format.

## Diagram display preferences

Optional version-one fields include `detailLevel` (`all`, `keys`, `name`), `tableDetailOverrides` keyed by stable table ID and `collapsedGroupIds` containing group IDs. Defaults are all fields, no overrides and expanded groups. A temporary table collapse takes precedence over its override. Group cards derive their position from member bounds. Only member coordinates are persisted. A valid parse prunes obsolete IDs.

Application preferences include `snap` and `guides` (both enabled), `snapGrid` (disabled) and `tolerance` (1–20 CSS pixels, default 5). Snap targets, guides and hover rectangles exist only during interaction.
