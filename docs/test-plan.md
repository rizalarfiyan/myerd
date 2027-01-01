# Test and benchmark plan

[Documentation](README.md) · [Acceptance criteria](acceptance-criteria.md) · [Release checklist](roadmap.md#release-readiness)

Use this plan to collect evidence for the proposed MVP. Use the [verification commands](../README.md#verification) for the current Vitest suite, Playwright workspace journeys, and performance smoke tests. The checks below define the full release plan. Passing the automated subset does not establish release readiness.

## Test levels

| Level                       | Responsibility                                                                                                                                                                         | Scenarios            |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| Vitest unit                 | Parser mapping, identifier stability, schema differences, ordered references, dimensions, anchors, graph options, viewport math, serialization, migrations                             | AC-03, 06–11, 14     |
| Vitest integration          | Monaco change events through store actions, parse recovery, reconciliation, fake timers, controllable worker replies, repository transactions, import validation and export boundaries | AC-01–07, 10–16      |
| Playwright                  | Project lifecycle, real editor and canvas input, actual worker and IndexedDB, reload, downloaded files, network inspection, focus, themes, tablet viewport                             | AC-01–05, 07–18      |
| Manual review and profiling | Visual clarity, crossing quality, touch hardware, keyboard use, contrast, performance traces                                                                                           | AC-08–11, 13, 17, 19 |

Prefer deterministic assertions on scene data and downloaded content. Add browser screenshots for geometry, clipping, and theme checks. Use stable fonts and viewport sizes for visual comparisons. Exercise the real worker in the browser even when simulated replies cover race ordering.

## Fixtures

Build small fixtures with explicit expected snapshots. Keep each invalid variation separate so one failure cannot hide another.

| Fixture           | Input and expected result                                                                                                                                                                                                                                                                                                         |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Orders            | An enum `order_state` with `open` and `closed`. Table `customers` has `id int` (PK) then `name varchar(80)`. Table `orders` has `id int` (PK), `customer_id int` (FK), then `state order_state`. The only reference is `orders.customer_id > customers.id`.                                                                       |
| Definitions       | A project definition, two namespaces each containing `users`, an alias, explicitly nullable, required and unspecified columns, a parameterized type, unique constraint, literal and expression defaults, incrementing PK, named index, and notes. Assert exact normalized values and source ranges when available.                |
| Relationships     | Variants covering each operator and equivalent inline and standalone definitions. Include employee-to-manager self-reference, separate billing and shipping references to addresses, and an order line with composite FK `(tenant_id, order_id)` targeting `(tenant_id, id)`. Include `tenant_id` in the line's composite PK too. |
| Text preservation | Comments, blank lines, mixed case, Unicode, CRLF, and an unsupported attribute variant. Compare source before and after storage and export.                                                                                                                                                                                       |
| Faults            | Missing brace, unresolved table, unresolved column, unequal key lengths, unreadable bytes, markup-like notes, and files immediately below, at, and above the configured byte limit.                                                                                                                                               |
| Restore           | An older versioned record, a newer unknown version, a missing last-opened project, partial positions, an invalid draft with recovery source, and a simulated aborted migration.                                                                                                                                                   |

## End-to-end release journey

1. Start in a fresh browser context. Create a project, enter Orders, and wait for a valid diagram and initial layout.
2. Move the customers table. Record its world coordinates. Add a new column and remove and restore the reference. Check counts and position after each successful parse.
3. Break the DBML. Verify the diagram stays visible and stale, wait for save, and reload. Correct the error and verify the notice clears.
4. Request full layout, pan and zoom, wait for save, and record the new arrangement and view. Download DBML and PNG. Compare text and inspect the decoded image.
5. Reload with the same browser storage. Verify project identity, source, arrangement, and viewport. Repeat the core editing flow with network requests blocked after startup.

## Performance targets

These are targets for measurement. No browser or library performance is assumed.

| Measure            | Target                           | Observation                                                                     |
| ------------------ | -------------------------------- | ------------------------------------------------------------------------------- |
| Parse debounce     | Configurable within 300–500 ms   | Last keystroke to parse start                                                   |
| Autosave debounce  | 500–1,000 ms                     | Last durable change to write start, excluding explicit Save                     |
| Initial load       | Under 3 s                        | Cold navigation to usable editor and interactive empty workspace                |
| Layout, 100 tables | Under 2 s                        | Measured graph preparation through accepted positions and rendered routes       |
| Canvas interaction | 60 FPS target                    | Frame intervals during pan, wheel zoom, and drag                                |
| Responsiveness     | Layout stays off the main thread | Trace worker activity and verify input gets processed while a layout is pending |

## Benchmark protocol

1. Pin a production build, lockfile, browser version, and machine. Record commit, CPU, RAM, OS, power mode, display refresh, resolution, device scale, and throttling. Proposed baseline is a local production preview in headed Chromium at 1440 × 900, scale 1, 60 Hz, and no artificial throttling. Agree on reference hardware before comparing releases.
2. Generate deterministic DBML for 100 tables (typical), 500 (large), and 1,000 (stress). Number tables from zero. Each has an integer PK, two integer reference columns, and seven scalar text columns. For index i greater than zero, reference the preceding table. For i at least ten, also reference table i − 10. Expect 189, 989, and 1,989 references respectively. Store generator version and input checksum with the results.
3. Measure cold load separately with cleared browser caches and storage. For diagram tests preload each fixture, allow fonts to settle, and run one unmeasured warm-up. Restore the same starting positions and viewport before each measured run. Use 10 measured runs per case and retain raw samples.
4. Time graph preparation, worker round trip, worker calculation, result application, and next painted frame separately. Report end-to-end time without adding nested intervals twice. Replay a scripted 10-second interaction covering pan, zoom, and drag both at fit and at 100% zoom. During a separate pending layout, type and pan to check responsiveness.
5. Report median and worst load and layout times, achieved FPS, p95 frame interval, main-thread long tasks, input delay, errors, and peak memory where available. Compare medians to time targets and note outliers. Treat 500 and 1,000 tables as scaling observations with no invented timing threshold.
6. Test debounce boundaries with controlled timers. Confirm one invocation after a burst, immediate explicit save, and no obsolete commit. Compare with a browser trace to distinguish timer configuration from processing cost.

## Release evidence

For each scenario record build, fixture, browser, test identifier, outcome (pass, fail, blocked, or unverified), and evidence link. Include the automated report, visual and accessibility notes, anonymized synthetic traces, and any defect ID. Use synthetic projects in reports. Record the gap, owner, and release decision for each missed target. Retain the last comparable run for regression review.

## Implementation smoke run

On 2026-12-30 the [performance suite](../e2e/performance.spec.ts) loaded the production build in headless Chromium 141 on Linux x86-64 at 1440 × 900. It ran once per size using a single Playwright worker and the bundled E-commerce project for startup. Chromium was launched with an explicit executable path after the default launcher stalled.

| Tables | Relationships | Startup  | Import to visible count | Visible count to layout completion |
| ------ | ------------- | -------- | ----------------------- | ---------------------------------- |
| 100    | 189           | 2,398 ms | 148 ms                  | 1,912 ms                           |
| 500    | 989           | 2,322 ms | 854 ms                  | 3,951 ms                           |
| 1,000  | 1,989         | 2,350 ms | 1,385 ms                | 6,976 ms                           |

Startup ends when the sample table count and Monaco are visible. The final interval includes waiting for the layout indicator to clear, checking the relationship count, and waiting two animation frames. Graph construction can begin before Playwright observes the table count. These approximate intervals do not establish the end-to-end timing target. The repeated measurements, interaction traces, and accessibility review in the release plan remain outstanding.

## Workspace refactor smoke run

On 2026-12-31 the same suite exercised the refactored production build with one headless Chromium worker at 1440 × 900. The parser worker now starts while the application mounts. Each row represents one browser session.

| Tables | Relationships | Startup  | Import to visible count | Visible count to layout completion |
| ------ | ------------- | -------- | ----------------------- | ---------------------------------- |
| 100    | 189           | 3,573 ms | 247 ms                  | 1,947 ms                           |
| 500    | 989           | 3,492 ms | 895 ms                  | 4,981 ms                           |
| 1,000  | 1,989         | 3,474 ms | 2,038 ms                | 6,997 ms                           |

All three fixtures rendered the expected counts. Startup exceeded the three-second target in every session and was slower than the previous smoke run. Profile cold loading of the main bundle, Monaco and the parser worker on the reference machine before release. The 100-table interval is close to two seconds. Use the repeated end-to-end measurements above to evaluate the layout target.

## Navigation and editor smoke run

On 2026-12-31, after switching to Monaco Core and the DBML compiler worker, one headless Chromium session per size ran against the production preview with a 1440 × 900 viewport. Each import reused its validated snapshot. The [navigation tests](../e2e/navigation.spec.ts) cover wheel input, zoom limits, minimap movement, shortcuts, table visibility, layout selection, multi-cursor edits and editor settings.

| Tables | Relationships | Startup  | Import to visible count | Visible count to layout completion |
| ------ | ------------- | -------- | ----------------------- | ---------------------------------- |
| 100    | 189           | 1,204 ms | 386 ms                  | 1,903 ms                           |
| 500    | 989           | 1,462 ms | 1,999 ms                | 4,980 ms                           |
| 1,000  | 1,989         | 1,371 ms | 3,515 ms                | 7,056 ms                           |

All three sessions started within three seconds. Large file imports took longer than the preceding smoke run. The 100-table layout interval excludes part of graph preparation. Use repeated trials and tracing before drawing release conclusions.

The parser worker was 488,134 bytes. Monaco Core was 3,436,846 bytes and its separate Vue integration was 4,709 bytes. The generated Brotli versions of the parser and editor core were 112,969 and 761,773 bytes respectively. These are file sizes. Actual transfer sizes depend on the static host and client cache.

### Konva drag smoke check, 2027-01-01

The [annotation scenarios](../e2e/annotations.spec.ts) exercise hover popovers, saved sticky positions, group visibility, highlighted search results and a color check on a light-theme PNG exported at 300% zoom.

Run `bun run build` and `bun run benchmark` for the normal configuration. For a comparison, run `VITE_DISABLE_KONVA_CACHE=true bun run build-only` and repeat the benchmark. Rebuild normally afterward. The [probe](../e2e/drag.ts) focuses the first table at 112% zoom, begins a drag, then dispatches 60 pointer moves on successive animation frames. It counts layer clears and cached image draws after the initial transfer and before the drop.

One production-preview sample per configuration in headless Google Chrome 159.0.8154.58 at 1440 × 900 gave these results. All six drags recorded 60 interaction-layer clears and zero clears on the other three layers. With the cache enabled the interaction layer drew a cached image 60 times per drag. With it disabled the count was zero.

| Tables | Layout interval with cache | Frame p95 on / off | JS heap on / off |
| ------ | -------------------------- | ------------------ | ---------------- |
| 100    | 1,944 ms                   | 33.4 / 33.4 ms     | 28.3 / 27.8 MB   |
| 500    | 5,000 ms                   | 33.4 / 33.4 ms     | 34.1 / 35.6 MB   |
| 1,000  | 8,034 ms                   | 33.4 / 33.4 ms     | 60.7 / 46.3 MB   |

Layout starts at the visible count and ends after layout completion and two animation frames. The frame metric measures animation-frame intervals during the scripted drag. It showed no measurable timing gain from caching in this run and did not establish the 60 FPS target. The browser's JS heap sample varies with garbage collection and excludes native canvas buffers. Use the repeated-trial protocol above for release decisions.

### Editor and multi-selection smoke check, 2027-01-01

The production build uses selective standalone Monaco imports. The JS core changed from 3,436,846 to 3,420,398 bytes and the Brotli copy from 761,773 to 758,586 bytes. The separately loaded editor integration changed from 4,709 to 6,341 bytes. The editor worker remains 339,754 bytes (87,559 Brotli). This is a modest core reduction. The requested Monaco contributions remain available and the build still reports large chunks.

The [benchmark](../e2e/performance.spec.ts) focuses a table, drags it for 60 frames, selects all visible elements and repeats. Each drag in the headless Chrome run produced 60 interaction-layer clears and zero static-layer clears. Both cases used a 1440 × 900 viewport and 112% zoom. The JS heap sample excludes GPU and native canvas allocations.

| Tables | Initial layout interval | Single / multiple p95 | Single / multiple JS heap |
| ------ | ----------------------- | --------------------- | ------------------------- |
| 100    | 1,995 ms                | 33.4 / 33.4 ms        | 35.3 / 38.3 MB            |
| 500    | 5,995 ms                | 33.4 / 33.4 ms        | 42.8 / 40.6 MB            |
| 1,000  | 8,031 ms                | 33.4 / 33.4 ms        | 65.7 / 57.4 MB            |

These are single samples. The 60 FPS target remains unverified. Browser tests also check that the overlay animates for a selected table, becomes static under reduced motion, and stops when relationship highlighting is disabled.

## Display and snapping regressions

- Run the schema synchronization tests with fake timers. Check spinner timing at 149 and 150 ms after parse starts and interrupt a pending request with a newer edit.
- Run the projection tests for composite rows, collapsed group links, member translation and snap tolerance at multiple zoom levels.
- Run annotations and navigation in Chrome. Compare the arrow center to its row, drag and reopen a folded group, verify selection overrides, and exercise preview cancellation and saving.
- For manual edge checks, pan a noted row near each viewport boundary. Confirm the arrow follows the visible part, the content remains scrollable and Escape dismisses it.

### Snapping enabled, 2027-01-01

One headless Chrome production-preview run at 1440 × 900 measured 1,941 ms, 6,021 ms and 8,009 ms for initial layout at 100, 500 and 1,000 tables respectively. In each single-table and multi-selection drag, the interaction layer cleared 60 times and static layers cleared zero times. The p95 frame interval remained 33.4 ms. This sample meets the 100-table layout target and does not establish 60 FPS.

Vite reported the gzipped main JS chunk growing from 254.76 kB to 257.85 kB. The Monaco integration went from 3.21 kB to 2.28 kB, and the core stayed at 869.37 kB. The 9.03 kB popover chunk loads on demand. The build still reports large chunks.
