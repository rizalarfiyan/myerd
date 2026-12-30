# Delivery roadmap and definition of done

[Documentation](README.md) · [Product scope](prd.md#scope) · [Acceptance criteria](acceptance-criteria.md)

## Delivery sequence

The original phase numbers are retained for planning. Phase 6 contains P1 enhancements. The proposed MVP path runs through phases 1–5 and the release checks in phase 7. Start tests and performance measurements as each capability lands.

| Phase                        | Deliverable                                                                                                                     | Exit demonstration                                                                                            |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| 1 · Foundation               | Extend the Vue starter with strict type checking, Tailwind, workspace shell, themes, Pinia boundaries, Monaco, and domain types | Resize the panels, switch themes, and type without canvas shortcuts intercepting input.                       |
| 2 · DBML engine              | Parser adapter, normalized schema, Monarch highlighting, snippets, diagnostics, source revisions, and recovery                  | Exercise AC-05–07 with Orders and the error fixtures.                                                         |
| 3 · Diagram                  | vue-konva scene, measured rows, column routes, selection, drag, navigation, and reconciliation                                  | Exercise AC-08–10 and 14 with manually arranged nodes.                                                        |
| 4 · Layout                   | ELK graph adapter, fixed ports, dedicated worker, incremental placement, full layout, and stale-result checks                   | Exercise AC-11–13, including reverse reply order and a failed first layout.                                   |
| 5 · Local projects and files | IndexedDB records and migrations, project management, autosave, restore, DBML import and export, and PNG export                 | Exercise AC-01–04, 15–16, and the full reload journey.                                                        |
| 6 · Enhanced release         | P1 project tools, schema extensions, editor assistance, diagram customization, navigation, and validated SQL support            | Define and pass separate acceptance cases for the [P1 backlog](prd.md#projects) before enabling each feature. |
| 7 · Optimization and release | Benchmark runs, accessibility review, end-to-end coverage, failure recovery, and defect fixes                                   | Review AC-01–19 and the release evidence below.                                                               |

## Open decisions

These proposed defaults make the scenarios testable. Confirm the choices at the indicated milestone.

| Decision                    | Working assumption                                                                                                     | Validation point                                                                                                                |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| History and navigation      | Undo and redo apply to editor text. Reset restores the viewport origin while 0 resets scale around the current center. | Check shortcut conflicts and user expectations in phase 1.                                                                      |
| Parser support and identity | Preserve unknown syntax with diagnostics. Treat a qualified table rename as removal and addition.                      | In phase 2, exercise alias, namespace, quoted identifier, and unsupported attribute fixtures against the chosen parser version. |
| Composite routing           | One selectable logical reference may use several pairwise routes.                                                      | In phases 3–4, verify visual clarity and fixed ports for loops and parallel edges.                                              |
| Draft recovery              | Persist at most one previous valid source alongside an invalid or pending draft.                                       | In phase 5, measure storage overhead and test upgrades and quota failures.                                                      |
| Files                       | Import into a new project, reject malformed input, and export a full-scene PNG with stale-state acknowledgment.        | In phase 5, set the configurable byte limit and image size limits using measured browser behavior.                              |
| Support matrix              | Desktop first with tablet compatibility. Reference hardware and supported browser versions remain open.                | Select the matrix before the phase 7 benchmark and accessibility review.                                                        |

## Definition of done

A feature is complete when the implementer and reviewer can check every applicable item.

- [ ] The linked requirements and observable acceptance outcomes pass.
- [ ] Strict TypeScript checks and the production build pass. Relevant unit, integration, and browser tests pass.
- [ ] Loading, empty, success, and failure states are usable. Interrupted work cannot overwrite newer user actions.
- [ ] Existing projects remain readable. Changes to stored data include migration and failure tests.
- [ ] The implementation respects [architecture boundaries](architecture.md#boundaries-and-proposed-source-map) and keeps project data local.
- [ ] Relevant benchmarks show no critical performance regression.
- [ ] Documentation, fixtures, and affected acceptance cases reflect the delivered behavior.

## Release readiness

- [ ] All P0 scenarios have passing evidence, including the [end-to-end journey](test-plan.md#end-to-end-release-journey) in a production build.
- [ ] Automated tests cover critical paths. The release review includes storage and worker failures, stale replies, and invalid source recovery.
- [ ] Keyboard, touch, visual clarity, light and dark themes, accessibility, network isolation, and dependency checks have been reviewed.
- [ ] The [benchmark report](test-plan.md#benchmark-protocol) covers all three sizes. Record and resolve any critical regressions. Document the disposition of other target misses.
- [ ] Critical defects are resolved. Release notes identify supported environments, local storage limitations, and any known issues.

## Longer-term direction

P2 includes project history, semantic hover, SVG, and PDF. Future discovery also covers accounts, cloud synchronization, collaboration, team workspaces, public links, visual schema editing, comparison and migration generation, direct database introspection, AI assistance, MCP integration, and plugins. These need separate scope and privacy reviews before implementation.
