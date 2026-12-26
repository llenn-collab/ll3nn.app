# Current implementation and verification status

## 2026-12-26 · v1.3.0 accepted and installed

Owner approved interactive design-reference scope (#27), release acceptance (#26), and local installation. Wayfinder #16 accepted 11/11; exhaustive T3 parity is separately tracked in #52. Installed signed v1.3.0 from the verified PR #50–51 candidate at the stable canonical path. Schema 8→9 migration, integrity and foreign-key checks, two pre-upgrade backups, running process, strict signature and single Spotlight-visible v1.3.0 application verified. v1.2.0 retained as a hidden rollback bundle. [Release evidence](v1.3-release-gate.md). Earlier checkpoints are historical.

## 2026-12-26 · PR 4 — Integrated release candidate

All 17 fresh technical gates passed, including 303 tests across 79 suites, migration/restore/rollback, signed versioned ARM64 package, native interaction checks, and 36 matched native header states. [Release matrix](v1.3-release-gate.md). #27 scope acceptance and explicit #26 owner sign-off remain. No production access or installation.

## 2026-12-26 · PR 3 — Contextual controls and T3 catalogue

Shared structural predicates, sibling-section grouping, section gear, blank retargeted explanations, corrected project identity and interactive local-only source catalogue. Typecheck, 303/303 tests, package, pinned resolver replay, native Canvas/Universe contextual controls and native catalogue passed. [Evidence and remaining #27 scope](v1.3-contextual-design-kit.md). No production access or installation.

## 2026-12-26 · PR 2 — Unified membership and material-only transfer

Typed membership planning now covers group, section and root drops, including last-member transfer and deterministic connection consolidation/archive. Pull and Push transfer material only; local connections and destination membership are retained. Normal UI no longer requires merge/inheritance review dialogs. Typecheck, 299/299 tests (78 suites), versioned ARM64 packaging and both packaged Canvas/Universe interaction checks passed. See [revised contract and evidence](v1.3-unified-membership.md). No production library access or installation.

## 2026-12-26 · PR 1 — Fibonacci movement

The owner superseded global Fibonacci spacing with opt-in workspace movement; accepted the existing adaptive text sizing. The global solver, normalization, spacing presets and gap enforcement are removed. Thread Details and the configurable Command-Shift-I shortcut toggle movement; the default is off. Existing coordinates and text sizing are retained. See [revised contract and acceptance evidence](v1.3-fibonacci-movement.md). Typecheck, 295/295 tests (78 suites), macOS arm64 packaging and both packaged Canvas and Universe interaction checks passed. No production installation or library access.

## 2026-12-26 · Wayfinder #21 field conflict resolution

Connection review now supports explicit per-field choices from frozen original records, retaining survivor identity, archiving displaced originals, rejecting invalid/stale decisions and preserving exact undo/redo. Typecheck and 344/344 tests (83 files) passed on main `019408c` plus the isolated change. Remaining #21 gates: complete section transfer, last-member inheritance, typed external references/registry, durable survivor provenance and native acceptance. No production installation or library access.

## 2026-12-26 · Wayfinder #22 canvas interaction checkpoint

Fit now cancels delayed measurement corrections when selection or camera intent changes, disables empty-canvas actions, and advances its alternation only after a valid fit. Blocked section/group gestures do not dispatch mutations; Escape releases pointer capture and discards geometry previews before pointer-up. Typecheck and 341/341 tests (82 files) passed in an isolated worktree from `1e81e3c`, including five new renderer regressions. Native interaction acceptance and the remaining structural selection/shortcut contract are still open. No production installation or library access.

## 2026-12-26 · Consolidated source baseline

See [repository status and remaining acceptance gates](repository-status.md). All twelve PR heads #33–44 are included; combined verification: 336 tests in 82 files, typecheck and disposable phase-0 restore passed. Source v1.3.0 remains a development candidate, not an authorized production release. Historical entries below refer to their original checkpoints.

## 2026-12-26 · macOS application icon candidate

The owner-supplied ICNS is packaged by Electron Forge from `app/assets/ll3nn.icns`, without transformation. A regression test fails without the custom icon configuration and passes with it. On macOS arm64, typecheck and all 214 tests in 64 suites passed. The packaged v1.2.0 bundle's Info.plist icon resource matches the supplied ICNS byte-for-byte (SHA-256 0e81ce1c1af1d2fb8a413522cc7ecd97172a24990cd4510269c7e52eb2e72981); strict code-signature verification passed. Bundle identifier and versioned display name remain unchanged. No installation, production library access, version bump or Wayfinder release sign-off.

## 2026-12-25 · Wayfinder candidate — spacing, text sizing, connections, controls, planner

Implemented on `arena/81286250-ll3nn-app` from main `0d2cbeec`: #17 strict hierarchical Fibonacci spacing (oracle, snapping and sequence-gap pull), #18 spacing settings/preferences with explicit undoable normalize, #19 context-aware adaptive text sizing without the 520 cap, #21 typed group/section connection endpoints with schema 9 and inheritance on ungroup, #22 canvas control state tables (one contextual Group/Ungroup, Fit alternation, section gear, move handle removed) and #28 the deterministic layout planner. Typecheck passes and 258 tests in 68 disposable-fixture suites pass. #25 and #27 remain blocked on matched native macOS captures and #26 on the release gate; nothing was installed, published or pointed at the production library. See [implementation record](v1.3-wayfinder-implementation.md).


## 2026-12-25 · Wayfinder #24 candidate — panel visibility

Implemented the single per-library canvas panel choice (sidebar, details, neither), keyboard switch and pointer toggle, temporary Requests/empty-library fallback, legacy preference migration and configurable shortcuts. Verified on an isolated macOS arm64 worktree with typecheck, 203/203 tests in 60 suites, a signed versioned package and synthetic native panel regression in dark/light themes including restart and workspace navigation. Release v1.3.0 and other Wayfinder gates remain open; no production data or installation touched. See [panel acceptance evidence](v1.3-panel-acceptance.md).

## 2026-12-25 · Proposed v1.3.0 — planning only

All 63 owner interview decisions confirmed; see [decision record](v1.3-interview.md) and [Wayfinder map](https://github.com/llenn-collab/ll3nn.app/issues/16). Installed v1.2.0 remains unchanged. Resolve the open child decision tickets before implementation. Latest owner corrections supersede historical decisions: strict hierarchical Fibonacci spacing; project monogram identity, not thread color; keyboard switches panels while mouse may close both. No code, installation or production library changes.

## 2026-12-25 · Installed v1.2.0

Owner feedback #1–12 processed (#8 has no written request). Canonical ll3nn.app is v1.2.0, unchanged bundle ID and schema 8. Typecheck, 191 tests in 58 suites, packaged dark/light feedback checks, native release regression, packaged and installed canvas smoke, installed feedback checks and strict ad hoc signatures passed. The v1.1.0 rollback is retained in app/out/.retired-bundles.noindex/installed-ll3nn-v1.1.0-before-v1.2-4d40905.backup. Personal library was never opened by these tests. See [acceptance and vocabulary](v1.2-feedback-acceptance.md). Independent whole-app T3 parity issue #8 remains separate. Earlier checkpoints are historical.

## 2026-12-25 · Installed v1.1.0 — #10 resolved

The owner explicitly authorized local installation after #10. Implementation commit 5d5bdca on `upgrade/v1.1`. Canonical `/Users/llenn/Documents/ll3nn/ll3nn.app` is now v1.1.0 with unchanged bundle ID and strict signature verified. The v1.0.0 rollback is retained under `app/out/.retired-bundles.noindex` as `installed-ll3nn-v1.0.0-before-v1.1-5d5bdca-20261225-140501.backup`. Both installed Canvas and Universe fixtures passed; 185 tests/57 suites, typecheck, candidate native regression, migration and injected rollback passed. All test profiles were deleted; the personal library was not opened or modified. See [#10 evidence](v1.1-spacing-resolution.md). #8 remains open for independent upstream T3 parity sign-off. Earlier candidate checkpoints below are historical.

## 2026-12-25 · v1.1.0 release candidate

The pushed `upgrade/v1.1` branch implements the candidate with schema 8. See [acceptance evidence](v1.1-acceptance.md) and [Wayfinder](https://github.com/llenn-collab/ll3nn.app/issues/6). Six of eight child issues are closed (#7, #9, #11, #12, #13, #14). #10 and #8 remain open; do not install or declare release-ready until resolved. Original checkout and personal library remain untouched. The versioned development bundle is in `app/out/ll3nn-darwin-arm64/ll3nn v1.1.0.app`. Earlier checkpoints below are historical.

## v1.1 candidate · Wayfinder #13 · 25 December 2026

New tables start with ordinary cells and support separate row and column headers, rectangular merges, keyboard editing, spreadsheet paste, automatic or manual widths and handle reordering. Legacy widths and headers remain readable. Native portable, undo/redo and reopen tests passed. Fixture verification passed 134 of 135 tests with one sandbox socket failure. See [build notes](../app/docs/build-notes.md#2026-12-25--wayfinder-13--editable-tables) for implementation choices and outstanding Electron checks.

## Installed v1.0.0 · 24 December 2026

Based on 7faa7f6, the source for the v0.5.4 installation. The release keeps schema 7 and local.ll3nn.memory. The title bar reserves physical space for macOS window controls and shortens status actions at compact widths. Backup and sync cues open their own settings. A visible project filter can be cleared directly. Thread search scrolls with keyboard selection and ignores composition keystrokes. Text tools show active marks and account for interface zoom.

Typecheck and 116 tests passed, including migrations and rollback. The disposable round trip restored exact rows. The installer verified the ad hoc signature and ran the packaged canvas fixture including backup navigation, project filtering, search and Bold toggling. Full matched-state comparison, physical keyboard testing and broader workflow testing remain open.

## Previous v0.5.4 · 24 December 2026 — density correction

Thread Details uses the upstream hidden-heading grouping, no separate title/close row, 280px default width and 32px/13px rows. Combined Fit/origin and Section/text controls using source split-control parts; condensed workspace identity. Root remains 16px for T3 rem geometry; inherited legacy UI text is 14px. Sizing baseline 2 resets superseded baseline-1 size preferences to 100%, 16/14/13px and 256/280px sidebar/card, without altering authored elements or unrelated preferences. Canvas context menu uses Base UI with T3 contextMenuFallback.ts metrics (14px text, 28px rows), preserving full Material Actions via menu. Sidebar pointer context opens at pointer. Native same-fixture card 320×650 → 280×410, 3 → 0 visible section headings; both themes, 116 tests/44 suites, shell and canvas smoke, installed density test, strict signature and single Spotlight bundle verified. Evidence app/out/v054-density. Prior binary hidden in installed-ll3nn-v0.5.4-before-density.backup. Full matched-state fidelity across all surfaces remains open.

## Previous v0.5.4 · 24 December 2026 — projects and inline keybindings revision

Canonical bundle replaced at 15:49 IST. Projects and workspace membership, explicit settle/reopen, recent mixed workspace list and active Canvas working shelf implemented. Existing workspaces remain unassigned. Source T3 project monogram algorithm and locally generated palette colors; inline shortcut capture replaces the former edit modal. Defaults: 16px interface, 14px canvas, 13px code, 100% app zoom, 256px sidebar. Schema 7 retained; navigation metadata extended. Both new recordings and issue screenshots preserved locally. Source mapping and interactive catalogue extension, exact visual parity, multi-binding support and editable conditions remain open. Typecheck, 115 tests in 44 suites, packaged canvas smoke, native shell tests, strict signature and single Spotlight result verified. Prior binary retained as hidden e2c20b0 backup. Production library not accessed. Package rebuilt using locally installed matching Electron runtime after cache ZIP missing.

## Previous v0.5.4 · 24 December 2026 — reference and hardening revision

Current canonical binary has unchanged 0.5.4 display name/version and schema 7. Source-backed Settings route modal, responsive navigation, grouped fields, actual ThemeWireframe appearance modes, keybinding search/edit/reset dialogs, and agent/sync/storage control migration are live. Developer gallery removed from production; separate browser reference at [design-reference/README.md](../design-reference/README.md) indexes 18 families, 1,839 entries, 226 Settings files, 575 source excerpts, and the preserved original recording. Package archive verified free of developer reference and recording. Recovery boundary, local event-code diagnostics, renderer IPC command envelope validation, SQLite connection/lock/migration extraction and debounced camera persistence extraction shipped. Domain-level nested checks remain authoritative. CI configuration added but not run remotely.

Typecheck, 112/112 tests in 41 files, contract examples, exact-row fixture restore, packaged reference browser, native Settings dark/light and 900×650/560×420, keyboard palette, installed shell and canvas smoke, ad hoc strict signature and sole Spotlight canonical lookup passed. 10,000 item fixture benchmark repeated: 29.4 ms workspace read, 35.6 ms cold search, 7.7 ms warm search, 77.2 ms backup; 200 connections still take 9.30 s and heap increased from 116.6 to 137.0 MiB in one measurement. No broad speedup claim. Evidence: app/out/v054-hardening. Previous binary retained as hidden installed-ll3nn-v0.5.4-a4442dc.backup. No production library opened, no schema migration, no push.

Open: exact matched-state pixel comparison with running upstream, every dynamic T3-only runtime option, full workflow and editor migrations, deeper library/Workspace decomposition, exhaustive nested IPC validation and accessibility, physical clipboard and real crash recovery interaction, scale renderer frames, independent review/remote CI. Distribution remains deferred.

## Previous v0.5.4 baseline · 24 December 2026

Thread Details is the sole canvas-tool surface; closing it hides all canvas toolbar controls, without disabling canvas keyboard fit (F), zoom (+/−/0), pan or held-Z zoom. Removed duplicate legacy markup and styles, portal mount, duplicate Requests titlebar action when sidebar open, and T3-only placeholder shelves/Usage. Fit accounts for available viewport beside the floating card and visible section frames. Reused T3 Nightly stage artwork, ProjectMonogram, CollapsibleSectionHeader, menu/radio items and original Dialog components for section/material actions. Sidebar groups pinned workspaces once, supports Canvas/Universe folding, functional workspace menus and session-local search history. Source and database boundaries unchanged; user library not accessed. Typecheck, 103 tests in 35 files, native shell checks in both themes at 1280×800 and card bounds at 900×650/560×420, packaged canvas smoke and strict signature passed. Spotlight bundle-ID lookup returned only canonical ll3nn.app; previous version retained hidden as .backup. Evidence: app/out/t3-v054-evidence. Full matched-state T3 pixel parity, comprehensive workflow/dialog migration and physical input verification remain open.

## Historical v0.5.3 · 24 December 2026

Sidebar and Details layouts replaced with T3 source components and local state adapters. Command-B toggles the full sidebar outside editors. Canvas controls render inside the floating Thread Details card when open. Typecheck, 96 tests/35 suites, both-theme native shell tests, canvas smoke and installed strict signature passed. Spotlight bundle-ID query returned only the canonical ll3nn.app. No schema/core/main/preload changes or working-library access. Retired v0.5.1/v0.5.2 bundles are hidden in app/out/.retired-bundles.noindex with .backup extensions. Evidence: app/out/t3-v053-evidence (fixture captures). Reference CUA window was off-Space and stale; full same-state parity is not verified. Full upstream stateful Sidebar/ThreadDetailsPanel are not imported; their presentation components and adapters are used. Settled lifecycle, Usage and full T3 menu behavior remain incomplete.

## Historical v0.5.2 · 24 December 2026

Canonical ll3nn.app displays ll3nn v0.5.2, bundle identifier local.ll3nn.memory; schema 7 unchanged. Upstream T3 primitives and stylesheet are now integrated, including actual command palette, context chip, settings controls and adapted sidebar rows. Interactive prototypes: Settings → Design system. 94 tests in 34 files and typecheck passed; signed ARM64 package, installed canvas smoke and native gallery/keyboard interaction at 1280×800 (both themes), palette bounds at 900×650 and 560×420 passed on disposable libraries. No working-library access. Evidence: app/out/t3-v052-evidence. Full matched T3 screen/state parity is not yet certified; full editor, workflow and shell layout comparisons remain. Local source checkpoint d177b74 and verified v0.5.1 bundle under app/out/t3-v052-rollback provide rollback. See the [source map](../app/docs/t3-source-map.md).

## Historical v0.5.1 · 24 December 2026

One canonical ll3nn.app remains with display name ll3nn v0.5.1 and identifier local.ll3nn.memory. The app supports schema 7. Its installation did not require opening the working library. The [interface map](interface-map.md) defines control placement and canvas interaction choices. See the [ledger](../app/docs/build-notes.md) for evidence.

The v0.5.0 baseline was restored from ecaa3d9 (tree identical to 0e31000). v0.5.1 adds only version metadata, UI CSS/token changes and two design-contract tests. Typecheck, 89 tests, package signature and packaged canvas smoke passed. Core, main, preload and migrations remain identical to v0.5.0. Earlier migration/restore evidence remains applicable to that unchanged baseline. Physical Command-V, exhaustive T3 visual parity, scale profiling and independent review remain unverified. No release was published.

## Historical status through 23 December 2026

**As of 2026-12-23 — installed v0.3.0, schema 3; v0.4.0 schema-7 construction candidate; release verification underway.** Source release commit d9ca589; consolidation commit c904db0. This is the implementation-status authority, not a replacement for owner-approved product requirements. The [ledger](../app/docs/build-notes.md) contains test commands, results, decisions and exceptions.

## v0.4.0 construction status

- Owner decisions through Q225 supersede earlier deferred-scope statements only where specified in the [product brief](../bundle/product.md). The following v0.3.0 matrix is historical implementation evidence, not the new scope.
- Phase 0: baseline typecheck and 31/31 tests passed; fixture root/launcher, path guards, CLI subprocess and exact schema-3 restore implemented and verified (33/33 tests). Candidate package and ad hoc signature verified; Electron 45.8.2 native SQLite 3.54.1 opened an isolated fixture. No GUI certification or production replacement. No schema change.
- Source branch: construction/v0.4.0, application remote main baseline 2bd2cb7. Real working library, private archive and installed binary untouched. No knowledge sync configured or attempted. See ledger for evidence, remaining native and scale gates, and next action.
- Phase 1: shell, independent typography/preferences, zoom/fullscreen implemented; CUA packaged checks at 900×650, 1280×800 and fullscreen, both themes. Exact source fidelity/state matrix remains open. See [source map](../app/docs/t3-source-map.md).
- Phase 2: spatial operations, section hierarchy and connection presentation implemented in candidate schema 4; 50/50 tests, exact 11-table restore and signed isolated package. CUA section create/rename/collapse/lock/unlock verified; native drag, keyboard-only and undo/reopen matrix remains open. Candidate is not installed.
- Phases 3–7: working implementations of structured content and text sizing, Details/shortcuts/Trash, portable imports/exports, staged agent requests and encrypted manual sync. Automated coverage is passing; native and feature completeness gates remain open.
- Phase 8: recovered interrupted release work; expanded suite 85/85 in 32 files, typecheck, latest ARM64 package and strict signature, Electron native CLI, exact 13-table schema-7 round trip, disposable replacement/rollback, CUA keyboard creation/connection/group/undo/reopen, and same-machine 2500/10000 element native comparison. See [candidate handback](../app/docs/release-v0.4.0.md) for results and outstanding gates. No release or installation.

## Canonical location and safety

- Repository: `~/Documents/ll3nn`, main. App: `ll3nn.app`. Source: `app/`.
- Working library: `data/ll3nn-library.sqlite`; local backups: `data/backups/`. Both are ignored in Git. Do not use them for fixtures or publish them.
- Electron uses its normal macOS application-support locator to open the working library. Keep that directory; it is not a stale development folder.
- Data recovery during consolidation preserved all 18 workspaces and all original tables of the supplied database, including the owner-authored ll3nn Canvas. Prior databases are retained separately, not merged.
- The signed v0.3.0 package is the sole runnable app. Older binaries are retired; Git retains their source revisions. For rollback rebuild the intended revision and use a compatible **separate** backup, not a schema downgrade or overwrite.
- The T3 kit remains local at [its original relative reference path](../upgrade-handoff/T3%20Code/T3-Code-Design-Kit/AGENTS.md). The exact original design checkout and handoff ZIPs are preserved inside `private/archive/original-design-and-handoffs.tar.gz`; historical test-run files and fixtures are in `private/archive/historical-build-test-fixtures.tar.gz`. Both were verified entry by entry before retiring the expanded folders. They are private, not development inputs. The [visual report](../app/out/upgrade-evidence/visual-report.html) retains actual packaged renderer comparisons.

## Delivered versus still open

| Area | Present in v0.3.0 | Verification or scope remaining |
| --- | --- | --- |
| Local architecture | Electron 45.8.2, React 19.3.1, TypeScript, Tiptap 3.35.3, better-sqlite3 13.2.0, SQLite schema 3; typed IPC, local CLI/core | Development-only tar advisory unresolved; do not extract untrusted archives using vulnerable tooling |
| A: workspace recovery | Recoverable Universe/Canvas Trash, restore, Undo notification, paused reviews, stale token guard, MRU fallback | Exhaustive last-workspace UI/relaunch matrix not certified; no permanent workspace erasure |
| B: design | T3-derived sidebar, settings, palette, chips, review comparison, canvas styling, adjustable type and grid, reduced motion | Matched dark/light captures at 1280×800 and 900×650; no pixel-parity or full VoiceOver certification |
| C1: reliability | Atomic capture batches, idempotent request receipts, session binding, revision compare-and-set, pending-save protection | End-to-end injected save/drop failure during typing and mid-import navigation remains |
| C2: navigation | Persistent camera, fit, origin, center-preserving zoom, back/forward, pin/recent | Exhaustive viewport and interaction matrix remains |
| C3: editing | Rich text, groups, locks, marquee, nudge, alignment/distribution, edge anchors and editable explanations | Horizontal group resizing is intentional; mixed-media low/high zoom matrix remains |
| C4: find and reuse | Paged and filtered search, draft/shared grouping, preview, Pull with revision check | Real placement ghost absent; full results still materialized by IPC |
| C5: review | Explicit frozen Push, per-destination review, dependency blockers, conflict choices, combined wording, local undo | Bundle preview and all review corner cases need broader interactive coverage |
| C6: media | Browser references, offline originals, SHA-256 dedup/repair, independent crops, previews | Full C native Finder/Safari/Chrome repeat outstanding; orphan removal deferred |
| C7: backup | Daily changed-only backups, manual retention, restore inspection and return route | Automated restore diff, full disk/interrupted move drills outstanding |
| C8: scale | Cached search corpus/counts, measured heights and edge culling; 2,500/10,000 core fixtures profiled | 10k renderer stress, same-machine baseline renderer comparison and profiling remain |
| C9: release | Clean install, typecheck, 31/31 tests in 15 suites, ARM64 package and signature checked, offline packaged journey, separate restoration | Installer replacement cycle not yet exercised; no full C certification |
| D: later | No implementation in this release | Portability, complex workspaces, richer references, templates/rules; browser, sync and optional agents remain deferred |

## Documentation provenance

- Owner decisions through Q124 are in [product](../bundle/product.md), [knowledge](../KNOWLEDGE.md), [glossary](../bundle/glossary.md), [experience map](../bundle/design.md) and [architecture](../bundle/architecture.md).
- The [original plan](../bundle/execution-plan.md) and [upgrade plan](../bundle/upgrade-plan.md) record intended acceptance gates. Their historical checklists are not the current test log.
- The [earlier interview sketch](experience.md) is preserved as history, not current requirements. The original supplied source and archive preserve earlier wording.
- Exact upstream T3 specimens and source are not rewritten to fit ll3nn. They govern design review.
- Update this document and [handoff](../HANDOFF.md) when implementation status changes, and record evidence in the execution ledger. Keep owner-approved decisions distinct from implementation choices and untested assumptions.

## v1.1 · development checkpoint, not installed

Requests/Reviews unified in an isolated source worktree, with per-batch draft retention, ordinary capture partial approval, pending batch progression and rejected-addition redaction. Typecheck and 122 tests/46 files passed. See [checkpoint and open acceptance gates](v1.1-requests-checkpoint.md). Installed version remains v1.0.0, schema 7 unchanged.
## Design review · 25 December 2026

The [v1.1 interview](v1.1-interview.md) records owner-reported issues with the installed experience. Previous checks do not establish usability or T3 parity. No runtime changes.

Q227–230 set the v1.1 target. The installed app still uses separate Requests and Reviews dialogs and per-item decisions for captures.

Q231–234 define the intended unified review flow. Current direct multi-item capture uses diagonal offsets while accepted agent additions use proposed positions. See the [placement investigation](v1.1-interview.md#round-4--owner-decisions).

The owner reports excessive scale at 100%. [Shell styles](../app/src/ui/theme.css#L1) and [canvas camera scaling](../app/src/ui/Workspace.tsx#L234) need separate measurement. The perceived ratio is unverified.

[Thread Details inventory](v1.1-interview.md#thread-details--full-owner-list-from-the-board) compares the requested actions with the existing panel. Rejected entries currently remain in saved requests, contrary to the Q241 target.

Q246 requires persistent Groups. The current single group ID per placement cannot preserve inner groups when regrouping. Nested behaviour is proposed in Q247.

Tidy Selection is reported to have no visible effect. The current implementation positions individual placements with a fixed row step. The cause of the reported no-op is unverified. See [Round 7](v1.1-interview.md#round-7--group-behaviour--owner-decisions).

Q251–254 define the intended Tidy and Group behaviours. The current fixed grid does not infer rows or columns. [Round 8](v1.1-interview.md#round-8--owner-decisions) includes proposed verification cases.

The owner reports repeated dragging and manual Section enlargement before membership takes effect. The current drag target follows selection centre. Causation remains unverified.

Q266 delegates command ordering. The existing [command list](../app/src/ui/Shell.tsx#L215) interleaves creation, Settings, history and transfer actions. The [v1.1 order](interface-map.md#command-order) remains a design decision pending implementation.

Q274 source review found no matching T3 appearanceContrast or glassOpacity hooks in app/src. [Upstream findings](interface-map.md#contrast-and-glass-opacity) are reference evidence only. Visual parity is unverified.

Q280 calls for workspace justification in tables. Existing paragraph styles apply at 320px container width when enabled. Cells currently use left alignment. Q283 visual review is deferred.

Q285 supersedes the current empty-selection fallback in Workspace. Section creation requires selected material. See [Round 13](v1.1-interview.md#round-13--owner-decisions).

The [upgrade board coverage](v1.1-interview.md#upgrade-board-coverage) tracks interview decisions separately from verification. The current Requests form still offers feedback, superseded by Q296.

Q298 distinguishes swapping from insertion. [Round 16](v1.1-interview.md#round-16--owner-decisions--interview-closed-at-q307) records the approved gestures. No implementation is implied.

## Planning handoff · 25 December 2026

The [Wayfinder map](https://github.com/llenn-collab/ll3nn.app/issues/6) tracks planning after Q307. All eight prerequisite tickets start open. Q283 remains a parity investigation after functional decisions. Installation, schema and runtime evidence are unchanged.

## v1.3.0 source catalogue implementation (#23)

Pinned synthetic fixture manifest, source resolver replay, Developer Mode metadata inspector and local capture-pair validation infrastructure are implemented. See [catalogue evidence](../app/docs/t3-catalogue-v13.md). No visual parity, release or installation is claimed.

## v1.3 integrated candidate (not installed)

The isolated integration branch merges the eight issue implementations and verification gates. Typecheck and 298/298 tests across 77 suites passed, including typed endpoint preservation through normalization, undo/redo and portable import. The complete mutation solver, native header parity, full native interaction/traceability acceptance and release authorization remain open. See [integration status](v1.3-integration-status.md).

The v1.3.0 release-gate branch packages the integrated candidate. Migration and rollback passed with synthetic schema 8 data; 299 tests passed. Native parity is blocked (36 captures, 44 unresolved deviations). [Release gate](v1.3-release-gate.md).


## 26 Dec — architecture 01 root spatial authority checkpoint
Shared root collective/group/section translation, checked layout, nudge, Pull and single-item capture now use the existing solver via a common planning seam. 316 tests in 79 files and typecheck pass on the integration candidate. See [scope, evidence and remaining gates](v1.3-spatial-authority.md). #28, #16 and #26 remain open; no native acceptance or release claimed.


### Candidate 02 — connection lifecycle (2026-12-26)
Shared typed graph, live/historical nested-group transfer, conflict preview, explicit inheritance/archive and stale-review rejection implemented. Integration verification: 334/334 tests, 80 files; typecheck and phase-0 exact-row restore passed. See [v1.3-connection-lifecycle.md](v1.3-connection-lifecycle.md) for remaining acceptance; keep #21 open. Consolidate through #42 then #43, no individual constituent merges.
