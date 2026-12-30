# Workspace and user flows

[Documentation](README.md) · [Product requirements](prd.md) · [Acceptance criteria](acceptance-criteria.md)

## Review a schema

A backend engineer opens a local project, adds a foreign key, and drags the two related tables together. While typing the reference, the engineer can still inspect the previous diagram. Once the reference resolves, the new line connects the correct rows. The tables stay where the engineer put them. The engineer fits the diagram, exports a PNG for review, and later resumes at the saved view.

## Workspace regions

| Region          | Content and behavior                                                                                                                                |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Header          | Logo, editable project name, project picker and management, import and export, settings, theme switcher                                             |
| Left pane       | Undo, redo, Monaco with line numbers, DBML colors, bracket matching, indentation, snippets, find and replace, diagnostic markers, and cursor status |
| Splitter        | Resize panes by pointer or keyboard. Keep both usable and preserve the canvas center on resize.                                                     |
| Right pane      | Grid, table headers and column rows, type labels, distinct PK and FK indicators, relationship lines, endpoint markers, selection outline            |
| Diagram toolbar | Select, pan, auto-layout, fit, zoom in and out, reset, grid, and relationship labels. Keep cardinality readable when labels are hidden.             |
| Status bar      | Visible schema counts for tables, relationships, and enums, zoom percentage, parsing state, layout state, and save state                            |

Use consistent text alignment across tables. Give icon buttons accessible names, keyboard focus indicators, and disabled explanations. Announce errors and save failures in text. Combine shapes or labels with color for keys and selection. In either theme, keep controls reachable on a tablet using touch targets and overflow menus. Provide toolbar alternatives to mouse gestures.

## Open and manage a project

1. On launch, load the last project if available. Otherwise show local projects and actions to create or import. An empty project invites the user to insert a table snippet.
2. Give each project its own identity. Renaming the project changes the workspace title independently of any DBML project definition.
3. Before switching, finish pending saves. A failed save offers retry or source export and keeps the draft open until the user explicitly chooses to discard changes.
4. Identify the project by name before confirming deletion. Cancel leaves it untouched. After deleting the active project, return to the picker and clear its last-opened pointer.

Explain that clearing browser storage can remove projects. A DBML download preserves source only. A portable copy of a complete workspace is planned for P1.

## Edit and recover

Keep source validity, layout progress, and save status independent. A saved draft can still contain errors.

| Situation                   | What the user sees                                                                                                   | Available action                                  |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| Source changes              | Updated text immediately, then a pending or parsing indicator. Previous counts stay paired with the visible diagram. | Keep typing or save.                              |
| Current source parses       | Current counts and diagram, cleared obsolete errors, warnings for unmodeled attributes                               | Inspect relationships or adjust the layout.       |
| Invalid first edit          | Monaco error and an empty diagram with a correction hint                                                             | Jump to the error when a location exists.         |
| Invalid edit after success  | “Showing last valid diagram” and current diagnostics. No blank canvas.                                               | Fix the source, undo, or export the current DBML. |
| Valid empty schema          | Zero counts and an empty workspace                                                                                   | Insert a table or import DBML.                    |
| Layout running              | Visible progress with the current arrangement still usable                                                           | Navigate or edit.                                 |
| Layout fails                | Existing positions or a provisional arrangement, error message, and retry control                                    | Retry or arrange manually.                        |
| Saving or saved             | “Saving…” during the write and “Saved locally” only after the latest commit                                          | Continue working.                                 |
| Storage unavailable or full | “Unsaved changes” with a cause and recovery action                                                                   | Retry or download DBML.                           |

## Move a table

Select a table and drag its header. The table follows the pointer at the current zoom. Attached lines move with it. Releasing commits one position change. Selecting a line highlights that relationship. Clicking empty space or pressing Escape clears selection. Pan mode moves the view without changing any table coordinates. Auto-layout moves visible tables only. The main button follows the layout direction in Settings. Its arrow offers four arrangements.

| Arrangement   | Behavior                                                                                                              |
| ------------- | --------------------------------------------------------------------------------------------------------------------- |
| Left to right | ELK arranges foreign-key chains in layers with orthogonal routes.                                                     |
| Pipeline      | Referenced tables precede dependents. Each DBML TableGroup forms a vertical stage. Cycles are broken in source order. |
| Snowflake     | The table with the most connections occupies the center and the others form concentric rings.                         |
| Compact       | Rows of measured tables fill a rectangle without following relationships.                                             |

Search matches table names and schemas without regard to case. Click an eye to hide or restore a table and its relationships. Enter reveals and focuses the first match. Hidden IDs and positions stay with the project. Counts, fitting, layout, and PNG reflect visible tables. The source always contains all tables.

Click the minimap to center the canvas, or drag its viewport rectangle to pan without jumping. Drag its top grip to move the panel. The relative panel position persists locally across resizes. Double-click the grip to return to the bottom right.

## Keyboard and pointer controls

Route input to the focused pane. Let an open dialog or editor widget consume Escape first. Canvas shortcuts must leave text entry intact.

| Focus     | Input                                                 | Effect                             |
| --------- | ----------------------------------------------------- | ---------------------------------- |
| Workspace | Ctrl/Cmd + S                                          | Save the current draft immediately |
| Editor    | Ctrl/Cmd + Z, Ctrl/Cmd + Shift + Z                    | Undo, redo source edits            |
| Editor    | Ctrl/Cmd + F                                          | Find text, with replace available  |
| Canvas    | Middle-button drag, Space + drag, or drag in pan mode | Pan the viewport                   |
| Editor    | Ctrl/Cmd + D, Ctrl/Cmd + Shift + L                    | Select next or all occurrences     |
| Editor    | Ctrl/Cmd + L, Ctrl/Cmd + /                            | Select line or toggle comment      |
| Editor    | Alt + click                                           | Add cursor                         |
| Canvas    | Wheel, trackpad or arrow keys                         | Pan horizontally and vertically    |
| Canvas    | Shift + wheel                                         | Pan horizontally                   |
| Canvas    | Ctrl/Cmd + wheel                                      | Zoom at the pointer                |
| Canvas    | G, M, ?                                               | Toggle grid, minimap or open help  |
| Canvas    | F                                                     | Fit all tables and routes          |
| Canvas    | 0                                                     | Reset zoom to 100%                 |
| Canvas    | + or -                                                | Zoom in or out                     |
| Canvas    | Escape                                                | Clear selection                    |
| Canvas    | Ctrl/Cmd + Shift + F                                  | Search diagram tables              |

Zoom normally ranges from 10% to 300%. The lower bound decreases when a larger diagram requires a smaller fit scale. Panning keeps part of the diagram bounds within reach. The reset control restores the default origin and 100% scale. The 0 shortcut keeps the current center. Fit on an empty diagram leaves the view unchanged.

## Import and export

Proposed defaults protect existing work. Import a validated DBML file into a new local project. On failure, leave the active project unchanged and show the reason. Export the current source even when it is invalid. Export PNG from the full diagram bounds with padding, including offscreen elements and excluding interaction controls. If the visible diagram is stale, require acknowledgment that the image represents the last valid schema. Disable image export when no diagram exists. See [open decisions](roadmap.md#open-decisions).
