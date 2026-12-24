# ll3nn 0.4.0 — candidate handback

23 December 2026. ARM64 macOS. Schema 7; additive migrations from earlier versions. The candidate is for isolated review, not a certified public release. The installed v0.3.0 app and working library remain unchanged.

## Changed behavior

- Independent SF Pro interface/canvas sizing, Menlo code, searchable Settings, view zoom, fullscreen and Details panel.
- Spatial selection, snapping, grouping, sections, lock protection, connection presentation, automatic prose sizing and structured tables/checklists/code.
- Unified Trash and independent opt-in retention; permanent deletion previews preserve historical copies.
- Versioned portable documents and smart paste with placement preview; see [interchange and agent contracts](../contracts/README.md).
- Scoped local CLI/MCP, frozen requests, material proposals, partial acceptance, revisions and explicit stale-base review; exclusive writer coordination.
- Manual encrypted knowledge sync with scoped portable metadata, progress, verified snapshots and separate recovery; no automatic upload.

## Verification

| Check | Observed outcome |
| --- | --- |
| Source | Fresh typecheck exit 0; 85/85 tests, 32 files, exit 0 |
| Migration/recovery | Schema 7, exact rows across 13 tables; isolated CLI subprocess rejection; interrupted migration and low-disk tests |
| Package | ARM64 Forge package built; strict ad hoc signature verification; Electron 45.8.2 / SQLite 3.54.1, schema 7, integrity OK; packaged owner CLI ran sample/list |
| Recovery rehearsal | Disposable replacement, injected replacement failure, successful migration and rollback to separate unchanged schema-3 copy |
| Native UI | CUA captures and step reports: typography light/dark, 900×650 and 1280×800, fullscreen, table/code/checklist, Details, Requests/Push, agent/sync Settings, import preview and confirm; keyboard create, connect, group, undo/redo, discard empty and reopen verified by accessibility and fixture rows |
| Scale | Identical schema-3 fixtures (2500 and 10000 elements), same machine; baseline/candidate open, zoom, fit, search passed. See timings below. |
| Knowledge | Disposable bare Git recovery, wrong key, tampering, missing object, quota, divergence, interrupt before upload, later edits pending, fresh profile restore. No live remote or real Keychain access. |

CUA wall-clock measurements include driver overhead and AX traversal; not renderer frame timings. Main process RSS is not total renderer memory.

| Action | Baseline 2500 ms | Candidate 2500 ms | Baseline 10000 ms | Candidate 10000 ms |
| --- | ---: | ---: | ---: | ---: |
| Open | 780 | 741 | 745 | 720 |
| Zoom in/out | 1765 | 1773 | 1736 | 1728 |
| Fit | 1262 | 1244 | 1216 | 1225 |
| Search | 1944 | 1934 | 1928 | 1958 |
| Final main process RSS (MiB) | 236 | 248 | 288 | 301 |

Origin AX lookup did not consistently find the control at scale (both baseline sizes and candidate 2500); not a pass. Candidate main-process RSS increased about 5% on these runs. Renderer frame, pan, marquee and typing profiles remain unverified at scale.

## Review, installation and rollback

The local package is `app/out/ll3nn-darwin-arm64/ll3nn v0.4.0.app`; evidence is in app/out/v040-evidence/release. These local ignored paths are not GitHub artifacts. For tests use the [fixture launcher](../../README.md) and explicit disposable library. Do not open a real library with this candidate during development. The package uses an ad hoc signature, not Developer ID signing or notarization.

Before an authorized production migration, make and verify a separate schema-3 backup. Keep the previous application bundle and backup until the new application has been accepted. Restore the old application with a separate compatible backup if necessary; never run the old version against a migrated database or downgrade schema 7 in place. The replacement/rollback rehearsal used copies, not the actual installed bundle.

## Remaining release gates

- Exhaustive source-matched T3 comparison, including focused/hover/disabled/overflow states and rendered font verification; not pixel-parity certification.
- Full pointer and keyboard journeys across both workspace kinds, native Finder/browser media drops, injected save/drop/navigation failures, and simultaneous agent/GUI editing checks.
- Full renderer pan, marquee, typing and memory/idle profiling at scale; current wall-clock evidence does not establish frame performance.
- Independent security/code review and final owner review; no live personal sync or installation. Native real Keychain and private GitHub configuration must be owner actions.
- Complete missing or partially verified feature details against the governing Q225 brief; do not mark the release publish-ready solely from a green test suite.

See the [execution ledger](build-notes.md) for exact paths and resumption details.
