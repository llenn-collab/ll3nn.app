---
type: execution-plan
layer: brief
access_tier: private
---

# ll3nn · Mac v1 implementation plan

**Historical implementation reference (before v0.1.0).** The four milestones have been implemented. Consult [current release status](../docs/current-state.md) and the [upgrade plan](upgrade-plan.md) before selecting work. The checklist below records the original acceptance intent, not the live task queue.

**Goal** — Get a private, offline Mac app into the owner’s hands. First ship a runnable editor with sample data. Then prove the full Universe → Canvas → Universe journey. Protect real work before switching to everyday use.

**Direction · 2026-12-21** — The owner ended the design interview and delegated gaps to engineering judgment. The schedule below is an execution order. Stack, scope boundaries and interim controls are working defaults. Change them when use or measurements justify it. At the time of this original plan, no app had been built.

**Architecture** — Use one TypeScript core from both a command-line tool and the desktop app. Let the main process own the local library. Expose a small typed API through an isolated preload bridge. Keep Node and arbitrary filesystem access out of the renderer. No account, server, analytics, AI integration or network dependency for local work.

**Stack** — Electron Forge, Vite, React, TypeScript, SQLite via better-sqlite3, Vitest. Use HTML boxes and SVG connections with viewport culling. Start with one active Tiptap editor. This prioritizes fast iteration in one language and selectable text. Accept Chromium’s footprint for now. Exercise the native SQLite module in the packaged app immediately. See the [tradeoffs](architecture-options.md).

## Execution inputs · 2026-12-21

Start with this plan. Keep the [product rules](product.md), [interaction examples](design.md), [terms](glossary.md), [engineering checks](architecture.md) and [design kit](../upgrade-handoff/T3%20Code/T3-Code-Design-Kit/AGENTS.md) available during implementation. The feature map indexes the complete scope. Use the current working tree for subsequent milestones. A fresh chat needs the files, since paths alone cannot provide them.

**Owner direction** — Follow T3 Code’s desktop design and interactions throughout ll3nn. Keep navigation on the left and give the entire remaining area to the movable canvas. Let the owner put text anywhere. Preserve all existing product behavior and deferrals. The mappings below are implementation defaults.

| Surface | Use the kit directly as reference | Adaptation for ll3nn |
| --- | --- | --- |
| Window and controls | [00 foundations](../upgrade-handoff/T3%20Code/T3-Code-Design-Kit/00-shared-design-system/README.md), [05 primitives](../upgrade-handoff/T3%20Code/T3-Code-Design-Kit/05-primitives-and-icons/README.md), [17 shell](../upgrade-handoff/T3%20Code/T3-Code-Design-Kit/17-app-shell-windows-and-overlays/README.md) | Use semantic theme tokens, typography, icon geometry, spacing, borders, overlays, focus and motion. Keep native Mac window controls and ll3nn branding. |
| Left sidebar | [02 sidebar](../upgrade-handoff/T3%20Code/T3-Code-Design-Kit/02-nightly-sidebar/README.md) | Start at 16rem with a 13rem minimum subject to type size. Preserve the 52px titlebar, scrolling list, selection, hover actions and fixed footer. Offer search, new workspace, Universes, Canvases and Settings. Resize or collapse without moving authored content. |
| Inline references | [07 ContextChip](../upgrade-handoff/T3%20Code/T3-Code-Design-Kit/07-inline-context-styling/README.md), [06 editor](../upgrade-handoff/T3%20Code/T3-Code-Design-Kit/06-composer/README.md) | Use the inline icon and label inside text, including hover underline, keyboard focus and unresolved states. Use the separate bubble variant for previews. Pick an existing workspace with @. Extend to boxes, images and links as they land. |
| Preferences | [03 settings](../upgrade-handoff/T3%20Code/T3-Code-Design-Kit/03-settings/README.md) | Open via footer or ⌘, with section navigation, grouped rows and responsive controls. Start with working appearance settings. Add shortcuts, library and backups as implemented. Close back to the same canvas. |
| Commands and review | [04 palette](../upgrade-handoff/T3%20Code/T3-Code-Design-Kit/04-command-palette/README.md), [11 review](../upgrade-handoff/T3%20Code/T3-Code-Design-Kit/11-source-control-diffs-and-reviews/README.md) | ⌘K searches commands and later content. Reuse review patterns for proposals and comparisons. Keep developer tools, agents and chat out of the canvas. |

Read [reuse guidance](../upgrade-handoff/T3%20Code/T3-Code-Design-Kit/REUSE-GUIDE.md) and the selected family’s CONTEXT.md. Prefer source for behavior, tokens for styling and rendered specimens for comparison. Scope imported styles to prevent editor resets. Preserve applicable notices. Do not bundle the kit into the app.

**Source gaps** — 37 indexed paths are absent in this extraction. Verified identical copies exist for [Sidebar](../upgrade-handoff/T3%20Code/T3-Code-Design-Kit/02-nightly-sidebar/original-source/components/Sidebar.tsx), [SidebarThreadRow](../upgrade-handoff/T3%20Code/T3-Code-Design-Kit/02-nightly-sidebar/original-source/components/sidebar/SidebarThreadRow.tsx) and [SettingsPanels](../upgrade-handoff/T3%20Code/T3-Code-Design-Kit/03-settings/original-source/components/settings/SettingsPanels.tsx). Use [ContextChip](../upgrade-handoff/T3%20Code/T3-Code-Design-Kit/07-inline-context-styling/original-source/apps/web/src/components/ContextChip.tsx) directly. For missing CommandPalette.tsx and ComposerPromptEditorTiptap.tsx use the family specimens, recipes and available source. Check fidelity on the Mac before claiming parity.

## Start here

Work in a new `app/` directory beside the brief. Keep user data outside version control. In the consolidated local repository, the ignored data/ directory is the working library location. Use one implementation session at a time. For each task write the named failing test, implement the smallest passing behavior, run the checks and save a focused change. Keep a runnable build after each milestone. Record what ran, what failed and the next unchecked task. Skip cosmetic refinements unless they prevent use.

| Proposed path under app/ | Responsibility |
| --- | --- |
| `src/core/library.ts`, `migrations/001.sql` | Open and migrate a specified library, enforce foreign keys, commit writes atomically |
| `src/core/commands.ts`, `review.ts`, `history.ts` | Apply typed edits, review rules and session undo without importing Electron |
| `src/cli.ts`, `src/main.ts`, `src/preload.ts` | Headless runner, desktop lifecycle, validated commands and reads |
| `src/ui/Shell.tsx`, `Sidebar.tsx`, `Settings.tsx`, `CommandPalette.tsx` | Fixed chrome, workspace switching, preferences and keyboard commands |
| `src/ui/theme.css`, `ContextChip.tsx`, `referenceNode.ts` | Scoped kit tokens, accessible references and Tiptap serialization |
| `src/ui/Workspace.tsx`, `TextBox.tsx`, `Review.tsx` | Camera and placements, active editor, proposal comparison |
| `src/core/search.ts`, `media.ts`, `backup.ts` | Local lookup, managed originals and previews, consistent snapshots |
| `tests/`, `fixtures/` | Disposable libraries, journey tests, failure injection and generated large scenes |

## 1 · First runnable Mac build

- [ ] Create the Forge Vite TypeScript project with React in `app/`. Pin the working Node version and lockfile. Provide `npm start`, `npm test`, `npm run typecheck`, `npm run cli --` and `npm run package`. Rebuild native dependencies for Electron and keep the CLI and tests on a compatible Node build. Run both against a temporary database to catch binary incompatibility early.
- [ ] In `tests/reopen.test.ts`, create an empty Universe and Canvas, add a box, edit and move it, close the library, reopen and compare text, workspace ID, box ID, position and width. Implement `openLibrary(path)`, `execute(command)`, `readWorkspace(id)` and `close()`. Give each placement its own ID and world coordinates. Store stable item IDs and immutable content revisions. A failed write must leave the previous state readable.
- [ ] Expose the same operations through CLI and desktop. Build the kit-based left sidebar, workspace creation and switcher, ⌘K commands and Settings with persistent system, light and dark modes.
- [ ] Fill the remaining viewport edge to edge. Keep window controls, sidebar and overlays outside the camera transform. Double-click any empty point to type there, including negative world coordinates. Convert pointer coordinates relative to the current canvas bounds through the inverse camera transform. Drag the box edge to move, resize using a handle, pan and zoom around the pointer. Save edits locally, flush pending typing before switching or quitting and show failed saves with a retry action.
- [ ] Implement an inline workspace reference as a Tiptap atom with target kind, stable ID and fallback label. Resolve renames, preserve missing targets and support keyboard preview. Inserting a chip never creates a placement, relationship, Push or Pull. Preserve the containing box as the review unit.
- [ ] Test `shell.test.tsx` and `reference.test.ts`. Pan, zoom, collapse and resize the sidebar, then place text at the pointer. Verify existing world positions stay unchanged. Open Settings, change theme, dismiss and verify camera, selection and focus return. Reopen a saved chip offline, rename the target, then test a missing target.
- [ ] Test `undo.test.ts` with interleaved edits. Maintain undo and redo per workspace in memory. Group a drag into one edit. Route ⌘Z to the active editing context once. Switching workspaces preserves history. Quitting clears it. Autosaved content survives.
- [ ] Package and launch the local .app offline. Write “Rain on the roof”, move it, quit immediately, reopen and inspect the same box via CLI after closing the app. Compare light and dark sidebar, Settings, palette and chip states against kit specimens at matching scale. Check hover, focus, selection and narrow windows. **Hand this build over for use immediately**, even while the rest is unfinished. Use disposable material.

## 2 · First complete hands-on journey

- [ ] In `tests/journey.test.ts`, create a Psychology Universe and a Video Canvas. Pull the rain box into Video. Save its origin and shared revision, with independent placement. Cancelled placement writes nothing. If the source changed during preview, refresh it before confirmation.
- [ ] Edit Video to “Rain on a tin roof”. Autosave a local draft. Psychology must still show the original. Push a fixed revision to Psychology and keep later unsent edits separate. Show the original and submission. Accept only the reviewed revision. If either side changed, preserve the work and require comparison.
- [ ] Verify rejection leaves the recipient’s wording independent. In a separate acceptance run, press ⌘Z in Psychology. Restore “Rain on the roof” as a **local draft** there. Keep the acceptance recorded and Video unchanged. Redo restores the accepted view. Reopen offline and verify the saved draft, origin and both positions with empty undo stacks.
- [ ] Repeat the acceptance path without undo in the packaged app. Both locations show the accepted wording after restart. Compare against the headless result. Use this build to assess the actual workflow.

## 3 · Make everyday work practical

- [ ] Add bold, italic, underline and strikethrough, selection, grouping, locking, selected-only tidy and explicit connections with optional explanations. Implement whole-element conversion as a marker. Test independent wrapping, group resizing and moving connected endpoints. No hierarchy follows from placement or reuse.
- [ ] Add workspace browsing and command-palette search. Start with a local scan. In `search.test.ts` distinguish independent identical boxes, expandable shared locations and labeled drafts. Preview in context without placing anything. Offer navigation or confirmed Pull.
- [ ] Add URLs, video links, YouTube thumbnails and image capture. Test Finder imports and actual Safari and Chrome drops separately. Store local originals once by content, keep crops per placement, preserve web URLs and fetch web images only as agreed. Keep offline stores the original. Show a retryable placeholder for unavailable media. Verify offline reopening after source deletion and preview eviction.
- [ ] In `review.test.ts` cover selective Push, independent destinations, break sharing, adds/removals, connections, atomic bundles, changed prerequisites and pending-only revisions. Compare conflicting text with the common original. Apply combined wording and create its return proposal atomically. Retry an interrupted acceptance without duplication. Follow the [review checks](architecture.md).

## 4 · Protect the library before everyday use

- [ ] Implement per-workspace bins without expiry, deliberate workspace commits, selective Pull from history and forks from live or committed state. Test clearing one bin while another workspace, a commit and a fork retain the same image. Keep referenced originals available.
- [ ] In `backup.test.ts`, snapshot the whole library and referenced originals consistently. Support an app-managed location, verified moves, a chosen backup folder, daily backups after changes and manual copies. Rotate five automatic copies independently of manual ones. If the drive is absent, show the last success and retry when available. Preserve the working library.
- [ ] Restore into a separate folder offline. Verify media, origins, connections, drafts, commits, forks, pending reviews and bins before explicitly switching. Simulate a failed copy and interrupted migration. Keep the last usable library intact. Back up before schema upgrades.
- [ ] Run typecheck, tests and packaging from a clean install. Install the private .app on the owner’s Mac. Repeat the journey, restore drill and offline restart. Grow a generated scene, measure typing, pan, zoom, memory and reopen time with sparse and dense views. Fix data loss, crashes and blocked actions first. Record observed limits in the build notes.

**Private v1 is ready** when the packaged app supports the full journey with everyday material and can recover it from backup. Keep the previous build and its compatible pre-upgrade snapshot for rollback. Continue refining from actual use.

**Later by default** — Local video import, advanced sections, elaborate navigation, export formats and speculative renderer replacements. Built-in browsing, device sync, AI and executable workflows stay outside this build. Preserve the [product decisions](product.md) when adjusting the sequence.

## Review focus

| Risk | Proof |
| --- | --- |
| Native module fails only in the packaged app | 1 · Launch the package and compare CLI reads |
| Last edit disappears on quit | 1 · Quit while typing and reopen |
| Undo crosses workspaces or reverses shared history | 2 · Inspect both workspaces and the acceptance record |
| Stale or repeated acceptance changes the wrong revision | 3 · Change a prerequisite and interrupt confirmation |
| A backup references missing bytes | 4 · Restore offline with the original library unavailable |

## Starter prompt for ChatGPT Web

> Extract the handoff and read bundle/execution-plan.md. Implement milestone 1 now with the supplied T3 Code Design Kit. Check that you can read the kit files before styling the UI. Use the defaults and sample data. Give me a complete runnable project with a lockfile, exact Mac commands, tests and packaging instructions. If you have a workspace, create the files and run the checks available there. State which Mac checks still need a real Mac. Stop at a runnable editor and report the next task. Skip additional design interviews.

Share only this plan and relevant code if using a separate chat. Keep personal libraries, backups and credentials private. Continue with the actual project files and test results so later work builds on the same code.

[Related topics](feature-map.md)
