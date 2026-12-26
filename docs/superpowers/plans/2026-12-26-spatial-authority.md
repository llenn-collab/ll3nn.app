# Spatial mutation authority Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use executing-plans to implement task-by-task with TDD.

**Goal:** Make the existing Fibonacci solver authoritative for additional real geometry mutations.
**Architecture:** Keep the headless Library facade; use the existing scope oracle and deterministic planner behind a pure spatial mutation module. Apply its output inside the existing transaction, preserving history and locks.
**Tech Stack:** TypeScript, SQLite, Vitest.
**Spec:** docs/v1.3-interview.md and Wayfinder #28.

## Constraints
- Strict spacing only disabled by Settings; preserve exact historical undo/redo.
- No production library, installation, or unrelated UI changes.
- Legacy geometry unrelated to the affected scope is not normalized implicitly.
- Keep selected collective offsets; do not move locked neighbors.

## Review focus
- Collective movement, root group envelope, Pull, locked infeasibility, returned persisted geometry.
- Additional native measurement, nested membership, transfer and preview parity require explicit coverage; do not close #28 until verified.

## Task 1: Shared root spatial mutation planning
- [x] Add integration tests for multi-selection moves, group envelope moves and Pull, with 17-unit desired gaps and compliant final oracle.
- [x] Observe failures on the integrated base.
- [x] Deepen shared planner adapter to plan the root scope for selected independent and collective units, retaining internal geometry. Apply planned translations inside Library transactions.
- [x] Verify focused tests and full suite, typecheck. Preserve unrelated legacy fixtures.
- [ ] Update handoff/build notes/current-state, Wayfinder map and integration/release PRs, recording remaining acceptance.
