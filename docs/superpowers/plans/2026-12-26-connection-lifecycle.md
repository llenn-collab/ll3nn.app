# Typed Connection and membership lifecycle Implementation Plan

> Use executing-plans with test-driven-development; verify each red/green transition.

**Goal:** Concentrate typed endpoint identity, transfer mapping, membership projection and removal in one graph module.
**Architecture:** A pure graph index and typed remapping/planning interface; Library owns the existing SQLite transaction and history. Preserve legacy placement-only data, provenance, and exact content.
**Tech Stack:** TypeScript, SQLite, Vitest, React.
**Spec:** Wayfinder #21 resolution comment, Q8/Q21/Q22/Q42/Q43/Q60 and Candidate 02 of the 26 December architecture review.

## Tasks
- [x] Regression tests: nested group Pull and Push; typed section Push to already mapped owners; complete typed remaps; stale or missing endpoint rollback.
- [x] Implement graph index, typed remapping and proposal owner resolution; replace copy/fork/import/Pull callers.
- [x] Regression tests: member entry/exit, last-member connected section, explicit section inheritance, nested ungroup, locked endpoint and exact duplicate archival.
- [x] Implement membership transition planning and explicit inheritance/archival; preserve history and abort ambiguous or protected changes.
- [x] Run all tests, typecheck, phase-0 fixture. Integration and release branch / GitHub coordination tracked separately.
- [x] Record any unresolved UI, schema or semantic acceptance rather than silently marking complete.

No production data, no installation, no main branch mutation. No new intellectual meanings inferred.
