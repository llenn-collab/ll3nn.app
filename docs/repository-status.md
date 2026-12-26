# Repository baseline — 2026-12-26

This is the current source-development map. Historical handoff entries are evidence for the revisions they describe, not current release approval.

## Source and release status

The consolidated candidate includes PRs #48–51. All 17 integrated gates passed, including 303 tests (79 suites), the matched 36-state native header matrix, strict package signature and disposable migration/rollback. The owner accepted the interactive reference, approved release acceptance and authorized installation. **v1.3.0 is installed and running at the canonical path; schema 9 is verified. Wayfinder #16: 11/11 accepted.** The exhaustive parity follow-up is tracked separately in [#52](https://github.com/llenn-collab/ll3nn.app/issues/52). The previous bundle and private schema-8 backups are retained locally, outside Spotlight and Git. See [release evidence](v1.3-release-gate.md).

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

PR #48 implements opt-in Fibonacci movement and closes #17, #18, #19 and #28. PR #49 closes #21 under the revised unified membership contract. PR #50 closes #22 and implements the interactive design reference accepted for #27. PR #51 completes the technical release gate. Together with #23–25, all eleven v1.3.0 acceptance issues are resolved.

| Issue | Disposition |
|---|---|
| #22 | Closed by PR #50; native Canvas and Universe acceptance passed |
| #27 | Accepted interactive catalogue and project identity; exhaustive parity tracked separately in #52 |
| #26 | All 17 integrated technical gates passed; owner sign-off and local installation verified |
| #16 | Wayfinder complete, 11/11 child issues accepted |
| #52 | Future exhaustive T3 reference visual/interaction/accessibility parity; not a v1.3.0 blocker |

Architecture 01's global solver is superseded, not deferred. The previous solver tests are historical; current verification is 295 tests across 78 files, TypeScript, package and both packaged workspace interaction checks. See [movement acceptance](v1.3-fibonacci-movement.md). Architecture 02 is implemented under the revised membership/transfer contract; 03–08 remain workstreams as applicable, not separate closure counts. PR 2 verification: 299/299 tests (78 suites), typecheck, package and both packaged workspace interaction checks. Historical source integration evidence is in [integration status](v1.3-integration-status.md).

PR 3 evidence: [contextual controls and T3 catalogue](v1.3-contextual-design-kit.md); 303/303 tests across 79 suites, typecheck, package, pinned resolver replay, packaged contextual controls and catalogue checks.

PR 4: [release acceptance matrix and evidence](v1.3-release-gate.md), [17-gate report](v1.3-integrated-release-report.json).

## Branch policy

The source baseline is consolidated via merge commits preserving all constituent ancestry. Do not separately re-merge superseded branches. Keep open issues as the work queue; future implementation branches start from current main. Existing local worktree history and unpublished changes must not be discarded. No release tag, distribution, install, private archive publication, or production-library modification is implied.
