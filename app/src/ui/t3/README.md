# T3 component foundation

Source: https://github.com/pingdotgg/t3code/tree/efc867469aa92f6642519b8989e9ef5a8612633f/apps/web/src ; selectively retrieved files, plus supplied local SettingsGroup specimen. MIT license: LICENSE-T3.txt and packaged THIRD-PARTY-NOTICES.txt.

- Primitive TSX and upstream.css preserve upstream source, with local import wiring and Tailwind layer/source integration.
- cn.ts, sidebar-menu-button.tsx, SettingSelect.tsx, controls.tsx and windowControlsOverlay.ts bridge app-specific dependencies and semantic contracts. DesignGallery.tsx exposes interactive samples in Settings. Use these components before creating any new visual primitive.
- Keep product state, persistence, spatial canvas interactions, ll3nn identity and user preferences separate from UI primitives. Do not import upstream chat-specific state or branding.
- Verify both themes, focus, keyboard, hover/disabled and narrow sizes. Run the fixture-only native gallery script and component tests. Match reference states before certifying fidelity.

Outstanding: complete layout and workflow/editor/overlay migration and direct matched-state visual comparison. The current foundation is not full pixel-parity certification.

## v0.5.3 surfaces

SidebarThreadHeader and sidebar layout primitives, ThreadDetailsSection and ThreadDetailsControl/styles are copied from the supplied T3 source kit with import/dependency adapters. SidebarThreadRow and ThreadDetailsCard presentation are adapted to ll3nn workspace state and placement. This is not wholesale reuse of upstream stateful Sidebar.tsx or ThreadDetailsPanel.tsx. See app/docs/t3-source-map.md for scope.


## v0.5.4

Added source-backed SidebarStageBackdrop, ProjectMonogram, CollapsibleSectionHeader and dialog primitives with a local ActionDialog bridge. The sidebar uses the real menu and radio items; its search history is held only in the renderer session. Workspace renders the Thread Details tools directly, without a duplicate floating toolbar or portal mount. Local canvas commands and persistent state remain owned by ll3nn.
