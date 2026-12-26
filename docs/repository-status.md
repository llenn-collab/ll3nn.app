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
| Movement | app/src/core/movement.ts, app/src/ui/spatial.ts, [revised contract and verification](v1.3-fibonacci-movement.md) |
| Membership and connection lifecycle | app/src/core/membership.ts, connectionGraph.ts, library.ts, [revised contract](v1.3-unified-membership.md) |
| UI reference | app/src/ui/t3, design-reference, app/docs/t3-source-map.md |
| Tests / migration | app/tests, app/migrations, app/scripts; use disposable fixture launcher |
| Release / icon | app/package.json, app/forge.config.js, app/assets/ll3nn.icns, [release gates](v1.3-release-gate.md) |
| Work tracking | [Wayfinder #16](https://github.com/llenn-collab/ll3nn.app/issues/16) |

## Wayfinder acceptance map

PR 1 replaced the global solver and closed #17, #18, #19 and #28. PR 2 implements unified membership, deterministic local connection ownership and material-only transfer for #21. With previously closed #23–25, acceptance of PR 2 yields eight of eleven child issues closed. PR 3 (#50) merged, closing #22. Nine of eleven child issues are closed. PR 4 verifies the integrated candidate; #27 and explicit #26 sign-off remain open.

| Issue | Next gate |
|---|---|
| #22 | Closed by PR #50; native Canvas and Universe acceptance passed |
| #27 | PR 3: interactive catalogue and project identity implemented; exhaustive upstream visual/interaction/AX parity remains open |
| #26 | PR 4: all 17 integrated technical gates passed; #27 acceptance and explicit owner release sign-off pending |
| #16 | Parent integration and acceptance map; stays open until all gates met |

Architecture 01's global solver is superseded, not deferred. The previous solver tests are historical; current verification is 295 tests across 78 files, TypeScript, package and both packaged workspace interaction checks. See [movement acceptance](v1.3-fibonacci-movement.md). Architecture 02 is implemented under the revised membership/transfer contract; 03–08 remain workstreams as applicable, not separate closure counts. PR 2 verification: 299/299 tests (78 suites), typecheck, package and both packaged workspace interaction checks. Historical source integration evidence is in [integration status](v1.3-integration-status.md).

PR 3 evidence: [contextual controls and T3 catalogue](v1.3-contextual-design-kit.md); 303/303 tests across 79 suites, typecheck, package, pinned resolver replay, packaged contextual controls and catalogue checks.

PR 4: [release acceptance matrix and evidence](v1.3-release-gate.md), [17-gate report](v1.3-integrated-release-report.json).

## Branch policy

The source baseline is consolidated via merge commits preserving all constituent ancestry. Do not separately re-merge superseded branches. Keep open issues as the work queue; future implementation branches start from current main. Existing local worktree history and unpublished changes must not be discarded. No release tag, distribution, install, private archive publication, or production-library modification is implied.
