---
type: glossary
layer: brief
access_tier: private
---

# ll3nn · Working vocabulary

These terms describe behavior. Final interface wording is open.

- **Canvas** — An independent, infinite two-dimensional workspace. A link does not assign a parent. Used for work such as making a video. Can draw from Universes and other Canvases. Cannot be converted into a Universe.
- **Universe** — Location for material about a subject, with the same tools and workflows as a Canvas. Can receive material from a Canvas.
- **Command palette** — A place to find commands and search for saved material across Universes and Canvases.
- **Shared search result** — One expandable match for locations sharing the same revision. A matching local edit appears separately with its workspace name.
- **Research browser** — A future built-in browser for working with online sources alongside the local library.
- **Connection path** — A route through linked elements. Exploring it places nothing until the owner selects what to bring in.
- **Pull / push** — Pull retrieves selected material into the current workspace, including from a commit. Push proposes changes to selected destinations. For first placement, confirming a pull accepts the material. A push awaits approval at each selected destination. Confirmed Pull and accepted additions use the same placement operation. Both preserve the origin link.
- **Return proposal** — A Push of combined wording from the reviewing workspace back to the original sender for approval (Q118).
- **Shared item** — One item used in multiple Universes while they share the same version. A local draft leaves sharing intact. Once versions diverge, each Universe owns its version.
- **Push a shared update** — Send a fixed revision for review to one, several or all shared owners. Accepting locations share the revision with the proposer. A declining location keeps its own prior version. Omitted owners continue sharing their prior version with each other.
- **Break shared ownership** — Keep an independent version. Later changes can still be pushed for acceptance.
- **Library** — One local collection containing all Universes, Canvases and their retained work. The unit of backup. The app manages its default location and the owner can move it.
- **Restored library** — A separate copy created from a whole-library backup. Inspecting it leaves the active library unchanged.
- **Workspace recycle bin** — Holds one Universe’s or Canvas’s deleted material indefinitely until restored or removed from the bin. Removal leaves other Universes and historical commits intact.
- **Change proposal** — An explicit request to add, revise or remove content, or add or remove a connection. One request can group changes for a single decision per destination. Explicit updates revise only pending requests. Proposing another change to an earlier accepter requires a new Push (Q121). Autosave neither creates nor updates it. Each selected recipient retains its version until acceptance. Removing a borrowed connection elsewhere also requires a proposal. The original version is preserved.
- **Text box** — One element regardless of line breaks. Earlier examples used “paragraph” for this entire box. No internal range is a separate item.
- **Element** — Something placed on a canvas, such as a text box, photo or hyperlink.
- **Referenced image** — A web image URL and available source information. Its preview may be evicted.
- **Stored image** — Image data retained locally for offline use and preserved by commits.
- **Keep offline** — Store the available web image using the same operation as a local import.
- **Preview cache** — Limited temporary storage for display images. A cached preview can disappear and provides no guarantee of offline preservation.
- **Image placement** — One appearance of an image with its own position, crop and display size. Several placements may use the same image data.
- **Borrow** — Bring existing content into another workspace while remembering its source. Changes across uses require review in every direction.
- **Connect** — Express an association between things. An explanation is optional and belongs to the connection.
- **Object** — A whole element explicitly converted by the owner. Its additional powers remain under discussion.
- **Context chip** — An inline reference using the T3 Code design system. Working default — it points to a target without borrowing it or creating a connection.
- **Undo** — Reverse an edit in the active workspace during this app session. Undoing accepted wording recovers the prior text as a local draft. Quitting clears the undo history (Q122–124).
- **Commit** — A deliberately preserved workspace state including placement, connections and content versions. It survives bin removal and can supply selected material through Pull. Autosave and undo remain separate.
- **Dependent proposal** — Reviewable immediately but cannot be accepted until its prerequisite is accepted at that destination. Rejection of the prerequisite leaves the dependent request pending and blocked until corrected or withdrawn. A changed prerequisite flags it for fresh review (Q119–120).
- **Fork** — Start an independent direction from one workspace’s current state or a commit. Links still lead to the existing workspaces. Exchange selected changes through Push and Pull.

Superseded — the earlier glossary at cc4c01f assumed a broader model of identity and inline selections than the owner has accepted.

[Related topics](feature-map.md)
