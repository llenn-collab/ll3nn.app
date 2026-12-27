---
type: architecture-options
layer: brief
access_tier: private
---

# Architecture comparison · Q107

The execution plan (historical; `git show adeee43:bundle/execution-plan.md`) uses Electron, React, TypeScript and SQLite to get a working build quickly. These are engineering defaults under the owner’s 2026-12-21 direction. No benchmarks have run.

## Workload

Use the [text box walkthrough](design.md) as the common test. Select a text box, place it in a different workspace, edit it while moving through a media-rich scene, review the change and reopen offline. Run the same durable operations without a window. An approach that loses an origin, changes another workspace without acceptance or needs a GUI to recover work fails regardless of speed.

## Complete alternatives

| Candidate | How the parts fit | Cost or reason to reconsider |
| --- | --- | --- |
| Rust library and CLI, Tauri, React and TypeScript | [Tauri commands](https://v2.tauri.app/develop/calling-rust/) expose the same library operations as the CLI. Keep gestures and live editing in the web view. | Two languages and a command boundary. [System WebKit](https://v2.tauri.app/reference/webview-versions/) varies with macOS. Test text selection, basic formatting and external image drops on supported versions. |
| TypeScript core and CLI, Electron, React | A [utility process](https://www.electronjs.org/docs/latest/api/utility-process) can run the core separately from the UI. Reuse command types and canvas code. A [WebContentsView](https://www.electronjs.org/docs/latest/api/web-contents-view) can host browsing separately. | Ships Chromium. Measure package size, memory and large imports. Pairing Electron with Rust is possible but adds another integration boundary. |
| C++ library and CLI, Qt Quick and QML | [Qt Quick](https://doc.qt.io/qt-6/qtquick-visualcanvas-scenegraph.html) can render via Metal. [Qt WebEngine](https://doc.qt.io/qt-6/qtwebengine-overview.html) supplies Chromium for browsing. | Prove text box editing, accessibility and external drag transfer. Worth testing if both web canvas implementations fail the scene workload. |

## Decisions that cut across shells

- **Spatial engine.** Keep the camera, visible-item lookup, hit testing and gesture preview local to the view. Compare visible HTML elements with SVG connectors against a layered [Canvas 2D](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API/Tutorial/Optimizing_canvas) scene with an HTML editor over the active text box. The former simplifies selectable text and accessibility. The latter avoids maintaining a live document element for every drawn object but needs explicit hit testing and accessible navigation. Test a GPU renderer if drawing dominates. React versus another UI library alone does not settle scene performance.
- **Editing and history.** Q115–117 require stable text box identity across edits. Keep placement identity separate. Store text and formatting together in each box revision. Search offsets serve highlighting only. Retain the common base revision for comparison alongside the submitted and current revisions. Test saving the combined revision and creating its return proposal in one transaction (Q118). Test identical boxes and edits that insert line breaks. Verify that storage tracks the prerequisite revision reviewed at each destination and preserves accepted revisions when pending requests change (Q119–121).
- **Storage.** Compare a folder of per-workspace files with [SQLite transactions](https://www.sqlite.org/lang_transaction.html) for ownership, placements, revisions and reviews. Accepting a change across several records needs one coherent result after interruption. Files alone require a recovery protocol across workspaces. SQLite allows one writer at a time, a reasonable match for one local owner. Keep media originals separately to deduplicate them. Stage and verify originals before committing references. Test interruptions and include referenced bytes in snapshots. A database transaction alone cannot cover external files.
- **Discovery.** Browsing by workspace needs no global text index. For the command palette (Q106), compare a scan with a rebuildable [SQLite FTS5](https://www.sqlite.org/fts5.html) index. For Q109–111, compare both approaches against the same fixture. Resolve hits by shared item and revision identity, join locations for expansion and keep workspace drafts distinct. Measure time to preview as well as time to first result. Require identical matches after rebuilding the index. Search results must never overwrite the original.

## Initial comparison priorities · Q112–114

Compare viewport-based rendering with the same basic editor and identical saved content. Query visible and nearby placements by bounds. Test a sparse view and a dense overview separately because culling offscreen objects cannot help when everything is visible. Check selection and caret alignment across zoom levels. Include undo, composition and all four agreed styles. A document suite and embedded browsing are unnecessary for this trial.

## Future release · Research browser fit · Q108, Q114

Run the same two-site comparison in Tauri, Electron and Qt WebEngine. Exercise concurrent views, session persistence after restart, history, bookmarks and drag capture into the canvas. Check actual sign-in flows on the sites the owner uses. A shared Chromium foundation alone cannot establish that a site accepts embedded sign-in. Measure memory with both pages active alongside a populated canvas. Report failures per site and engine before enabling built-in browsing.

## Measurements during use

Use the same Mac, fixture and gestures for each comparison. Grow the scene in repeatable steps and report where interaction degrades. Test external browser image drops independently of any embedded browser. Start with the running app. Compare the same scene in WebKit if Chromium performance warrants a shell change. Hold the scene fixed while testing the command path separately. Measure cold reopen time, typing latency, 95th-percentile frame time during pan and zoom, peak memory and storage growth. Record scene size, visible objects, image dimensions and display refresh rate. Test keyboard navigation, text composition, image drops and offline reopening. Compare headless and GUI results after interrupted review. No benchmark results exist yet.

[Engineering checks](architecture.md) · [Related topics](feature-map.md)
