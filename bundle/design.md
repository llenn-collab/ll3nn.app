---
type: design
layer: brief
access_tier: private
---

# ll3nn — Working experience map

**2026-12-27 integrated candidate:** All 17 approved non-navigation increments are implemented and merged through PR #72. Engineering verification passed: 371/371 tests in 99 suites, typecheck, signed disposable native fixtures and schema 9→10 backup/older-app refusal checks. See [integrated acceptance](../docs/post-v1.3-integrated-acceptance.md). The previously verified installed v1.3.0/schema 9 remains untouched; owner release acceptance and publication remain pending. Navigation/sidebar redesign remains deferred. Subsequent historical checkpoints below do not represent pending implementation work.

**Round 10:** Navigation/sidebar redesign deferred; all prior prototype directions are historical, not visual targets. Retain existing shell navigation, apply approved compact chrome and T3-based typography/Special/table/section controls. See [architecture](../docs/post-v1.3-patch-architecture.md).

**Historical owner direction · 2026-12-26 (sidebar exploration deferred by Round 10).** The [post-v1.3 interview](../docs/post-v1.3-feedback-interview.md) opens a full sidebar UX/functionality redesign; T3 is an existing reference, not a restriction on sidebar exploration. Prioritize intuition and purpose; compare ten increasingly divergent HTML prototypes before selecting a production direction. Header is 40 CSS px, with consistent project color. Section settings retain Title, Color (swatch + label), Parent section, Save and destructive Delete.

**Owner direction · 2026-12-21.** Follow the supplied T3 Code design system for the left sidebar, context chips, Settings and related controls. The movable canvas occupies the rest of the window. Text can start anywhere on it. FigJam and Figma inform spatial gestures. Review remains required across uses (Q56). See the surface mapping (historical; `git show adeee43:bundle/execution-plan.md`) for implementation defaults.

Pan far from the origin and zoom in. Double-click blank space to type there. Insert a workspace chip, preview it, then dismiss. Open Settings and change appearance. Return to the same selection and zoom. Collapsing the sidebar gives the canvas more room without changing any saved positions.

## Basic text in a growing workspace · Q112–113

In a populated Universe, edit a text box, emphasize a phrase and narrow its box. Verify the text wraps within that box. Move a neighboring image, pan away, return and reopen. The text box should retain its formatting, position and wrapping.

## First hands-on walkthrough · Q105

Capture material in a Universe. Pull selected elements into a Canvas and arrange it. Edit it locally and check the Universe still shows the original. Push the edit, review it in the Universe and accept. Quit and reopen both. Check the accepted text, independent positions and origin link. The text box example below illustrates the interaction. Its proposed controls remain open.

## Find a text box while staying in the current task

Q106 confirms two ways to find the text box. Browse Mother directly or type a remembered phrase into the command palette from Childhood without knowing the source. Neither search nor browsing changes Childhood. The result behavior below is agreed. The specific Link controls in the table remain proposals.

### Search walkthrough · Q109–111

From a video Canvas, search for a text box shared by Mother, Childhood and Psychology. Expand one result to see all three locations. Preview the text box in its surrounding context. Choose to open a location or pull the text box into the video Canvas.

Change the wording locally in Childhood. Search for words common to both versions. The shared result and the Childhood draft now appear separately. Search for words unique to the edit to find just the draft. No Push is needed.

### Source-first walkthrough

Owner example from Q40. Q115 clarifies that the source is a whole text box, even when the search matches only a few words. The destination is Childhood. The source is Mother. The same flow should be tested with a text box from Love inside Psychology.

| State | Action | Next visible result | Standing |
| --- | --- | --- | --- |
| Working in Childhood | Invoke Link at a chosen spot | Choose Mother while retaining the spot | Owner proposal |
| Looking inside Mother | Select a text box | Confirm and Cancel become available | Owner proposal |
| Selection ready | Confirm | Return to Childhood with that text box at the chosen spot | Owner proposal |
| Choosing or ready | Cancel | Return to the same view with no placement or conversion | Recommended |
| Linked text box visible | Move it | Only its position in Childhood changes | Recommended |
| Linked text box visible | Edit its words | Childhood autosaves the edit. Mother retains its original. No proposal yet | Confirmed Q60 |
| Draft ready | Send for review | Mother shows original and proposed words together | Owner direction, details open |
| Under review | Accept | Update the chosen source text box only | Recommended |
| Under review | Decline | Preserve the local draft for a later decision | Recommended |
| Draft ready | Keep an alternative | Preserve a separate version without changing Mother | Open |

Borrowing ordinary content requires no conversion. The table shows one direction. If Mother changes instead, Childhood retains the borrowed version until an update is accepted there. Preserve the original in either direction. See the text conflict example below for concurrent wording changes. Source removal remains open. Decide how to show origin and pending edits without clutter. Preserve the destination even if the owner pans around the source while selecting.

## Navigation

The left sidebar is fixed as a design choice. Its grouping can evolve through use. Proposed starting point — find independent canvases through search, recent work and pinned favorites. Let the owner arrange optional collections. Show links on demand. Borrowing one photo should never fill the sidebar with its source canvas. The example below applies only to a possible link explorer.

The owner wants Philosophy → Consciousness → Memory to stop before repeating Philosophy. The link on Memory itself remains usable. Proposed rule for a view of linked canvases — skip only the repeated destination along the current path. Keep unrelated destinations visible.

    Philosophy
      Consciousness
        Memory
          Family
          Children

Family and Children here are examples of linked destinations. This view confers no parenthood. Keep the distinction between deliberately organized entries and links open. Test Mother reached through both Family and Childhood. Decide whether to suppress a repeated destination across separate paths. A link to a text box may need different treatment from a whole-canvas entrance.

## Experience questions

First launch might offer a blank canvas, Home or a command palette. Later launches might resume the last canvas. Back retracing the actual journey with viewport restored is provisional. Up needs a defined organizational parent. Explore opening alongside current work and subtle inline styling later. Test these interactions firsthand if words cannot settle them.

## Choosing a path · Q57–60

The Pokémon Universe supplies research for a YouTube video Canvas. Both offer the same actions. A previous video Canvas can supply material too. The video stays a Canvas when the owner reorganizes research for future use.

Example to test — follow Pokémon → new game → release date while leaving Pokémon → animated series out of the video. Browse both paths and cancel. The video must be unchanged. Reopen and choose only the release date. The intermediate elements and connections stay out unless selected. Use firsthand experience to settle navigation and the sitemap.

## Sharing across workspaces · Q61–66

From Psychology, pull the video Canvas’s note on nostalgia. Alternatively, start in the video Canvas and push the note to Psychology. Either route preserves the origin link and lets the owner arrange the note in Psychology. Confirming the pull completes first placement. Pushing leaves a proposal pending until Psychology accepts it.

Suppose Psychology, Gaming and Marketing share that note. From the video Canvas, propose a correction to Psychology and Gaming. Psychology accepts, Gaming declines and Marketing receives no proposal. Only Psychology adopts the correction among those three. Psychology and Gaming now own different versions. Removing the note from the video Canvas leaves the discoveries, history and origin records in all three Universes intact.

Remove the borrowed link between nostalgia and purchases in the video. The Universe still shows that connection unless the owner explicitly proposes its removal there and accepts it.

## Revising a shared note · Q67–69

Edit the note in Psychology, close and reopen. The draft survives and Gaming still sees the shared wording. To adopt the edit, choose whether to propose it to selected sharing locations or keep a separate Psychology version. After separation, Psychology can still push a later discovery to Gaming. Gaming must accept before its wording changes.

Deleting a note in Psychology sends it to Psychology’s recycle bin. The owner can restore it later without a deadline. After removal from the bin, it can no longer be restored there. Gaming retains its copy. An earlier Psychology commit containing the note still shows the full text.

When Psychology pushes a shared note revision, Gaming accepts and Marketing declines. Psychology and Gaming continue sharing the revised note. Marketing owns its previous wording independently (Q70).

## Selective Push · Q73–78

Psychology shares a note with Gaming, Marketing and Education. Push a revision to Gaming alone. Only Gaming sees a request. Marketing and Education retain the original and have no decision recorded. After Gaming accepts, Marketing and Education still share the original with each other.

For new material, compare pulling the note into Gaming with accepting a proposed addition there. Both place the chosen material and preserve its origin. Only the Push requires a pending request.

Push Monday’s wording to Gaming. Edit the note locally on Tuesday. On Friday, Gaming still reviews Monday’s wording. Explicitly push Tuesday’s changes to update the same pending request. Gaming then reviews Tuesday’s wording in that request.

## Compare before accepting · Q79, Q117

Gaming rewrites the same text box while Monday’s proposal is pending. Show the original text box alongside Gaming’s current wording and Monday’s submitted wording. Choose either edit or write a combined version before confirming. Tuesday’s unsent edits stay out of the review.

### Returning combined wording · Q118

Childhood proposes “We walked home.” Mother has “We walked together.” In Mother, confirm “We walked home together.” Mother now shows that sentence. Childhood still shows its own wording and has a proposal from Mother. Accept there to adopt the combined wording or decline to keep Childhood’s version.

## Undo in context · Q122–124

Edit Video, then Psychology. Return to Video and press ⌘Z. Only Video changes. In Psychology, accept revised wording and immediately press ⌘Z. Show the previous wording as a local draft there. The sender sees no change. Quit and reopen. The draft remains and ⌘Z cannot reach yesterday’s session.

## Pull from history · Q80–81

Open a video Canvas commit from six months ago. Inspect the arrangement as it was then. Pull a discarded text box into today’s script. The current layout and unrelated edits stay intact.

## Bundled or separate reviews · Q82–84

Push a new game, its description and photos together for one decision. For an independently reviewable connection to that game, send a second request that depends on the first. Gaming can inspect the connection immediately. Accepting the game unlocks the connection decision in Gaming alone.

### When requests change · Q119–121

Push a text box (A), then a connection to it (B). If Gaming declines A, show B as pending and explain that the box is missing. B stays blocked until corrected or withdrawn. If Gaming instead receives a revised A, flag B so the reviewer can check whether the connection still makes sense with the new wording.

Push Monday’s wording to Gaming, Marketing and Psychology. Gaming accepts. Explicitly update the Push on Tuesday. Marketing and Psychology see Tuesday’s wording in their existing requests. Gaming keeps Monday’s wording and receives no new request unless selected in a fresh Push.

## Forking Philosophy · Q85–87

Write a tentative idea in Philosophy and fork immediately. The fork starts with that idea. Rewrite it there and check that the original still shows the first wording. Follow the links to the Memory Universe and a research Canvas as usual. Return to the fork and Push only the useful text box back for review. Alternatively, open the original and Pull that text box from the fork. Continue exploring in the fork.

Starting instead from yesterday’s commit opens yesterday’s arrangement in the fork and leaves today’s Philosophy untouched.

## One photograph, two arrangements · Q89–90

Crop a portrait tightly in Family. Mother retains the full photograph. Resize the portrait in Family and reopen both workspaces. Each keeps its own arrangement. Neither edit asks the owner to break sharing or Push a change.

## Future release · Research browsing · Q108, Q114

Open two sources in separate tabs and compare them side by side. Bookmark one and revisit the other through history. Quit and reopen. Check that a site with a still-valid persistent login recognizes the owner. Use the image capture flow below with either source.

## Browser and file drops · Q88, Q91–95

Drag a picture from Safari or another external browser straight into a Universe. Repeat in a Canvas with a Finder file and with the import command. No manual download step is required for browser capture. Delete the Finder source and clear previews. Offline, the imported photograph still opens. A browser reference retains its URL even when the picture cannot load. Refresh manually when online. Try Keep offline on an available web image and verify it still opens after cache eviction. If the browser offers only image data, offer Keep offline directly.

In storage management, distinguish currently used originals, originals held only by history, cached previews and other data. Clearing previews must leave authored material and retained originals intact.

## Recovering work · Q96–98

Delete one item in a video Canvas and another in the Pokémon Universe. Each bin shows its own item, even after time passes. Restore the Canvas item without changing the Universe bin. After a whole-library restore, reopen the video, follow its link to Pokémon and check the draft, pending review and both bins against the moment of backup.

## Inspect a backup before switching · Q99–101

Choose a folder on an external drive. Edit a Canvas and let the daily backup run. Before a major reorganization, make a manual backup. Later, open that backup as a separate restored library and inspect the Canvas. Cancel to carry on with today's edits, or confirm the switch to the restored library.

## Moving the library and rotating backups · Q102–104

Start work without choosing a storage folder. Later, move the library and reopen the same Canvas with its images and links intact. A sixth automatic backup replaces the oldest automatic one. A manual backup from before the move remains available.

[Related topics](feature-map.md)
