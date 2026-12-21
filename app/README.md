# ll3nn · Mac
Private offline spatial library for Universes and Canvases.

## Run
Use Node 24.21.0 (see .nvmrc). On this Mac npm has a global allow-scripts setting for another project. Use the app-scoped config, leaving global configuration unchanged:
```sh
env -u npm_config_allow_scripts -u NPM_CONFIG_ALLOW_SCRIPTS npm_config_userconfig="$PWD/.npmrc" npm ci
npm test
npm run typecheck
npm start
npm run package
```
Packaged app: out/ll3nn-darwin-arm64/ll3nn.app. Native SQLite uses the bundled Node-API prebuild, checked in both Node and Electron.

CLI and desktop share the same core:
```sh
npm run cli -- /tmp/ll3nn-sample.sqlite sample
npm run cli -- /tmp/ll3nn-sample.sqlite list
npm run cli -- /tmp/ll3nn-sample.sqlite read WORKSPACE_ID
npm run cli -- /tmp/ll3nn-sample.sqlite execute '{"type":"list"}'
```

The desktop library defaults to Electron's application data folder, not the source checkout. Use sample material until the backup/restore milestone is verified. Double-click empty canvas space to write. Drag the grip to move; drag the lower-right handle to resize. Drag blank space or scroll to pan, pinch/⌘ scroll to zoom. ⌘K opens commands, ⌘, settings, @ inserts a workspace reference. ⌘Z and ⇧⌘Z act in the current workspace.
