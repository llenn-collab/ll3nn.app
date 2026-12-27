# Current implementation and verification status

**v1.3.0 release preparation (2026-12-27):** GitHub latest remains v1.2.0; merged main contains v1.3.0 source through #72. This follow-up adds the human-facing README introduction, public CHANGELOG.md (v1.3.0 remains Unreleased), and native Icon Composer artwork with the original spiral aspect ratio and legacy ICNS fallback. Forge compiles the native asset catalog; both icon tests, the full 372/372 tests across 99 suites, TypeScript, Icon Composer preview, actual macOS NSWorkspace bundle-icon rendering and strict signed package checks passed. The packaged legacy fallback is byte-identical to the original. Packaging requires macOS 26+/Xcode 26+. No production install or publication.

**2026-12-27 integrated candidate:** All 17 approved non-navigation increments are implemented and merged through PR #72. Engineering verification passed: 371/371 tests in 99 suites, typecheck, signed disposable native fixtures and schema 9→10 backup/older-app refusal checks. See [integrated acceptance](post-v1.3-integrated-acceptance.md). The previously verified installed v1.3.0/schema 9 remains untouched; owner release acceptance and publication remain pending. Navigation/sidebar redesign remains deferred. Subsequent historical checkpoints below do not represent pending implementation work.

Task 14 — transactional rhythm profiles verified: 362/362 tests across 96 suites, typecheck, signed native fixture. Exact 13-unit attraction at .5/1/2 zoom, measured edit shift 199.265625, role gaps21/8, scoped gap34/reset21 and unchanged other project. Estimator regression corrected. No production access/install.


Task 13 — local role reflow verified: 357/357 tests across 95 suites, 44 targeted, typecheck and diff check. Atomic text/role/geometry Undo, nested frame reconciliation, protected run warning and role-aware arrangement. Native profile/measurement verification next.


Task 12 — magnetic role snapping verified: 350/350 tests across 94 suites, 31 targeted, typecheck and diff check. World gaps at .5/1/2 zoom, same-context anchors and ordinary alignment fallback. Reflow/reorder integration and native fixture follow.


Task 11 — pure role-gap and adjacency planner: 346/346 tests, 93 suites and typecheck. Deterministic old-profile runs, directional/subtype gaps, anchor preservation and blocked components. Runtime snapping/reflow remains subsequent tasks.


Task 10 — unified Code editor and Typography settings: 341/341 tests across 92 suites, typecheck and signed native fixture passed. Live role preview, scoped profile controls, searchable language registry, source-preserving switch and native IME; light/dark screenshots inspected. Local lexical highlighting, no execution/new dependency. Geometry transactions pending rhythm increments.


Task 9 — role assignment and Special presentation: 338/338 tests across 90 suites; 19 targeted, typecheck and diff check passed. Batch Undo, content-preserving ordinary roles, deliberate Code conversion, inherited rendering and inline formatting gate. Final code/settings UI and rhythm integration pending.


Task 8 — typography profile resolution: 331/331 tests across 88 suites; typecheck, scoped override validation and diff check passed. Golden-ratio size defaults, directional spacing matrices and project/workspace isolation; UI integration pending.


Task 7 — additive typography storage verified: 327/327 tests, typecheck, exact schema9 backup and schema10 migration, prior revision/commit preservation, portable and recovery roundtrips. No production migration.


Task 6 — Table picker and contextual settings complete: 322/322 tests, typecheck, packaged native fixture and screenshot review passed; centered 8×8 picker, revision-checked dimensions, confirmation, protected-selection gate, Trash/Undo. No production install.


Post-v1.3 Tables Task 2 verified: cell-only grid with selected/edit modes, caret, native row insertion/newline, bounded confirmed paste, content-driven widths/heights and read-only locked state. Full 320/320 (85 suites), TypeScript, signed packaged native fixture; real long row 176.39 vs 32.5px, 360px column, no clipping. Legacy route unchanged.

Post-v1.3 Tables Task 1 verified: explicit simple format and pure bounded cell operations; legacy metadata and native portable history intact. TypeScript, 19 targeted, full 316/316 (84 suites). New renderer is Task 2; no install.

Post-v1.3 Chrome Task 3 verified: General preferences replace Local library; startup/workspace/project/name/capture/camera/panel and existing supported preview/browser defaults. Real command-backed renderer fixture, 12 targeted tests, full 312/312 (83 suites), typecheck. No new navigator or sidebar/status change.

Post-v1.3 Chrome Task 2 verified on isolated branch: Section Title/Color swatch/Parent/Save/Delete only; 40 CSS px header and exact project monogram color. RED 3, GREEN full 306/306 (81 suites), typecheck, signed package, 16/16 real native synthetic header cases. Existing navigation unchanged.

Post-v1.3 Chrome Task 1 verified on isolated branch: retired movement, shortcut and setting removed; Option-only measurements with integer labels and release/blur cleanup. RED 2 intended failures; GREEN 6 targeted tests; TypeScript and full 302/302 (80 suites) passed. No production install or library access.

Cleanup verification (2026-12-27): TypeScript typecheck passed; full disposable-fixture suite passed 299/299 tests across 79 files (exit 0). Removed 18 stale Markdown files and three rejected HTML specimens; retired four net obsolete test cases while preserving the general mutation regression and live legacy compatibility. No production source, schema, package, installed app or library changes.

## Installed release

**v1.3.0 / schema 9** — owner accepted interactive design reference (#27), release (#26) and local installation on 2026-12-26. Wayfinder #16 accepted 11/11; exhaustive upstream parity is follow-up #52. Verified signed ARM64 bundle, schema 8→9 migration, integrity/foreign-key checks, two pre-upgrade backups, running process and sole Spotlight-visible canonical app. Earlier v1.2.0 bundle retained in hidden rollback archive. [Accepted release](v1.3-release-gate.md), [17-gate report](v1.3-integrated-release-report.json), [repository map](repository-status.md).

Historical integrated run: 303 tests across 79 suites, typecheck, 36 matched native header states, package signature, migration/restore/rollback and native workspace checks. Do not treat these as fresh evidence for subsequent changes.

## Post-v1.3 patch — isolated implementation in progress

[Final scope](post-v1.3-feedback-interview.md#round-10--patch-scope-2026-12-27), [architecture](post-v1.3-patch-architecture.md), [implementation plans](superpowers/plans/2026-12-27-post-v13-index.md). Navigation/sidebar/lifecycle/heading navigation deferred; preserve current navigation. Planned: movement retirement, measurements, chrome and Section controls, General, plain new tables, roles/Special, project spatial rhythm, recursive Duplicate. Schema 10 and v1.3.1 are proposals, not implemented or assigned.

## Canonical location and safety

- Repository: `~/Documents/ll3nn`, source `app/`, canonical app `ll3nn.app`.
- Working library and backups in ignored data/; private archives remain local. Never use them for development, fixtures or publication.
- Leave the macOS application-support locator in place. Use verified library move/backup workflows. Rollback requires a compatible independent backup, never schema downgrade or overwrite.
- T3 kit stays at [reference entry](../upgrade-handoff/T3%20Code/T3-Code-Design-Kit/AGENTS.md); original handoff and historical fixtures retained in private archives, not development inputs.
- Source-only cleanup is not an application installation. All fresh test commands use the disposable fixture launcher described in [README](../README.md).

## Current documentation

Owner decisions: [product](../bundle/product.md), [decision ledger](post-v1.3-feedback-interview.md), [glossary](../GLOSSARY.md). Implementation evidence: [build notes](../app/docs/build-notes.md), [change log](../changes.md), [handoff](../HANDOFF.md). Completed plans and superseded checkpoints removed from the active tree; their tracked contents remain available from Git history. Do not reintroduce removed navigation specimens or retired feature assertions.

- Task 15: pure duplicate planner verified (3 targeted; 365 tests / 97 files; typecheck passed). Exact member selection copies only the selected member and retains surviving enclosing group/section; copied groups unlock, surviving protected ancestors reject. Overlapping section targets normalize to the highest selected ancestor. Copy measurements are carried internally for reconciliation.

- Task 16: typed duplicateTargets transaction and legacy wrapper verified: 41 targeted tests before adding injected rollback/reopen test; final full 369 tests / 98 files; typecheck and diff check passed. New rows, revisions and edges commit once; undo/redo, protected ancestors, enclosing frame expansion, portable round-trip and failure after inserts verified. Older exact-detach and copied-lock expectations superseded by approved enclosing-context/unlocked-copy contract.

- Task 17: unified Details, shortcut, palette, element/canvas context and section context dialog duplication. Select new roots, keep workspace and clear edit mode; undo prunes stale selected IDs. RED missing Details Duplicate, 25 targeted including context/palette tests, final full 371 tests / 99 files and typecheck; fresh signed fixture passed nested locked-root copy, three placements/two sections/two internal edges, originals unchanged, independent identities, unlocked copies, new root selection and native Undo/Redo. Screenshot exposed stale lock warning after successful copy, fixed and native reverified. Report /private/tmp/ll3nn-duplicate-DvGDG1/report.json. Section context dialog footer provides Duplicate separately from the gear fields.
