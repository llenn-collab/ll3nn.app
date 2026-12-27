---
type: product
layer: brief
access_tier: private
---

# ll3nn — Product decisions in progress

**2026-12-27 integrated candidate:** All 17 approved non-navigation increments are implemented and merged through PR #72. Engineering verification passed: 371/371 tests in 99 suites, typecheck, signed disposable native fixtures and schema 9→10 backup/older-app refusal checks. See [integrated acceptance](../docs/post-v1.3-integrated-acceptance.md). The previously verified installed v1.3.0/schema 9 remains untouched; owner release acceptance and publication remain pending. Navigation/sidebar redesign remains deferred. Subsequent historical checkpoints below do not represent pending implementation work.

## Current patch · owner scope, 2026-12-27

The [decision ledger](../docs/post-v1.3-feedback-interview.md) and [patch architecture](../docs/post-v1.3-patch-architecture.md) supersede conflicting older requirements. Owner approved implementation of the finalized non-navigation upgrades in the [implementation plans](../docs/superpowers/plans/2026-12-27-post-v13-index.md).

Retire Fibonacci movement entirely; Option-only rounded distance labels, simplified Section settings, 40px header and consistent project monograms. Duplicate selected structures recursively once with independent editable identities, internal edges and atomic undo. General settings use existing routes. New tables are plain cells with centered picker, contextual gear and safe resize/edit/paste; legacy conversion deferred. Whole-box roles use configurable golden-ratio sizing and monochrome opacity, Special subtype-specific pastel/marker styling and integrated code editing, project-specific golden-ratio magnetic gaps and local reflow. Navigation/sidebar/lifecycle and heading navigation are deferred; existing behavior remains. No production change yet.

## Owner amendment · PR 2

The [unified membership contract](../docs/v1.3-unified-membership.md) supersedes the earlier connection merge and inheritance dialogs, whole-group Pull and connection-bearing Push. Group/section membership changes use the same typed ownership graph. Connections remain local, with deterministic ownership and recoverable archives. Push and Pull transfer individual material only; destination arrangement and relationships remain local.

## Purpose and boundaries · Q1–7

ll3nn lets the owner capture, arrange and connect thoughts without imposing a way to express or organize them.

One person uses a private, lifelong spatial memory to develop ideas, find relationships and improve judgment. The owner wants a beautiful place to spend time. Research, browsing, writing, calculations, planning and project work should grow from reusable capabilities. No publishing, collaboration, commercial audience or proactive intelligence in current scope. Essential work functions offline. Online access includes automatic YouTube thumbnails, requested web image previews, manual refresh and Keep offline retrieval. No broader permission to send data is implied.

## Confirmed behaviors and limits

- **Q8–11, 35–36.** Ordinary content can be manipulated before conversion. Text supports editing, moving, resizing its box, grouping, locking, bold, italic, underline and strikethrough. Use one typeface as the working preference. Avoid font and size menus by default. Type scale remains open. Text wraps at its own box width. A neighbor moving should not reflow it.
- **Q10–11.** Text, images and hyperlinks are in scope. Video links matter. Local video import is undecided and expected to be rare. No required explanation, title or category for capture. Pen and Pencil input and frames are outside current consideration. Preserve authored placement on an infinite two-dimensional canvas. Proximity implies no relationship. Tidy only a deliberate selection. Group bounds expand with a resized image. Connections follow moved endpoints. Locking prevents accidental movement. Define section behavior separately.
- **Q45–51.** Borrow ordinary material without conversion. Connecting things is a separate action available to ordinary text without defining the reason. An optional explanation belongs to the connection. Explicit conversion immediately marks a whole text box, photo or hyperlink without asking for details. A one-word box qualifies. Q115 clarifies that no text range inside a box has independent identity. No automatic canvas comes with conversion.
- **Q12–13, 17–25, 29–31, 38, 41–42.** A canvas can start independently and remain independent wherever it is used. Opening or linking creates no automatic child. New working space should be empty. Entering through a word was preferred over zooming into it. The later Q38 correction reopens whether an object has a canvas at all. Do not infer automatic canvas creation. See workspace recovery below. Cleanup of data after its last retained use remains open.
- **Q34.** Support automatic saving, undo/redo and deliberate commits separately. Q122–124 clarify recovery.
- **Q122 A, Q123 B, Q124 A.** ⌘Z acts in the active workspace. Changing workspaces preserves each undo history within the session. Quitting clears ordinary undo history while autosaved work persists. Undoing acceptance of revised wording restores the previous wording as a local draft in the recipient. Other workspaces keep their versions.

## Desktop experience · owner, 2026-12-21

Use the supplied T3 Code Design Kit for UI and interaction fidelity, including the left sidebar, inline context chips and Settings. Keep the remaining canvas fully usable for free placement and movement in both workspace types. This direction preserves the agreed capabilities and release deferrals.

## Proposals being tested

- **Q27–28, 32, 39–40, 43–44.** Reuse selected content in context. A photograph from Mother can appear in Family and a text box from Mother in Childhood. They are separate pieces. Editing one has no implied effect on the other. Q56 supersedes source-only review. Retain the original version and require review and acceptance before applying an update across uses in any direction. Keeping a separate alternative remains open. The earlier question about targeting a whole branch is deferred.
- **Q20, 26, 33.** Past, present and future memory could be related subjects. The owner wants to fork from a chosen state to explore a different interpretation, like branching a conversation. Q85–87 below settle workspace forks.
- **Q16.** Explore reusable arrangements, user-defined structures such as a hypothesis with evidence, and reusable rules. No commitment to visual programming. Executable node workflows are outside version one.
- **Later.** Compare Mac and iPhone edits before combining where useful. Investigate Git-inspired issues, worktrees, review and history by purpose. Optional AI may eventually operate through the core. No agent is needed to use ll3nn.

## Questions held for later

Object design is paused. Possible additions include personal definitions, details, reuse and notes. Viewing all relationships is a separate feature. Repeated words remain unresolved. Also revisit multiple canvases for one subject, source deletion and abandoned drafts. Resolve how the owner finds unplaced work. Clarify media cleanup after the last retained use. No old vocabulary or platform assumption settles these decisions.

## First experience · Q52–55

Target the Mac first. Judge functionality with any suitable material. The owner declined to define readiness through a feature checklist because that approach previously led to repeated refinement before use. No first-build feature set was approved.

Stop refining a working action once correctness, persistence and applicable undo are verified. Address data risks and blocking defects. Use firsthand experience to determine the detailed user flows, sitemap and further refinements.

### First hands-on workflow · Q105

Create a Universe, capture material, pull a selection into a Canvas, arrange and edit it locally, push changes for review, accept and reopen both workspaces with relationships intact. This validates one complete journey. On 2026-12-21 the owner ended advance questioning and delegated remaining gaps to engineering judgment. Use the execution plan (historical; `git show adeee43:bundle/execution-plan.md`) for build order and refine through use.

### Scale and text editing · Q112–113

A single Canvas or Universe may accumulate material for years. Avoid a fixed product limit on element count. Actual capacity depends on available resources. Start with the basic text controls in Q8–11 and Q35–36 above. Full document editing is outside this starting scope.

### Text box identity · Q115–116

Borrow, connect, convert and review the entire text box. A search can match words and an edit can format selected characters. Neither makes those characters a separate element. Line breaks and rearranging text inside the box never change what an origin link targets.

## Finding material · Q106, Q109–111

Browse a particular Universe or Canvas when the source is known. When only the words are familiar, use the command palette to search across the local library, including text within a workspace. Finding a match does not place it. Selecting a result previews its surrounding context. The owner can navigate to its location or pull it into the current workspace.

Show one expandable result for each shared revision, with each location individually accessible. Identical wording in independently owned items does not combine them. Search both shared text and changed local drafts. Show a matching draft as a separate result labeled with its workspace, even before it is proposed or accepted.

## Workspaces and reuse · Q57–75

A widely linked concept can occupy too much of the working area. Let the owner choose which connection path to follow. Exploration leaves the working area unchanged. Place only explicitly chosen elements and connections. Removing a borrowed connection leaves it intact elsewhere. Removal in another workspace requires an explicit proposal and acceptance there (Q62).

Both locations share workflows and capabilities. A Universe holds material about a subject. A Canvas supports a particular undertaking. One video Canvas can draw from the Pokémon Universe, other Universes and other Canvases. A Canvas cannot become a Universe in place. The owner wants to reorganize useful discoveries deliberately. No hierarchy or exclusive ownership follows from this example.

Edits autosave in the workspace where they occur. Only an explicit action proposes an update elsewhere. Every update across uses requires review and acceptance, preserving the original (Q56, Q60).

A Universe can pull selected material from a Canvas. The owner can also start in the Canvas and push material to a Universe. Retain the origin link while arranging the material for its new purpose (Q61). For first placement, confirming a pull completes acceptance. A push waits for approval in the receiving Universe (Q65).

Several Universes can share one item. For updates, choose any subset of destinations and require a proposal. Each destination accepts or rejects independently. Unselected destinations remain untouched (Q63).

Once versions diverge, each Universe owns its version. Different versions cease to be one shared item (Q64). Removing the original placement in a Canvas leaves the discovery, its history and recorded origin intact in every receiving Universe. The owner places greater importance on preserving Universe material (Q66).

When adopting a local draft of shared content, require a choice. Propose the change to selected sharing locations (Q74), or break shared ownership and keep an independent version. Autosaving does neither. Each destination still controls acceptance. After separation, send later developments by a normal push and await acceptance (Q67–68).

When some destinations decline a proposed shared update, the proposer and accepting Universes continue sharing the revision. A declining Universe keeps its previous version independently (Q70).

## Workspace recovery · Q69, Q71–72, Q96–98

Each Universe and each Canvas has its own recycle bin. Keep deleted material recoverable without a time limit. Deleting from that bin ends recovery through that bin only. Other workspaces retain their material. Historical commits that included the item retain its content, including stored photographs. Web references retain their URLs and available source information (Q93).

All Universes and Canvases live in one local library with independent ownership. Back up the entire library at one consistent point in time, including stored images, commits, forks, drafts, pending proposals and recycle bins. Preserve web references as links and exclude disposable previews.

### Library location, backup and restore · Q99–104

Start with an app-managed local library. The owner can move it later.

The owner chooses the backup folder, which can be on an external drive. Back up automatically once a day when work has changed. Allow a manual backup at any time. Keep the latest five automatic backups and retain manual backups until explicitly deleted. When space runs out, automatically delete the oldest automatic backups first.

Restore into a separate library for inspection. Keep the current library intact and switch only if the owner confirms. Selective recovery from backup remains undecided.

## Common operations · Q73–78

Push proposes new content, revisions, adding or removing connections, or removing content. Choose one destination, several or all shared owners through Push. Each selected destination reviews independently. Each submission captures a fixed revision. Local edits stay local. Explicitly pushing an update to an open request revises that same request. Acceptance applies the requested action there. Omitted destinations receive no proposal and retain their content. Omitted owners continue sharing the previous version with each other. A declining owner instead keeps an independent version.

Confirming Pull applies the same placement operation as accepting a Push of new material. The receiving owner has already approved the selection, so Pull creates no pending request.

## Reviewing and recovering work · Q79–81, Q117

If the destination independently edits the target after a Push, require comparison against the proposed revision before acceptance. For conflicting text edits, show the common original, the submitted version and the destination’s current version. Allow either version or manually combined wording. Review applies to the whole box.

**Combined wording · Q118.** Confirming a combined version applies it at the reviewing destination and sends that version back to the originating workspace as a proposal. The sender keeps its wording until it explicitly accepts.

A commit preserves the entire workspace arrangement, including element positions, connections and content versions. Pull can retrieve selected material from a commit without reverting unrelated work.

## Bundles and dependent proposals · Q82–84, Q119–121

A Push can group changes into one decision per destination. Accept the entire bundle or reject it together. Updating a pending bundle keeps the same request. A separate proposal B can depend on A. B is reviewable immediately. Each destination must accept A before it can accept B there.

- **Q119 B.** If a destination rejects A, B stays visible, pending and blocked there until corrected or withdrawn.
- **Q120 B.** If A changes before acceptance, flag B for review against the revised A. Accepting the revised A does not clear the need to review B.
- **Q121 A.** Explicitly updating a Push revises only pending requests. A destination that already accepted keeps the accepted revision. Select it in a new Push to propose the change there.

## Forking a workspace · Q85–87

Fork a Universe or Canvas from its current state, including work since the last commit, or from a historical commit. Preserve the starting state automatically. Forking a historical state leaves today’s original intact.

Only the chosen workspace forks. Its links remain visible and usable and lead to the existing Universes and Canvases. Edits within the fork stay separate. Push selected developments back for review or Pull them from the original workspace while browsing the fork. The fork remains available for further work. No separate Merge action is needed.

## Images · Q88–95

For stored images, preserve original quality and reuse identical image data across workspaces, commits and forks while any retained use needs it. Crops and displayed sizes are local to each placement. Changing either leaves the image and sharing intact and creates no proposal. Local files always become independent stored images. Browser images default to references with a URL and available source information.

Drag an image from Safari or another external Mac browser into a Canvas or Universe without manually downloading it first. Also accept local file drops and imports.

**Future release · Q108, Q114.** Defer the built-in browser and site evaluation. The desired research browser supports tabs, persistent logins, history, bookmarks and side-by-side browsing (Q108).

Limit temporary previews and evict older entries as needed. Show storage used by originals, media retained only by history, disposable previews and other data. Distinguish bytes retained by commits from temporary previews. Reference-only commits preserve the link and available source information. Their previews depend on cache or source availability. Keep offline imports the available image through the local storage path. Offer this when only image data is available. Future commits preserve stored content. Earlier commits remain unchanged.

[Related topics](feature-map.md)


## v0.4.0 approved release scope · Q125–225, 22 Dec 2026

These decisions supersede contradictory earlier scope statements. They specify intended behavior, not current implementation. The external construction brief remains the full authoritative build input; see current-state and ledger for evidence.

- Source-first T3 fidelity, fixed SF Pro interface/canvas and Menlo technical fonts with limited independent sizes (16/16/14px defaults). Searchable settings and per-setting reset; app zoom separate from camera; fullscreen, quiet independently configurable grid, collapsible pointer-controlled right details panel. Main work keyboard-first with reassignable commands and native editing keys preserved.
- Marquee on empty drag, space-drag and trackpad pan, spatial selection and nudge trial; collective operations respect every lock. Subtle snapping default with bypass, optional grid snap. Titled nested sections with cycle prevention, collapse, explicit unwrap/delete behavior. Curved undirected connections by default, optional direction, labels, routes and anchors. Intrinsic text width, wrapping and justification default on for suitable prose. First-class tables (trial), checklists and code with no execution. Preserve whole-element identity and prior media/borrow/review behavior.
- Unified workspace/element Trash with restore, scoped irreversible deletion and independent optional retention (Never default); historical copies may persist. Local daily backups remain separate.
- Smart paste preview for Markdown, supported Mermaid, CSV, structured JSON and native documents; deterministic trial layouts respect supplied coordinates and existing placement. Lossless offline versioned .ll3nn and JSON, explicit outside references, validation, collision-safe imports; portable copy is distinct from restore.
- Local CLI and MCP with workspace-scoped permissions and frozen staged agent Push requests; no agent bypass of approval. Owner can continue typing with untouched focus/camera/undo, review subsets, resolve conflicts, return feedback, and preserve dependency and destination decisions. No hosted model or paid dependency.
- SQLite remains operational authority; generated navigable ICM knowledge bundle is derived, not independently editable. Knowledge GitHub sync is explicitly manual Sync Now only, encrypted to a separate private repository; verify full snapshot, recovery key and independent restore before switching. No automatic merge or upload. Application source is separately committed and pushed at verified development boundaries without personal data.
- Retain existing product invariants and runnable v0.3.0 until migration, data reliability, GUI, review, portability, concurrency, scale, recovery and packaging gates are satisfied. Defer formulas, shapes, sticky notes, standalone dividers, executable workflows, research browser and richer embeds.

## v0.5.0 owner direction · 24 December 2026

The design interview remains closed through Q225. The subsequent canvas request calls for longer snapping reach, smoother movement and connections, a consistent T3 interface with clear homes for future controls, removal of untouched empty text boxes, image paste with Command-V and no offline success caption, a caret at the end of existing content, held Z plus horizontal drag to zoom, and consistent optical icon sizes. Keep one local app and checkpoint major implementations. The [interface map](../docs/interface-map.md) records engineering choices separately.

## v1.1 owner direction · 25 December 2026

Reassess the whole interface and everyday workflows, starting with Requests. The [v1.1 interview](../docs/v1.1-interview.md) tracks the upgrade board, reported problems and open proposals separately. Q1–225 remain closed.

Q226 accepts direct review of a sole actionable request on a trial basis. Capture batches must be accessible out of order and accepting a whole batch must avoid repetitive per-item decisions. Use upstream T3 Code source directly on GitHub without cloning it locally.

Q227–230 prioritize T3 Code fidelity and parity throughout. Follow the Reviews list and detail pattern for Requests in a dedicated view with the workspace sidebar and title bar retained. Restore canvas position, zoom and selection on return. Accept an ordinary capture batch in one click without confirmation, preserving individual review and conflict safeguards. Count pending batches in the badge and keep completed batches in History.

Q231–234 unify Reviews and Requests under Incoming, Outgoing and History. Preserve workspace entry points and atomic Push decisions. Select all eligible capture items by default. Accept the selection in one action and leave deselected items pending unless explicitly rejected. Advance through pending batches, then offer return to the prior canvas or a jump to accepted material. New arrivals update the list and badge automatically without disrupting the active review, edits, selection or scroll position.

T3 Code parity governs every visual detail and interaction state, including canvas elements at default scale. The owner reports that ll3nn at 100% looks substantially oversized. Correct scale throughout the app.

Q235–238 place unarranged captures in nearby free space without disturbing existing work. Respect explicit drops. Use a tightly spaced grid with one more column than rows. Jumping to a batch selects it temporarily without creating a group or section. Delete rejected incoming items and retain pending ones.

Q239–242 fill the smallest qualifying grid left to right in source order and compact each column independently. A single item stands alone. Remove rejected capture contents from Requests and History, retaining only outcome counts. Preserve original sources. Scale corrections must preserve existing authored positions, proportions and spatial relationships.

The [Thread Details inventory](../docs/v1.1-interview.md#thread-details--full-owner-list-from-the-board) preserves the complete proposed action order and dividers. Q243–246 restrict Ownership to the immediate parent. Branch uses the existing workspace fork (Q85–87). Push opens a multi-destination picker for selected material and is disabled without selection. Group and Section have separate actions. A Group survives changes of selection and reopening until explicitly ungrouped.

Q247–250 allow arbitrary group nesting and one-level ungrouping. Use ⌘G and ⇧⌘G. Click selects the group, double-click enters, ⌘-click selects a member directly, Escape steps out one level and clicking outside exits. Tidy treats a group as one object unless explicitly editing inside it. Corner resizing scales text, images, spacing and connections proportionally.

Q251–254 require Tidy to infer the existing layout, preserve approximate position, align rough rows or columns, correct organised selections minimally and use the compact grid for scattered items. Group boundaries appear only during interaction. Unlocking restores member locks. Duplicates preserve nesting, formatting, dimensions, relative positions, individual locks and internal connections. External connections stay with the original.

Q255–262 require one-drop Section membership, Fibonacci-constrained spacing and Option-hover measurements. Automatic text width yields to manual wrapping width, with a way to match neighbouring boxes. Preserve palette behaviour and improve action order only. Trial a table grid picker and spreadsheet paste. Developer mode is exclusive until disabled. Fit and hit testing must respect visible content. Move technical Details metadata into Developer mode. Provide Settings choices for distinctive features and personal preferences throughout v1.1. See [Round 9](../docs/v1.1-interview.md#round-9--owner-decisions).

Q263–269 extend Fibonacci spacing to neighbouring elements after edits, resizing and scaling. Use pointer-based Section entry with expansion preview. ⌘-drag matches neighbouring text widths. The owner delegated palette ordering to the maintainer. Freeze the current UI for exclusive annotation by shortcut. Preferences apply app-wide with individual and global resets and no retroactive rearrangement. Tables support keyboard navigation and row creation per [Round 10](../docs/v1.1-interview.md#round-10--owner-decisions-and-delegated-ordering).

Q270–276 preserve valid gaps during reflow, respect locks and flag collisions. Sections contract automatically when members leave. Tables support rectangular merges and splitting. Developer feedback exports as a previewable local package. Match T3 Contrast and Glass opacity through their underlying components. Add enters click-to-place mode with Escape to cancel. Option-hover measures selected or nearby elements in zoom-independent units. See [Round 11](../docs/v1.1-interview.md#round-11--owner-decisions).

Q277–283 reject a compact empty Section target and separate camera history. Delete goes straight to Trash with Undo and lock protection. Pan minimally for the caret without changing zoom. Auto-size table columns up to a readable limit, respect manual widths and inherit workspace justification. Developer mode offers meaningful target refinement. Defer the kit accuracy and scale review until other workflows are settled.

Q284–290 create Sections only from selected material. Removing the last member also removes the Section and its connections in one undoable action. Locked elements allow direct inspection but are excluded from marquee selection and modification. Fibonacci spacing defaults on. Spreadsheet paste expands the table and confirms only populated overwrites. Feedback captures the target by default, with explicit wider capture. Connections track visible edges and preserve chosen sides where possible.

Q291–297 specify a single populated-Section deletion dialog with Unwrap, Delete with contents and Cancel. The deepest eligible expanded Section receives drops. Option-drag bypass is opt-in. Support drag reordering in tables, Groups and Sections. Retain Developer annotations across restarts and exports. Remove the Requests feedback feature, superseding the earlier return-feedback requirement, and preserve batch selection and scroll on switching. Transfer the selected Group intact or only the explicitly selected member.

Q298–303 call for direct swaps that leave intervening items alone, alongside insertion. Q304 settles the gesture. Place actions absent from Thread Details in contextual right-click menus, including formatting and provisionally Connections. No floating toolbars. Do not revisit skipped items automatically. Table headers are optional. Developer annotations target individual controls and transient canvas guides.

Q304–307 close the v1.1 interview. Centre drops swap, edges or gaps insert and open space allows free movement. Right-click preserves an existing selection when targeted and otherwise selects the clicked object. Prevent only moves that disturb locks. Apply the same gestures to table handles while protecting merges.
