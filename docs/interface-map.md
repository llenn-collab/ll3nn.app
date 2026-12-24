# ll3nn desktop interface map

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
