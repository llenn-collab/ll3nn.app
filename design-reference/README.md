# T3 reference library — developer only

**Scope:** Owner rejected all three navigation galleries and deferred sidebar redesign. Obsolete specimens removed from working tree; evaluation decisions remain in the [interview](../docs/post-v1.3-feedback-interview.md). The original T3 kit and interactive source catalogue remain the design reference.

Owner-approved separation, 24 December 2026. T3 is the design authority, not the feature backlog. The live ll3nn application must only expose functioning ll3nn operations. Do not add fake controls, navigation entries, providers or T3 brand identity to the application.

## Open the catalogue

From the app directory, run:

    npm run design:reference

Open http://127.0.0.1:4179/reference.html. Stop the server with Control-C. It binds loopback only and serves the explicit reference roots. The reference has no ll3nn IPC, no persistence calls, no external services. The original kit is at ../upgrade-handoff/T3 Code/T3-Code-Design-Kit relative to app; read its AGENTS.md, REUSE-GUIDE.md and SCREENSHOT-FIDELITY.md.

The index regenerates from original source and inventory files: 18 surface families, 1,839 indexed entries, 226 Settings source files, 575 searchable source excerpts. The shared design system has a source catalogue; the other 17 families have both interactive reconstruction and source catalogue links. Source links retain the complete file, not merely the indexed excerpt. Source hashes identify the actual reference revision. Some settings options are computed by T3 runtime/provider data and are not separately executable in the reference. Do not mistake an indexed source excerpt or portable specimen for a fully running upstream T3 app.

## Recording

The original owner-provided Settings recording is stored locally at local-evidence/settings-recording.mp4 (ignored, excluded from app.asar and commits). The preserved SHA-256 is 779c16826656c97736371619822b637e1d8cee067d443a628f03b7ec1d18aad3. The catalogue links eight time ranges, with seeking in the full recording; all original frames are preserved. Use the recording together with the kit source when implementing a future UI. The recording is not a substitute for matched-state tests.

## Use rules

1. Find the existing T3 family and source component for the real ll3nn action.
2. Reuse exact source primitives, typography, tokens, spacing, icons, motion, focus, and selection where compatible. Keep local persistence and business rules in adapters.
3. Do not invent an unrelated feature in order to mount a reference component.
4. Check state coverage in both themes and the actual viewport. Verify native keyboard interaction, accessibility, and storage behavior with disposable fixtures.
5. Record provenance, adaptations, and unverified differences. No pixel-perfect claim without matched-state comparison.

## Verification

Run from app:

    npm run design:build
    node scripts/with-test-library.cjs -- node scripts/reference-verify.cjs

Browser verification uses local Chrome with a disposable profile. It checks index links, search, recording metadata and seek, interactive dropdown/dialog, primitives, path containment, and absence of app IPC. All 18 families are indexed; exhaustive runtime parity across every variant is still an open gate. The live application no longer has a Design system category.
