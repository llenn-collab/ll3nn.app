# ll3nn · Current development handoff

Updated 2026-12-23. Owner interview closed through Q225; the external construction brief beside this repository governs v0.4.0. Do not import that brief into Git or reopen the interview. The prior Q1–124 decisions still govern unaffected behavior.

The canonical checkout is `~/Documents/ll3nn`. Development branch `construction/v0.4.0` starts from main at 2bd2cb7; the configured application remote is the owner-authorized ll3nn.app repository. The installed repository-root `ll3nn.app` remains v0.3.0, schema 3. Never open the working data or private archives during development.

## Read first

- [Current release state and gates](docs/current-state.md), [execution ledger](app/docs/build-notes.md)
- [Product decisions](bundle/product.md), [feature map](bundle/feature-map.md), [experience map](bundle/design.md), [architecture checks](bundle/architecture.md), [durable knowledge](KNOWLEDGE.md)
- [T3 Code Design Kit](upgrade-handoff/T3%20Code/T3-Code-Design-Kit/AGENTS.md), [existing visual report](app/out/upgrade-evidence/visual-report.html) (local, ignored)

## Current candidate

The interrupted work after cfb5cba was recovered. Source package 0.4.0/schema 7. Fresh typecheck and 85/85 tests in 32 files; latest ARM64 package signed and verified, packaged native SQLite and CLI tested, all 13 tables matched after separate restoration, replacement/rollback rehearsal passed. CUA native GUI and same-machine 2500/10000 fixture comparison recorded. See [candidate handback](app/docs/release-v0.4.0.md), [portable/agent contracts](app/contracts/README.md), and [execution ledger](app/docs/build-notes.md). Outstanding release gates are explicit; do not publish or install solely on automated success. Keep working data and installed app untouched. Human review deferred by owner.
