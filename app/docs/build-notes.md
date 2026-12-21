# ll3nn Mac v1 execution ledger
Source: bundle/execution-plan.md, product.md, design.md, architecture.md.
Worktree: implement/mac-v1, base cc4c01f57905a246b82e2b651732ba47641afc1d.
Original checkout was dirty; copied the untracked current bundle into the isolated worktree, without modifying the original. Design kit read from the original checkout's T3 Code/T3-Code-Design-Kit. Scoped selected semantic tokens and adapted components; license retained. The kit is not bundled.

## Milestone 1
- Node 24.21.0, npm 11.19.0, arm64; exact dependency lockfile.
- Red: reopen, undo, reference, camera tests failed at unimplemented library/camera.
- Green: four tests passed, typecheck exit 0.
- Forge 8.1.2 emits .cjs; fixed main/preload paths after initial package failure.
- Ruling: better-sqlite3 13.2.0 uses Node-API prebuilds. Node and Electron 45.8.2 both opened temporary databases. Forge's redundant rebuild hit the unaccepted Xcode license. Disabled redundant rebuild only (onlyModules: []), preserving packaged native prebuild and verifying app launch. No system config or license was changed.
- Package built arm64 .app and confirmed native .node unpacked.
- Actual packaged window CDP smoke: typed Rain on the roof into Video, moved from (190,165) to (285,205), changed light/dark theme, collapsed/expanded sidebar, opened/closed command palette. Zero renderer exceptions. Browser.close then CLI read verified same ID, text, width and position.
- Ruling: synchronous validated IPC for immediate durable typing (no pending debounce on quit); local history groups consecutive typing within 800ms, holds latest 100 changes per workspace. Performance must be measured before everyday use.
- Remaining: actual reference insertion/keyboard preview, full journey and recovery. Visual fidelity not yet established against matched-scale specimens.

## Milestone 2 — reuse and review
- RED journey tests failed before implementation; GREEN 7/7 and TypeScript clean.
- ARM64 packaged app: offline CDP journey completed Pull cancel/confirm, local draft, Push, review and accept in Psychology; Video and Psychology shared accepted revision. Chip insertion initially hit a test focus race; explicit editor focus verified @ insertion and preview without extra placement. Database reopened after quit; stable IDs, geometry, accepted revision, origin and review verified.
- Next: selection operations, search, media, advanced proposals, recovery.
