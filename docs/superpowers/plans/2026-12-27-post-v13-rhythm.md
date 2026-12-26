# Role-driven spatial rhythm Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. No external coding agents without owner permission; native execution requires owner confirmation.

**Goal:** Make role-pair golden-ratio gaps guide natural magnetic arrangements and local reflow.

**Architecture:** Pure geometry planning uses pre-edit envelopes and effective profile; Library is authoritative for transactional application, renderer only supplies measurement and preview. Depends on typography plans tasks 1–3.

**Tech Stack:** TypeScript, React 19, Electron 45, better-sqlite3, Vitest, existing T3 components.

**Spec:** [Post-v1.3 architecture](../../post-v1.3-patch-architecture.md); [owner decision ledger](../../post-v1.3-feedback-interview.md).

## Global Constraints

- Installed baseline v1.3.0 / schema 9; no production install, package/version change, private library access or sync without owner release approval.
- No navigation/sidebar/lifecycle redesign; no full-text retrieval, role shortcuts or legacy table conversion.
- Existing command boundary, library transactions, locks, undo and offline persistence are authoritative. Preserve T3 patterns and existing panels.
- All tests run from app/ via `npm test -- tests/<file>` (fixture launcher); run `npm run typecheck` and full `npm test` before integration. Use fixture launcher for GUI and migration/recovery checks. Stage only task files, no .enola/ or graft/.
- Each task: red test → confirm failure → minimum implementation → green test → typecheck → scoped commit (execution only). Do not execute in planning session.

## Review Focus
- No global reposition when unrelated text has the same role (Task 1).
- Zoom 0.5/1/2 and both axes: same world gaps, consistent competing alignment (Task 2).
- Content growth, role change and nested sections: reflow contiguous neighbors and preserve undo (Task 3).
- Locked neighbor/group: no unauthorized geometry write, warning or reject coherent operation (Task 3).
- Project profile changes and workspace move: old-profile run recognition, isolated project scope and no surprise reflow on startup (Task 4).

---

### Task 1: Pure role-gap resolver and adjacency

**Files:** create app/src/core/rhythm.ts and app/tests/post-v13-rhythm.test.ts; consume typography.ts and arrangement.ts LayoutRect.
**Interfaces:** RhythmBox/RhythmEdge per spec; gap(profile:SpacingProfile,axis:Axis,before:RhythmBox,after:RhythmBox):number; findRhythmEdges(boxes:readonly RhythmBox[],profile:SpacingProfile,tolerance=1):RhythmEdge[]; planRhythmReflow(before:readonly RhythmBox[],after:readonly RhythmBox[],changedIds:readonly string[],oldProfile:SpacingProfile,newProfile:SpacingProfile):{changes:LayoutChange[];blocked:string[]}. RoleMeasurement={before:Record<string,number>;after:Record<string,number>} with finite world heights, consistent old/new widths via existing LayoutRect construction. Only same immediate group/section context, nearest aligned peers, deterministic tie-break, axis-specific edges.

- [x] Test H→B gap13, B→H55, S→B8, B→B13; X override before/after precedence; horizontal21 independent. Boxes H height40 at y0, B y53 h20, next H y128 yields edges H→B and B→H. Increase B height to30 moves next H to138, unrelated y900 stays. Different context and arbitrary gaps not edges. Locked downstream returns blocked and no illegal changes. Repeated plan same result, no input mutation.
- [x] npm test -- tests/post-v13-rhythm.test.ts; expect red.
- [x] Implement matrix and graph-like adjacency derived from actual geometry, no persistent layout/ownership entity; compute old/new runs from before geometry, ordered world coordinates and stable ID tie breaks; preserve leading anchor and cross-axis positions; collision/lock guard and explicit blocked status. Use tests and spec rather than resurrect old Fibonacci movement.
- [x] Same tests/typecheck; commit "add pure role-rhythm spacing planner".

### Task 2: Magnetic preview and placement

**Files:** app/src/ui/spatial.ts, Workspace.tsx, app/src/core/arrangement.ts, app/src/core/typography.ts; tests/post-v13-rhythm-snap.test.ts, update v13-spatial-authority.test.ts and v11-layout.test.ts only superseded assertions.
**Interfaces:** snapRoleGap(moving:RhythmBox,peers:readonly RhythmBox[],rawDelta:Point,zoom:number,profile:SpacingProfile):{delta:Point;guides:Guide[]}|null; consume gap and findRhythmEdges. Existing transformSelection command remains geometry authority; supply selected role envelopes from Workspace.

- [ ] Test H height40, B candidate y52 within snap threshold → y53 at zoom .5/1/2; B above H gap55; horizontal gap21; far displacement remains free; profile magnetic false preserves existing ordinary edge/center/grid snap; conflicting role gap wins same axis only; same context and locked anchor permitted but moving locked rejected by existing policy.
- [ ] npm test -- tests/post-v13-rhythm-snap.test.ts tests/v13-spatial-authority.test.ts tests/v11-layout.test.ts; expect red.
- [ ] Use current screen tolerance converted by zoom, resolve effective project profile via current view membership, preview and commit same delta. Keep current drop/reorder/swap/group behavior; role-driven gap used when eligible arranged text, other items retain existing gap policy. No per-gesture override.
- [ ] Same tests/typecheck; commit "snap adjacent text roles to project gap profile".

### Task 3: Authoritative edit and role-change reflow

**Files:** app/src/core/library.ts, commands.ts, commandBoundary.ts, textSizing.ts, app/src/ui/Workspace.tsx, Shell.tsx, TextBox.tsx; tests/post-v13-rhythm-mutation.test.ts, canvas-mutation-commit.test.ts, v13-text-sizing-integration.test.ts.
**Interfaces:** Library.setTextRole and edit use planRhythmReflow with before/after validated envelopes; role assignment + reflow + section reconciliation one mutate call. Existing ReflowMeasurement adapted to RoleMeasurement; renderer provides measurements, core estimates offscreen via resolved role style and existing sizing utilities, rejects invalid numbers.

- [ ] Test fixture H→B→H at exact gaps, edit B height20→30 (measurement before/after) moves downstream +10; undo restores content and every geometry, redo restores both. Role B→S recalculates incident spacing and measured size, one undo; locked neighbor unchanged and warning, unrelated rows unchanged; nested section frame reconciles; group context not crossed; stale revision rejects without partial mutation; reopen same gap recognition.
- [ ] npm test -- tests/post-v13-rhythm-mutation.test.ts tests/canvas-mutation-commit.test.ts tests/v13-text-sizing-integration.test.ts tests/undo.test.ts; expect red.
- [ ] Route edit and setTextRole through one core transaction when geometry changes, preserve typing coalescing where no layout change; validate measurements, call planner and existing section reconciliation; do not apply delayed renderer-side shifts. Apply consistent role gap in tidy/drop/reorder when eligible; locks and graph topology invariant. Show warning for blocked local arrangements.
- [ ] Same tests plus tests/v13-unified-membership.test.ts tests/phase2-locks.test.ts; typecheck; commit "apply role-driven local reflow atomically".

### Task 4: Profile change propagation and acceptance

**Files:** app/src/core/preferences.ts, typography.ts, rhythm.ts, library.ts, commands.ts, app/src/ui/TypographySettings.tsx, Shell.tsx; tests/post-v13-rhythm-profile.test.ts.
**Interfaces:** Library.updateTypographyProfile(patch:TypographyPatch):{ui:UISettings;blocked:string[]} (new method); Command {type:'setTypography';patch:TypographyPatch}; CommandResult {ui:UISettings;blocked:string[]}. Validated renderer command and single mutation path; typography profile controls call setTypography, not arbitrary setUISettings replacement; plan old/new profiles for affected scopes, persist settings and permitted geometry in one DB transaction; report blocked runs through existing warning mechanism. Do not manufacture workspace-level undo of global preference; explicit role changes remain atomic undo.

- [ ] Test project A matrix change affects only A established runs; B unchanged; reset A inherits global; global role style change propagates all inheriting boxes, explicit override unchanged; opening library alone no geometry rewrite; failed invalid patch no persisted partial changes; project move uses effective target profile on subsequent arrangement rather than arbitrary teleport.
- [ ] npm test -- tests/post-v13-rhythm-profile.test.ts tests/post-v13-rhythm-mutation.test.ts tests/phase1-preferences.test.ts; expect red.
- [ ] Implement scoped profile application using old-profile edges and validated estimates; keep inactive/unrelated geometry intact; respect protected boundaries and surface blocked updates. Preview live isolated from persistence. Audit no old Fibonacci mode references, no hardcoded gap overriding eligible role spacing.
- [ ] Repeat tests/typecheck; real fixture Mac verify drag/drop, edit/reflow, role change, project settings reset, zoom, locked anchor and visual measurements. Commit "apply scoped rhythm profiles and verify canvas behavior".
