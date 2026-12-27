# Structural duplication Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. No external coding agents without owner permission; native execution requires owner confirmation.

**Goal:** Duplicate whole selected structures once, preserving internal typed graph, roles and geometry with independent editable identities.

**Architecture:** Pure selection and remap planning, one existing Library.mutate transaction, backwards compatible placement command plus typed result for selected roots. Integrates role storage before release.

**Tech Stack:** TypeScript, React 19, Electron 45, better-sqlite3, Vitest, existing T3 components.

**Spec:** [Post-v1.3 architecture](../../post-v1.3-patch-architecture.md); [owner decision ledger](../../post-v1.3-feedback-interview.md).

## Global Constraints

- Installed baseline v1.3.0 / schema 9; no production install, package/version change, private library access or sync without owner release approval.
- No navigation/sidebar/lifecycle redesign; no full-text retrieval, role shortcuts or legacy table conversion.
- Existing command boundary, library transactions, locks, undo and offline persistence are authoritative. Preserve T3 patterns and existing panels.
- All tests run from app/ via `npm test -- tests/<file>` (fixture launcher); run `npm run typecheck` and full `npm test` before integration. Use fixture launcher for GUI and migration/recovery checks. Stage only task files, no .enola/ or graft/.
- Each task: red test → confirm failure → minimum implementation → green test → typecheck → scoped commit (execution only). Do not execute in planning session.

## Review Focus
- Locked original and inherited lock: original unchanged; copies unlocked without bypassing locked enclosing context (Task 1/2).
- Nested sections/groups and mixed typed endpoint edges: remap all internal endpoints once, omit external edges (Task 1/2).
- Occupied space: collision-aware translation and parent expansion, preserve relative geometry (Task 1).
- Undo/redo and failure halfway through: no partial rows/edges, original IDs unchanged (Task 2).
- Context menu/shortcut selects correct copied roots, doesn't reopen edit or change navigation (Task 3).

---

### Task 1: Structural duplicate planning

**Files:** new app/src/core/duplicate.ts, app/tests/post-v13-duplicate-plan.test.ts; consume groups.ts, connectionGraph.ts, arrangement.ts, types.ts.
**Interfaces:** DuplicateTarget/DuplicateResult per spec; planDuplicate(view:WorkspaceView,targets:readonly DuplicateTarget[],exact:boolean,heights:Record<string,number>,newId:()=>string):DuplicatePlan; DuplicatePlan={placements:Placement[];sections:Section[];connections:Connection[];rootPlacementIds:string[];rootSectionIds:string[]}. Plan preserves old content until library creates new revisions; maps placement/group/section IDs separately. Use existing remapConnection/nearestFreeOrigin helpers and existing membership selection semantics.

- [x] Test section A with nested B/group and members, edge A→B, group→member and member→external; duplicate has one root A′, child B′, each member once; remapped internal edges metadata same, external omitted; copies unlock, origin cleared at commit; all copied relative coordinates equal source, destination does not intersect unrelated siblings; same immediate parent; section-only and exact placement selection behavior distinct. No artificial overlapping selections.
- [x] npm test -- tests/post-v13-duplicate-plan.test.ts; expect red.
- [x] Implement deterministic subtree enumeration, groups paths, root context, ID maps and collision placement using section envelopes and content heights; exclude containing parent from obstacle set, include sibling occupancy, preserve hierarchy; protected ancestor policy no bypass. Pure plan, no DB writes.
- [x] Same tests/typecheck; commit "plan recursive duplication and typed edge remap".

### Task 2: Transaction and persistence

**Files:** app/src/core/library.ts, commands.ts, commandBoundary.ts, tests/post-v13-duplicate-transaction.test.ts; modify existing duplicate regression tests only where accepted changes supersede old root behavior.
**Interfaces:** Library.duplicateTargets(targets:DuplicateTarget[],exact=false,heights?:Record<string,number>):DuplicateResult; Command {type:'duplicateTargets';targets:DuplicateTarget[];exact?:boolean;heights?:Record<string,number>}; CommandResult DuplicateResult; existing duplicateSelection(ids,exact):Placement[] delegates to typed placement targets. Validate homogeneous reachable target selection, live same workspace, finite measurements. Return copied root sections and placements for selection; independent new item/revisions.

- [ ] Test nested fixture via Library createSection/group/connect endpoints, duplicate root; original unchanged, new IDs/independent revision, all internal edges remap, copies retain role and original contentScale, unlocked, no external connections. Edit copy original remains same; undo removes copied graph atomically, redo restores same IDs; injected invalid geometry/target fails with identical before readWorkspace; reopen and portable export/import preserve hierarchy. Locked ancestor operation follows protection policy.
- [ ] npm test -- tests/post-v13-duplicate-transaction.test.ts tests/undo.test.ts tests/command-boundary.test.ts tests/v13-container-connections.test.ts; expect red.
- [ ] Add command boundary validator and dispatch result; plan in single mutate; create sections parent-first, allocate new items/revisions, insert placement/group remaps, remap edges, reconcile once; all snapshot history rows captured. Keep old callers compatible. No nested history mutation or renderer writes.
- [ ] Run same plus tests/v13-container-transfer-regression.test.ts tests/v13-unified-membership.test.ts tests/phase5-portability.test.ts; typecheck; commit "commit structural duplicates atomically".

### Task 3: Contextual actions and selection

**Files:** app/src/ui/Workspace.tsx, Shell.tsx, TextBox.tsx, relevant MaterialActions.tsx; tests/post-v13-duplicate-controls.test.tsx, v13-contextual-controls-regression.test.tsx.
**Interfaces:** existing duplicate shortcut, context menu and command palette call common duplicateTargets for current sectionIds or selected placements; use result to select copied root(s), keep current workspace and edit state sane. Add Duplicate above Delete in Thread Details Protection group; no sidebar changes.

- [ ] Test single/multi/group/section keyboard and context action invoke same typed command with correct IDs; selected copied sections and placement roots, original selection replaced; locked original duplicate enabled when allowed; Duplicate ordered above Delete; undo/redo and no navigation change.
- [ ] npm test -- tests/post-v13-duplicate-controls.test.tsx tests/v13-contextual-controls-regression.test.tsx tests/v13-pr3-structural.test.ts; expect red.
- [ ] Wire command dispatch/refresh and selection; retain existing individual Duplicate behavior, no new overlapping selection UX.
- [ ] Repeat tests/typecheck and real fixture GUI verify nested section copy, graph, lock and undo; commit "expose recursive Duplicate across canvas selections".
