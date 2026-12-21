---
type: upgrade-plan
layer: brief
access_tier: private
---

# ll3nn for Mac · Upgrade plan after v0.1.0

## Start here · Instructions for the implementation agent

This plan records the v0.1.0 upgrade scope. A and B have been delivered; C is a runnable v0.3.0 candidate with outstanding gates. Continue from the canonical repository at ~/Documents/ll3nn on main, using [current release status](../docs/current-state.md), [the execution ledger](../app/docs/build-notes.md) and the [feature map](feature-map.md). Use the [T3 design kit](../upgrade-handoff/T3%20Code/T3-Code-Design-Kit/AGENTS.md). The original supplied handoff is retained in the local archive.

**First deliver a working sidebar with safe deletion and recovery for both workspace kinds.** Establish the visual baseline below before editing. Complete A, demonstrate it in a packaged Mac build, then carry on through B and C in separately testable increments. Keep D as a ranked backlog. Record results and exceptions in the execution ledger after each increment. Do not spend another round interviewing about reversible details.

**Owner feedback, 21 December 2026.** Most of the app works well. A Universe or Canvas cannot be deleted. The design falls short of the requested T3 experience. These are the priorities. Release labels, interaction details and scope below are engineering recommendations. Permanent destruction, retention changes and new network features remain outside this pass.

Preserve the [product](product.md), [journeys](design.md) and [architecture](architecture.md). One private offline library, no required AI, no Swift, no automatic reorganization. Both workspace kinds keep equal tools. Only whole boxes have identity. Preserve the independently testable core and current stack. Keep the editor usable between increments.

## Evidence and baseline

Source paths below are relative to app/. Findings come from static inspection. The previous agent reported 18 passing tests and Mac trials. Reproduce those results before claiming them for another build. No live visual comparison or fault injection was performed for this plan.

| What the current code does | Consequence to address |
| --- | --- |
| src/ui/Sidebar.tsx binds the ellipsis to Rename. src/core/schema.ts has placements.deleted and no workspace trash state. | A menu alone cannot implement deletion. Forks, commits and proposals reference workspace IDs. |
| src/ui/tokens.css credits T3. theme.css reproduces the chip gap and hover underline but adds independent controls, colors and shadows. ContextChip.tsx specifies a 14px icon where the kit uses 1em. | There is real reuse. Prove the result at multiple text sizes and in context. |
| Shell.tsx offers search twice. Workspace.tsx uses plus for capture, text and zoom. Reset zoom also resets x and y. | Simplify the chrome and separate changing scale from returning to origin. |
| Shell.tsx calls proposals during render, slices search after 100 results and offers a drop Retry that only dismisses the error. src/preload.ts uses synchronous command IPC. | Fix the misleading recovery action and expose all matches. Measure main-thread work before changing persistence. |
| Workspace.tsx estimates visible height from serialized text, maps all connections and uses fixed vertical offsets. src/core/search.ts scans placements. | Profile long documents, images and connected scenes, including cases where only an edge is visible. |
| The build ledger records horizontal group scaling, retained originals and inventory-level restore inspection. | Make limits clear and test improvements with representative libraries. |

### Before edits

1. Record branch, version, schema, clean/dirty state and package identity. From app/ run npm run typecheck and npm test. Use LL3NN_TEST_LIBRARY with a disposable absolute SQLite path and isolated settings, media and backup folders. Verify isolation before fault tests. Never test against the owner's live data or change their backup destination.
2. Build a reusable fixture with two Universes, two Canvases, a fork, duplicate and long names, one shared box with divergent drafts, a reference, a cropped offline image, a connection, a pending dependent Push, an item in a bin and a commit. Add a separate empty library.
3. Capture the existing packaged UI with that fixture. Keep before/after files private. Save a restorable copy of the fixture and record IDs, revision contents, image byte hashes, links, pending states and counts for comparisons. Verify the pre-upgrade backup path in src/core/library.ts.

## A · v0.1.1 · Delete and restore a workspace

### What the owner should experience

- Hover or focus a sidebar row and open …, right-click the row, or use the keyboard menu. Offer Rename and Move to Trash… with the destructive action separated. Provide the same action through ⌘K, searchable by “delete”, with the target named. Keep item Delete scoped to the canvas selection. Right-clicking an inactive row must target that row without navigating.
- Show the kind and exact name, affected placements and pending reviews. Example copy — “Move Canvas ‘Trip notes’ to Trash? Its 12 items and history stay recoverable. Two reviews will pause. Copies in other workspaces stay available.” Cancel is safe by default. Escape cancels and returns focus. Recheck the impact if data changed.
- On success remove the row, show “Trip notes moved to Trash” with Undo and expose **Workspace Trash** in the fixed sidebar footer and palette. Keep it reachable when collapsed or empty. Leave an unrelated active workspace alone. For the active one select the last available workspace or show New workspace and Open Trash. No automatic replacement workspace.
- Trash lists kind, name, deletion date and Restore with search. Restore the original ID and content, with an Open action. Disambiguate matching names without overwriting either. Undo invokes the same restore operation. Keep this separate from per-workspace item bins and editor ⌘Z. No expiry, purge or disk-space claim.

### Implementation sequence

1. **Storage.** Add nullable trashedAt to workspaces via the next numbered migration, update migrations/, src/core/schema.ts and the upgrade chain in library.ts. Check positional inserts, fresh databases, older snapshots, schema version and backup change tracking. Use a transaction for state and active preference. Make repeat trash/restore safe. Keep all related rows, original bytes, fork ancestry, bins and commit snapshots.
2. **Core.** Add impact, trash, list trashed and restore operations in library.ts and commands.ts. Expose them through the existing bridge and CLI where supported. Distinguish active access from historical lookup centrally. Reject stale commands against trashed workspaces even by ID. Allow read-only recovery metadata. Validate both ends of cross-workspace actions.
3. **References and reviews.** Exclude trashed entries from active search locations, mentions, source/destination lists, forks, navigation and actionable counts. Keep chips readable with “In Trash” and a recovery route. Do not rewrite stored documents. Preserve shared revisions in other workspaces. Derive paused status when either endpoint is in Trash. Show why in the surviving workspace. Block acceptance, update and dependent application while paused. Restore eligibility only after checking both endpoints, dependencies and versions. Never auto-accept, reject or resend.
4. **UI.** Wire Sidebar.tsx, Shell.tsx, CommandPalette.tsx, ContextChip.tsx, Review.tsx and Recovery.tsx. Flush edits first and block on save failure. Invalidate open previews and stale selections, camera navigation entries and dialogs as needed. Guard late drop completions and history operations against resurrecting hidden rows. Clear stale active IDs on launch. Keep unrelated undo stacks intact.
5. **Recovery.** Include Trash in backups and restore summaries. Verify restoration into a separate library offline. If migration fails, preserve the original and surface a recoverable error. For rollback use the previous binary with its matching pre-upgrade copy. Keep the newer library separately to protect subsequent edits.

### Pass before moving on

| Exercise | Required result |
| --- | --- |
| Cancel, inactive row, active row, last workspace, repeat operation, quit/relaunch, restore | Correct target and focus every time. Empty state can recover. No duplicate rows. Run for both kinds. |
| Trash a source with active borrowers, fork, chips and a pending chain. Trash the destination too. Restore in reverse order. | Borrowed material still opens. No hidden search hits or executable paused requests. Chips resolve again. Review resumes only when valid. |
| Clear an item bin, then restore a workspace from Trash | The two operations remain independent. Commit recovery still works. |
| Force failed save, failed migration, interrupted transaction, missing backup drive and stale command | No partial deletion, silent discard or false success. Retry succeeds once. |
| Upgrade fresh, v1 and v2 fixtures, back up while trashed, restore separately, reopen offline | Compare IDs, drafts, links, crops, media bytes, bins, commits and proposals. Run SQLite integrity and foreign key checks. |

Add core, migration, shell and full journey regression tests alongside tests/migration.test.ts, recovery.test.ts, shell.test.tsx and journey.test.ts. Demonstrate the real Mac menu, keyboard route and relaunch with sample data.

## B · v0.2 · Make the T3 design visible

Start the sidebar portion in A. Then finish one complete scene before propagating components. The target scene is a long sidebar, one selected Canvas, a focused multiline text box with an inline Universe chip, and a pending review. The eye should land on the writing. Preserve the full movable surface.

### Use the supplied references

Read the [kit entry](../upgrade-handoff/T3%20Code/T3-Code-Design-Kit/AGENTS.md), [reuse guide](../upgrade-handoff/T3%20Code/T3-Code-Design-Kit/REUSE-GUIDE.md) and [source alternatives](execution-plan.md). Open each relevant family contract and specimen. The kit is a reference archive. Keep applicable licenses and ll3nn identity. Do not ship the archive. The extraction has 37 missing indexed paths. Use verified alternatives in the original plan and record other gaps explicitly.

| Order and kit family | Deliverable and acceptance |
| --- | --- |
| 1 · 00, 05, 17 foundations and shell | Compare computed typography, density, icons, strokes, border contrast, focus, shadows, menus and overlays. Replace scattered overrides with scoped roles. Share icon buttons, menus, dialogs, tooltips and focus handling. Keep native traffic lights and drag zones usable. Verify editor styles remain isolated. |
| 2 · 02 sidebar | Compare Sidebar and SidebarThreadRow. Preserve the 52px header and 16rem starting width with 13rem minimum as in the brief. Align row baselines, disclosure, action slots and selected/hover states. Keep footer fixed. Reveal actions without shifting labels. Show full names on demand and identify collapsed rows. Persist width and folds. |
| 3 · 06, 07 editor and chips | Follow ContextChip source for 1em icons, baseline, semantic ink, ellipsis, hover underline, focus and distinct preview variant. Test @ insertion, keyboard activation, rename, copy/paste, missing and trashed targets, wrapped lines and undo. No line-height jump. |
| 4 · 03 settings and 04 palette | Match grouped rows, navigation, control alignment, search results, key hints and empty states. Include real shortcut help and library status. Keep labels accessible in compact mode. Restore focus and camera on dismissal. |
| 5 · 11 review and recovery | Adapt comparison panes and status cues. Show original, local and proposed wording with readable differences and named destinations. Stack at narrow widths. Preserve selection and scroll when inspecting evidence. |
| 6 · ll3nn canvas | Keep one visible search entry plus ⌘K. Distinguish text, media and zoom icons. Keep frequent placement tools near the canvas, show selection actions only when relevant and place formatting near the text without covering it. Keep grid intensity adjustable. Retain discoverable Pull, Push, history and recovery. |

**Visual proof required.** For each row save the kit specimen, old app and new app at matching scale, theme and comparable bounds. Record source path, measured reference and app values, intentional differences and unresolved gaps. Overlay equivalent controls or crop side by side. Compare the actual packaged build at 1280×800 and 900×650 or the supported minimum, in light and dark, plus system theme switching. Exercise hover, focus, disabled, active, empty, long labels, errors, reduced motion and increased text size. Verify keyboard traversal, Escape, focus return, VoiceOver names, contrast and zero clipped or overlapping actions. Capture interactions for resizing, chip preview and opening a review. A token import or passing unit suite cannot establish visual parity.

## C · v0.3 · Improve everyday work and reliability

Work down this list. Each row should produce a usable change and a regression test. Move any reproduced loss of edits or incorrect writes ahead of cosmetic work immediately.

| Priority | Work | Proof |
| --- | --- | --- |
| 1 · Save and drops | Separate unsaved edits from unrelated errors. Make Retry replay the failed operation safely or offer “Choose file again” when the payload expired. Bind async completions to the originating library and workspace. Prevent stale retries overwriting newer text. | Fail a drop during typing, switch workspaces mid-import, retry twice, then reopen. No duplicate, lost edit, false Saved label or wrong destination. |
| 2 · Navigation | Remember camera per workspace across restarts, validate library identity, add Back/Forward, Fit selection, Fit all and Return to origin. Make 100% preserve viewport center. Offer recent and pinned workspaces for long lists. | Follow a chip, inspect a search result and return to the same view. Sidebar resize and reopening leave world coordinates intact. |
| 3 · Editing and arrangement | Surface shortcuts, add keyboard nudge, marquee selection, contextual menus, alignment and distribution for selected items. Show locks and group bounds. Clarify horizontal group resize or implement deliberate two-axis scaling with legible text. Improve edge anchors and editable explanations. | Test at low and high zoom, with mixed media, locked elements and multiline text. Undo each gesture once. Typing shortcuts never move or trash objects. |
| 4 · Find and reuse | Replace the silent 100-result cutoff with count and paging. Separate commands, workspaces and material, add kind/workspace filters and highlight matches. Preserve identity grouping, labeled drafts and preview before placement. Show a placement ghost and re-preview stale sources. | Reach result 101. Two identical independent boxes stay distinct. Cancel leaves content unchanged. Source edits during Pull cannot silently replace the preview. |
| 5 · Review | Show incoming/outgoing counts, per-destination status, changed prerequisites, blockers and next action. Preview the exact frozen selection and affected connections before Push. Explain local draft versus shared state and combined wording returning for approval. | Repeat Q117–124 with three destinations. Earlier accepters remain unchanged, dependencies block correctly and undo creates only a local draft. |
| 6 · Media | Show URL-only, available offline, missing and retry states. Support locating a missing original with identity checks, crop reset, source inspection and cache size. Report storage by originals versus previews. Defer orphan removal until references across history and Trash are proven. | Drop from Finder, Safari and Chrome, reuse twice, crop independently, clear previews and reopen offline. Retained originals survive. |
| 7 · Backup confidence | Show unobtrusive setup when no folder is chosen, last successful backup, next eligibility, failures and reconnect/retry. Expand restore inspection to sample actual content and differences before switching. Add an explicit return route to the previous library. | Simulate missing drive, full disk, interrupted move, corrupted copy and cancel. Verify daily changed-only scheduling, five automatic copies, manual retention and separate restoration. |
| 8 · Scale | Profile render-time proposal reads, synchronous IPC, repeated search scans, text serialization, edge drawing and media decoding. Cache counts on changes, measure bounds, cull edges correctly and page heavy reads where profiles justify it. Preserve ordered writes. | Re-run the 2,500-box fixture plus 10,000 mixed items and a dense connected area. Compare cold/warm open, typing p95, pan frame times, search, memory and backup duration on the same Mac. Check offscreen tall items and crossing edges. |
| 9 · Maintainability and release | Extract focused components from dense Shell and Workspace handlers as touched. Keep typed operations, executable migrations and packaged tests aligned. Recheck the reported development tar advisory, update compatible tooling and verify Node and Electron SQLite builds. | Clean lockfile install, typecheck, full suite, dependency reports separated by runtime/dev, ARM64 packaging, local signature check, launch and rollback rehearsal. Record unresolved limitations. |

The prior report's 6.39 ms sparse and 7.83 ms dense typing p95 are historical synthetic observations. Recreate the harness and record hardware, fixture, repetitions and percentile method. Compare changes against a same-machine baseline. Investigate regressions before expanding scope. Do not treat these numbers as capacity guarantees.

## D · Later candidates in recommended order

1. **Portability** — export selected work or an entire workspace with human-readable text, media and a machine-readable manifest. Round-trip IDs, positions, links and missing references in a separate library. Distinguish export from disaster recovery.
2. **Complex workspaces** — named views, optional minimap, manual sections, backlinks, compare a fork beside its source and inspect commit differences. Validate with a real large project before adding permanent controls.
3. **Richer references and capture** — extend chips to stable box, image and link targets, then evaluate local video, captions and storage costs. Keep whole-box ownership.
4. **Repeated work** — opt-in templates, rules and calculations only after observing repeated manual tasks. Keep the Q114 research browser, device sync and optional agents separate from these releases. No background observation, publishing or collaboration.

## Completion report for each release

Return commit and checkout, changed behavior, runnable package location, exact commands and results, fixture and migration versions, before/after evidence, known gaps, rollback location and the next highest-priority issue. Repeat the offline Universe → Canvas → edit → Push → mixed review → undo → quit → reopen → backup → separate restore journey. Report untested paths plainly. Keep the existing installation and real library untouched during verification.

[Related topics](feature-map.md)
