# Database Diagram Editor

**Version 1.0 · Proposed · Client-side web application**

A developer writes Database Markup Language (DBML) in one pane and arranges the resulting entity relationship diagram (ERD) in the other. Editing a column keeps the developer's arrangement intact. A typo leaves the last valid diagram visible while the developer fixes the source.

These documents describe the intended product. The [repository setup](../README.md#project-setup) and [package manifest](../package.json) describe the current implementation.

## Reading paths

| When you need to…                             | Start here                                          |
| --------------------------------------------- | --------------------------------------------------- |
| Decide what ships and what waits              | [Product requirements](prd.md)                      |
| Design an interaction or error state          | [Workspace and user flows](workspace.md)            |
| Place a responsibility in the frontend        | [Architecture and state ownership](architecture.md) |
| Implement parsing, layout, or recovery        | [Data contracts and lifecycle](data-contracts.md)   |
| Decide whether a behavior passes              | [Acceptance criteria](acceptance-criteria.md)       |
| Plan tests or measure responsiveness          | [Test and benchmark plan](test-plan.md)             |
| Sequence delivery or review release readiness | [Roadmap and definition of done](roadmap.md)        |

## How to follow a requirement

For example, [DGM-009](prd.md#diagram) lets a user drag a table. The [workspace](workspace.md#move-a-table) describes what moves during the gesture. The [layout protocol](data-contracts.md#layout-protocol) explains why a late worker result cannot undo it. [AC-12](acceptance-criteria.md#ac-12) specifies the race to reproduce.

Keep the original PRJ, EDT, DGM, and CVS identifiers stable. The PRD assigns additional IDs to previously unnumbered requirements. When scope changes, update the requirement, its acceptance scenario, and the affected design or test plan together. The [open decisions](roadmap.md#open-decisions) identify proposals that still need validation.
