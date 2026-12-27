---
type: architecture
layer: brief
access_tier: private
---

# ll3nn — Engineering boundaries and estimates

**2026-12-27 integrated candidate:** All 17 approved non-navigation increments are implemented and merged through PR #72. Engineering verification passed: 371/371 tests in 99 suites, typecheck, signed disposable native fixtures and schema 9→10 backup/older-app refusal checks. See [integrated acceptance](../docs/post-v1.3-integrated-acceptance.md). The previously verified installed v1.3.0/schema 9 remains untouched; owner release acceptance and publication remain pending. Navigation/sidebar redesign remains deferred. Subsequent historical checkpoints below do not represent pending implementation work.

The first hands-on target is Mac only (Q54). The owner requires an independently executable, inspectable and testable core. Replacing the GUI must preserve data and operations. Swift and SwiftUI are excluded. The execution plan (historical; `git show adeee43:bundle/execution-plan.md`) starts with Electron, TypeScript, React and SQLite as engineering defaults.

See the [architecture comparison](architecture-options.md) for alternatives and measurement criteria (Q107).

## Recommended separation

The core applies commands, checks rules and saves durable changes. A command-line interface (CLI) can exercise those commands without drawing a window. The graphical interface (GUI) handles gestures, layout of controls and rendering. Persist authored canvas positions independently of screen pixels. Future authorized software assistants could call the same operations. No assistant is required or currently planned for implementation.

Example check · Q115 — create Mother and Childhood without a window, place one Mother text box in Childhood, move it, reopen both, verify that the original position in Mother was preserved. Test both directions. Edit in Mother and verify Childhood keeps its version after reopening. Repeat with the roles reversed. Applying a proposed change requires explicit acceptance and must preserve the original version (Q56).

## Workspace behavior · Q58–60

A shared implementation can support distinct workspace kinds. Exclude in-place Canvas → Universe conversion. Check borrowing into a Canvas from both a Universe and another Canvas. Browsing paths must leave authored placements and connections unchanged. Confirming a selection adds only the chosen material.

Edit a borrowed text box twice, close and reopen. The latest local wording must survive, with zero proposals and no change elsewhere. Explicitly propose the edit and verify the receiving version remains unchanged until acceptance.

## Proposed storage inventory

- Keep authored text, URLs, selected ranges, placements, styles, groups, locks, connections and explanations. Preserve identities across edits where behavior requires it.
- Q122–124 · Interleave Canvas and Universe edits and verify workspace-local undo. Undo accepted wording and verify only the recipient gains a draft. Restart offline and check that saved edits and drafts remain while ordinary undo history is empty.
- Account for drafts, review decisions, branches, revisions and checkpoints separately from ordinary undo. Their retention is open. Every Universe and Canvas has a separate bin without automatic expiry (Q69, Q98).
- Consider a local structured database and managed originals shared across uses. Avoid duplicating a large video for each appearance or unchanged branch. Account for unavailable references, backup, restore and cleanup.
- Separate replaceable previews and indexes from originals. A fetched online thumbnail may disappear at its source. Decide whether it must be preserved. Save a pasted URL immediately even if thumbnail retrieval fails.
- Separate navigation and preferences from authored work. Keep automatic saving, backup and device synchronization distinct. The backup unit is the whole local library (Q96–97).

## Images · Q88–95

Retain original quality. Reuse byte-identical image data independently of content ownership. Store crop and size per placement. A commit retains the placement as it appeared then. Test repeated use across workspaces and forks, distinct crops, reopening offline and removal of one placement. Verify one original remains available to every retained use, including historical commits.

Browser references retain the image URL and available source metadata. Local files and Keep offline share the original-quality import path. Consider same-volume APFS cloning when eligible with an independent copy as fallback. Evaluate import by measuring unique original bytes, incremental disk use alongside existing source files, rebuildable previews and backup size separately. Verify external source removal and offline reopening. Measure preview quality at different zoom levels.

## Two-year illustration

Assume 730 days, 20 unique photos per day at 3 MB each and 100 text entries per day at 2 KB each. Decimal units give 43.8 GB of photos and 0.146 GB of text. At 1 MB per photo the image portion falls to 14.6 GB. These are scenarios, not measured compression or usage. Add space for previews, history, indexes and backups. Local video is excluded from the baseline. A YouTube URL and thumbnail do not require importing a video.

## Cross-workspace checks · Q61–66

- Exercise first placement from each end separately. A confirmed pull completes placement. A push must remain pending after reopening until the receiving Universe accepts it. Reopen and verify the origin link survives rearrangement.
- Remove a borrowed connection locally. Verify the source still has both endpoints and the connection. Only an accepted removal proposal changes the source connection.
- Start with one item shared across three Universes. Target two with an update. Accept in one and reject in the other. Reopen and verify only the accepting destination adopted the update and the third received no proposal. Verify the accepting and rejecting Universes now own distinct versions.
- Remove the original Canvas placement and reopen offline. Verify each receiving Universe can still read its version, history and recorded origin without resolving a live Canvas placement.

## Draft and recovery checks · Q67–69

- Reopen an autosaved draft. Verify sharing remains intact and adoption requires an explicit choice. Only selected destinations receive a proposal (Q74). Separating creates no outgoing proposal.
- Push a later edit after separation. Verify the recipient keeps its current content until acceptance without requiring a common history to initiate the push.
- Delete a stored photo in Psychology and verify its bin retains it without expiry. Restore it, then delete it again and remove it from the bin. Reopen offline. Verify the bin no longer offers recovery, Gaming can still open its photo and an earlier Psychology commit can still open the original at full quality (Q71–72).

- Push to Gaming and Marketing from Psychology. Accept in Gaming and decline in Marketing. Reopen and verify that Gaming remains a shared owner with Psychology and Marketing is independent. Check membership as well as text equality (Q70).

## Common operations · Q73–78

Use one proposal and review process. Exercise content addition, revision, removal and connection addition or removal. Check that only selected destinations receive requests and only acceptance applies a change. An omitted destination must have no pending or declined request. Test a confirmed Pull and an accepted addition through the same placement operation. Only the latter has a proposal to resolve.

Test one recipient, a subset and all shared owners through Push. Omit two owners and verify they remain linked to each other on the old revision after others accept. A declining owner holds an independent version even when its text matches theirs. Send a revision, edit locally, reopen offline and verify review and acceptance still use the exact sent revision.

## Review and commit checks · Q79–81

- Record the target revision at submission for each destination. Change one target and verify acceptance there requires comparison with the submitted revision under review. Recheck at application time so intervening edits cannot bypass comparison.
- Commit a workspace, move an element, remove a connection and edit text. Reopen the commit offline and verify original positions, connection and wording. Reuse unchanged revisions and retain stored media and web references in their respective forms even after bin removal.
- Pull a discarded text box from that commit. Verify the historical state remains intact and unrelated current work stays unchanged.

## Desktop shell checks · 2026-12-21

Keep the camera independent of shell layout. Verify pointer placement at different zoom levels and sidebar widths. Round-trip structured inline references through storage, CLI and desktop without depending on rendered HTML. Include chip labels in search. Verify that opening a preview leaves ownership and placement unchanged. See milestone 1 (historical; `git show adeee43:bundle/execution-plan.md`).

## Proposal checks · Q82–84

- Apply a bundle atomically per destination. A failed change must leave no partial placement.
- Distinguish request identity from submitted revision. Autosave leaves both unchanged. An explicit update changes the submitted revision under the same request identity. Verify acceptance applies the revision actually reviewed.
- Send A and dependent B to two destinations. Both can inspect B. Accept A in only one destination and verify B becomes eligible only there, with no automatic acceptance.

### Changes during review · Q119–121

- Reject A at one destination. Reopen offline and verify B remains inspectable and pending there. Attempting to accept B must create no connection. Correct or withdraw B without changing another destination’s review.
- Inspect B, revise A and accept the revised A. Verify B still calls for review against that revision. Earlier inspection cannot count as review of the revised dependency.
- Accept a Push in one of three Universes. Explicitly update it and reopen. Check that only the two pending requests changed revision, both retained their IDs and the first Universe kept its accepted revision with no new request. A fresh Push to it must create a distinct request.

## Fork checks · Q85–87

- Exercise the same fork operation with current uncommitted work and a historical commit. Preserve the exact starting state without requiring a manual commit. After editing and reopening both workspaces, verify isolation in both directions.
- Include links to a Universe and a Canvas. Verify each remains visible and resolves to its existing destination. No linked workspace is forked.
- Test selective Push and Pull separately. Verify unrelated changes remain isolated and the fork remains editable after integration.

## Capture and storage checks · Q91–95

Test browser drops carrying a URL, image data, or both. Safari can supply a file representation, so a file payload alone does not establish a Finder import. Verify with actual browsers before claiming compatibility. See [MDN drag data](https://developer.mozilla.org/en-US/docs/Web/API/HTML_Drag_and_Drop_API/Drag_data_store#dragging_images).

Exercise cache eviction, missing web resources and offline reopening. Rebuild previews from retained originals without a network request. Check that a unique original shared by active work and history counts once. Move it into the history-only total only after the last nonhistorical use ends. Track disposable previews separately.

Commit a web reference, use Keep offline and commit again. Evict previews and reopen offline after external source removal. Verify the earlier commit still holds a reference and the later one can render stored data. Failed retrieval must preserve the reference and must not report successful offline storage.

## Library and restore checks · Q96–98

Keep all workspaces in one local library. Preserve ownership separately from shared image storage. Capture one consistent snapshot of authored work, stored media, commits, forks, drafts, proposals and their dependencies, ownership, links and every recycle bin. Retain web references as links. Exclude disposable previews.

Acceptance scenario for a future implementation — back up during an edit. Restore offline into an empty test location. Verify a coherent state with no missing stored image, broken internal link or partially applied proposal. Check that the Canvas and Universe bins restore independently, stored previews rebuild and a web reference remains a link. Compare restored history and pending decisions with the captured state.

## Library and backup acceptance checks · Q99–104

- Select an external folder. With the destination available, verify an edited library triggers a daily backup and an unchanged day creates none. Request a manual backup independently of the schedule. Verify both capture the whole library.
- Restore offline alongside a library containing newer edits. Inspect the restored copy, cancel and reopen. Verify the original is still active with its edits intact. Repeat and confirm the switch. Verify the restored copy opens and the previous library still exists.
- Create a manual backup followed by six automatic ones. Verify the manual copy and newest five automatic copies remain. Simulate low space and verify automatic cleanup starts with the oldest automatic copy. Check retained snapshots still open with shared media intact.
- Move the default library, restart offline and verify workspace identities, placements, links, stored originals and history survive.

## Growth and basic editing checks · Q112–113

Increase total placements while keeping the visible scene constant. Then zoom out until many items are visible. Measure both cases separately. Pan back to distant content, edit and reopen. Check for omitted items, displaced connections and lost text. Exercise bold, italic, underline and strikethrough, width changes, undo and offline reopening. Verify nearby movement leaves wrapping unchanged.

## Text box identity and review · Q115–117

- Search for a phrase in a multiline box and pull the result. Verify all text and formatting arrive as one element. Insert line breaks and reorder the text. Reopen and verify the origin still targets the same box, with no additional elements or links.
- Edit both sides from a common original. Verify review shows that original and both competing versions. Exercise choosing either side and composing a third version. Verify no cross-workspace update occurs before acceptance. Preserve the submitted snapshot and exclude later unsent edits.

### Return proposal checks · Q118

- Confirm combined wording in Mother and reopen offline. Verify Mother has the combined revision and Childhood has exactly one pending proposal for it. Childhood’s text remains unchanged. Later edits in Mother must not alter the submitted wording.
- Test acceptance and rejection separately. If Childhood edited the box again, require comparison before acceptance. Simulate interruption during confirmation and retry. Check for a missing or duplicated return proposal.

## Discovery and research checks · Q106, Q108–111, Q114

- Offline in Childhood, find a text box in Mother by browsing and by typing a remembered phrase into the palette. Verify both routes identify the same source. Dismiss each without placing anything. Reopen and verify no placements or proposals appeared.
- Share one revision across three locations. Create an independent item with identical words. Expect two results, one expandable into three locations. Preview each location. Navigation must create no placement. Confirming Pull must create the selected placement with its origin intact.
- Change one local draft without a Push. Test a phrase unique to each version and one common to both. Check the matching draft has its workspace label and the shared result remains discoverable. Repeat offline after reopening and after rebuilding any index.
- Future release only — run the [browser comparison](architecture-options.md) in each candidate shell. Check bookmarks and history independently. Distinguish a site-expired login from lost app session data. Disconnect the network and verify local search and editing still work.

[Related topics](feature-map.md)
