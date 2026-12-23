# ll3nn repository guidance

Read [HANDOFF.md](HANDOFF.md) and [KNOWLEDGE.md](KNOWLEDGE.md) first, then [docs/current-state.md](docs/current-state.md). Work only in this repository. The design interview is closed through Q225. Maintain the governing [product brief](bundle/product.md) and [T3 reference](upgrade-handoff/T3%20Code/T3-Code-Design-Kit/AGENTS.md); separate owner decisions from engineering proposals and implementation evidence.

Do not open or mutate data/ or private/ in development tests. Use the fixture launcher in README for isolated tests, verify migrations and backups, and run typecheck and tests. Update [build notes](app/docs/build-notes.md), the current-state document, and handoff when the work changes. Do not publish private libraries or local archives.

Name every generated macOS application bundle and its display name with the version from package.json (for example, ll3nn v0.4.0.app). Keep internal app identity and the canonical installed path stable. Do not leave duplicate unversioned build outputs.
