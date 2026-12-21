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

## Milestone 3 — everyday use
- Formatting, selected material actions, grouping/independent wrapping, lock, tidy, conversion markers, connections, search and preview, URL/video/image references, offline originals, crops, selective review, independent forks, pending revision dependencies and atomic acceptance implemented.
- Tests include red/green group resize and connection/bin/history continuity, grouped search vs independent copies and drafts, media deduplication and advanced-review rollback/retry.
- Actual native Safari, Chrome and Finder drops verified separately on the Mac. Browser URL references retained; Keep offline stored a single SHA-256 original for three identical captured images. Disposable source files removed and preview cache cleared; media opened from stored originals after restore/restart. Fixture windows/server closed.
- Packaged offline journey (including actual @ chip insertion and preview) passed with zero renderer exceptions.

## Milestone 4 — recovery and delivery
- Schema 2 migration, pre-upgrade snapshot, transactional rollback, persistent library location, verified move, integrity/foreign-key and original-hash verification (including historical references), separate restore candidate, explicit switch, daily-after-change backups and five automatic generations with manual backups separate. Unavailable folder retains last successful backup and retry works after folder returns.
- Actual packaged restore drill: three workspaces (including fork), local draft, pending proposal, commits, bin, geometry, origins, connections and images checked against restored database before switch; source image files and original test library made unavailable; installed app reopened restored material offline and rendered original image. No renderer exceptions.
- Fresh install from lockfile with scripts disabled and explicit Electron install; native Node-API SQLite verified in Node and Electron. Final typecheck and 18 tests in 11 suites passed. ARM64 package built; local app installed at ~/Applications/ll3nn.app, ad-hoc signed and strict signature verified. Launched normally without test-library override or debug port. Original design checkout remains at cc4c01f.
- Prior packages in out/milestone-1 and out/milestone-2; compatible schema-1 disposable sample snapshot in out/rollback/schema1-sample.sqlite. These are local build artifacts, not source commits.
- Benchmarks: 2,000 sparse + 500 dense text notes; read 5.03/1.25 ms, edit p95 0.24/0.20 ms, reopen and read both 6.86 ms. Renderer: 9/330 visible boxes; input CDP round trip p95 6.39/7.83 ms; two-RAF pan/zoom p95 about 34 ms; reported JS heap ~10.1 MiB (not process RSS). Synthetic text-only scenes, not a maximum-capacity guarantee. Benchmark scripts retained.
- Production dependency audit: zero known advisories. Full audit: high-severity tar advisory in development-only node-gyp/Forge toolchain; not shipped as a runtime dependency. Do not use the vulnerable development toolchain to extract untrusted archives. No global config changed.
- Decisions/limits: T3-inspired semantic token/component adaptation, not certified pixel-identical; group resizing scales horizontal positions and widths and preserves independent text; originals are conservatively retained even when unreferenced; restore UI presents inventory/metadata, with full database comparison used in the verification drill. Backup destination intentionally left for owner to choose. No sync, AI, mobile or local video implementation beyond v1 scope.
