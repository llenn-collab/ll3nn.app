# Current implementation and verification status

## Installed v0.5.0 · 24 December 2026

One canonical ll3nn.app remains with display name ll3nn v0.5.0 and identifier local.ll3nn.memory. The app supports schema 7. Its installation did not require opening the working library. The [interface map](interface-map.md) defines control placement and canvas interaction choices. See the [ledger](../app/docs/build-notes.md) for evidence.

Typecheck, 87 tests, migration coverage, fixture restoration and packaged and installed canvas checks passed. Physical Command-V, exhaustive T3 visual parity, scale profiling and independent review remain unverified. No release was published.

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
