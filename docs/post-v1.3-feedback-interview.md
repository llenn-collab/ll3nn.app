# Post-v1.3 owner feedback interview

Status: open; decisions below are owner-approved requirements, not implementation evidence. Installed baseline: v1.3.0. The next release version is not yet assigned.

## Round 1 — confirmed, 2026-12-26

| ID | Feedback | Owner decision |
|---|---|---|
| Q1 | 1, 2 | Remove the entire Fibonacci feature, superseding the prior workspace-local Fibonacci movement amendment. Keep Duplicate. No Fibonacci toggle, mode indicator, shortcut, or feature-specific snapping remains in the desired product. Ordinary free movement is retained; incidental numeric constants are not a feature requirement. |
| Q2 | 6 | Option is the exclusive measurement reveal mechanism. Remove the persistent Show measurements setting; releasing Option or losing focus hides measurement overlays. |
| Q3 | 2, 6 | Round displayed distance labels to the nearest integer. Preserve full internal geometric precision. |
| Q4 | 3–5 | Section settings: Title, Color (swatches alongside text), Parent section, Save, destructive red Delete. Remove X/Y/width/height fields and Lock button from the popover. Retain direct geometry manipulation, Thread Details locking, and current unwrap/delete-with-contents confirmation. |
| Q5 | 7 | Header project monogram must use the exact generated project color shown in the sidebar. |
| Q6 | 8 | Reduce header height from 52 to 40 CSS px; preserve native controls, drag region, alignment and usable hit targets. |
| Q7 | 9 | Add contextual Duplicate for elements, multi-selection, groups, sections and nested section hierarchies. Details of identity, membership, locks, graph edges and undo are open. |
| Q8 | 10, 11 | Remove the Local library row but retain General settings and introduce useful new functions. Existing Storage and recovery remains available. Specific new settings are open. Feedback 11 has no separate text and repeats screenshot 10; provisional duplicate. |
| Q9 | 12 | Sidebar is the primary focus of this upgrade. Reconsider its full UX, information architecture and functionality, prioritizing intuition and purpose rather than restyling current UI. |
| Q10 | 12 | Ten increasingly divergent HTML prototypes must explore Q9; no fixed list of styles or functional designs accepted yet. |

## Round 2 — owner responses, 2026-12-26

| ID | Status | Decision / owner response |
|---|---|---|
| Q11 | Open | Five proposed sidebar jobs are on the right track but incomplete; owner requests deeper questioning about intuition and purpose. |
| Q12 | Explore | Polyhierarchical navigation is interesting; compare alternative perspectives without requiring duplicated workspace identity. Not a final architecture selection. |
| Q13 | Confirmed | Distinguish opening a workspace from actively developing or settling it. Working and Settled are persistent intentional states; their presentation and detailed transitions remain open. |
| Q14 | Open / demonstrate | Owner cannot yet visualize navigation within workspaces. Show practical use cases before committing to section/thought/connection navigation. |
| Q15 | Deferred | Hold full-text knowledge retrieval and expanded search. Do not implement or treat as approved. |
| Q16 | Open / demonstrate | Context-sensitive navigation needs concrete use cases; no final approval for suggested associations or new automated behavior. |
| Q17 | Confirmed | Challenge existing sidebar mechanisms and consider prior recommendations in the exploration, without overriding Q14–16 reservations. |
| Q18 | Confirmed | Ten functional interactive HTML prototypes, shared synthetic data, realistic workflows, comparison gallery; no production sidebar changes before selection. |
| Q19 | Confirmed | General houses application-wide behavioral defaults: startup, default workspace type/project, navigation restoration, link opening, capture destination, sidebar startup and workspace naming. Check existing behavior; exact choices and defaults remain open. |
| Q20 | Confirmed | Duplicate creates independent identities and editable material, not linked appearances. |
| Q21 | Confirmed | Copy internal connections and metadata with remapped endpoints, not connections crossing the copied boundary. |
| Q22 | Confirmed | Recursively copy selected hierarchy, including groups, nested sections, content, titles, colors and relative geometry. |
| Q23 | Confirmed | Same workspace and immediate enclosing context where applicable; collision-aware placement preferably to the right; select copies. |
| Q24 | Confirmed | Locked originals can be duplicated; originals stay locked and copies are editable/unlocked. |
| Q25 | Confirmed | Duplication is atomic and one undoable operation; no partial copies on failure. |

### Additional owner requirement — simple tables (T1)

A table must be only editable cells in the desired number of rows and columns, nothing else. Supersedes prior complex table UX requirements (header modes, sort, merge/split, drag handles, per-cell formatting, width inputs, CSV toolbar and similar controls). Exact size-selection interaction, keyboard behavior, automatic sizing, clipboard scope and safe legacy-data treatment remain open; no destructive conversion is approved. Existing non-table structured elements are unaffected.

## Round 3 — owner responses

| ID | Status | Decision / owner response |
|---|---|---|
| Q26 | Prototype evaluation | Evaluate proposed entry intentions in prototypes; owner cannot give a verdict before seeing them. |
| Q27 | Explain / prototype | Owner asks how cognitive offloading would actually work; demonstrate concrete resume cues rather than assuming new functionality. |
| Q28 | Prototype evaluation | Scoped navigation is difficult to visualize; demonstrate it. |
| Q29 | Principle confirmed | Returning to a workspace should resume an intellectual context, not merely reopen a document; exact restoration fields are deliberately undecided until usage informs them. |
| Q30 | Confirmed | Unclassified, Working and Settled are deliberate lifecycle states; opening alone must not mark Working. Current Working behavior is wrong. |
| Q31 | Prototype evaluation | Faceted navigation is difficult to visualize; compare functional examples rather than requiring a final abstract verdict. |
| Q32 | Explore | Attention layer sounds useful but has no accepted concrete definition; demonstrate options. |
| Q33 | Prototype approved | Spatial outline / section navigation is interesting; include it in prototypes before production commitment. |
| Q34 | Confirmed for exploration | Prototype contextual navigation from explicit relationships, not inferred AI recommendations. |
| Q35 | Confirmed | Progressive disclosure and an uncluttered default interface. |
| Q36 | Confirmed | Compact row/column grid selector at table creation; only cells remain on the canvas afterward. |
| Q37 | Revised | Add a Table control in Thread Details, styled like the existing Section split control, with a settings gear; finalize its contents with the owner. Right-click-only dimensions proposal is superseded. |
| Q38 | Revised | Arrow keys move between cells; Enter adds a row. Exact insertion, focus and text-editing rules remain open. |
| Q39 | Confirmed | Ordinary clipboard operations and rectangular paste, without CSV toolbar. |
| Q40 | Deferred | Existing complex tables and legacy metadata treatment left for later. No destructive conversion approved. |
| Q41 | Confirmed | Configurable startup destination (last workspace default, chosen workspace/project or neutral library view). |
| Q42 | Confirmed | Behavioral settings are defaults, not restrictions; explicit actions may override. |
| Q43 | Rejected / clarify | Owner wants explicitly selected elements inside a selected section duplicated too; do not silently deduplicate overlapping structural selections. Clarify whether this means one additional standalone copy or another copy within the copied section, and how connections map. |

## Round 4 — owner responses

| ID | Status | Decision / owner response |
|---|---|---|
| Q44 | Prototype approved | Explore ten increasingly divergent directions: refined, hierarchical, continuity, focus, faceted, contextual, attention, temporal, associative, adaptive. Evaluate before choosing production architecture. |
| Q45 | Prototype approved | Demonstrate explicit continuation markers, navigation history and resume cues; exact persisted context remains undecided. |
| Q46 | Positive / prototype | Owner believes scoped navigation could work and has an idea; explore temporary scopes without changing organization. |
| Q47 | Prototype approved | Compare project, lifecycle and recency lenses over the same workspace identities. |
| Q48 | Prototype approved | Explore attention independently of pinning, recency and lifecycle; no final permanent attention model yet. |
| Q49 | Prototype approved | Shared synthetic library, representative interactive canvas, comparable navigation and organization tasks. |
| Q50 | Demonstrate | Owner cannot visualize Table split control; provide concrete interactive demonstration before finalizing its primary action. |
| Q51 | Confirmed | Table settings popover contains Rows, Columns, Save, destructive Delete only. |
| Q52 | Confirmed | No table title property. |
| Q53 | Confirmed | Click selects cell, typing edits, double-click edits existing text, arrows move cells when selected and caret while editing, Escape returns to selection. |
| Q54 | Confirmed | Enter inserts a row immediately below current row and focuses same column in new row. |
| Q55 | Confirmed | Shift+Enter inserts a newline in current cell. |
| Q56 | Confirmed | Automatic column sizing and wrapping, row height adapts to tallest cell; no manual dimension controls. |
| Q57 | Confirmed | Shrink from trailing rows/columns; confirm removal of populated cells, not empty cells; undoable. |
| Q58 | Confirmed | Rectangular paste expands table as needed; no silent truncation. |
| Q59 | Confirmed | Both Delete entry points use the same lock-aware Trash and Undo operation. |
| Q60 | Confirmed | Option C: if a selected Section A contains explicitly selected X and unselected Y, the duplicate A′ contains X′, Y′ and an additional X″. No extra copy outside the duplicated section. Multiple nested overlaps and additional edge mapping remain open. |
| Q61 | Confirmed | Deliberate transitions between Unclassified, Working and Settled; new workspace starts Unclassified unless explicitly chosen otherwise. Settling does not lock, archive or delete material. |

### Prototype evidence — Round 4

Standalone sidebar comparison and table specimen (rejected specimen removed; evaluation recorded in the interview) created locally, with ten distinct functional modes, shared synthetic workspaces, explicit relationships, continuation cues, scope/facets/lifecycle/attention, navigation and table control demonstration. JavaScript syntax check and JSDOM interaction smoke passed for all ten modes and representative workflows. Native browser visual fidelity, actual keyboard/paste behavior, production persistence, locks, structural duplication and full General settings are not certified; utilities are placeholders. No production data or application code used.

## Round 5 — owner responses

| ID | Status | Decision / owner response |
|---|---|---|
| T2 | Confirmed | Retain existing centered screen-modal table size grid, not a popover next to Thread Details. |
| Q62 | Confirmed conditional | If an additional explicit overlapping copy is possible, place it near its corresponding copy within the copied section, expanding bounds if necessary. |
| Q63 | Revised | Preserve connections on additional duplicates too; do not leave the extra copy disconnected. Prior internal-only boundary rule remains unless owner explicitly changes it. Exact edge mapping is open. |
| Q64 | Corrected premise | Owner notes selecting a section already includes its complete contents. Current renderer separates section and placement selection; selecting a placement clears section selection. Do not invent a simultaneous ancestor/descendant selection UX. Clarify whether Q60–63 have any reachable case; ordinary section duplication copies each contained item once. |
| Q65 | New direction | Workspace-level default typographic hierarchy: a single dropdown in Thread Details with Heading, Subheading, Body copy and Special. Roles differ in size, style and color. Role granularity, default values, customization, semantics and inheritance require interview. |
| Q66 | Explain | Owner asks what a split button is. Explain existing section pattern and clarify whether a gear beside Table is desired. |
| Q67 | Rejected / new prototypes | Owner dislikes all ten first-round designs because navigation stays confined to a sidebar. Explore innovative navigation surfaces beyond a fixed sidebar. Keep the first gallery as rejected historical evidence; do not select a production design. |

### Prototype evidence — Round 5

Navigation beyond the sidebar (rejected specimen removed; evaluation recorded in the interview) is a second local HTML gallery: library home, command aperture, workspace dock, spatial outline, zoom-out atlas, canvas portals, radial navigator, breadcrumb universe, continuity ribbon and relationship constellation. Ten interaction modes use shared synthetic state; the canvas has no permanent sidebar. Node syntax check and JSDOM interaction smoke passed for all ten directions and representative navigation, lifecycle, resume and theme workflows. Zoom-out atlas is discrete simulated navigation levels, not a continuous semantic zoom implementation. Browser visual acceptance and production integration remain pending. The first gallery's table specimen was independently amended to center its existing 8×8 size picker; syntax and JSDOM selection checks passed. No production code/data changes.

## Round 6 — owner responses, 2026-12-27

| ID | Status | Decision / owner response |
|---|---|---|
| Q68 | Confirmed | Typography role applies to an entire text box, not individual paragraphs. |
| Q69 | Confirmed / details open | Default size hierarchy uses the golden ratio; all typography parameters configurable in Settings. Ordinary text uses white on dark mode and black on light mode, progressively lower opacity down ranks. Special references supplied video. Exact base, rounding, opacity and accessibility values open. Golden-ratio typography does not reinstate retired Fibonacci drag functionality. |
| Q70 | Confirmed | New ordinary text boxes default to Body copy. |
| Q71 | Confirmed | Single Thread Details role dropdown reflects current role; changes appearance immediately without changing content. |
| Q72 | Confirmed | Global defaults and optional workspace overrides configurable in Settings. |
| Q73 | Confirmed | Role style changes propagate to every text box using that role in its scope. |
| Q74 | Confirmed | Configurable size, weight, color, italic, underline, letter spacing and line height. Settings is the configuration surface. |
| Q75 | Expanded | Special includes a video-referenced code editing experience and distinct treatments for quotation, important conclusion, question, insight, exception and principle. Subtype menu, styling and relationship to existing code material open. |
| Q76 | Revised / primary feature | Typography roles are visual rather than automatic structural ownership, but MUST determine spacing between text elements. Role-driven spatial rhythm is the primary feature; geometry, snapping/reflow and precedence contract open. |
| Q77 | Confirmed | Headings and subheadings may serve as navigable canvas landmarks; no automatic ownership implication. |
| Q78 | Confirmed / default open | Inline manual formatting must be toggleable in Settings. Whether enabled by default, and what disabled means for existing marks, open. |
| Q79 | Confirmed | Multi-selected text boxes can change role together as one undoable operation. |
| Q80 | Ambiguous | Owner answered no to question about automatic progression; deliberate assignment is the provisional interpretation, clarify before implementing automatic inference. |
| Q81 | Deferred | No dedicated role shortcuts for now. |
| Q82 | Clarify | Owner asks what the question means. Explain ordinary recursive duplication versus previous hypothetical overlap; no selection redesign or extra copies approved. |

### Video evidence

Owner-supplied recording: CleanShot 2026-12-26 at 23.54.54(1).mp4, approximately 83 seconds, inspected via sampled frames across the recording. At approximately 10–25s a searchable language dropdown lists Plain text and many languages (Assembly, Bash, C, C++, CSS, JavaScript, JSON, Python, etc.); 30–40s shows Bash text being edited with syntax colors; 45–50s shows switching to JSON; 60–80s shows searching for JSON, entering braces and an indented quoted string with syntax highlighting. The reference establishes the language-selectable editing UI and live visual treatment, not a code execution requirement or proof of every editor behavior. The recording is a conversation attachment, not copied into the repository. Existing StructuredElement has a separate code type with language selection, regex highlight for display and a textarea for editing; desired integration with Special must be resolved.

## Round 7 — owner responses, 2026-12-27

| ID | Status | Decision / owner response |
|---|---|---|
| Q83 | Confirmed | Body copy base is the existing configurable canvas typography size; upper ranks derive from it using the golden ratio. No separate independent default base. |
| Q84 | Confirmed | Configurable ordinary text opacity ranks (initial 100%, 85%, 70%); white in dark mode, black in light mode. Special syntax uses mode-specific colors and styling. |
| Q85 | Confirmed | Recalculate generated upper rank sizes when base changes; explicit size overrides take precedence. |
| Q86 | Confirmed | All spacing follows a golden-ratio scale; role pair and direction determine preferred gaps. |
| Q87 | Confirmed | Configurable initial role-pair matrix proposed in Round 7: vertical values in world units, based on 8, 13, 21, 34, 55. Heading row 55/21/13/21; Subheading 55/34/8/13; Body copy 55/34/13/21; Special 55/34/21/21; column order Heading/Subheading/Body copy/Special. |
| Q88 | Confirmed / scope details open | Magnetic spacing is configurable in Settings and unique to each project. Structural/reflow behavior applies to deliberate arrangements, not universal freeform layout; clarify project-level configuration and inheritance. |
| Q89 | Confirmed | Never move unrelated distant elements together merely due to roles. |
| Q90 | Confirmed | Local reflow on content-height changes within established arrangements; leave unrelated canvas material stationary. |
| Q91 | Confirmed | Role change updates typography and local arrangement in one undoable operation, respecting locks. Owner requests fewer contrived edge cases and more reasonable implementation judgment. |
| Q92 | Confirmed | Independent horizontal and vertical gap configuration; primary matrix is vertical. |
| Q93 | Rejected | No manual spacing override mechanism for role-governed arrangements. Ordinary free canvas placement remains; role spacing configuration is the control. |
| Q94 | Confirmed | Gaps measured in world units, independent of zoom. |
| Q95 | Confirmed | Special is a family of subtypes (Code, Quotation, Important conclusion, Question, Insight, Exception, Principle). Selected Special has contextual settings gear like Table and Section. |
| Q96 | Confirmed / visual exploration | Distinct visual identity for each Special subtype; emphasize color, inspired by T3 Code context chips. Configurable treatments; ordinary roles remain monochrome. |
| Q97 | Confirmed | Special → Code integrates the existing code element into the text role system, preserving text content and identity; no competing editors. |
| Q98 | Confirmed | Match reference searchable language selector, icons, Plain text, live syntax highlighting, multiline editing; no execution implied. |
| Q99 | Confirmed | Each Special subtype inherits Special gap defaults and can override them in Settings. |
| Q100 | Confirmed | Inline formatting toggle off by default; enable bold/italic/underline/strikethrough; disabling prevents new inline formatting without deleting existing marks. |
| Q101 | Confirmed | No automatic role inference; new ordinary text boxes default to Body copy. |
| Q102 | Confirmed | Duplicate complete selected structure once with independent identities, editable copies, roles, geometry, nested hierarchy and internal connections. No artificial overlapping-copy behavior. Supersedes Q43/Q60–63 hypothetical overlap. |

## Round 8 — owner responses, 2026-12-27

| ID | Status | Decision / owner response |
|---|---|---|
| Q103 | Confirmed | Typography Settings groups Type scale, Text roles, Special and Spatial rhythm within the existing category. |
| Q104 | Confirmed | Each project inherits global spacing defaults until customized; a project selector in Typography Settings provides independent configuration and reset to global defaults. |
| Q105 | Confirmed | Establish role-governed arrangements naturally through magnetic placement; do not require manually creating a layout container or group. Maintain local reflow within established arrangements. |
| Q106 | Confirmed | Global Special appearance belongs in Typography Settings; the selected Special's contextual gear exposes its applicable element-specific properties. |
| Q107 | Confirmed / visual exploration | Try T3 context-chip-inspired distinct subtype colors and visual treatments, with a configurable pastel toggle. Each subtype also needs non-editable, type-specific visual elements (e.g. rendered double quotation marks for Quotation), visibly distinct from typed content. Exact marker shapes, palettes and pastel default remain subject to visual evaluation. |
| Q108 | Confirmed | Live Typography Settings preview updates role sizes, opacity, styles and spacing immediately. |
| Q109 | Preference / architecture open | Owner liked v2 prototype 01 Library Home more than the other directions, but it still does not match the intended navigation and owner has no clear vision yet. Do not treat preference as architecture approval. Explore navigation purpose and mental model from concrete use rather than assume a permanent sidebar or copy Library Home. |

## Round 9 — owner responses, 2026-12-27

| ID | Status | Decision / owner response |
|---|---|---|
| Q110 | Prototype requested | Show a working spatial library concept, not merely a description. |
| Q111 | Open / constraint | Sections are optional; many workspaces contain directly placed thoughts without sections. No mandatory hierarchy or fixed number of levels approved. Demonstrate both forms. |
| Q112 | Demonstrate | Show how multiple navigational pathways reach the same material without changing ownership or duplicating it. |
| Q113 | Demonstrate | Show how an owner-authored intellectual question becomes an entry point to existing knowledge; not approved as a permanent feature yet. |
| Q114 | Prototype approved | Five more complete alternative environments: Intellectual Atlas, Spatial Library, Intellectual Desk, Inquiry Network, Continuous Canvas. Compare actual use, not just mechanisms. |
| Q115 | Confirmed preference | Full-window overview has potential as projects/workspaces accumulate; absence of permanent sidebar and visibility of projects appealed. Treat these as design requirements for the next exploration, not final information architecture. |

### Prototype evidence — Round 9

Five integrated navigation environments (rejected specimen removed; evaluation recorded in the interview) created with 12 projects and 144 synthetic workspaces, no permanent sidebar, sectioned and sectionless canvases, project drilldown, name filters, lifecycle, resume cues, explicit cross-project pathways and owner-authored inquiry links. Intellectual Atlas emphasizes overview; Spatial Library permits dragging project territories; Intellectual Desk prioritizes continuity; Inquiry Network provides question-based routes; Continuous Canvas uses discrete drilldown levels including direct thoughts. Node syntax and JSDOM interaction smoke passed for all five modes, identical workspace identity/state through different paths, section/loose thought navigation, adding pathways and inquiries, resume cues, filtering and history/reset. Spatial drag, native browser visual acceptance and continuous semantic zoom are not certified; data is session-only and production architecture remains unselected. No production code or personal data used.

## Round 10 — patch scope, 2026-12-27

Owner rejects the navigation designs as artificial-looking, unattractive, non-intuitive and lacking a clear form-following-function purpose. **Defer all navigation and sidebar redesign in this patch.** Earlier gallery evaluations, preferences and Q9–18/Q26–35/Q44–49/Q61/Q67/Q77/Q109–121 remain historical exploration, not implementation authority for this patch. Do not continue navigation prototyping in this delivery. Rejected HTML specimens were removed during repository cleanup; their recorded evaluations remain.

Owner requests architecture and writing-plans for the finalized remaining upgrades. See [architecture and delivery contract](post-v1.3-patch-architecture.md) and [implementation plan index](superpowers/plans/2026-12-27-post-v13-index.md). These are proposed engineering designs for owner review, not evidence of implementation. Current installed v1.3.0 remains unchanged.

- Include retired Fibonacci/measurements, Section controls, header monogram and 40px chrome, General defaults using existing navigation routes, recursive Duplicate, new simple tables, whole-box typography, Special/code, role-pair golden-ratio spacing, project profiles and local reflow.
- Preserve navigation/sidebar/status behavior; defer navigation-dependent lifecycle redesign, heading landmarks and new Library Home or restoration surfaces. General setting variants that require a new navigation surface remain deferred. This interpretation is documented for owner review.
- Keep legacy complex tables unchanged; exact Special visuals, horizontal spacing defaults, table primary action, profile update policy and General defaults are engineering proposals in the architecture, not newly approved decisions.
- Planning phase only; no implementation, installation, version bump, external agent or personal library access.

### Repository cleanup — 2026-12-27

Cleanup verification (2026-12-27): TypeScript typecheck passed; full disposable-fixture suite passed 299/299 tests across 79 files (exit 0). Removed 18 stale Markdown files and three rejected HTML specimens; retired four net obsolete test cases while preserving the general mutation regression and live legacy compatibility. No production source, schema, package, installed app or library changes. Earlier release-specific native reproduction scripts remain available as historical evidence for v1.3.0; they are not the next patch acceptance gate. Tracked removed documents are recoverable from Git history; rejected untracked HTML files were deleted.

## Evidence and open design frontier

- The current renderer reveals measurements when either the preference or Option is active; the preference defaults to true. This explains feedback 6, but is not a fix.
- Current duplication creates independent items and remaps copied groups and internal connections, drops section membership and does not clone section containers. New section duplication needs an explicit contract.
- Current sidebar presents recent/pinned workspaces, active Canvas as Working, Settled, name-only search, project filtering and footer utilities. These are baseline capabilities, not constraints on the new information architecture.
- General currently contains only the Local library row; Appearance is already the default Settings route.
- TableGrid and StructuredElement currently expose header modes, sorting, range/merge/split, formatting, row/column handles, dimensions and CSV controls; the core Table stores styles, merges, widths and heights. Existing data must not be discarded as an unintended consequence of simplification.
- Round 10 expressly defers navigation/sidebar redesign. Gallery evaluations remain historical exploration; the rejected HTML files were removed from the working tree. Finalized non-navigation upgrades are mapped to the architecture and five subsystem plans; no implementation yet. Special visual review and table primary action remain proposed decisions; full-text retrieval and legacy conversion deferred.
- No source, installed application, personal library, or release version changed. No external coding agents used.

## Documentation protocol

Update this decision record on each interview turn; immediately reconcile affected governing requirements, glossary, design/feature maps, historical supersession notices, handoff, current implementation status and change log. Add ADRs only for consequential decisions with real trade-offs. Preserve historical release evidence rather than rewriting it as if the new requirements were implemented.
