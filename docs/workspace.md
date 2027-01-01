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

Select a table and drag its header. The table follows the pointer at the current zoom. Attached lines move with it. Releasing commits one position change. Selecting a line highlights that relationship. Clicking empty space or pressing Escape clears selection. Pan mode moves the view without changing any table coordinates. Use Shift or Ctrl/Cmd + click to toggle individual tables or sticky notes. Drag a rectangle over empty canvas space to select intersecting elements. Drag any unlocked member to move the selection together. Pinning persists across sessions. Manual auto-layout asks for confirmation and moves only visible, unpinned tables. Saving preferences leaves positions intact. The main button follows the layout direction in Settings. Its arrow offers four arrangements.

| Arrangement   | Behavior                                                                                                              |
| ------------- | --------------------------------------------------------------------------------------------------------------------- |
| Left to right | ELK arranges foreign-key chains in layers with orthogonal routes.                                                     |
| Pipeline      | Referenced tables precede dependents. Each DBML TableGroup forms a vertical stage. Cycles are broken in source order. |
| Snowflake     | The table with the most connections occupies the center and the others form concentric rings.                         |
| Compact       | Rows of measured tables fill a rectangle without following relationships.                                             |

Open **Search tables** or press **Ctrl/Cmd + Shift + F** on the canvas. The right sidebar groups results by schema or DBML table group. Tables outside a group appear under **Ungrouped**. Choose **All**, **Tables** or **Columns** to filter case-insensitive matches. Use the arrow keys and Enter to reveal a result and highlight its table or column. Press Escape to close the sidebar and focus the canvas.

Click an eye to hide or restore an entire group or individual table and its connections. Hidden IDs and positions stay with the project. Counts, fitting, layout, and PNG reflect visible tables. The source always contains all tables.

The minimap stays in the bottom right. Click a location to center it or drag the viewport rectangle to pan. It reflects committed positions after each drop.

### DBML annotations

Use `[headercolor: #d35400]` on a table and `[color: #aabbcc]` on a reference. A `TableGroup` frames its visible members in its assigned color. Hover its label or a column with a note icon to read the note. The frame updates after a drop. Hide all members to remove the frame from view.

A top-level `Note` creates a draggable card. Edit text in DBML and keep the name to retain its saved position. New cards appear to the right of the diagram. Press **F** to fit the full diagram including notes. PNG includes visible groups, colors and cards. DBML export preserves the source, while manual positions stay in the local project.

### Inspect and edit

Hover a row to inspect its type, keys, explicit nullability, note and enum values. Move into the popover to read or scroll longer text. The exclamation mark indicates an explicit `NOT NULL` and E indicates an enum. Double-click selects the column declaration in Monaco. If the current draft is invalid or still parsing, wait for a valid result before navigating.

The header chevron collapses a table to its name and column count. Its connections attach to the header until expanded. Group frames follow visible table bounds and the configured padding. Choosing a column in the explorer expands its table. **More diagram tools** inserts a note or a group with the selected table names as an undoable editor change.

### Settings

Choose **Appearance** to follow the app theme or keep a fixed dark or light Monaco theme. Choose a separate preset for each mode. **Highlighting** controls TODO, FIXME, BUG, HACK, NOTE, IMPORTANT and OPTIMIZE tags in comments and note text. It also controls direct relationship emphasis and motion. Reduced motion keeps the emphasis static. **Diagram** controls metadata indicators, group padding and project annotation visibility. **Layout** stores options for the next arrangement.

## Keyboard and pointer controls

Route input to the focused pane. Let an open dialog or editor widget consume Escape first. Canvas shortcuts must leave text entry intact.

| Focus     | Input                                                 | Effect                                     |
| --------- | ----------------------------------------------------- | ------------------------------------------ |
| Workspace | Ctrl/Cmd + S                                          | Save the current draft immediately         |
| Editor    | Ctrl/Cmd + Z, Ctrl/Cmd + Shift + Z                    | Undo, redo source edits                    |
| Editor    | Ctrl/Cmd + F                                          | Find text, with replace available          |
| Canvas    | Middle-button drag, Space + drag, or drag in pan mode | Pan the viewport                           |
| Editor    | Ctrl/Cmd + D, Ctrl/Cmd + Shift + L                    | Select next or all occurrences             |
| Editor    | Ctrl/Cmd + L, Ctrl/Cmd + /                            | Select line or toggle comment              |
| Editor    | Alt + click                                           | Add cursor                                 |
| Canvas    | Wheel, trackpad or arrow keys                         | Pan horizontally and vertically            |
| Canvas    | Shift + wheel                                         | Pan horizontally                           |
| Canvas    | Ctrl/Cmd + wheel                                      | Zoom at the pointer                        |
| Canvas    | G, M, ?                                               | Toggle grid, minimap or open help          |
| Canvas    | F                                                     | Fit all tables and routes                  |
| Canvas    | 0                                                     | Reset zoom to 100%                         |
| Canvas    | + or -                                                | Zoom in or out                             |
| Canvas    | V, H                                                  | Select or pan mode                         |
| Canvas    | A                                                     | Confirm automatic layout                   |
| Canvas    | P, C                                                  | Pin selection or collapse tables           |
| Canvas    | N, B                                                  | Toggle notes or group frames               |
| Canvas    | R, L                                                  | Toggle relationship highlighting or labels |
| Canvas    | Ctrl/Cmd + A                                          | Select visible tables and cards            |
| Canvas    | Escape                                                | Cancel drag or clear selection             |
| Canvas    | Ctrl/Cmd + Shift + F                                  | Search tables or columns                   |

Zoom normally ranges from 10% to 300%. The lower bound decreases when a larger diagram requires a smaller fit scale. Panning keeps part of the diagram bounds within reach. The reset control restores the default origin and 100% scale. The 0 shortcut keeps the current center. Fit on an empty diagram leaves the view unchanged.

## Import and export

Proposed defaults protect existing work. Import a validated DBML file into a new local project. On failure, leave the active project unchanged and show the reason. Export the current source even when it is invalid. Export PNG from the full diagram bounds with padding, including offscreen elements and excluding interaction controls. If the visible diagram is stale, require acknowledgment that the image represents the last valid schema. Disable image export when no diagram exists. See [open decisions](roadmap.md#open-decisions).

## Detail, groups and alignment

Open **Detail level** to choose **All fields**, **Keys only** or **Table name**. With tables selected, the second section overrides the project default for those tables. **Use project default** clears their overrides. Keys include primary keys, foreign keys and both ends of every reference. Search reveals a filtered column by expanding its group and showing all fields on its table.

Drag a group header to move all members, including hidden ones. A lock means at least one member is pinned. Use the chevron to fold the group into a card with its table count and external links. Drag the card to move the group or expand it to restore the arrangement.

Press **S** to toggle object snapping. Hold **Alt** during a drag for precise movement. **Settings → Diagram** controls guides, tolerance and optional grid snapping. Nearby edges and centers take priority over grid points.

**Settings → Appearance** previews both presets. Save to apply or cancel to discard your choices. While typing, **Editing…** covers the debounce interval and the first 150 ms of validation. Longer checks show **Parsing…**.
