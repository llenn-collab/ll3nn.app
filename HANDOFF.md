# ll3nn · Current development handoff

Updated 2026-12-21. The design interview is closed through Q124. Do not restart it or treat old examples as approved requirements.

The canonical repository is `~/Documents/ll3nn`, branch `main`. The runnable app is `ll3nn.app` at its root, version 0.3.0, schema 3. The working library is `data/ll3nn-library.sqlite`; never use it as a fixture. No GitHub remote has been configured. The original project creation materials and superseded checkout are retained in the private archive.

## Read first

- [Current release state and open gates](docs/current-state.md)
- [Product decisions](bundle/product.md), [feature map](bundle/feature-map.md), [experience map](bundle/design.md), [architecture checks](bundle/architecture.md), [durable knowledge](KNOWLEDGE.md)
- [Original execution plan](bundle/execution-plan.md), [upgrade plan](bundle/upgrade-plan.md), [execution ledger](app/docs/build-notes.md)
- [T3 Code Design Kit](upgrade-handoff/T3%20Code/T3-Code-Design-Kit/AGENTS.md) and [visual comparison](app/out/upgrade-evidence/visual-report.html) (local, ignored)

## Next action

Finish C's interactive save/drop failure-injection gate first. Then complete renderer profiling and remaining placement/restore previews and verification. A and B are implemented; C is a verified runnable candidate, not certified complete against every original gate. D is deferred. No permanent workspace erasure, agent, sync, internal research browser or local video scope has been approved for this release.

Preserve real data, stable IDs, prior revisions and review semantics. Use separate disposable libraries. Verify each increment and update the execution ledger and current-state document together. Build and replace the sole installed application using the local installer, not extra runnable copies. See [README](README.md) for setup.
