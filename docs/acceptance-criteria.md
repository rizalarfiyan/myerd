# MVP acceptance criteria

[Documentation](README.md) · [Requirements by priority](prd.md) · [Fixtures and test plan](test-plan.md)

Each scenario defines a pass condition. Run the variants independently and attach the evidence described in the [test plan](test-plan.md#release-evidence). These are proposed checks. No execution results are implied. The PRD links each P0 requirement to its checks. P1 and P2 behavior stays outside the MVP gate.

## Local projects and recovery

### AC-01

**Create and rename independent projects** · PRJ-001, PRJ-002

With empty local storage, create project A, enter the [orders schema](test-plan.md#fixtures), and save. Create B and rename it. Reopen A and B. Both remain individually selectable, A retains its text, and B retains its new name and independent source. Renaming leaves the DBML untouched.

### AC-02

**Delete safely** · PRJ-003

With A and B saved, cancel deletion of A. Both still open. Then confirm deletion of active A while an autosave is pending. After all callbacks settle and the page reloads, A stays deleted, no stale pointer opens it, and B is intact. Deleting the final project returns to the empty picker.

### AC-03

**Resume work after saving** · PRJ-004, PRJ-005, DAT-001

Edit the source in a burst, reposition a table, pan, zoom, toggle the grid, change the theme and layout direction, then wait for “Saved locally”. Reload the same origin and profile. The same project reopens with identical source, metadata, table positions, view, grid, and settings. Existing positions do not trigger a full layout. Include a stored visual override in the repository round-trip test.

Repeat after introducing a syntax error and saving. Under the proposed recovery rule the invalid text, diagnostic, and previous valid diagram all return. Save with Ctrl/Cmd + S before the debounce expires and verify the latest draft commits.

### AC-04

**Recover from storage failures and races** · PRJ-004, DAT-001

Delay a write, edit again, and complete the first write. The newer changes stay dirty until their own transaction commits. Simulate an unavailable database, quota failure, and failed migration separately. The UI reports the failure, preserves any open draft for download, and never reports an unsuccessful save as committed. Existing records survive. Retry after restoring storage and reopen the latest successfully saved draft.

## Editor and parser

### AC-05

**Edit DBML with focused controls** · EDT-001, EDT-002, EDT-003, EDT-005, EDT-006, EDT-007, EDT-008, EDT-009, UX-001

Insert a table snippet in Monaco. Check line numbers, distinct keyword and comment highlighting, matching brackets, and indentation after a newline. Find and replace a column name. Undo and redo restore the exact before and after text with the specified shortcuts and header controls. Typing F, 0, +, -, or a space in the editor leaves the viewport unchanged.

### AC-06

**Normalize supported DBML** · DBM-001, DBM-002

Parse the [coverage fixtures](test-plan.md#fixtures). Compare the snapshot field by field with the expected namespaces, aliases, types, constraints, defaults, indexes, enum values, notes, and key order. Resolve inline and external references to the same target keys in equivalent fixtures. Identically named tables in different namespaces remain distinct. The source stays unchanged.

### AC-07

**Keep context through errors** · EDT-004, DBM-003

Start with a valid diagram. Separately remove a closing brace, reference a missing table, and reference a missing column. For each edit, display the current diagnostic in Monaco with a location when available. Keep prior nodes, edges, counts, and coordinates visible with the last-valid notice. Correct each error and verify the notice and obsolete markers clear. A late parse result cannot reverse the correction.

Repeat with no valid history and verify an empty state with guidance. A successful edit that removes every table clears the canvas. An unsupported attribute produces a warning or diagnostic and survives source export.

## Rendering and interaction

### AC-08

**Read a schema** · DGM-001, DGM-002, DGM-003, DGM-004, DGM-005

Open Orders. Count two tables, one relationship, and one enum in the status bar. Compare every row, type, and column order with the fixture. Both ID rows show PK and the customer reference shows FK. A column belonging to both keys shows both indicators, distinguishable without relying on color.

### AC-09

**Trace a relationship** · DGM-006, DGM-007, DBM-002

For each [operator](prd.md#relationship-semantics), compare both endpoint markers with the expected cardinality. Verify orthogonal segments terminate at the intended column rows, including after changing layout direction. Check a visible self-loop, two independently selectable parallel relationships, and a composite key with both ordered pairs connected. The composite counts and selects as one relationship.

### AC-10

**Arrange tables and edit around them** · DGM-008, DGM-009, DGM-010, LAY-002

Select a table at non-default zoom, drag it, and watch the attached lines follow. Release it and record world positions. Click a relationship to highlight it, then clear selection with empty space and Escape in separate trials. The DBML remains identical. No full layout runs during the drag.

Reorder definitions, add a column, add a table, and add then remove a reference. After each valid edit, unchanged table keys retain the recorded positions. The addition starts in free space. Deleted relationships leave no line or selection. Removing a table clears its node and obsolete anchors.

## Layout and navigation

### AC-11

**Generate a layout deliberately** · LAY-001

Open a nonempty schema with no positions. Verify initial placement uses measured node dimensions and column ports, flows right by default, and fits the diagram. With the same schema, change direction and spacing and invoke auto-layout. Verify the request contains the new settings and the resulting nodes and routes update together. Include long labels and disconnected tables. Check for overlap and inspect avoidable crossings.

### AC-12

**Reject stale work** · LAY-003, DGM-009

Hold layout A, issue B, then complete B before A. Save B's geometry and status. Deliver A as a success and as a failure in separate runs. Neither changes B's geometry, progress, errors, or saved data. Repeat with a drag during A, a source edit during A, and a switch away from and back to the same project during A. The latest user action wins even when source revision numbers coincide.

### AC-13

**Keep working through layout failure** · LAY-003

Delay ELK and verify that typing and panning still work. Inspect a performance trace for ELK execution on a dedicated worker. In separate runs force a worker crash, a rejected calculation, and a response with missing coordinates. The current or provisional scene remains usable, busy status ends, and retry can succeed. No synchronous ELK fallback runs.

### AC-14

**Navigate without moving tables** · CVS-001, CVS-002, CVS-003, CVS-004, CVS-005, CVS-006

Pan by middle drag, Space + drag, and pan mode. Zoom in and out with the toolbar and keys. Wheel and trackpad scrolling pan without changing zoom. Ctrl/Cmd + wheel keeps the world point under the cursor within one screen pixel. Fit by toolbar and F contains all tables and paths. Test 0, reset, and grid visibility against the [control definitions](workspace.md#keyboard-and-pointer-controls). None changes table world positions. Fit on an empty scene produces no error.

## Import and export

### AC-15

**Round-trip DBML and reject unsafe imports** · IO-001, DBM-003, SEC-001

Import a valid UTF-8 fixture with comments, whitespace, and non-ASCII text. Export and compare decoded text including line endings. Export again with an invalid edit and verify it includes that edit. Reject oversized, unreadable, and malformed imports with a reason. The active project, stored record, and diagram survive rejection. Force a download failure and verify the user can retry.

### AC-16

**Download a complete image** · IO-002

Zoom until one table is offscreen and select another. Export and decode the PNG. It contains every unhidden table, label, and visible relationship without clipping, selection overlays, or toolbar controls. Viewport and source remain unchanged. Check the stale-diagram acknowledgment, disabled empty export, and recovery after an image generation failure.

## Usability, privacy, and performance

### AC-17

**Use the workspace across inputs and themes** · UX-001

Resize both panes with pointer and keyboard. Switch themes. Verify controls have accessible names and visible focus, errors have textual cues, and focus returns after dialog dismissal. Check status changes during parse, layout, and persistence independently. In a tablet viewport, use touch to select, pan, and access fit, zoom, and project controls without obscuring the editor.

### AC-18

**Keep project data local and inert** · SEC-001

Load the production assets, block network access, and complete the [review flow](workspace.md#review-a-schema) including a fresh worker start, saving, and reopening within the loaded app. Capture network requests in a second online run. No project data leaves the browser and rendering requires no third-party resources. Display markup-like names and notes as data. Imported content cannot trigger scripts or external requests. The application never asks for database credentials.

### AC-19

**Measure responsiveness** · PERF-001

Run the [benchmark protocol](test-plan.md#benchmark-protocol) for all three dataset sizes. Include the reference environment, timing distributions, traces, debounce checks, and comparison to each target. Record misses with their release disposition. A missing run is unverified.

## Diagram enhancements

### AC-20

**Inspect annotated DBML** · DGM-013, DGM-014, DGM-015

Import the [annotated schema](../tests/fixtures/annotated.ts). Check the table header, reference, group frame and standalone card in both themes and in a PNG exported while zoomed in. Hover the annotated column and group label to read their notes. Drag the card, save and reload. Its new position survives, the table positions stay unchanged and the original source still matches. Edit the note text in DBML and confirm its position survives.

### AC-21

**Find and reveal a column** · CVS-008, CVS-010

Open the explorer with the toolbar or Ctrl/Cmd + Shift + F on the canvas. Switch between schema and table group. Hide a group, search for a column with mixed case and choose the highlighted result. Its table reappears with its row highlighted. Other hidden members remain hidden. Escape returns focus to the canvas. Click the minimap to center the viewport, then drag its viewport rectangle. The panel stays fixed at the bottom right.

### AC-22

**Isolate redraws while dragging** · DGM-009, PERF-001

Drag a table with multiple references, including a self-reference and a composite key. All its attached lines follow the moving table. Unrelated lines and other tables remain stationary. Between the initial layer transfer and drop, the [drag probe](../e2e/drag.ts) must count redraws only on the interaction layer. Confirm the minimap and group bounds update after drop.

### AC-23

**Inspect and fold tables** · DGM-011, DGM-012, DGM-015

Hover a constrained enum column, move into the popover and inspect its values and notes. Double-click the row to select its declaration in Monaco. Collapse the table and verify that references terminate at the header and that group bounds shrink with padding. Reveal a column through search to expand the table. Check that only direct relationships animate during selection, and that reduced motion and the highlight toggle both stop animation.

### AC-24

**Select and pin items** · DGM-016, CVS-009

Select tables and cards using both a rectangle and modifier clicks. Pin one and drag a mixed selection. The pinned item stays fixed and the other elements keep their relative separation. Cancel a drag and verify the original positions. Cancel a manual layout, then confirm each arrangement and reopen the project. Pinned items retain their positions, and each table retains its expansion state.

### AC-25

**Preserve visual detail and group layout** · DGM-013, DGM-018

Set Keys only, override one table to show all fields and reload. Verify composite endpoints, row notes and source navigation. Drag a group with one member hidden and reveal it. Every member must move by the same offset. Pin a member and confirm a header drag changes neither positions nor selection. Fold the group, check the external links and member count, arrange, save and expand. Verify relative positions and detail overrides.

### AC-26

**Align a selection** · DGM-017

Drag a selection within five screen pixels of another element at different zooms. Verify each axis independently, including center alignment. Hold Alt to bypass both grid and object snapping. Escape cancels movement and clears guides. Verify grid alignment with object snapping disabled, then reload to check preferences.
