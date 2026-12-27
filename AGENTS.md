# ll3nn repository guidance

**Current work:** Owner scoped the post-v1.3 patch to finalized non-navigation upgrades; navigation/sidebar redesign deferred. Read [decision ledger](docs/post-v1.3-feedback-interview.md), [architecture](docs/post-v1.3-patch-architecture.md) and [plan index](docs/superpowers/plans/2026-12-27-post-v13-index.md). Update affected docs each turn. Owner approved the architecture and plan index on 2026-12-27; execute natively and sequentially, with verified task-level stacked PRs. No merge or installation without separate authorization.

Read [HANDOFF.md](HANDOFF.md) and [KNOWLEDGE.md](KNOWLEDGE.md) first, then [docs/current-state.md](docs/current-state.md). Work only in this repository. The design interview is closed through Q225. Maintain the governing [product brief](bundle/product.md) and [T3 reference](upgrade-handoff/T3%20Code/T3-Code-Design-Kit/AGENTS.md); separate owner decisions from engineering proposals and implementation evidence.

Do not open or mutate data/ or private/ in development tests. Use the fixture launcher in README for isolated tests, verify migrations and backups, and run typecheck and tests. Update [build notes](app/docs/build-notes.md), the current-state document, and handoff when the work changes. Do not publish private libraries or local archives.

Name every generated macOS application bundle and its display name with the version from package.json (for example, ll3nn v0.4.0.app). Keep internal app identity and the canonical installed path stable. Do not leave duplicate unversioned build outputs.
