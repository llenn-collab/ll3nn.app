# v0.4.0 source-backed component map

The original T3 kit is at the repository's ignored upgrade-handoff/T3 Code/T3-Code-Design-Kit. Use AGENTS.md, REUSE-GUIDE.md, SCREENSHOT-FIDELITY.md and the family contracts before reusing source. The MIT notices and ll3nn branding remain; do not ship kit archives or T3 brand assets. Source and specimens may be from different revisions.

| ll3nn surface | Exact kit reference | Adaptation / state |
| --- | --- | --- |
| tokens.css, theme.css | 00-shared-design-system/original-tailwind.css (root roles, controls, light and dark); themePalette.ts; appearanceFonts.ts; computed-tokens.json | Existing scoped tokens; fixed SF Pro platform sans and Menlo, independent owner-approved sizes, app zoom separate from world coordinates |
| Settings.tsx | 03-settings/original-source/apps/web/src/components/settings/SettingsGroup.tsx, SettingsSidebarNav.tsx, settingsLayout.tsx, TypographySettings.tsx, settingsSearch.ts | Adapt semantic grouped rows, 240px navigation, content-side header, search, per-row reset and separate typography; owner categories and no server-specific dependencies |
| controls, reset and switch | 05-primitives-and-icons/original-source/apps/web/src/components/ui/button.tsx, input.tsx, select.tsx, switch.tsx; existing iconGeometry.ts | Preserve real Lucide geometry and semantic control states, native select for keyboard and accessibility |
| shell, fullscreen | 17-app-shell-windows-and-overlays/original-source/apps/desktop/src/electron/ElectronWindow.ts; 02-nightly-sidebar/original-source/apps/web/src/components/AppSidebarLayout.tsx | Existing left sidebar; native fullscreen, viewport-center rebase, no placement mutation; right details panel implemented |
| DetailsPanel.tsx | 01-thread-details-panel/original-source/apps/web/src/components/chat/ThreadDetailsSection.tsx and threadDetailsPanelStyles.ts | Context sections and compact rows; resizing and persistence |
| StructuredElement.tsx | 06-composer/original-source/apps/web/src/components/chat/ComposerCodeBlockNodeView.tsx; 08-rich-text-and-sent-messages/original-source/apps/web/src/components/chat/MarkdownCodeBlock.tsx; family 10 VirtualTablePreview.tsx | Local table/code/checklist surfaces, no execution; local syntax and editing behavior |
| Review.tsx, AgentPanel.tsx, KnowledgeSettings.tsx | Families 09, 11, 14, 15 | Local staged request comparisons and repository controls; precise matched-state comparison and remaining source mapping not certified |

CUA Driver 0.73.7 on macOS: evidence under ignored app/out/v040-evidence/cua and phase1. Baseline and candidate captured via actual native windows, not fabricated screenshots. Reference 03-settings/rendered-dark.png compared at native scale; supplied specimen is General page, candidate Typography page (different contents, not pixel-parity). Corrected content-side header/navigation and switch thumb color after first comparison. Subsequent captures and remaining differences belong in execution ledger.

Release evidence: app/out/v040-evidence/release includes actual typography, settings, review, structured content, import, fullscreen and Details screenshots. See candidate handback (historical; `git show adeee43:app/docs/release-v0.4.0.md`).


## v0.5.2 component migration

Source pin: pingdotgg/t3code@efc867469aa92f6642519b8989e9ef5a8612633f. Directly reused primitive TSX, stylesheet and MIT notice are in app/src/ui/t3; see [component contract](../src/ui/t3/README.md). Select, switch, button, input, command/autocomplete, context chip, settings group and sidebar row are integrated into live UI. The gallery offers isolated examples for all imported primitives. Existing settings categories, canvas model, theme preferences and app zoom remain. Full matched-state screenshots against a running reference and all workflow/editor/overlay migrations remain open.

## v0.5.3 shell replacement

From 02-nightly-sidebar: SidebarThreadHeader.tsx (source presentation, dependency adapters), ui/sidebar.tsx layout primitives, SidebarThreadRow.tsx adapted to workspaces. From 01-thread-details-panel: ThreadDetailsCard.tsx presentation subtree, ThreadDetailsSection.tsx, ThreadDetailsControl.tsx, threadDetailsPanelStyles.ts. T3 menus, popovers and tooltips from upstream primitive source. Local Sidebar.tsx and DetailsPanel.tsx map real ll3nn data and actions; full T3 runtime/stateful parents are not imported. Full Nightly artwork, settled lifecycle, usage and matched-state screenshot comparison remain outstanding.


## v0.5.4 integration

T3 source kit 02-nightly-sidebar/original-source/components/SidebarStageBackdrop.tsx and ProjectMonogram.tsx (local identity/state adapters), 00-shared-design-system/source/apps/web/src/components/ui/collapsible-section-header.tsx, and pinned upstream apps/web/src/components/ui/dialog.tsx. Live sidebar uses the original menu and radio components for filtering and row actions, and actual workspace groups rather than unsupported T3 shelves. SectionActions and MaterialActions use DialogPopup, DialogHeader, DialogPanel and original Button/Input controls via ActionDialog. Thread Details is the sole canvas-tools presentation, with no legacy floating toolbar. Full upstream stateful parents and all workflow surfaces remain outside this increment.


## v0.5.4 reference and Settings hardening revision

- 03-settings: SettingsSidebarNav and settingsLayout presentation recipe, SettingsGroup/SettingsSection source, AppRouteModal from app shell, WorkspacePageContainer, ThemeSettings appearance mode tile subtree and ThemeWireframe. Local categories, functional preferences, responsive search, and theme-mode adapters replace T3 router/providers. Source-backed keybinding controls with local shortcut validation and nested edit/reset dialogs. SettingsFields and SettingSlider are local adapters of SettingsRow and AppearanceSettingsPanel slider recipes.
- AgentSettings, KnowledgeSettings and LibrarySettings use original Button, Input, Checkbox, Switch, Select and SettingsSection where applicable while retaining their local permission/backup/recovery behavior. Legacy Settings-only CSS selectors removed. This is not a wholesale copy of the upstream settings runtime; unrelated settings remain reference-only.
- [Developer reference](../../design-reference/README.md) indexes the full supplied kit, original code, source hashes, source excerpts, interactive reconstructions and original recording. The catalogue and recording are not packaged in the application. Exact native matched-state certification remains open.

## v1.2 feedback source pin
Upstream revision 5c1c0bc5c98a3e5cfb22036c931c4ca5ef316e17, read directly from GitHub: apps/web/src/components/sidebar/SidebarThreadRow.tsx (three-line layout/status slot and state vocabulary), apps/web/src/components/panels/PanelLayoutControls.tsx (SquareMenu control), and upstream IssuesPage/IssueRow (list-first search, menus, rows, metadata). Local adapters: Shell, SidebarThreadRow, workspaceStatus, AgentPanel and theme.css. See ../../docs/v1.2-feedback-acceptance.md for domain mappings. No upstream service or fabricated runtime data is used.

## v1.3 Wayfinder source catalogue (#23)

The new [pinned catalogue](t3-catalogue-v13.md) records source file hashes, fixture metadata and pure resolver evidence at 5c1c0bc5c98a3e5cfb22036c931c4ca5ef316e17. Developer Mode exposes the metadata inspector; no unsupported T3 action is live. Native and rendered comparisons remain separate #25/#27 acceptance gates.
