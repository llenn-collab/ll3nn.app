# Wayfinder #23 – pinned T3 source catalogue

Reference: [pingdotgg/t3code at 5c1c0bc5c98a3e5cfb22036c931c4ca5ef316e17](https://github.com/pingdotgg/t3code/tree/5c1c0bc5c98a3e5cfb22036c931c4ca5ef316e17). The ZIP archive's comment identifies this commit; its LICENSE matches the packaged third-party MIT notice byte-for-byte. The older kit/reconstruction remains a navigation aid only.

## Runtime and repository surfaces

- `src/ui/t3/catalogue.json` is the versioned fixture data and file SHA-256 inventory (36 exact source paths). Each fixture carries a stable ID, family, source ranges, synthetic input and expected result or source-directed capture recipe. No product mapping is asserted. No private screenshots or reference archives are committed.
- `src/ui/t3/catalogue.ts` is the shared reader for #27 and the capture-condition validator for #25. Enable Developer mode in Advanced Settings, use ⌘⇧D and select **Inspect T3 source catalogue**. Search families/source paths and inspect synthetic input, source hashes and traces. This is a metadata-only inspector; no T3 runtime action invokes ll3nn.
- The catalogue presently uses 374 fixture definitions: 321 pure upstream resolver traces and 53 source-directed visual/interaction recipes. Pure replay covers status and status precedence, shelf precedence, row token validation and height, single/draft/header menu order, icon/disabled/nesting fields, snooze decisions, name-derived identity, and native window inset calculations. Source-directed recipes cover rendering-only branches and their input axes; they are not claims of mounted or native visual parity. #27 owns row visuals, menus/interaction prototypes and local identity mapping; #25 owns native matched capture and header implementation. Do not treat unsupported action labels as live commands.

## Reproduce and verify

Fetch the pinned public archive into a throwaway directory, confirm its ZIP comment identifies the above SHA, and extract. The implementation never checks out or accesses a personal library.

```sh
cd app
node scripts/t3-catalogue.cjs /path/to/pinned-t3-source
npm test -- tests/t3-catalogue.test.ts tests/t3-catalogue-inspector.test.tsx
npm run typecheck
```

The generator/validator executes pure status and other pinned source slices through esbuild in a VM without product dependencies. English source message strings are resolved by a minimal adapter, not an upstream localization runtime. It canonicalizes fixture results deterministically and compares the complete checked-in catalogue; any difference in source hashes, ranges, resolver output or fixture definitions fails. `--write` explicitly regenerates the artifact only from the pinned source, not arbitrary revisions. Re-review the pin before regeneration.

## Matched capture infrastructure

For each #25/#27 capture, use a standalone synthetic profile in the actual native reference and actual candidate. Fix clock, locale, props/derived flags, permissions, menu branch and layout; wait for fonts; match content rect, backing scale, zoom, theme and panel state. Capture before/mid/settled motion, including reduced motion. Store the resulting reference/candidate PNGs and accessibility tree JSONs in a local disposable folder only.

Create `record.json` containing `reference` and `prototype` objects with the fields of `CaptureRecord` in `catalogue.ts`, plus `imageFile` and `accessibilityFile` (relative to the record directory). Use SHA-256 hashes of each actual file. Run:

```sh
node --import tsx scripts/t3-capture-verify.ts /path/to/local/record.json
```

The verifier rejects mismatched capture conditions, unknown fixtures/pins, missing file hashes, images whose dimensions do not match the window content rectangle/backing scale, invalid accessibility JSON and path escapes. It validates metadata and actual file identity, **not** visual or accessibility equivalence. Align crops, mask only owner-approved deviations, compare geometry and accessibility tree, and record human-reviewed acceptance separately. Never commit these private capture files.

## Fresh implementation acceptance

On an isolated macOS arm64 worktree from main fd6bbae, typecheck and the full disposable test suite passed (196/196 across 60 files). Pinned public source replay passed on macOS: 374 fixture definitions, 36 source hashes, 321 executed resolver traces. Electron Forge built the versioned candidate and strict code-signature verification passed. The native synthetic fixture `node scripts/with-test-library.cjs -- node scripts/t3-catalogue-native.cjs "out/ll3nn-darwin-arm64/ll3nn v1.2.0.app"` opened Developer Mode, verified the complete 374-fixture catalogue and pin, checked that the inspector exposes no live action links/buttons and confirmed the workspace list remained unchanged. #25/#27 rendered/matched-state acceptance remains separate.

Follow-up: corrected the pinned English tagged-template header menu label (New thread on sample) and added a nonempty-label regression across all menu nodes. Pinned replay, complete macOS suite and packaged inert catalogue smoke rerun.
