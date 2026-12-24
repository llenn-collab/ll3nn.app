# ll3nn 0.4.0 interchange and local interfaces

The portable format is JSON UTF-8, version 1, with the `ll3nn` format identifier. The [structural schema](portable-v1.schema.json) and [example](examples/graph.ll3nn.json) document its envelope. The core validator is authoritative for cross-record ownership, references, cycles, checksums, URL safety and size limits; JSON Schema alone does not verify those invariants.

A portable copy is **not a backup**. Import remaps workspace, revision, element, section and connection identities. Export selection, workspace or library scope, with outside references preserved, included or omitted. Unresolved outside links remain data, never executable instructions. A verified SQLite or encrypted knowledge restore instead retains original identities. Assets contain canonical base64 image bytes and SHA-256 digests. Import validates the full payload before integration and uses an atomic transaction. Unsupported major versions fail closed. Extensions are scoped to the imported workspace. Explicitly positioned graphs default to freeform; selecting a different layout repositions the graph. Markdown/CSV/Mermaid are lossy interchange views; use native JSON for fidelity. Preview/cancel before committing.

## Owner CLI

From the source checkout: `npm run cli -- LIBRARY.sqlite execute - < command.json`. Use the owner CLI only with the GUI closed and an explicitly chosen library path. `list`, `read ID`, `execute JSON`, and `execute -` are available. All domain commands use the core permission and validation checks. Never grant an agent filesystem access to the library or owner CLI.

Inside the installed or candidate bundle, use:

```sh
APP=/path/to/ll3nn.app
ELECTRON_RUN_AS_NODE=1 "$APP/Contents/MacOS/ll3nn" "$APP/Contents/Resources/app.asar/contracts/bin/cli.cjs" --help
```

## Scoped agent CLI and MCP

Start the local host from Settings > Agents. Grant a named capability and select workspaces. Keep the one-time token in the authorized client's environment as LL3NN_AGENT_TOKEN. Do not put it in source, shell history, shared logs or a knowledge repository. Use the socket path displayed in Settings. No hosted service is involved. Alternatively an owner can start the headless host with the GUI closed, using an explicit database path.

```sh
npm run agent -- call SOCKET < command.json
npm run agent -- mcp SOCKET
npm run agent -- host SOCKET LIBRARY.sqlite
```

For a packaged client, replace `npm run agent --` with the Electron executable in run-as-Node mode and `Contents/Resources/app.asar/contracts/bin/agent-cli.cjs`. Send JSON on stdin; successful CLI calls emit JSON on stdout. MCP uses newline-delimited JSON-RPC, with tools/list and tools/call. See [agent command schemas](agent-commands.json) and use capabilities/schema to discover allowed material commands. Validate is a dry run. Submit uses an agent-specific requestId for idempotent retries; reuse it only for identical input. Revise supplies the current version and changes still pending. Read/search/export are scoped. Agent writes are proposals only, including import, deletion, unlock and new workspace creation. Owner-only approval, grants, revocation, purge, retention, backup, sync and restore cannot be invoked by the capability client. Revoke tokens when no longer needed.
