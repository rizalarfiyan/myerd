# Product requirements document

[Documentation](README.md) · Version 1.0 · Proposed

| Property        | Value                                                            |
| --------------- | ---------------------------------------------------------------- |
| Product         | Database Diagram Editor                                          |
| Reference       | dbdiagram.io, with an independent implementation                 |
| Platform        | Desktop-first browser application with tablet compatibility      |
| Architecture    | Modular frontend, TypeScript, local storage, no required backend |
| Schema language | Database Markup Language (DBML)                                  |

## Problem and outcomes

A developer preparing a schema review needs to change a definition, check the relationships, and share a readable diagram. Redrawing the diagram after every change wastes work. Clearing the canvas on a syntax error also removes the context needed to fix it.

The editor should let users complete that review in a browser. DBML defines the schema. Users control the arrangement, can request a new layout, and can resume the same project later. The design should allow a future storage or collaboration service without coupling the schema model to a particular renderer.

| Audience                                                  | Job to complete                                                                         |
| --------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Software developers and backend engineers                 | Iterate on DBML and see how each change affects keys and relationships.                 |
| Database administrators, architects, and systems analysts | Inspect constraints, follow column references, and arrange a complex schema for review. |
| Documentation teams and students                          | Explain a model visually and export a legible image alongside editable source.          |

## Scope

**P0** is required for the MVP. **P1** defines the enhanced release. **P2** records future work. Each P0 row links to one or more [acceptance scenarios](acceptance-criteria.md). The [roadmap](roadmap.md) separates delivery order from priority.

The MVP excludes authentication, team and organization management, cloud storage, live collaboration, database connections, schema synchronization, migration execution, AI generation, and visual schema editing. Moving a table changes its position only. Local projects belong to the current browser profile and origin. Users need a DBML export to keep a portable copy of their source.

## Projects

| ID      | User capability                                       | Priority | Acceptance                                                             |
| ------- | ----------------------------------------------------- | -------- | ---------------------------------------------------------------------- |
| PRJ-001 | Create an independent local project                   | P0       | [01](acceptance-criteria.md#ac-01)                                     |
| PRJ-002 | Rename a project                                      | P0       | [01](acceptance-criteria.md#ac-01)                                     |
| PRJ-003 | Delete a project                                      | P0       | [02](acceptance-criteria.md#ac-02)                                     |
| PRJ-004 | Automatically save changes                            | P0       | [03](acceptance-criteria.md#ac-03), [04](acceptance-criteria.md#ac-04) |
| PRJ-005 | Reopen local projects and restore the last active one | P0       | [03](acceptance-criteria.md#ac-03)                                     |
| PRJ-006 | Duplicate a project                                   | P1       | —                                                                      |
| PRJ-007 | Search local projects                                 | P1       | —                                                                      |
| PRJ-008 | Import and export complete project JSON               | P1       | —                                                                      |
| PRJ-009 | Browse revision history                               | P2       | —                                                                      |

## Editor

| ID      | User capability                            | Priority | Acceptance                         |
| ------- | ------------------------------------------ | -------- | ---------------------------------- |
| EDT-001 | Edit DBML in Monaco                        | P0       | [05](acceptance-criteria.md#ac-05) |
| EDT-002 | See DBML syntax highlighting               | P0       | [05](acceptance-criteria.md#ac-05) |
| EDT-003 | See line numbers                           | P0       | [05](acceptance-criteria.md#ac-05) |
| EDT-004 | Locate syntax errors                       | P0       | [07](acceptance-criteria.md#ac-07) |
| EDT-005 | Undo and redo text edits                   | P0       | [05](acceptance-criteria.md#ac-05) |
| EDT-006 | Find and replace text                      | P0       | [05](acceptance-criteria.md#ac-05) |
| EDT-007 | Match brackets                             | P0       | [05](acceptance-criteria.md#ac-05) |
| EDT-008 | Insert DBML snippets                       | P0       | [05](acceptance-criteria.md#ac-05) |
| EDT-009 | Indent automatically                       | P0       | [05](acceptance-criteria.md#ac-05) |
| EDT-010 | Complete table and column names            | P1       | —                                  |
| EDT-011 | Jump to table definitions                  | P1       | —                                  |
| EDT-012 | Highlight diagram selections in the editor | P1       | —                                  |
| EDT-013 | Format DBML                                | P1       | —                                  |
| EDT-014 | Inspect semantic information on hover      | P2       | —                                  |

## Schema

| ID      | Requirement                                                                                                                                              | Priority | Acceptance                                                             |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ---------------------------------------------------------------------- |
| DBM-001 | Normalize project definitions, database schemas, tables, aliases, columns, data types, enums, indexes, and notes                                         | P0       | [06](acceptance-criteria.md#ac-06)                                     |
| DBM-002 | Preserve primary and foreign keys, nullability, unique constraints, defaults, auto-increment, composite keys, and ordered inline and external references | P0       | [06](acceptance-criteria.md#ac-06), [09](acceptance-criteria.md#ac-09) |
| DBM-003 | Keep original source, report unsupported constructs, and recover from invalid edits or unresolved references                                             | P0       | [07](acceptance-criteria.md#ac-07), [15](acceptance-criteria.md#ac-15) |
| DBM-004 | Interpret table groups, table partials, and extended attributes                                                                                          | P1       | —                                                                      |

Parsing metadata and showing it on the canvas are separate deliverables. For example, a note must survive a P0 save even though its visual treatment comes in P1.

## Diagram

| ID      | User capability                                   | Priority | Acceptance                                                             |
| ------- | ------------------------------------------------- | -------- | ---------------------------------------------------------------------- |
| DGM-001 | See a node per table                              | P0       | [08](acceptance-criteria.md#ac-08)                                     |
| DGM-002 | Read columns in definition order                  | P0       | [08](acceptance-criteria.md#ac-08)                                     |
| DGM-003 | Read column data types                            | P0       | [08](acceptance-criteria.md#ac-08)                                     |
| DGM-004 | Identify primary keys                             | P0       | [08](acceptance-criteria.md#ac-08)                                     |
| DGM-005 | Identify foreign keys                             | P0       | [08](acceptance-criteria.md#ac-08)                                     |
| DGM-006 | Follow references between the correct column rows | P0       | [09](acceptance-criteria.md#ac-09)                                     |
| DGM-007 | Read cardinality at each endpoint                 | P0       | [09](acceptance-criteria.md#ac-09)                                     |
| DGM-008 | Select a table                                    | P0       | [10](acceptance-criteria.md#ac-10)                                     |
| DGM-009 | Drag a table                                      | P0       | [10](acceptance-criteria.md#ac-10), [12](acceptance-criteria.md#ac-12) |
| DGM-010 | Select and highlight a relationship               | P0       | [10](acceptance-criteria.md#ac-10)                                     |
| DGM-011 | Highlight related tables                          | P1       | [23](acceptance-criteria.md#ac-23)                                     |
| DGM-012 | Collapse and expand tables                        | P1       | [23](acceptance-criteria.md#ac-23)                                     |
| DGM-013 | Drag and collapse table groups                     | P1       | [20](acceptance-criteria.md#ac-20), [25](acceptance-criteria.md#ac-25) |
| DGM-014 | Customize table colors                            | P1       | [20](acceptance-criteria.md#ac-20)                                     |
| DGM-015 | Inspect notes and metadata                        | P1       | [20](acceptance-criteria.md#ac-20)                                     |
| DGM-016 | Select multiple tables                            | P1       | [24](acceptance-criteria.md#ac-24)                                     |
| DGM-017 | Align edges and centers, optionally snap to grid | P1 | [26](acceptance-criteria.md#ac-26) |
| DGM-018 | Set project and table detail levels | P1 | [25](acceptance-criteria.md#ac-25) |

The editor waits for a pause in typing before validating. Only a successful check of the latest revision can display **Valid DBML**. Appearance settings preview light and dark DBML palettes before saving. On the canvas, column and group popovers point to the visible row or label and stay accessible when the pointer enters the card.

### Relationship semantics

Read each operator from the left operand to the right. Preserve the original order even if the layout engine reverses the drawing direction.

| Operator | Left | Right |
| -------- | ---- | ----- |
| `-`      | One  | One   |
| `>`      | Many | One   |
| `<`      | One  | Many  |
| `<>`     | Many | Many  |

Route orthogonal lines to column anchors. Distinguish self-references and parallel references. Show all participating column pairs in a composite reference while counting the reference once. Update connected lines during a drag.

## Canvas

| ID      | User capability                       | Priority | Acceptance                         |
| ------- | ------------------------------------- | -------- | ---------------------------------- |
| CVS-001 | Pan                                   | P0       | [14](acceptance-criteria.md#ac-14) |
| CVS-002 | Zoom in and out                       | P0       | [14](acceptance-criteria.md#ac-14) |
| CVS-003 | Zoom around the pointer               | P0       | [14](acceptance-criteria.md#ac-14) |
| CVS-004 | Fit the diagram to the viewport       | P0       | [14](acceptance-criteria.md#ac-14) |
| CVS-005 | Reset the viewport                    | P0       | [14](acceptance-criteria.md#ac-14) |
| CVS-006 | Show or hide the grid                 | P0       | [14](acceptance-criteria.md#ac-14) |
| CVS-007 | Navigate between elements by keyboard | P1       | —                                  |
| CVS-008 | Navigate with an interactive minimap  | P1       | [21](acceptance-criteria.md#ac-21) |
| CVS-009 | Draw a selection box                  | P1       | [24](acceptance-criteria.md#ac-24) |
| CVS-010 | Search for a table or column          | P1       | [21](acceptance-criteria.md#ac-21) |
| CVS-011 | Use a fullscreen workspace            | P1       | —                                  |

## Layout and files

| ID      | Requirement                                                                                                             | Priority | Acceptance                                                             |
| ------- | ----------------------------------------------------------------------------------------------------------------------- | -------- | ---------------------------------------------------------------------- |
| LAY-001 | Generate an initial layout for unplaced diagrams and offer explicit full layout with configurable spacing and direction | P0       | [11](acceptance-criteria.md#ac-11)                                     |
| LAY-002 | Preserve existing positions across valid edits and place additions locally                                              | P0       | [10](acceptance-criteria.md#ac-10)                                     |
| LAY-003 | Run ELK in a dedicated worker, discard obsolete results, and recover from failure                                       | P0       | [12](acceptance-criteria.md#ac-12), [13](acceptance-criteria.md#ac-13) |
| IO-001  | Import and export DBML                                                                                                  | P0       | [15](acceptance-criteria.md#ac-15)                                     |
| IO-002  | Export the diagram as PNG                                                                                               | P0       | [16](acceptance-criteria.md#ac-16)                                     |
| IO-003  | Import and export SQL for PostgreSQL, MySQL, and SQL Server where validated                                             | P1       | —                                                                      |
| IO-004  | Export SVG with a dedicated vector implementation and support PDF export                                                | P2       | —                                                                      |

Project JSON belongs to PRJ-008. PNG, SVG, and PDF are output formats only. Enable each SQL direction and dialect only after verifying library support and documenting any losses with round-trip fixtures.

## Quality requirements

| ID       | Outcome                                                                                                                                                                 | Priority | Acceptance                                                             |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ---------------------------------------------------------------------- |
| UX-001   | Resizable split workspace, light and dark themes, accessible controls, focused shortcuts, and visible processing and save states                                        | P0       | [05](acceptance-criteria.md#ac-05), [17](acceptance-criteria.md#ac-17) |
| DAT-001  | Restore original source, metadata, arrangement, visual settings, viewport, layout options, preferences, and last project. Preserve recoverable data on storage failure. | P0       | [03](acceptance-criteria.md#ac-03), [04](acceptance-criteria.md#ac-04) |
| SEC-001  | Work locally without credentials, backend requests, or remote render assets. Prevent disclosure and execution of imported content.                                      | P0       | [15](acceptance-criteria.md#ac-15), [18](acceptance-criteria.md#ac-18) |
| PERF-001 | Keep editing and navigation responsive. Measure load, layout, and interaction against the [performance targets](test-plan.md#performance-targets).                      | P0       | [19](acceptance-criteria.md#ac-19)                                     |
