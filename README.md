# ll3nn — Mac spatial memory

This is the canonical working repository. The application is local-first and the user library is private. Do not add local databases, backup archives, or build products to Git.

Start with [HANDOFF.md](HANDOFF.md) and [current release status](docs/current-state.md). The [product brief](bundle/product.md), [design](bundle/design.md), [architecture](bundle/architecture.md), [current implementation plans](docs/superpowers/plans/2026-12-27-post-v13-index.md) and [knowledge](KNOWLEDGE.md) preserve the creation decisions.

## Directory map

| Path | Purpose |
| --- | --- |
| `app/` | Electron/React/SQLite source, tests, migrations and build scripts |
| `bundle/`, `docs/` | Versioned design and execution references |
| `upgrade-handoff/` | Governing T3 design reference (ignored; original handoff archived) |
| `ll3nn.app` | Single runnable Mac application (ignored) |
| `data/ll3nn-library.sqlite` | Authoritative working database (ignored) |
| `data/backups/` | Local automatic and manual backups (ignored) |
| `private/archive/` | Verified former libraries, original-design-and-handoffs.tar.gz, historical-build-test-fixtures.tar.gz (ignored) |
| `app/out/upgrade-evidence/visual-report.html` | Rendered design comparison and test evidence (ignored) |

## Development

From the repository root:

```sh
cd app
env -u npm_config_allow_scripts -u NPM_CONFIG_ALLOW_SCRIPTS npm_config_userconfig="$PWD/.npmrc" npm ci --ignore-scripts --no-audit --no-fund
node node_modules/electron/install.js
npm run typecheck
npm test
```

To replace the sole runnable app after a new build, first quit ll3nn, then run:

```sh
./app/scripts/install-local.sh
open ll3nn.app
```

Build output is version-labelled (for example, `app/out/ll3nn-darwin-arm64/ll3nn v0.4.0.app`) with the same version in the macOS display name. The installer verifies the versioned package before replacing the canonical installed app and removes its redundant generated application bundle. The installed bundle retains its canonical path and the new versioned display name. It never changes the working database. Do not run test fixtures against the working database. `npm test` now creates a new marked private fixture with isolated HOME, TMPDIR, profile, backups, key-store and remote placeholders. For other test commands, use `node scripts/with-test-library.cjs -- COMMAND [ARGS]` from app/. This supplies both LL3NN_TEST_ROOT and LL3NN_TEST_LIBRARY; the core rejects missing paths, escapes and symlinks. For a full fixture round trip: `node scripts/with-test-library.cjs -- node --import tsx scripts/phase0-verify.ts`. The launcher prints its disposable fixture location. Never point it at the working library. The key-store and remote directories are placeholders for future tests, not real integrations.

The system-managed locator at `~/Library/Application Support/ll3nn/library-location.json` points to the working database. Leave the locator in place. If the repository is moved, update the locator while the app is closed, or use the app's verified library move workflow. Local automatic backups are enabled; a separate external backup is recommended to protect against disk loss.

## GitHub

The existing implementation history is preserved on branch `main`, tracking the configured application remote. Development increments use the intended construction branch and are committed and pushed only after verification and staged-content inspection; never force push. The local data, archives, handoff kit, evidence and application are excluded by Git ignore rules. Personal knowledge synchronization is a separate, manual-only future workflow and must never upload plaintext into this source repository.

Current scope and verification are documented in [current state](docs/current-state.md) and [build notes](app/docs/build-notes.md).
