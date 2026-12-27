# ll3nn desktop interface map

**2026-12-27 integrated candidate:** All 17 approved non-navigation increments are implemented and merged through PR #72. Engineering verification passed: 371/371 tests in 99 suites, typecheck, signed disposable native fixtures and schema 9→10 backup/older-app refusal checks. See [integrated acceptance](post-v1.3-integrated-acceptance.md). The previously verified installed v1.3.0/schema 9 remains untouched; owner release acceptance and publication remain pending. Navigation/sidebar redesign remains deferred. Subsequent historical checkpoints below do not represent pending implementation work.

> **Round 10:** Keep existing navigation and sidebar; no new Library Home, inquiry, scope or landmark navigator. Retain existing routes and panel behavior. Approved non-navigation control changes are implemented in the verified candidate described by the [architecture](post-v1.3-patch-architecture.md).

Engineering guide for v1.0.0. Follow the [product brief](../bundle/product.md) for behavior and the [T3 source kit](../upgrade-handoff/T3%20Code/T3-Code-Design-Kit/AGENTS.md) for visual references. The kit includes relevant original components, CSS and computed tokens. No full T3 checkout is needed.

| When a feature affects… | Put it here | T3 kit family |
|---|---|---|
| The window or navigation history | Shell title bar. Keep back, forward and location together. Panel toggles, requests and save status sit on the right. | 17 shell, 02 sidebar |
| Finding and opening workspaces | Sidebar search, creation, Universe and Canvas groups. Put row operations in the row menu and library utilities in the footer. | 02 sidebar, 04 palette |
| A command available across workspaces | Command palette with the existing shortcut registry. Keep one implementation for keyboard and pointer. | 04 palette |
| Canvas geometry, capture or zoom | Workspace bottom controls and canvas gestures. Keep camera controls together and selection actions conditional. | 05 primitives |
| Text formatting | Active editor toolbar. Avoid moving the canvas when formatting. | 05 primitives, 07 inline |
| Selected content and relationships | Details panel for inspection and properties. Use MaterialActions for explicit operations. | 01 details |
| App defaults, shortcuts or storage | Settings and its existing sections. | 03 settings |
| A decision that must block editing | Shell modal with focus return and Escape support. Keep recoverable errors near the affected operation. | 05 primitives |

## Shared presentation

Use semantic theme values in app/src/ui/tokens.css and component rules in app/src/ui/theme.css. Keep SVG geometry in the Icon system. Standard navigation and canvas controls use 16 px icons inside at least 28 px targets. Small disclosure glyphs and status indicators have secondary emphasis. Use a visible focus ring, preserve accessible names when labels collapse and check selected, hover, disabled and overflow states in both themes.

## Canvas behavior

Alignment reaches 1,200 screen pixels across rows or columns. The standard capture threshold is 9 screen pixels. Alt bypasses snapping. Equal-spacing candidates stay local to the moving row or column. Drag a box directly outside edit mode, or use its handle. Links preview the same boundary anchors used for release, with 18 screen pixels of tolerance. Hold Z and drag right or left. Every 180 pixels doubles or halves zoom around the press point, bounded to 10–400%.

Discard only untouched auto-width prose created in this session. The existing revision, usage and history safeguards apply. Keep trailing blank paragraphs in storage and focus the last populated block on entry. Clipboard image bytes take priority over accompanying URLs. Retain missing-original warnings.

### v1.0 source comparison

Use the [pinned T3 web source](https://github.com/pingdotgg/t3code/tree/4b537877100a96c40f85176ce66e8be59a4631dd/apps/web/src) for the top bar, sidebar and search behavior. Keep the 52px top bar and compact controls. The Mac traffic light inset, project filter reset and local status actions are ll3nn adaptations. They do not establish new product decisions.
## v1.1 parity

**Owner requirement.** T3 Code takes priority across the interface and canvas. Read upstream source directly on GitHub without cloning. The v0.5.0 map documents prior choices.

**Engineering verification proposal.** Record the upstream revision and match each component to its source, starting with [foundations](https://github.com/pingdotgg/t3code/blob/main/apps/web/src/index.css) and [button variants](https://github.com/pingdotgg/t3code/blob/main/apps/web/src/components/ui/button.tsx). Compare both apps at default settings on the same display and at the same window size. Check rendered type, line height, spacing, icon bounds, radii, borders, colour, glass, shadows, motion and interaction states. Derive canvas-only controls from the nearest upstream primitives and document any gaps.

Measure app scale separately from canvas zoom. Check text wrapping and editing, images, links, sections, connections, handles, selection bounds, hit testing, snapping, Fit and drop coordinates at multiple zoom levels. Verify saved arrangements with fixtures. The reported 75% is a clue for comparison, not a prescribed multiplier.

## Command order

Q266 delegates ordering to the maintainer. For v1.1 keep one continuous list in this stable workflow order, with no visible category headings. Keep the existing search and availability rules. The examples below indicate placement for commands that exist.

1. Create a workspace, capture, add and import.
2. Edit, duplicate, connect and delete.
3. Group, arrange, tidy and manage Sections.
4. Navigate, fit and change view.
5. Inspect ownership, branch, pull, push and export.
6. Open Requests, history and Trash.
7. Open Settings.

Use the unified Requests entry from Q231. Do not reorder by recency.

## Contrast and Glass opacity

Q274 requires upstream behaviour, including the components that consume these settings. Source observations from T3 Code main on 25 December, separate from ll3nn implementation evidence.

- [Appearance controls](https://github.com/pingdotgg/t3code/blob/main/apps/web/src/components/settings/AppearanceSettingsPanel.tsx#L175) update percentage settings independently and expose individual resets.
- [Contrast calculation](https://github.com/pingdotgg/t3code/blob/main/apps/web/src/appearanceContrast.ts) caps the base at 100%. Above 100%, the excess boosts foreground contrast and one quarter of that excess boosts borders. [Styles](https://github.com/pingdotgg/t3code/blob/main/apps/web/src/index.css#L1700) apply these variables to toolbar text, controls, borders, inputs and focus rings. The contrast target follows the theme.
- [Glass surfaces](https://github.com/pingdotgg/t3code/blob/main/apps/web/src/index.css#L443) include translucent backgrounds, tinted alerts, dialogs and dropdowns with distinct colour mixes. [Settings application](https://github.com/pingdotgg/t3code/blob/main/apps/web/src/appInit.tsx#L99) disables backdrop filtering and blur at 100% opacity and restores theme behaviour below it.
- Future verification should compare matching surfaces in both themes at default and extreme settings. Include missing surface styles and state treatments. Avoid filtering user images or changing authored colours as a shortcut.

## Context menus

Q299–300 place actions absent from Thread Details in the relevant right-click menu. Keep text and table formatting there. Connections is a provisional submenu. Avoid floating toolbars. Q303 permits inspecting transient canvas controls in Developer mode.

## v1.2 feedback vocabulary
See [the numbered acceptance map](v1.2-feedback-acceptance.md). Use trailing-edge aligned anchored menus; retain pointer anchoring and collision handling. The main sidebar and Thread Details are exclusive, the latter uses SquareMenu and Command-Shift-B. The project breadcrumb identifies the workspace, not its type. Workspace cards follow the three-line ThreadRow pattern and show only authentic local lifecycle metadata. Global Requests follows the Issues list-first surface in either sidebar state; select a row for review. Use semantic save glyphs rather than persistent save text.
