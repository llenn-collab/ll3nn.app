---
type: feature-map
layer: brief
access_tier: private
---

# ll3nn · Feature map

**2026-12-27 integrated candidate:** All 17 approved non-navigation increments are implemented and merged through PR #72. Engineering verification passed: 371/371 tests in 99 suites, typecheck, signed disposable native fixtures and schema 9→10 backup/older-app refusal checks. See [integrated acceptance](../docs/post-v1.3-integrated-acceptance.md). The previously verified installed v1.3.0/schema 9 remains untouched; owner release acceptance and publication remain pending. Navigation/sidebar redesign remains deferred. Subsequent historical checkpoints below do not represent pending implementation work.

**Round 10 patch scope:** Navigation/sidebar and related lifecycle/heading navigation changes deferred. Non-navigation feature plans: cleanup/chrome/General, simple tables, typography/Special, role-driven rhythm and recursive Duplicate. See [implementation plan index](../docs/superpowers/plans/2026-12-27-post-v13-index.md).

[Decisions](product.md) · [Walkthroughs](design.md) · [Engineering checks](architecture.md) · [Terms](glossary.md) · [Current priorities](../HANDOFF.md)

[Current patch plans](../docs/superpowers/plans/2026-12-27-post-v13-index.md) · [First hands-on workflow](product.md) · [Architecture comparison](architecture-options.md)

Each row records earlier intended scope and historical open decisions. The v0.4.0 decisions through Q225 in [product](product.md#v040-approved-release-scope--q125225-22-dec-2026) supersede conflicting deferrals below. For actual implementation and remaining verification, use [current release status](../docs/current-state.md). A proposal in this map is not evidence that a capability has shipped.

| Area | What the owner can do or wants to explore | Still to decide |
| --- | --- | --- |
| Universe and Canvas | Same tools, distinct purposes. No Canvas → Universe conversion | Recoverable workspace Trash implemented (A); permanent erasure remains open |
| Start and return | Use the T3-style left sidebar, context chips, Settings and command palette alongside the full movable canvas | Resume, Back/Forward, pins and recent work implemented (C); Home and organizational Up remain open |
| Find material | Browse or use the command palette, expand shared locations, find labeled drafts and preview before navigating or pulling | — |
| Research (future release) | Compare tabs side by side, stay signed in, revisit history and bookmarks | Browser session boundaries |
| Capture | Place whole text boxes with basic formatting and URLs, drag images from external browsers, import local files | Local video deferred; checksum-verified missing-original repair implemented (C) |
| Arrange | Pan and zoom through a growing workspace, move, resize, crop images per placement, group, lock, tidy selected items | Sections, overlap, handles, keyboard behavior |
| Give meaning | Connect ordinary elements, optionally explain why | Editing shared relationships and explanations |
| Reuse | Explore paths, pull or push selected material from Canvas to Universe, share until versions diverge | Changed-source revision check implemented; placement ghost outstanding |
| Review | Bundle changes, revise an open request in place, compare both edits with the original, send combined wording back for approval and update pending destinations only. Block dependent requests after rejection and flag them after revisions (Q119–121). Undo accepted wording as a local draft (Q124) | — |
| Explore | Fork one workspace from current work or a commit, retain links and integrate via Push or Pull | Comparison and side-by-side work |
| Storage | Reference web images, store local imports, use Keep offline and move the app-managed library | Media cleanup |
| Preserve | Autosave, per-workspace session undo and redo, per-workspace bins, commits with selective Pull and daily backups after changes, manual backups and inspection before switching libraries | Unavailable drives and export |
| Extend later | Templates, rules, calculations, device sync, optional agents | Boundaries and timing |
