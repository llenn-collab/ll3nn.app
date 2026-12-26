# Wayfinder #25 — native header evidence gate

Reference: pinned T3 revision 5c1c0bc5c98a3e5cfb22036c931c4ca5ef316e17. The numeric baseline in `scripts/v13-native-header-reference.json` was extracted from 36 existing local synthetic native reference captures (2× backing scale, two themes, three native content sizes, 100/110% interface zoom, sidebar/details/neither). The fixture project and thread are synthetic. No reference screenshots, user library, profile paths, process IDs or personal data are committed.

Run from app/ with the freshly packaged bundle under out/:

```sh
npm run package
node scripts/with-test-library.cjs -- node scripts/v13-native-header.cjs "out/ll3nn-darwin-arm64/ll3nn v1.2.0.app"
```

The script launches only a disposable library/profile; captures only that process's native window by PID; retains private-permission synthetic PNGs and numeric reports in a newly allocated local temporary directory. It checks 36 unique cases, content dimensions, backing scale, header height, sidebar control and glyph bounds, native red/yellow/green bounds, right perimeter and no-drag control hit regions. Geometry tolerance 0.5 points; native traffic lights 1 backing pixel. `--measure` retains a report without treating differences in details-control and breadcrumb geometry as a process failure; the default is strict and fails for any unresolved deviation. No difference is an approved exception simply because it is measurable.

Fresh run on December 25, 2026, on the #33 source package: 36/36 captured; zero hard geometry failures, 44 details/breadcrumb differences; parity **not passed**. The right-side backup/save/Requests controls and narrow expanded-sidebar layout differ from the reference. Preserve product functionality and the previously confirmed fullscreen removal (v1.2 feedback #2); no unsupported fullscreen action reintroduced. Physical drag and native accessibility checks must be freshly repeated on the final integrated candidate. Owner approval of remaining deviations or further changes is required before closing #25. The test verifier's own regressions cover complete, missing, invalid and divergent capture reports.
