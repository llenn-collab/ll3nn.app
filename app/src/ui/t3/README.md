# T3 component foundation

Source: https://github.com/pingdotgg/t3code/tree/efc867469aa92f6642519b8989e9ef5a8612633f/apps/web/src ; selectively retrieved files, plus supplied local SettingsGroup specimen. MIT license: LICENSE-T3.txt and packaged THIRD-PARTY-NOTICES.txt.

- Primitive TSX and upstream.css preserve upstream source, with local import wiring and Tailwind layer/source integration.
- cn.ts, sidebar-menu-button.tsx, SettingSelect.tsx, controls.tsx and windowControlsOverlay.ts bridge app-specific dependencies and semantic contracts. DesignGallery.tsx exposes interactive samples in Settings. Use these components before creating any new visual primitive.
- Keep product state, persistence, spatial canvas interactions, ll3nn identity and user preferences separate from UI primitives. Do not import upstream chat-specific state or branding.
- Verify both themes, focus, keyboard, hover/disabled and narrow sizes. Run the fixture-only native gallery script and component tests. Match reference states before certifying fidelity.

Outstanding: complete layout and workflow/editor/overlay migration and direct matched-state visual comparison. The current foundation is not full pixel-parity certification.
