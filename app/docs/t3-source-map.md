# v0.4.0 source-backed component map

The original T3 kit is at the repository's ignored upgrade-handoff/T3 Code/T3-Code-Design-Kit. Use AGENTS.md, REUSE-GUIDE.md, SCREENSHOT-FIDELITY.md and the family contracts before reusing source. The MIT notices and ll3nn branding remain; do not ship kit archives or T3 brand assets. Source and specimens may be from different revisions.

| ll3nn surface | Exact kit reference | Adaptation / state |
| --- | --- | --- |
| tokens.css, theme.css | 00-shared-design-system/original-tailwind.css (root roles, controls, light and dark); themePalette.ts; appearanceFonts.ts; computed-tokens.json | Existing scoped tokens; fixed SF Pro platform sans and Menlo, independent owner-approved sizes, app zoom separate from world coordinates |
| Settings.tsx | 03-settings/original-source/apps/web/src/components/settings/SettingsGroup.tsx, SettingsSidebarNav.tsx, settingsLayout.tsx, TypographySettings.tsx, settingsSearch.ts | Adapt semantic grouped rows, 240px navigation, content-side header, search, per-row reset and separate typography; owner categories and no server-specific dependencies |
| controls, reset and switch | 05-primitives-and-icons/original-source/apps/web/src/components/ui/button.tsx, input.tsx, select.tsx, switch.tsx; existing iconGeometry.ts | Preserve real Lucide geometry and semantic control states, native select for keyboard and accessibility |
| shell, fullscreen | 17-app-shell-windows-and-overlays/original-source/apps/desktop/src/electron/ElectronWindow.ts; 02-nightly-sidebar/original-source/apps/web/src/components/AppSidebarLayout.tsx | Existing left sidebar; native fullscreen, viewport-center rebase, no placement mutation; right details panel pending |
| details, rich content, reviews and sync | Families 01, 06, 08, 09, 10, 11, 13, 14, 15 | Pending exact source and specimen mapping at implementation |

CUA Driver 0.73.7 on macOS: evidence under ignored app/out/v040-evidence/cua and phase1. Baseline and candidate captured via actual native windows, not fabricated screenshots. Reference 03-settings/rendered-dark.png compared at native scale; supplied specimen is General page, candidate Typography page (different contents, not pixel-parity). Corrected content-side header/navigation and switch thumb color after first comparison. Subsequent captures and remaining differences belong in execution ledger.
