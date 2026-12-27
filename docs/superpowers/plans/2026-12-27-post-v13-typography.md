# Typography and Special Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. No external coding agents without owner permission; native execution requires owner confirmation.

**Goal:** Implement inherited whole-box roles, theme-aware Special renderers and a unified code editor.

**Architecture:** Store local presentation on placements, keep canonical code source in existing structured revisions, resolve style centrally from normalized preferences; migrate additively.

**Tech Stack:** TypeScript, React 19, Electron 45, better-sqlite3, Vitest, existing T3 components.

**Spec:** [Post-v1.3 architecture](../../post-v1.3-patch-architecture.md); [owner decision ledger](../../post-v1.3-feedback-interview.md).

## Global Constraints

- Installed baseline v1.3.0 / schema 9; no production install, package/version change, private library access or sync without owner release approval.
- No navigation/sidebar/lifecycle redesign; no full-text retrieval, role shortcuts or legacy table conversion.
- Existing command boundary, library transactions, locks, undo and offline persistence are authoritative. Preserve T3 patterns and existing panels.
- All tests run from app/ via `npm test -- tests/<file>` (fixture launcher); run `npm run typecheck` and full `npm test` before integration. Use fixture launcher for GUI and migration/recovery checks. Stage only task files, no .enola/ or graft/.
- Each task: red test → confirm failure → minimum implementation → green test → typecheck → scoped commit (execution only). Do not execute in planning session.

## Review Focus
- Schema 9 fixture, old commit/portable records, old code docs and legacy marks survive (Task 1/3).
- Global size change recalculates derived ranks but not explicit overrides or independent project/workspace settings (Task 2).
- Role assignment on mixed/locked selection rejects atomically; no content loss, undo/reopen/portable roundtrip (Task 1/3).
- Special markers never become clipboard/document content; pastel/theme contrast and live code edits (Task 3/4).
- Disabled formatting blocks toolbar/keyboard commands but preserves existing marks and reference behavior (Task 3).

---

### Task 1: Placement presentation and migration

**Files:** app/src/core/types.ts, schema.ts, libraryConnection.ts, library.ts, portable.ts; app/migrations/010.sql; create app/src/core/typography.ts and app/tests/post-v13-role-storage.test.ts; update migration mirror tests app/tests/v13-migration-mirror.test.ts. Audit knowledge.ts, review.ts, agentMaterial.ts, agentSchemas.ts, commandBoundary.ts projections and portable history.
**Interfaces:** StoredTextRole, TextRole, SpecialKind, RoleAssignment in spec; Placement.textRole?:StoredTextRole|null; effectiveRole(p:Pick<Placement,'kind'|'content'|'textRole'>):TextRole|null; normalizeStoredRole(raw:unknown):StoredTextRole|null. Code derived, nontext and table/checklist ineligible.

- [x] Test schema9 fixture migrated to10 with verified backup and old row contents identical except new null field; reopened old code resolves code, old ordinary text body, legacy textSize preserved, table role null. New field retained in commit snapshots, portable v1 import/export, branch/copy and old absent-field read. Invalid role rejected, no raw SQL interpolation.
- [x] npm test -- tests/post-v13-role-storage.test.ts tests/migration.test.ts tests/v13-migration-mirror.test.ts tests/phase5-portability.test.ts; expect red.
- [x] Add migration SQL and ladder; mirror, update columns/bindings/toRow/restoreSnapshot/insert defaults, validation and typed role reader. Preserve old commits and content revisions. Audit local appearance vs shared content operations, ensure backups/derived mirrors remain readable. No role UI yet.
- [x] Run tests plus tests/v13-container-transfer-regression.test.ts tests/canvas-mutation-commit.test.ts tests/phase7-sync.test.ts; typecheck; commit "persist local text roles with additive migration".

### Task 2: Profile resolution and settings model

**Files:** typography.ts, preferences.ts, new app/tests/post-v13-typography-profile.test.ts.
**Interfaces:** RoleStyle, GapMatrix, SpacingProfile per spec; TypographyPreferences {global:TypographyProfile; projects:Record<string,Partial<SpacingProfile>>; workspaces:Record<string,TypographyStyleOverrides>}; resolveTypography(ui:UISettings,projectId:string|null,workspaceId:string):EffectiveTypography; resolveRoleStyle(effective:EffectiveTypography,role:TextRole,theme:'light'|'dark'):ResolvedRoleStyle; normalizeTypography(raw:unknown):TypographyPreferences; updateTypography(old:TypographyPreferences,patch:TypographyPatch):TypographyPreferences deep scoped merge. Effective contains spacing and resolved styles, not persisted state.

- [x] Test phi base 14 gives H37/S23/B14, base16 gives42/26/16; explicit H override 30 stays on base change, reset restores generated value. Opacity 1/.85/.70, theme white/black; pastel toggle initial true (proposal), inline false. Verify exact vertical matrix and horizontal21, two project IDs isolated, project reset inherits global, workspace override affects only style, malformed NaN/negative/corrupt matrix rejected/normalized without losing valid siblings. Validate bounds using existing preference patterns.
- [x] npm test -- tests/post-v13-typography-profile.test.ts tests/ui-settings.test.ts tests/phase1-preferences.test.ts; expect red.
- [x] Implement immutable defaults and deep merge; normalize old UI settings; effective project by ID from navigation membership, not UI filter. Shared resolution for all renderers/core.
- [x] Repeat tests/typecheck; commit "resolve inherited typography and spacing profiles".

### Task 3: Role assignment and visual presentation

**Files:** app/src/core/library.ts, commands.ts, commandBoundary.ts, new ui/TextRoleControl.tsx, SpecialAppearance.tsx, modify Workspace.tsx, TextBox.tsx, MaterialView.tsx, DocumentView.tsx, MaterialActions.tsx, theme.css, textSizing.ts and relevant keyboard handlers; new tests/post-v13-role-commands.test.ts, post-v13-special-render.test.tsx.
**Interfaces:** Command {type:'setTextRole';ids:string[];assignment:RoleAssignment;measurement?:RoleMeasurement}; Result Placement[]; Library.setTextRole(ids:string[],assignment:RoleAssignment,measurement?:RoleMeasurement):Placement[]. RoleMeasurement shape defined in rhythm plan; this task accepts optional measurement but final geometry integrated there. SpecialAppearance({role,style,children}) wraps editor/reader with non-content marker. Explicit role assignment clears legacy textSize, not contentScale. Code conversion uses structuredDocument, expected revisions/history, no duplicate state.

- [x] Test batch H assignment on two ordinary boxes updates presentation and leaves document/item/revision IDs unchanged; one undo restores prior roles; mixed ineligible/locked selection rejects whole operation. Code assignment from plain text keeps placement/item ID and exact source, undo restores original rich doc; legacy code uses same code role; no automatic conversion on opening. Role marker not in getJSON/documentText/copy; existing marks shown, inline formatting disabled blocks new shortcut/context menu; enable allows. Selected role/dropdown and Special subtype gear accessible. Nontext selection no role dropdown.
- [x] npm test -- tests/post-v13-role-commands.test.ts tests/post-v13-special-render.test.tsx tests/inline-keybindings.test.tsx tests/command-boundary.test.ts; expect red.
- [x] Add exact validated command and library mutate; render via one style resolver, keep existing Tiptap prose and structured code source. Use selected role control, non-editable glyphs outside authored editor; preserve reference node and content, confirm rich-to-plain conversion if necessary. Role size used in adaptive width and previews. Gate formatting commands incl keyboard, no mark deletion. Special subtype gear based on Section T3 popover. Local reflow integrated next plan.
- [x] Run above plus tests/v13-text-sizing-integration.test.ts tests/phase3-sizing.test.ts; typecheck; commit "add whole-box roles and special visual treatments".

### Task 4: Unified code editing and Typography Settings

**Files:** new ui/CodeEditor.tsx, TypographySettings.tsx; modify StructuredElement.tsx, Settings.tsx, Shell.tsx, theme.css, app/package.json and lockfile only if reviewed offline code editor dependency adopted; tests/post-v13-code-role.test.tsx, post-v13-typography-settings.test.tsx.
**Interfaces:** CodeEditor({value:Code,onChange:(value:Code)=>void,readOnly:boolean,theme:'light'|'dark'}); searchable local language registry; TypographySettings({ui,onUI,onTypography,projects,workspaces,activeWorkspaceId}) using validated scoped profile updates (onTypography consumes TypographyPatch and is wired to the transactional command in rhythm Task 4) and immediate isolated preview. Code gear controls existing language/wrap/numbers fields, preserve source.

- [x] Test language search JSON/Bash/Plain text, switching language does not change source; multiline edit updates Code.source, syntax tokens differ by language/theme, no execution; old code route and Special code use same editor. Settings groups exactly Type scale/Text roles/Special/Spatial rhythm, base size existing control, changing global size/opacity preview changes, workspace overrides and project reset isolated, pastel toggle affects marker colors without changing content, inline toggle defaults off.
- [x] npm test -- tests/post-v13-code-role.test.tsx tests/post-v13-typography-settings.test.tsx tests/phase3-content.test.ts; expect red.
- [x] Inspect T3 06 composer /07 inline context source, reuse current T3 selectors/icons. Evaluate CodeMirror 6 pinned offline modules vs current editor; choose one live editor with local highlighting and theme, no network execution or runtime downloads; record dependency justification/license. Implement Typography sections and live preview; spatial controls wired to profile; final actual geometry applied in rhythm plan. Use pastel toggle and distinct subtype glyphs; visual design approval via fixture screenshots before release.
- [x] Run tests/typecheck and actual Mac code typing, language switch, cursor/IME and dark/light contrast review; commit "unify code editing and typography settings".

Implementation choice: retain native textarea input and the local lexical syntax mirror, with existing React/Base UI/Lucide primitives. CodeMirror 6 is not present in the locked dependency graph; adding language modules is unnecessary for the approved source editor, and would increase offline package and license review scope. No new dependencies or upstream source copied. Existing license inventory is unchanged. Language selection is broad but lexical highlighting is not a language parser, and no execution is available. Owner visual approval remains part of the integrated release gate.
