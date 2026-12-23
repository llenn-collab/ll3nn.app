# ll3nn · Current development handoff

Updated 2026-12-23. Owner interview closed through Q225; the external construction brief beside this repository governs v0.4.0. Do not import that brief into Git or reopen the interview. The prior Q1–124 decisions still govern unaffected behavior.

The canonical checkout is `~/Documents/ll3nn`. Development branch `construction/v0.4.0` starts from main at 2bd2cb7; the configured application remote is the owner-authorized ll3nn.app repository. The installed repository-root `ll3nn.app` remains v0.3.0, schema 3. Never open the working data or private archives during development.

## Read first

- [Current release state and gates](docs/current-state.md), [execution ledger](app/docs/build-notes.md)
- [Product decisions](bundle/product.md), [feature map](bundle/feature-map.md), [experience map](bundle/design.md), [architecture checks](bundle/architecture.md), [durable knowledge](KNOWLEDGE.md)
- [T3 Code Design Kit](upgrade-handoff/T3%20Code/T3-Code-Design-Kit/AGENTS.md), [existing visual report](app/out/upgrade-evidence/visual-report.html) (local, ignored)

## Resume point

Owner requested a clean halt. Construction branch is the checkpoint; current source package version 0.4.0/schema 7. Typecheck and 69/69 tests in 28 files passed. Phases 3–7 have working implementations, Phase 8 is underway. This is not a release-ready candidate: latest source has not been packaged and several feature, native GUI, security, fault, migration and scale gates remain open. Read the final entry in [execution ledger](app/docs/build-notes.md) for the exact resume sequence and residual gaps. No routine human feedback required until requested; do not install, publish or access the working library. Source push only to the existing construction branch.
