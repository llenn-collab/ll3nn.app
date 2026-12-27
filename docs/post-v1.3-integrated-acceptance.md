# Post-v1.3 integrated candidate acceptance

**Release preparation update, 2026-12-27:** PRs #54–72 are merged into main; the latest GitHub release remains v1.2.0. v1.3.0 publication is pending. The following engineering evidence records the earlier candidate checkpoint. The follow-up release preparation corrects the native app icon, adds the human-facing README and [changelog](../CHANGELOG.md), and passes 372/372 tests and actual bundle-icon rendering.

**Engineering gate:** passed, 2026-12-27. **Owner release acceptance:** pending.

The candidate integrates all 17 approved implementation increments, through PR #71 (source checkpoint 9047a26). This is an unmerged source candidate; the disposable signed macOS bundle retains version 1.3.0 and uses schema 10. It is not a released or installed patch. Installed v1.3.0/schema 9 remains untouched.

## Verified requirements

| Area | Evidence |
| --- | --- |
| Retired Fibonacci movement | Runtime state, mode, shortcuts and settings removed; obsolete preference keys ignored without dropping valid preferences. |
| Compact chrome | 16/16 native combinations of 75/100/125/150% app zoom, light/dark and sidebar open/closed; 40 CSS px titlebar, centered traffic lights, project color and enabled hit targets. |
| Section and measurement controls | Native Option-only overlay rounds 12.6 to 13, clears on release, no geometry mutation. Section gear shows Title, Color, Parent section, Save and Delete. Renderer tests cover blur, color, protected/collapsed state and field absence. |
| General | Existing startup/workspace/project/capture/camera/panel and preview/browser routes tested with real commands; no new navigation model. |
| Simple tables | Native 64-choice centered picker, exact cell activation, arrows, insertion, newlines, resize and Undo. Synthetic rectangular ClipboardEvent persists; wrapped row height 176.390625 vs 32.5, column 360, no clipping. Legacy metadata retained, conversion deferred. |
| Typography and Special | Schema 10 role storage, inherited styles and previews, code conversion confirmation, role Undo, palette/markers, exact four settings groups. Native Bash selection, multiline edit, cursor 19, IME, dark/light syntax colors. |
| Spatial rhythm | Native gaps 13 at .5/1/2 zoom, locked anchor unchanged, body edit height 48 to 247.265625 and exact downstream shift 199.265625, directional gaps 21/8, project override 34.0015625 and reset 21.0015625; other project unchanged. Core tests cover atomic reflow, conflict rejection and Undo/Redo. |
| Duplicate | Native locked-root duplication creates 3 placements, 2 nested sections and 2 internal edges, independent identities and unlocked copies, selects new root; originals unchanged; Undo/Redo atomic. Injected failure rolls back. |
| Navigation regressions | Existing native panel suite passes dark and light: panel transitions, Requests fallback, workspace switch and process restart. Full suite covers project navigation, sidebar menus/status, lifecycle and panel selection. Sidebar implementation unchanged. |
| Compatibility | Actual schema-9 baseline source creates fixture; migration 9→10 preserves legacy rows, revisions and historical commit JSON. Old baseline refuses migrated library with unchanged file hash. Two reopens and restored schema-9 backup pass; full suite covers portable graph/role/legacy-table and encrypted recovery roundtrips. |

## Reproduction and local evidence

Run from app/ using the repository disposable fixture launcher. No personal-library data, system clipboard, live sync or production installation used.

- npm run typecheck — exit 0.
- npm test — 371/371 tests, 99/99 suites, exit 0.
- Strict codesign verification of the fresh uninstalled fixture bundle — exit 0.
- For each script below: node scripts/with-test-library.cjs -- node scripts/SCRIPT.cjs 'out/ll3nn-darwin-arm64/ll3nn v1.3.0.app'. The schema compatibility script requires no bundle argument; the existing panel script additionally receives dark or light.

| Script | Result and local-only evidence directory |
| --- | --- |
| post-v13-compact-header | 16/16; /private/tmp/ll3nn-compact-header-M5Yzb2 |
| post-v13-simple-table-native | pass; /private/tmp/ll3nn-simple-table-93UO3x |
| post-v13-table-controls-native | pass; /private/tmp/ll3nn-table-controls-LzVuqn |
| post-v13-code-typography-native | pass; /private/tmp/ll3nn-code-typography-QgU3xX |
| post-v13-rhythm-native | pass; /private/tmp/ll3nn-rhythm-1ULWT7 |
| post-v13-duplicate-native | pass; /private/tmp/ll3nn-duplicate-Tq0lad |
| post-v13-controls-native | pass; /private/tmp/ll3nn-controls-t1Y6GQ |
| v13-panels-native | pass in both themes |
| post-v13-schema-compat | SCHEMA_COMPAT_VERIFIED: baseline 9, migrated 10, olderAppRefused true, unchangedHash true, reopens 2, backupRestore 9, legacyRowsAndCommit true |

Synthetic screenshots and reports remain local, not committed. Earlier per-increment screenshots inspected by the implementing assistant; final owner visual review remains separate.

## Review boundaries and decisions

- Navigation/sidebar redesign, lifecycle redesign, heading navigation and legacy table conversion remain deferred. No navigation prototype runtime code or new dependency/package-lock change.
- Existing application release version not incremented. Candidate source uses an additive schema migration; rollback requires the verified pre-upgrade backup, not opening schema 10 with the older app.
- Engineering defaults for owner review: subtype markers and pastel treatment, table primary action, General default choices, horizontal role gap 21 and geometry tolerance 1 world unit; independent magnetic attraction 9 screen px even when ordinary alignment is off. Multi-unit grid bands use maximum constituent pair gaps to avoid overlap. Offscreen envelopes are estimates, particularly for complex wrapping. Protected/colliding runs warn and avoid unrelated moves; scoped profile changes are transactional settings changes, not global workspace Undo.
- Code syntax highlighting is local lexical highlighting, not a parser or execution engine. Exact-member duplication keeps surviving group/section context and refuses protected ancestors; whole copied groups unlock.
- Author self-review only; no independent external agent, cross-vendor reviewer or alternate runtime. No merge authorization implied by PR publication.

## Release authorization checklist

- [x] All 17 implementation increments published as stacked, unmerged PRs #55–71, following approved baseline #54.
- [x] Integrated automated tests, signed native fixture checks and migration/rollback compatibility.
- [x] Governing documentation reconciled to candidate status.
- [ ] Owner visual and functional acceptance of the candidate and engineering defaults.
- [ ] Owner authorizes merge and selects the actual patch release version.
- [ ] Separate authorization and release gate for production installation/migration or sync.

[Plan index](superpowers/plans/2026-12-27-post-v13-index.md) · [Architecture](post-v1.3-patch-architecture.md) · [Current state](current-state.md)
