# Changelog

User-facing changes to ll3nn are recorded here, newest first. The internal development ledger remains in [changes.md](changes.md).

## [Unreleased] — planned v1.3.0

### Added

- Whole-box text roles, including Heading, Subheading, Body and Special subtypes, with configurable type scale, appearance and integrated code editing.
- Typography settings with inherited styles and project-specific spatial rhythm, including role-sensitive magnetic spacing.
- Simple tables with a centered size picker, editable cells, arrow navigation, row insertion, rectangular paste and contextual dimension settings.
- Recursive duplication of elements, groups and sections, including independent content identities and internal connections.
- General preferences for startup, workspace creation, capture and navigation defaults.
- A contextual Details panel with selection-specific Section and Table controls, plus a Duplicate action.
- Native macOS Icon Composer artwork, retaining the original spiral mark and a legacy icon fallback.

### Changed

- Compact 40 px window header and consistent project colors across the sidebar and breadcrumb.
- Simplified section settings with title, color, parent section, Save and Delete.
- Distance measurements are displayed only while holding Option, with whole-number labels.
- Established, aligned text runs reflow locally when text or roles change; protected or unrelated material remains in place.
- Typed group and section ownership, membership transitions and local connection handling have been unified.
- Existing navigation, panel behavior and workspace lifecycle remain in place; the sidebar redesign is deferred.

### Fixed

- Selection, Fit, cancelled gestures and protected geometry mutations.
- Nested section bounds, connection transfer behavior and atomic Undo/Redo for structural changes.
- macOS icon appearing inset within an additional system tile.
- Legacy table and role-storage compatibility, with an additive schema 9 → 10 migration and verified pre-upgrade backup.

### Removed

- Fibonacci movement mode, its settings and shortcut.
- Persistent distance-measurement preference.
- Redundant local-library row in General settings.

Existing complex tables are retained; no automatic conversion is performed. The release is not published yet. For engineering verification, see [integrated acceptance](docs/post-v1.3-integrated-acceptance.md).

## [1.2.0] — 2026-12-25

- Introduced a compact three-line workspace card with project identity, device metadata and real workspace status.
- Redesigned Requests as a searchable, filterable list with direct access to review.
- Added exclusive, persisted sidebar and Thread Details visibility, keyboard controls and the Working and Settled shelves.
- Refined the native titlebar, breadcrumb, save-state indicator and contextual menu alignment; removed dedicated fullscreen controls.
- See the [original release notes and assets](https://github.com/llenn-collab/ll3nn.app/releases/tag/v1.2.0) for the historical release.

[Unreleased]: https://github.com/llenn-collab/ll3nn.app/compare/v1.2.0...main
[1.2.0]: https://github.com/llenn-collab/ll3nn.app/releases/tag/v1.2.0
