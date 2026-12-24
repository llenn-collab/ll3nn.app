# v0.5.4 reference and hardening implementation plan

Approved: separate developer-only T3 catalogue; exact source-backed settings architecture with only functional preferences; validated engineering improvements; no version bump. Baseline a4442dc. Keep private data closed, no clone or push.

- Inventory existing reference kit, source hashes and recording coverage; expose offline searchable catalogue and original specimens without bundling into production.
- Replace Settings shell and grouping with original layout recipes, move gallery to developer entry, migrate functional keyboard controls and theme preview; verify search, dropdown and navigation.
- Add render recovery, privacy-safe crash records and regression tests; audit runtime/IPC and contracts without speculative schema changes.
- Extract independently testable UI logic; measure 10k fixture and compare against baseline; document limitations.
- Gate typecheck/tests, native shell/canvas and reference verification, signed local installation; retire old bundle under hidden non-app name.
