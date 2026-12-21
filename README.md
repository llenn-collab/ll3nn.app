# ll3nn — Mac spatial memory

This is the canonical working repository. The application is local-first and the user library is private. Do not add local databases, backup archives, or build products to Git.

## Directory map

| Path | Purpose |
| --- | --- |
| `app/` | Electron/React/SQLite source, tests, migrations and build scripts |
| `bundle/`, `docs/` | Versioned design and execution references |
| `upgrade-handoff/` | Local upgrade handoff and T3 reference kit (ignored) |
| `ll3nn.app` | Single runnable Mac application (ignored) |
| `data/ll3nn-library.sqlite` | Authoritative working database (ignored) |
| `data/backups/` | Local automatic and manual backups (ignored) |
| `private/archive/` | Verified former libraries, original design checkout and original handoffs (ignored) |
| `app/out/upgrade-evidence/visual-report.html` | Rendered design comparison and test evidence (ignored) |

## Development

From the repository root:

```sh
cd app
npm ci --ignore-scripts --no-audit --no-fund
node node_modules/electron/install.js
npm run typecheck
npm test
```

To replace the sole runnable app after a new build, first quit ll3nn, then run:

```sh
./app/scripts/install-local.sh
open ll3nn.app
```

The installer verifies the package before replacing the existing app and removes its redundant generated application bundle. It never changes the working database. Do not run test fixtures against the working database. Use a separate disposable test directory and `LL3NN_TEST_LIBRARY`.

The system-managed locator at `~/Library/Application Support/ll3nn/library-location.json` points to the working database. Leave the locator in place. If the repository is moved, update the locator while the app is closed, or use the app's verified library move workflow. Local automatic backups are enabled; a separate external backup is recommended to protect against disk loss.

## GitHub

The existing implementation history is preserved on branch `main`. No remote is configured. Create an empty private GitHub repository before adding a remote and pushing. Review the tracked source and design documents before publication; the local data, archives, handoff kit, evidence and application are excluded by Git ignore rules.

The release-candidate limitations are documented in `app/docs/build-notes.md`. Consolidation does not complete the outstanding release C verification gates.
