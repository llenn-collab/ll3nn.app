# Repository baseline — 2026-12-26

This is the current source-development map. Historical handoff entries are evidence for the revisions they describe, not current release approval.

## Source and release status

All twelve PR heads #33–44 are ancestors of the consolidated candidate. The original Wayfinder changes, Candidate 01 root spatial authority, Candidate 02 connection graph, v1.3.0 release scaffolding and the exact owner-supplied ICNS are included. The combined source passed TypeScript typecheck, 336 tests across 82 files, phase-0 subprocess isolation and exact-row fixture restore. No production installation or data migration was performed. The last documented installed version is v1.2.0; source version is v1.3.0. **Release remains BLOCKED** by the outstanding acceptance gates below. Merging source does not approve a release.

## Where to look

| Area | Canonical location |
|---|---|
| Start here | [HANDOFF](../HANDOFF.md), [current state](current-state.md), [this map](repository-status.md) |
| Product decisions | [product brief](../bundle/product.md), [v1.3 interview](v1.3-interview.md), [glossary](../GLOSSARY.md) |
| Architecture | [architecture brief](../bundle/architecture.md), app/src/core (headless domain and SQLite), app/src/ui (React renderer), app/src (Electron/CLI adapters) |
| Spatial authority | app/src/core/planner.ts, spatialGrammar.ts, spatialMutation.ts, [coverage](v1.3-spatial-authority.md) |
| Connection lifecycle | app/src/core/connectionGraph.ts, library.ts, [coverage](v1.3-connection-lifecycle.md) |
| UI reference | app/src/ui/t3, design-reference, app/docs/t3-source-map.md |
| Tests / migration | app/tests, app/migrations, app/scripts; use disposable fixture launcher |
| Release / icon | app/package.json, app/forge.config.js, app/assets/ll3nn.icns, [release gates](v1.3-release-gate.md) |
| Work tracking | [Wayfinder #16](https://github.com/llenn-collab/ll3nn.app/issues/16) |

## Remaining work (source integrated, acceptance not complete)

| Issue | Next gate |
|---|---|
| #17 | Hierarchical spatial oracle acceptance with all runtime mutations |
| #18 | Strict spacing settings and normalization across all mutation pathways |
| #19 | Contextual text sizing, measured text/media reflow and native acceptance |
| #21 | Complete section transfer, last-member inheritance prompt, typed external references/registry and native checks; per-field conflict resolution implemented and regression-covered |
| #22 | Fit lifecycle and gesture cancellation hardened (341 tests); remaining structural selection/shortcut consistency and native contextual-control acceptance |
| #25 | Scoped header correction: strict native geometry 36/36, zero deviations; fresh physical drag and accessibility acceptance still required |
| #27 | Full native thread-card catalogue, menu and accessibility parity |
| #28 | All nested/collective geometry mutation paths, preview/commit parity, measured geometry, performance |
| #26 | Final package, packaged migration and rollback, native acceptance and explicit release authorization |
| #16 | Parent integration/acceptance map; stays open until all gates met |

#23 (source catalogue) and #24 (panel visibility) were previously closed; final integrated native acceptance is still required. Architecture candidates 03–08 have not been completed by this consolidation. See [integration record](v1.3-integration-status.md) and [release gate](v1.3-release-gate.md) for historical evidence.

## Branch policy

The source baseline is consolidated via merge commits preserving all constituent ancestry. Do not separately re-merge superseded branches. Keep open issues as the work queue; future implementation branches start from current main. Existing local worktree history and unpublished changes must not be discarded. No release tag, distribution, install, private archive publication, or production-library modification is implied.
