# ll3nn · Durable knowledge

**v1.3.0 release preparation (2026-12-27):** GitHub latest remains v1.2.0; merged main contains v1.3.0 source through #72. This follow-up adds the human-facing README introduction, public CHANGELOG.md (v1.3.0 remains Unreleased), and native Icon Composer artwork with the original spiral aspect ratio and legacy ICNS fallback. Forge compiles the native asset catalog; both icon tests, the full 372/372 tests across 99 suites, TypeScript, Icon Composer preview, actual macOS NSWorkspace bundle-icon rendering and strict signed package checks passed. The packaged legacy fallback is byte-identical to the original. Packaging requires macOS 26+/Xcode 26+. No production install or publication.

**2026-12-27 integrated candidate:** All 17 approved non-navigation increments are implemented and merged through PR #72. Engineering verification passed: 371/371 tests in 99 suites, typecheck, signed disposable native fixtures and schema 9→10 backup/older-app refusal checks. See [integrated acceptance](docs/post-v1.3-integrated-acceptance.md). The previously verified installed v1.3.0/schema 9 remains untouched; owner release acceptance and publication remain pending. Navigation/sidebar redesign remains deferred. Subsequent historical checkpoints below do not represent pending implementation work.

**Current scope:** Navigation/sidebar redesign deferred; see [patch architecture](docs/post-v1.3-patch-architecture.md) and [plan index](docs/superpowers/plans/2026-12-27-post-v13-index.md). The interview ledger is the single historical record of rounds; the installed baseline remains v1.3.0/schema 9.

## 2026-12-26 · v1.3.0 accepted and installed

Owner approved interactive design-reference scope (#27), release acceptance (#26), and local installation. Wayfinder #16 accepted 11/11; exhaustive T3 parity is separately tracked in #52. Installed signed v1.3.0 from the verified PR #50–51 candidate at the stable canonical path. Schema 8→9 migration, integrity and foreign-key checks, two pre-upgrade backups, running process, strict signature and single Spotlight-visible v1.3.0 application verified. v1.2.0 retained as a hidden rollback bundle. [Release evidence](docs/v1.3-release-gate.md). Earlier checkpoints are historical.

## 0.5.4 reference and hardening authority · owner, 2026-12-24

- T3 Code is the design authority, not a feature backlog. Keep a complete separate developer reference and preserve the supplied recording; live Settings must expose only working ll3nn preferences. No fake controls or speculative unrelated features.
- Use the exact original source wherever applicable and local adapters for domain state. Record provenance, actual verification and unresolved visual differences. The owner approved engineering hardening without a version bump or unrelated distribution work.
- Keep one canonical installation and preserve same-version rollback. No live library access during tests, no clone or push. See [developer catalogue](design-reference/README.md).

## v0.4.0 authority · owner, 2026-12-22

Interview closed through Q225. The owner-approved v0.4.0 changes are summarized in the product brief. Earlier restrictions on agent access, portable content, unified Trash and GitHub transfer are superseded only by those explicit decisions. GitHub application source delivery and manual encrypted knowledge sync are distinct; no live library or plaintext knowledge may be published. Keep the runnable app usable and test only disposable fixtures. The external construction brief remains beside the repository and is not tracked.

## Constraints · owner, 2026-12-19 to 2026-12-20

- One person’s private spatial thinking app. Essential work must function offline and without AI. No proactive observation, collaboration or publishing. Superseded — the absolute network ban gave way to YouTube thumbnails and requested web image retrieval (Q93–95) and future owner-directed research browsing (Q108, Q114).
- Mac first. Exclude Swift and SwiftUI. Data, rules and operations must remain usable and testable without the GUI so replacing it cannot strand the work.
- Placement expresses intent. Proximity never implies a relationship. Tidy only selected work. Borrowing creates neither parenthood nor an asserted connection. Ordinary elements can be borrowed or connected without conversion. Conversion applies to a whole element and creates no automatic inner canvas (Q42–51).

## Build direction · owner, 2026-12-21

- The supplied T3 Code Design Kit governs UI and UX fidelity. Keep the sidebar on the left, use its context chips and Settings, and leave the rest of the window available for panning and placing text anywhere. Preserve the complete product brief.
- Stop routine interviews. Build first, use engineering judgment for gaps and refine through use. Keep documentation current each turn. The owner may use ChatGPT Web for implementation. This supersedes advance confirmation of every mechanism and the three-question cadence.
- Q122 A, Q123 B, Q124 A · Undo follows the active workspace and resets on app quit. Undoing accepted wording restores the previous wording as a local draft without changing other workspaces.

## Earlier working preferences and lessons · owner, 2026-12-20

- During first-release preparation, update every affected document and the interview checkpoint as answers arrive. Do not defer reconciliation to the end of the chat.

- Superseded interview format · Prioritize decisions that change the first release. Avoid repeated rounds on peripheral details. Ask three short questions per round. Earlier answers often change what matters next. Give an independent recommendation and concrete consequences. Check for an existing operation before proposing another. Confirm each generalization separately.
- Superseded — the old grocery trial and feature checklist encouraged repeated polishing before the owner could use the app. The owner reported wasted effort (Q52–55). Once behavior works, survives reopening and supports applicable undo, move on unless blocked or data is at risk. Use firsthand experience to refine flows and sitemap. Sample material is fine.

- Q105–107 · Use the full reuse and review loop for first use. Advance discussion of every capability was superseded on 2026-12-21. Compare complete architectures and component fit before selecting technologies.

## Decisions that prevent costly mistakes · owner, 2026-12-20 to 2026-12-21

- Q119–121 · Track review separately at each destination. A declined prerequisite leaves the dependent request pending and blocked until corrected or withdrawn. A revised prerequisite flags it for fresh review. Explicit updates affect pending requests only. Reaching a previous accepter requires a new Push.

- Q115–116 · “Paragraph” meant a whole text box. Only the box has identity. Selecting or formatting words and inserting line breaks never creates a separately linkable, reusable or reviewable item. Q116 was based on a mistaken premise.
- Q117 · When both sides edit a shared text box, compare both versions with their common original. Choose either wording or write a combined version before acceptance.
- Q118 · Apply combined wording in the reviewing workspace and send it back to the sender for approval. The sender retains its own wording until acceptance.

- Q106 · Browse a known workspace or use the command palette to search remembered words across the local library. Finding material leaves placement up to the owner.
- Q109–111 · Preview a match in context before navigating or pulling. Group only shared revisions by identity, with expandable locations. Search local drafts separately and label their workspace.
- Q112–113 · Design for years of growth within a single workspace without a preset element ceiling. Start with the basic text formatting already agreed in Q8–11 and Q35–36.
- Q114 defers the Q108 research browser to a future release. External image drops remain in scope.

- Universe holds subject knowledge. Canvas supports a task. Both offer the same tools. No in-place Canvas → Universe conversion because the owner values deliberate reorganization for recall. Exploration alone leaves the workspace untouched (Q57–61).
- Keep local drafts separate from shared updates. Push requests acceptance at chosen destinations. A confirmed Pull reuses the placement step. Superseded — separate content Sync and Merge actions would duplicate Push and Pull (Q73–87). GitHub is a workflow reference, with no authorization to upload work.
- Equal content does not imply shared ownership. Accepting owners share the revision, declining owners become independent, and omitted owners keep sharing their previous version together. An explicit update revises the same open request. Autosave cannot change what is under review (Q70–84).
- One local library preserves independent ownership across workspaces. Back it up as one consistent snapshot to protect cross-workspace links. Each workspace has its own indefinite recycle bin. Clearing it leaves other workspaces and commits intact for historical recovery (Q69–72, Q96–98).
- Commits preserve what was held. Local imports and Keep offline retain image data. Web references preserve URLs and available source information only. Deduplicate identical bytes without merging ownership. Crops and sizes belong to placements. Cached previews are disposable (Q89–95).
- [Backup and restore](bundle/product.md) · Q99–104. The working library starts app-managed and can move later. Keep five automatic backups, removing the oldest automatically under storage pressure. Manual copies remain until explicitly deleted. The owner chooses the folder. Back up daily after changes and on demand. A restore stays separate until the owner explicitly switches libraries.

## Workspace · owner, 2026-12-20

- The approved [ICM knowledge bundle](CONTEXT.md) keeps the evolving brief separate from the interview method and earlier ideas. The interview checkpoint stays in [the handoff](HANDOFF.md). A Git checkout alone could not recover the full pre-migration brief because six documents were untracked.

- Keep the original document names as links. Edit the [brief](bundle/CONTEXT.md) or [historical references](docs/CONTEXT.md) at their canonical paths. The [workspace check](_tools/CONTEXT.md) covers local links and contract inputs.

## First use · owner, 2026-12-21

- The owner reports v0.1.0 mostly works and calls out missing Universe and Canvas deletion and insufficient T3 design fidelity. Preserve the working workflows.
- Static inspection of implement/mac-v1 at f5b7222 confirms the sidebar ellipsis directly renames, item bins do not cover workspaces, and the UI adapts T3 tokens and chip styling. Visual fidelity still needs a matched comparison.

## Local consolidation · owner, 2026-12-21

- One canonical local project directory, one latest runnable app, no stale working checkouts. Preserve original creation documents and user data; keep the working documentation current. Git tracks source and documentation, not private libraries, backups, local evidence, or the T3 extraction. Current implementation status is in [docs/current-state.md](docs/current-state.md).
