# Simple tables Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. No external coding agents without owner permission; native execution requires owner confirmation.

**Goal:** Deliver cell-only tables with centered creation and contextual settings, retaining legacy data untouched.

**Architecture:** Reuse the structured document format and existing edit/Trash commands. Mark newly created simple tables explicitly and route legacy tables to existing renderer.

**Tech Stack:** TypeScript, React 19, Electron 45, better-sqlite3, Vitest, existing T3 components.

**Spec:** [Post-v1.3 architecture](../../post-v1.3-patch-architecture.md); [owner decision ledger](../../post-v1.3-feedback-interview.md).

## Global Constraints

- Installed baseline v1.3.0 / schema 9; no production install, package/version change, private library access or sync without owner release approval.
- No navigation/sidebar/lifecycle redesign; no full-text retrieval, role shortcuts or legacy table conversion.
- Existing command boundary, library transactions, locks, undo and offline persistence are authoritative. Preserve T3 patterns and existing panels.
- All tests run from app/ via `npm test -- tests/<file>` (fixture launcher); run `npm run typecheck` and full `npm test` before integration. Use fixture launcher for GUI and migration/recovery checks. Stage only task files, no .enola/ or graft/.
- Each task: red test → confirm failure → minimum implementation → green test → typecheck → scoped commit (execution only). Do not execute in planning session.

## Review Focus
- Imported/old table missing format remains legacy and exact metadata survives roundtrip (Task 1).
- Populated trailing cells shrink requires confirmation and undo, empty shrink does not (Task 2).
- Rectangular paste exceeds limits: reject without partial change; overwrite confirmation (Task 1/2).
- Arrow/caret and IME editing do not steal keystrokes from canvas or lose text (Task 2).
- Locked table settings/deletion blocked by existing core command boundary (Task 3).

---

### Task 1: Plain table model and operations

**Files:** app/src/core/structured.ts, new app/src/core/simpleTable.ts, app/src/core/portable.ts if validator requires, new app/tests/post-v13-simple-table.test.ts, update app/tests/table-structure.test.ts.
**Interfaces:** Table adds format?:'simple'; initialStructured('table',[r,c]) returns format simple, header false, auto widths. isSimpleTable(t:Table):boolean; insertSimpleRow(t:Table,after:number):Table; resizeSimpleTable(t:Table,rows:number,columns:number):{table:Table;removesContent:boolean}; pasteSimpleCells(t:Table,r:number,c:number,cells:string[][]):{table:Table;overwrite:boolean}; keep 1–2000 rows, 1–100 columns and current document validation limits.

- [x] Test new 2×3 table all empty cells, format simple; insert below row 0 yields 3 rows preserving old row1; shrink 2×3→1×2 with populated trailing cell returns removesContent true, empty false; paste at (1,2) a 2×2 range yields 3×4 with exact values and overwrite flag; invalid bounds throws without mutation; legacy merged/style metadata exact read/export/import and no format coercion. Test portable roundtrip format retained.
- [x] npm test -- tests/post-v13-simple-table.test.ts tests/table-structure.test.ts tests/phase5-portability.test.ts; expect red.
- [x] Implement pure helpers around current validated storage; leave legacy algorithms/format unmodified; explicit format validated, no new title or per-cell flags; CSV import may retain old format as legacy per deferred policy, new ordinary picker simple.
- [x] Same tests and npm run typecheck; commit "introduce explicit simple table contract".

### Task 2: Cell interaction and rendering

**Files:** create app/src/ui/SimpleTableGrid.tsx; modify StructuredElement.tsx, theme.css; new app/tests/post-v13-simple-grid.test.tsx; preserve TableGrid.tsx legacy renderer.
**Interfaces:** SimpleTableGrid({table:Table,editable:boolean,onChange:(t:Table)=>void,onError:(message:string)=>void}); selection {r,c}; editing boolean; one edit handler writes structuredDocument to existing revision path.

- [x] Test accessible cells only, no header toolbar/sort/merge/CSV buttons; click selects, type replaces selection, double click edits existing, selected arrows move bounded cell, editing arrows move caret, Enter inserts below and focuses same column, Shift+Enter newline, Escape returns selection; paste TSV expands and confirms overwrite, rejected paste leaves state unchanged; IME composition not intercepted; read-only locked view no editing. Verify row height adapts and auto widths wrap via actual fixture GUI.
- [x] npm test -- tests/post-v13-simple-grid.test.tsx tests/table-grid.test.tsx; expect red.
- [x] Route format simple to new grid; native focus and text caret handling, clipboard event prevention only handled data, no canvas shortcut propagation during edit; use existing library revision/undo, no global keyboard interception. Keep legacy route untouched.
- [x] Repeat tests/typecheck; commit "render and edit plain table cells".

### Task 3: Table gear and centered picker

**Files:** new app/src/ui/TableSettings.tsx; modify Workspace.tsx, Shell.tsx, StructuredElement.tsx; tests app/tests/post-v13-table-controls.test.tsx, v13-contextual-controls-regression.test.tsx.
**Interfaces:** TableSettings({placement:Placement,onSave:(table:Table)=>void,onDelete:()=>void,onClose:()=>void}); save calls existing edit with expectedRevisionId; delete calls existing trash path; preserve Shell.TableSize 8×8 centered modal. One selected simple table gear; primary create when none selected, focus selected when one selected (proposed, review).

- [ ] Test Thread Details row opens existing center dialog with 64 grid choices; choose 2×3, selection active; gear has Rows, Columns, Save, destructive Delete only; populated shrink confirmation cancel unchanged; empty shrink direct; Save one undo, Delete uses Trash/Undo, locked table no mutations, multiple selected no ambiguous gear. Existing legacy table stays original.
- [ ] npm test -- tests/post-v13-table-controls.test.tsx tests/post-v13-simple-grid.test.tsx tests/phase4-trash.test.ts; expect red.
- [ ] Reuse Section split-control and popover primitives, existing center modal, edit and trash commands; no title or canvas chrome; preserve editor focus and expected revision check.
- [ ] Same tests/typecheck, fixture real keyboard/paste and centered placement visual review; commit "add contextual simple table settings".
