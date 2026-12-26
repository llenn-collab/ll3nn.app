# ll3nn · Current development handoff

## 2026-12-26 · v1.3.0 accepted and installed

Owner approved interactive design-reference scope (#27), release acceptance (#26), and local installation. Wayfinder #16 accepted 11/11; exhaustive T3 parity is separately tracked in #52. Installed signed v1.3.0 from the verified PR #50–51 candidate at the stable canonical path. Schema 8→9 migration, integrity and foreign-key checks, two pre-upgrade backups, running process, strict signature and single Spotlight-visible v1.3.0 application verified. v1.2.0 retained as a hidden rollback bundle. [Release evidence](docs/v1.3-release-gate.md). Earlier checkpoints are historical.

## 2026-12-26 · PR 4 — Integrated release candidate

All 17 fresh technical gates passed, including 303 tests across 79 suites, migration/restore/rollback, signed versioned ARM64 package, native interaction checks, and 36 matched native header states. [Release matrix](docs/v1.3-release-gate.md). #27 scope acceptance and explicit #26 owner sign-off remain. No production access or installation.

## 2026-12-26 · PR 3 — Contextual controls and T3 catalogue

Shared structural predicates, sibling-section grouping, section gear, blank retargeted explanations, corrected project identity and interactive local-only source catalogue. Typecheck, 303/303 tests, package, pinned resolver replay, native Canvas/Universe contextual controls and native catalogue passed. [Evidence and remaining #27 scope](docs/v1.3-contextual-design-kit.md). No production access or installation.

## 2026-12-26 · PR 2 — Unified membership and material-only transfer

Typed membership planning now covers group, section and root drops, including last-member transfer and deterministic connection consolidation/archive. Pull and Push transfer material only; local connections and destination membership are retained. Normal UI no longer requires merge/inheritance review dialogs. Typecheck, 299/299 tests (78 suites), versioned ARM64 packaging and both packaged Canvas/Universe interaction checks passed. See [revised contract and evidence](docs/v1.3-unified-membership.md). No production library access or installation.

## 2026-12-26 · PR 1 — Fibonacci movement

The owner superseded global Fibonacci spacing with opt-in workspace movement; accepted the existing adaptive text sizing. The global solver, normalization, spacing presets and gap enforcement are removed. Thread Details and the configurable Command-Shift-I shortcut toggle movement; the default is off. Existing coordinates and text sizing are retained. See [revised contract and acceptance evidence](docs/v1.3-fibonacci-movement.md). Typecheck, 295/295 tests (78 suites), macOS arm64 packaging and both packaged Canvas and Universe interaction checks passed. No production installation or library access.

## 2026-12-26 · Wayfinder #21 field conflict resolution

Connection review now supports explicit per-field choices from frozen original records, retaining survivor identity, archiving displaced originals, rejecting invalid/stale decisions and preserving exact undo/redo. Typecheck and 344/344 tests (83 files) passed on main `019408c` plus the isolated change. Remaining #21 gates: complete section transfer, last-member inheritance, typed external references/registry, durable survivor provenance and native acceptance. No production installation or library access.

## 2026-12-26 · Wayfinder #22 canvas interaction checkpoint

Fit now cancels delayed measurement corrections when selection or camera intent changes, disables empty-canvas actions, and advances its alternation only after a valid fit. Blocked section/group gestures do not dispatch mutations; Escape releases pointer capture and discards geometry previews before pointer-up. Typecheck and 341/341 tests (82 files) passed in an isolated worktree from `1e81e3c`, including five new renderer regressions. Native interaction acceptance and the remaining structural selection/shortcut contract are still open. No production installation or library access.

## 2026-12-26 · Consolidated source baseline

See [repository status and remaining acceptance gates](docs/repository-status.md). All twelve PR heads #33–44 are included; combined verification: 336 tests in 82 files, typecheck and disposable phase-0 restore passed. Source v1.3.0 remains a development candidate, not an authorized production release. Historical entries below refer to their original checkpoints.

## 2026-12-26 · macOS application icon candidate

The owner-supplied ICNS is packaged by Electron Forge from `app/assets/ll3nn.icns`, without transformation. A regression test fails without the custom icon configuration and passes with it. On macOS arm64, typecheck and all 214 tests in 64 suites passed. The packaged v1.2.0 bundle's Info.plist icon resource matches the supplied ICNS byte-for-byte (SHA-256 0e81ce1c1af1d2fb8a413522cc7ecd97172a24990cd4510269c7e52eb2e72981); strict code-signature verification passed. Bundle identifier and versioned display name remain unchanged. No installation, production library access, version bump or Wayfinder release sign-off.

## 2026-12-25 · Wayfinder #24 candidate — panel visibility

Implemented the single per-library canvas panel choice (sidebar, details, neither), keyboard switch and pointer toggle, temporary Requests/empty-library fallback, legacy preference migration and configurable shortcuts. Verified on an isolated macOS arm64 worktree with typecheck, 203/203 tests in 60 suites, a signed versioned package and synthetic native panel regression in dark/light themes including restart and workspace navigation. Release v1.3.0 and other Wayfinder gates remain open; no production data or installation touched. See [panel acceptance evidence](docs/v1.3-panel-acceptance.md).

## 2026-12-25 · Proposed v1.3.0 — planning only

All 63 owner interview decisions confirmed; see [decision record](docs/v1.3-interview.md) and [Wayfinder map](https://github.com/llenn-collab/ll3nn.app/issues/16). Installed v1.2.0 remains unchanged. Resolve the open child decision tickets before implementation. Latest owner corrections supersede historical decisions: strict hierarchical Fibonacci spacing; project monogram identity, not thread color; keyboard switches panels while mouse may close both. No code, installation or production library changes.

## 2026-12-25 · Installed v1.2.0

Owner feedback #1–12 processed (#8 has no written request). Canonical ll3nn.app is v1.2.0, unchanged bundle ID and schema 8. Typecheck, 191 tests in 58 suites, packaged dark/light feedback checks, native release regression, packaged and installed canvas smoke, installed feedback checks and strict ad hoc signatures passed. The v1.1.0 rollback is retained in app/out/.retired-bundles.noindex/installed-ll3nn-v1.1.0-before-v1.2-4d40905.backup. Personal library was never opened by these tests. See [acceptance and vocabulary](docs/v1.2-feedback-acceptance.md). Independent whole-app T3 parity issue #8 remains separate. Earlier checkpoints are historical.

## 2026-12-25 · Installed v1.1.0 — #10 resolved

The owner explicitly authorized local installation after #10. Implementation commit 5d5bdca on `upgrade/v1.1`. Canonical `/Users/llenn/Documents/ll3nn/ll3nn.app` is now v1.1.0 with unchanged bundle ID and strict signature verified. The v1.0.0 rollback is retained under `app/out/.retired-bundles.noindex` as `installed-ll3nn-v1.0.0-before-v1.1-5d5bdca-20261225-140501.backup`. Both installed Canvas and Universe fixtures passed; 185 tests/57 suites, typecheck, candidate native regression, migration and injected rollback passed. All test profiles were deleted; the personal library was not opened or modified. See [#10 evidence](docs/v1.1-spacing-resolution.md). #8 remains open for independent upstream T3 parity sign-off. Earlier candidate checkpoints below are historical.

## 2026-12-25 · v1.1.0 release candidate

The pushed `upgrade/v1.1` branch implements the candidate with schema 8. See [acceptance evidence](docs/v1.1-acceptance.md) and [Wayfinder](https://github.com/llenn-collab/ll3nn.app/issues/6). Six of eight child issues are closed (#7, #9, #11, #12, #13, #14). #10 and #8 remain open; do not install or declare release-ready until resolved. Original checkout and personal library remain untouched. The versioned development bundle is in `app/out/ll3nn-darwin-arm64/ll3nn v1.1.0.app`. Earlier checkpoints below are historical.

## 2026-12-25 · v1.1 Wayfinder #13

Editable tables are implemented in this worktree. See [build notes](app/docs/build-notes.md#2026-12-25--wayfinder-13--editable-tables) for behavior and acceptance evidence. All 11 table tests and fixture typecheck passed. The full suite still needs a Unix-socket-capable runner for one agent test. Live Electron layout and drag checks remain open. No installation or publication.

Updated 2026-12-24. Canonical ll3nn.app is v1.0.0 on release/v1.0-parity. The previous v0.5.4 source is 7faa7f6 on design/v0.5.2-t3-parity. Older bundles are hidden as .backup in app/out/.retired-bundles.noindex. The developer-only reference catalogue is separate: see [design-reference/README.md](design-reference/README.md); start from app with npm run design:reference. The live Settings contains only functional ll3nn preferences. An earlier v0.5.4 backup is e2c20b0, hidden as installed-ll3nn-v0.5.4-e2c20b0.backup. The release preserves projects, working/settled shelves and inline keybinding capture. It improves project filtering, settings navigation, title bar spacing and text formatting. The T3 parity gate remains open for full-screen matched-state comparison and remaining workflow surfaces. The app supports schema 7. The working library was not inspected or migrated by development tests. Keep data/ and private/ closed. Use only the README fixture launcher.

Read KNOWLEDGE.md, [current status](docs/current-state.md), [product decisions](bundle/product.md), [interface map](docs/interface-map.md) and the [T3 source kit](upgrade-handoff/T3%20Code/T3-Code-Design-Kit/AGENTS.md) as needed. The external v0.4.0 construction brief remains outside Git. See also the [feature map](bundle/feature-map.md), [experience map](bundle/design.md), [architecture checks](bundle/architecture.md) and [portable and agent contracts](app/contracts/README.md). The interview remains closed through Q225. The subsequent v0.5.0 request is recorded separately in the brief.

Checkpoints and verification are in [build notes](app/docs/build-notes.md). Keep one canonical installation and a versioned display name. Quit ll3nn before packaging because Forge replaces its output directory. Run the installer from app/ for local replacement. No publishing or personal sync was performed. Prior release reports are historical. Remaining checks include physical clipboard shortcuts, broader GUI and performance coverage and independent review.

Density revision installed (still 0.5.4): see docs/current-state.md and app/out/v054-density. Hidden rollback installed-ll3nn-v0.5.4-before-density.backup.

## 2026-12-25 · v1.1 work in progress

The isolated `upgrade/v1.1` worktree starts from main 8c70d58. See [Requests checkpoint](docs/v1.1-requests-checkpoint.md) for the partial implementation and executable evidence for Wayfinder #11. Typecheck and 122 tests passed. The canonical installation is still v1.0.0; this checkpoint is not a completed upgrade. Keep all unverified Wayfinder issues open. Production data and the original dirty checkout were preserved.

Visible-bounds planning and targeted fixes are recorded in [Wayfinder #14 evidence](docs/v1.1-visible-bounds.md). Candidate typecheck, 123 tests, packaged native multi-zoom geometry and canvas smoke passed. No installation.
The [v1.1 design interview](docs/v1.1-interview.md) closed at Q307. Start planning from [ll3nn v1.1 Wayfinder — interaction contracts and T3 parity](https://github.com/llenn-collab/ll3nn.app/issues/6). The [tracker record](https://github.com/llenn-collab/ll3nn.app/issues/6#issuecomment-8057847530) includes the interview and maintainer reference notes. Claim one unblocked child before investigation. The T3 parity baseline follows functional decisions. No app changes were made during the interview.

## v1.3.0 Wayfinder #23 source catalogue implementation

The pinned synthetic manifest and Developer Mode inspector are available. See [source catalogue and verifier](app/docs/t3-catalogue-v13.md). Prototype mapping and native matched-state comparison are separate #27/#25 work; no release, installation or production library changes.

## v1.3 Wayfinder integration candidate (#16)

Eight issue branches (#17, #18, #19, #21, #22, #25, #27, #28) are integrated on `wayfinder/16-integration-candidate`. No installation or release approval. See [integration status](docs/v1.3-integration-status.md). Keep unresolved child issues and #16 open.

## v1.3.0 release gate (#26)

A versioned candidate bundle, schema 9 SQL mirror, 299 passing tests, exact-row restore and packaged migration/rollback checks are verified. The integrated native header gate still fails on 44 deviations; solver and native catalogue acceptance also remain open. See [release gate and traceability](docs/v1.3-release-gate.md). Not installed or authorized for release.


## 26 Dec — architecture 01 root spatial authority checkpoint
Shared root collective/group/section translation, checked layout, nudge, Pull and single-item capture now use the existing solver via a common planning seam. 316 tests in 79 files and typecheck pass on the integration candidate. See [scope, evidence and remaining gates](docs/v1.3-spatial-authority.md). #28, #16 and #26 remain open; no native acceptance or release claimed.


### Candidate 02 — connection lifecycle (2026-12-26)
Shared typed graph, live/historical nested-group transfer, conflict preview, explicit inheritance/archive and stale-review rejection implemented. Integration verification: 334/334 tests, 80 files; typecheck and phase-0 exact-row restore passed. See [docs/v1.3-connection-lifecycle.md](docs/v1.3-connection-lifecycle.md) for remaining acceptance; keep #21 open. Consolidate through #42 then #43, no individual constituent merges.
