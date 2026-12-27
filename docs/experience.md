# Private Intelligence System experience

**2026-12-27 integrated candidate:** All 17 approved non-navigation increments are implemented and merged through PR #72. Engineering verification passed: 371/371 tests in 99 suites, typecheck, signed disposable native fixtures and schema 9→10 backup/older-app refusal checks. See [integrated acceptance](post-v1.3-integrated-acceptance.md). The previously verified installed v1.3.0/schema 9 remains untouched; owner release acceptance and publication remain pending. Navigation/sidebar redesign remains deferred. Subsequent historical checkpoints below do not represent pending implementation work.

> Round 10: owner rejects artificial-looking navigation prototypes and defers navigation/sidebar redesign; keep existing navigation experience. Focus patch on finalized non-navigation upgrades. [Architecture](post-v1.3-patch-architecture.md).

> Historical interview sketch (through round fifteen). Superseded for implementation by [the current product brief](../bundle/product.md) and [current release status](current-state.md). Do not treat the earlier first-trial proposal as a current requirement.

The purpose is to improve how the owner thinks, develops ideas and acts, from a quick errand to a years-long investigation. A central test is whether the owner can discover a useful indirect connection without repeating the work of linking everything by hand.

Working sketch from Q19 onward. These are design intentions. The examples leave room to change gestures, shortcuts and layout.

## First hands-on trial (round fifteen)

Can the owner build a grocery list, change the shopping period once and resume later without rebuilding the calculation?

1. On a canvas, enter Oreos and a rate of one Oreo per day. Link the rate to the number of days in a selected date range using multiplication. Put the result on the grocery list.
2. Select one week. The list shows 7 Oreos. Change only the range to 21 days. The same entry updates to 21 Oreos. Keep the rate and formula intact. Use the general formula capability so the owner can reuse it for other items.
3. Try locking a section containing the related elements. Add a connection that triggers rearrangement. The section may move as a unit. Its internal arrangement should survive and its values should still update.
4. Leave the canvas and return through the left inbox using Command-B on Mac. Check that ongoing, snoozed and settled work is easy to distinguish and the list reopens with the current range and result.

Judge the experience alongside the arithmetic. Can the owner read the list at a glance, change the range without navigating a crowded panel and follow what moved? Use the app in ordinary life, note specific friction, revise and repeat. Treat the wider design as context for later trials.

## Capture in one pass

While watching a video, pause on a frame, take a screenshot, put it beside an existing thought and draw a connection while the association is fresh. Continue watching. The owner can finish the whole action without leaving the workspace or processing the same item again in an inbox. A single unclassified word is equally complete when that is all the owner wants to save.

Keep a pasted YouTube link as a source reference with a thumbnail and a possible hover preview. The video stays with its host. Playback within the map remains open. Images and sound can be kept directly.

## A place to spend time

- Start with a white canvas in the imagined first session. Pan, zoom and jump directly to something through search. Keep text comfortable to read. Letters, numbers and mixed scripts such as English, Hindi, Marathi and Japanese should feel natural to arrange and explore.
- Borrow T3 Code's keyboard access, hideable navigation, overview of ongoing work and ability to settle items. Summon a composer that stays put while the canvas moves, distinguishes pasted material such as commands, then gets out of the way. Offer actions directly on a word.
- Aim for everyday browsing inside the workspace, with Helium as a reference for browsing, Cosmos for collecting images and CleanShot X for capture.
- Support phone, iPad and Mac. On iPad, explore a sparse Procreate-like drawing experience with Apple Pencil and overlapping planes at different depths. A concrete use for depth remains open.
- Make a shopping reminder with an alarm as approachable as exploring a complex theory. Preserve access to specialist apps for their own work.
- When invited, an agent should be able to work with the underlying material directly without operating the graphical interface.

## Working examples from round four

These examples guide trials. Revisit them after real use.

- Write an essay without managing every word. Text takes on a special appearance in the composer only through a deliberate action. A personal dictionary could make familiar states easy to reuse. When a state gets a workspace of its own remains open.
- Love might evoke friendship or enjoyment of an activity. A black hole might express how one particular attraction seems beautiful at a distance and becomes consuming up close. The owner can use an analogy without settling a definition. Email might offer a formal template or one for a friend. What these uses share remains open.
- Follow a word inside a framework, return to an earlier place through a connection, then jump deep into another framework. This path need not correspond to physical depth.
- A canvas can itself be a thought or a subject of attention. Explore pinning, snoozing, settling, marking unread, grouping by project and resuming across devices. Let actual use inform what belongs in the sidebar.
- A web page can occupy part of a canvas. Explore how nearby notes behave when the page changes.
- Find a photo through its annotations. Explore searching by depicted content, such as a beach, separately from the owner's own associations.

Defer audio interval selection and visual customisation of states until the owner has a use for them.

## Constructing personal tools (round five)

The owner must be able to invent functioning frameworks inside the application without changing its source code. This is a core design requirement. The owner chose visual connections, structured controls and demonstration as ways to express rules. Their first-release scope remains open.

- Start from existing work. Save a text block as a snippet or reuse a whole arrangement. Turn a repeated sequence of actions into a named tool with a shortcut or gesture.
- Preserve prior emails when a template changes. For each use, allow the owner to retain a link, work independently or accept selected updates.
- Keep ordinary text searchable. Typing a word creates no workspace. Let the owner mark a particular sense from an external language dictionary, initially English, and work with it alongside personal expressions.
- Snooze even a single sentence and return to it in context. The inbox gathers items needing attention across the workspace.
- Leave automated recognition, transcription and similarity search for later. They are outside the first release's priorities.

## Limits of construction (round six)

A company investigation illustrates what a canvas template could express. The owner can combine existing creations, connect actions visually, set conditions through structured controls and record a sequence by demonstration. When revising a template, the owner can preview and reverse changes and choose all existing canvases, a selection or future uses only.

A shopping list with recurring reminders and an interactive family tree are useful examples to explore. Neither commits the first release to a feature list. Custom interfaces are a future possibility. Layers showing relationships, states or rules are a tentative idea for inspection. Leave their meaning open until use clarifies it.

Prefer adding missing capabilities through app updates. One-off extensions could pull the owner away from the work into continually building tools. The owner may separately track recurring friction over time to decide which changes deserve an update. No in-app counter or fixed threshold is implied.

## Canvas and identity (round seven)

- Work continuously across one large canvas or open independent canvases. Tag another canvas where it belongs and choose whether to show a preview. Selecting a region does not define a canvas.
- Let a word carry just the owner's definition. Make that definition directly accessible without requiring a dedicated canvas. Hover is one possible gesture. The owner can give the word a richer workspace later.
- Zoom changes scale. Switch layers deliberately through a compact navigator. Allow list, document and spatial views of the same material.
- Keep connections discoverable across contexts. The current preference is to choose which ones appear locally, with automatic display still open as an option.
- Keep Pencil strokes free until the owner gives them meaning. A stroke can become a connection while retaining its appearance. Procreate illustrates freedom of movement and tool choice.
- Ordinary deletion removes the selected appearance. Keep removal of the underlying material separate. See round nine for the revised position on erasure.
- Refine these interactions through sustained daily use. The examples describe intended experiences, leaving exact controls open.

## Meaning and history (round eight)

- Offer existing meanings on request. Typing a familiar word leaves the text alone. The owner decides when expressions in different languages share a meaning.
- Reuse part of an analogy independently while preserving its original connection. A state can itself have states. Keep the term provisional.
- Support finding forgotten material through recorded relationships and surrounding clues. Defer how to represent omissions. Round nine clarifies how interpretations can belong to one appearance.
- Preserve the understanding at the time of writing alongside later revisions. The owner wants periodic history without manual work for each edit and protection against losing intervening work if the app disappears. Seven days is an example interval. See round nine for recovery goals.

## Memory and ownership (round nine)

- The owner can give an appearance its own interpretation. The owner chooses the main context as clarified in round ten.
- Support branching from the outset. Fork from the current moment and keep exploring independently. After offline work, combine independent edits, preserve conflicting versions and allow later review without blocking work. Let the owner choose how to combine or branch competing changes.
- Explore scrapping ideas in place. The granularity of revision history remains open. The owner now prefers permanent erasure to be absent or hard to invoke.
- Keep local work usable offline. Allow storage arrangements to change. Local copies with encrypted cloud sync and independent backup are the initial candidate. With connectivity, aim to lose at most seconds of work after device loss. A few minutes is the outer tolerance. These are design targets.
- Preserve content, original media, relationships, arrangements, vocabulary, frameworks, formulas and retained history in documented formats recoverable without the app.
- Scope agent access by material and allowed actions, with reusable profiles and separate levels of autonomy. Even full access excludes protected material.

## Keeping the work manageable (round ten)

- Associate seven photos with a friend in one go. His car and home can remain incidental. Distinguish the main context from what a photo depicts and where it came from.
- Hide scrap in place, including entire branches. Reveal original positions and connections on a separate layer. Try expanding overlapping ghosts for selection during use. The owner chooses where to restore when space is occupied. Retain scrap indefinitely with optional review for now.
- Choose what stays shared across branches. Compare changes visually and through a list. Agents work on a separate branch by default. Accepting three of ten changes leaves seven available for later review. The owner can dismiss the remaining review.
- Agents see only granted material. Protected material must reveal no trace through links, search, previews or history, even with broad permissions. The lock mechanism is deferred. This is a design goal.
- Let the owner record “2026”, “January 2026”, “fourth week of January 2026”, a date range or “evening” without filling in unknown details. Keep entry simple and leave the controls open for trials.

## Reusable properties (round eleven)

The owner chooses how to use a capability the system understands. One date property can handle exact, partial, approximate and ranged dates. Allow several roles such as taken and received without crowding the photograph. For a specific day, separate confirmed matches from possible matches such as a photograph dated only to that month.

Accommodate incomplete information elsewhere, such as a workforce of 40–60. Skip separate certainty controls, arbitrary recollections as structured dates and automatic date inference for now. A life period can be explored on a canvas. No separate period feature is requested.

Ownership and mother–child are examples of relationships the system could recognise when deliberately assigned. The owner chose reverse readings and selective inheritance. Inheritance defaults remain open. Q89 did not settle historical relationship views.

## Using the connections already made (round twelve)

- An entity can stand alone with no properties or links. Add properties independently of templates. Start at any precision and revise in either direction. Snooze or settle a canvas without having to elaborate on its contents.
- Define relationships and read them in both directions from one entry. A word can link to a section or an entire canvas. Try broad support for connecting properties and other material, then refine through use.
- Explore indirect connections on request using rules chosen per relationship. Keep derived results distinct from the owner's assertions. An invited agent may also help interpret paths.
- Keep ownership separate from the proposed inheritance of selected properties. Scope collective actions explicitly. Inheritance defaults and exceptions remain open.
- Try a compact menu showing the selected entity's properties, with control over visible fields. Test the interaction through use.

## Discovery and execution (round thirteen)

- Trace paths between two selected entities and inspect each step. An invited agent can navigate the same connections within its grants. Try exploring outward from one starting point during use. The usefulness of unaided ranking remains open.
- Keep filtering optional. Possible criteria include path length, relationship, scope, time, importance, familiarity, cross-domain novelty and owner-defined criteria.
- Explore without changing the map. The owner can keep a connection, annotate a discovery, start an investigation, save a path or invite an agent to examine it.
- Let an owner-built framework point out missing checks and offer the next activity with relevant material. Explore reusable structural patterns later.
- Allow selected properties to pass from mother to child. Protection takes precedence over local exceptions.
- Explore a node canvas inspired by DaVinci Resolve. Support one-to-one, many-to-one and routed connections. Round fourteen gives a first example.

## Linked work and layers (round fourteen)

- Distinguish owner assertions, discovered paths, rule-based conclusions and AI suggestions. Show how each arose.
- Treat ordinary words, selections and other material as possible nodes. Explore mixing relationships, transformations and calculations. Several inputs can converge. A whole arrangement can collapse into a reusable unit and reopen for inspection.
- Borrow spreadsheet dependencies. Support addition, subtraction, multiplication and division. In the August example, changing expenses can recalculate savings, which can itself be linked to August. Explore transformations of letters, words and thoughts. The form of a formula on the canvas remains open.
- The owner controls when operations run. Allow inspection of intermediate inputs and results and temporary bypass of a step.
- Use the existing layer idea to reveal content, connections and operations in any combination. Let arrangements adapt to new links with clear hierarchy and grouping. Try the locked sections described in the first trial to preserve intentional placement.
- Treat Resolve and n8n as loose references. Leave interaction details for hands-on trials.
