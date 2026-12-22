# ll3nn · Current development handoff

Updated 2026-12-22. Owner interview closed through Q225; the external construction brief beside this repository governs v0.4.0. Do not import that brief into Git or reopen the interview. The prior Q1–124 decisions still govern unaffected behavior.

The canonical checkout is `~/Documents/ll3nn`. Development branch `construction/v0.4.0` starts from main at 2bd2cb7; the configured application remote is the owner-authorized ll3nn.app repository. The installed repository-root `ll3nn.app` remains v0.3.0, schema 3. Never open the working data or private archives during development.

## Read first

- [Current release state and gates](docs/current-state.md), [execution ledger](app/docs/build-notes.md)
- [Product decisions](bundle/product.md), [feature map](bundle/feature-map.md), [experience map](bundle/design.md), [architecture checks](bundle/architecture.md), [durable knowledge](KNOWLEDGE.md)
- [T3 Code Design Kit](upgrade-handoff/T3%20Code/T3-Code-Design-Kit/AGENTS.md), [existing visual report](app/out/upgrade-evidence/visual-report.html) (local, ignored)

## Next action

Phase 0 isolation and baseline verified. Phase 1 shell and Phase 2 spatial increment implemented, with partial native CUA evidence and schema-4 fixture migration/backup/restore. Typecheck and 50/50 tests pass; isolated signed package opens. Do not install this candidate or open the working library with it. Complete Phase 1 fidelity follow-up and Phase 2 remaining native drag/keyboard/undo/reopen gates before Phase 3, then work through phases 3–8 in order. See [source map](app/docs/t3-source-map.md) and ledger for actual evidence, unresolved checks and decisions. No personal GitHub sync until release gates pass. Use [README](README.md) for the fixture launcher. Stage only verified source and documentation; never stage private material or local evidence.
