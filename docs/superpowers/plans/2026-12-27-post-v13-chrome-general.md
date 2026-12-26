# Chrome, cleanup and General Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. No external coding agents without owner permission; native execution requires owner confirmation.

**Goal:** Remove retired movement and simplify controls while keeping existing navigation intact.

**Architecture:** Remove feature-specific state at its source; use shared chrome/native geometry and existing command/settings routes. General is a preference layer, not a new navigator.

**Tech Stack:** TypeScript, React 19, Electron 45, better-sqlite3, Vitest, existing T3 components.

**Spec:** [Post-v1.3 architecture](../../post-v1.3-patch-architecture.md); [owner decision ledger](../../post-v1.3-feedback-interview.md).

## Global Constraints

- Installed baseline v1.3.0 / schema 9; no production install, package/version change, private library access or sync without owner release approval.
- No navigation/sidebar/lifecycle redesign; no full-text retrieval, role shortcuts or legacy table conversion.
- Existing command boundary, library transactions, locks, undo and offline persistence are authoritative. Preserve T3 patterns and existing panels.
- All tests run from app/ via `npm test -- tests/<file>` (fixture launcher); run `npm run typecheck` and full `npm test` before integration. Use fixture launcher for GUI and migration/recovery checks. Stage only task files, no .enola/ or graft/.
- Each task: red test → confirm failure → minimum implementation → green test → typecheck → scoped commit (execution only). Do not execute in planning session.

## Review Focus
- Stale Fibonacci shortcut/setting on reopened old library: ignored, unrelated settings retained (Task 1).
- Option release or window blur during hover: overlays disappear, underlying geometry unchanged (Task 1).
- High app zoom and collapsed panel: traffic lights centered, no overlap or unusable controls (Task 2).
- Locked section and nested parent options: no unauthorized changes or cycles (Task 2).
- Missing startup/capture target: validated fallback to live existing destination (Task 3).

---

### Task 1: Retire movement mode and measurement preference

**Files:** Modify app/src/core/preferences.ts, app/src/core/shortcuts.ts, app/src/ui/Workspace.tsx, app/src/ui/spatial.ts, app/src/ui/Shell.tsx, app/src/ui/Settings.tsx, app/src/ui/ShortcutSettings.tsx; remove app/src/core/movement.ts if no remaining callers; retain app/tests/canvas-mutation-commit.test.ts and update related v13 tests; create app/tests/post-v13-measurements.test.tsx.
**Interfaces:** keep snapMovement(moving,peers,raw,zoom,snapMode,gridSpacing) normal snapping only; remove MovementMode and mode props. UISettings no fibonacciMovementWorkspaces/showMeasurements. ShortcutId excludes fibonacciMovement.

- [ ] Write tests: readUISettings({fibonacciMovementWorkspaces:{w:true},showMeasurements:true,shortcuts:old} as unknown as Partial<UISettings>) returns no retired keys and retains valid unrelated options; defaultShortcuts no retired ID; ordinary displacement {x:17,y:-30} remains exact when snap off. Render hover fixture, assert measurement labels absent until Option keydown, integer e.g. 12.6→13, keyup/blur clears, geometry unchanged. Retain the generalized free-movement mutation regression; retired feature-only assertions were removed in the cleanup.
- [ ] Run npm test -- tests/post-v13-measurements.test.tsx tests/canvas-mutation-commit.test.ts tests/ui-settings.test.ts tests/phase4-shortcuts.test.ts; expect new assertions fail.
- [ ] Delete feature route, indicator, per-workspace state, keybinding, gesture mode and old setting rows. Normalize legacy keys/shortcuts safely. Remove copy in snapping descriptions. Only render gaps on Option with existing hover/gesture protections; round label only. Audit git grep for feature references in app/src; historical SQL/constants unrelated to feature remain.
- [ ] Run above command; expect PASS; npm run typecheck; verify no runtime feature strings; stage only changed source/tests and commit "remove retired Fibonacci movement and gate measurements on Option".

### Task 2: Section settings and native chrome

**Files:** app/src/ui/SectionActions.tsx, app/src/ui/t3/SettingSelect.tsx only if swatch support required, app/src/ui/theme.css, app/src/ui/t3/upstream.css, app/src/core/titlebarGeometry.ts, app/src/main.ts if required, app/src/ui/Shell.tsx. Tests app/tests/v13-native-titlebar.test.ts, v13-native-header-evidence.test.ts, v13-contextual-controls-regression.test.tsx; create post-v13-chrome.test.tsx.
**Interfaces:** retain SectionPatch API; SectionActionFields sends title,color,parentId only. nativeTitlebarTrafficLights(zoomPercent) uses 40 px height. ProjectIdentity existing component reused.

- [ ] Test popover has Title, Color (swatch + text), Parent section, Save, Delete; no x/y/width/height/lock button; ancestor cycle excluded; locked Save/Delete unavailable; confirmation unwrap/delete contents retained. Assert nativeTitlebarTrafficLights(100)={x:16,y:13}, 125={x:16,y:18}; titlebar token resolves 40px and header monogram computed color equals sidebar in theme fixtures (scope override, not other icons).
- [ ] npm test -- tests/post-v13-chrome.test.tsx tests/v13-native-titlebar.test.ts tests/v13-contextual-controls-regression.test.tsx; expect red.
- [ ] Simplify fields and destructive tone; adjust native/titlebar shared token (including env override path), use project identity color without generic SVG override. Preserve native inset, drag and panel toggles.
- [ ] Run same tests plus tests/v13-native-header-evidence.test.ts and tests/v13-panels-shell.test.tsx; typecheck. Capture real fixture Mac topbar at 75/100/125/150%, dark/light, collapsed/open, inspect native traffic light and hit targets before release. Commit "simplify section settings and compact native titlebar".

### Task 3: General defaults using existing routes

**Files:** create app/src/core/generalPreferences.ts, app/src/ui/GeneralSettings.tsx, app/tests/post-v13-general.test.ts; modify preferences.ts, commands.ts, commandBoundary.ts if new command required, Shell.tsx, Settings.tsx, Capture.tsx as needed. Keep Sidebar.tsx and workspaceStatus.ts unchanged.
**Interfaces:** GeneralPreferences {startup:'last'|'workspace'|'project';startupWorkspaceId:string|null;startupProjectId:string|null;defaultKind:WorkspaceKind;defaultProjectId:string|null;captureWorkspaceId:string|null;restoreCamera:boolean;startupPanel:'remember'|'sidebar'|'details'|'neither';defaultName:string;externalLinks:'preview'|'browser'}. normalizeGeneral(raw:unknown):GeneralPreferences; resolveStartup(p:GeneralPreferences,live:Workspace[],nav:Navigation,last:string|null):string|null; defaultName empty retains current dialog. Use existing setting update path and existing URL validation; preserve explicit action precedence.

- [ ] Test normalizeGeneral(null) default startup last, kind Canvas, startupPanel remember, restoreCamera true; resolveStartup chosen live target, chosen project most recent live member, missing target falls back last then first live then null. Explicit creation project/kind and capture destination override defaults; deleted destination falls back to active. Internal workspace references never externalized. Existing preferences survive reset/patch.
- [ ] npm test -- tests/post-v13-general.test.ts tests/project-navigation.test.ts tests/ui-settings.test.ts; expect red.
- [ ] Add General controls replacing Local library row; use existing routes/camera/panel behavior only, no new Library Home or lifecycle. Wire to real actions; distinguish global preference from explicit overrides. Storage and recovery unchanged. UI tests verify selectors change startup/create/capture and no Local library row.
- [ ] Run tests plus tests/shell.test.tsx tests/camera-persistence.test.ts tests/sidebar-projects.test.tsx; typecheck; commit "add General behavior defaults without changing navigation".
