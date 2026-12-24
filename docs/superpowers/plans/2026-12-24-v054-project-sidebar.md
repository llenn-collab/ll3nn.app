# v0.5.4 project and sidebar implementation plan
Goal: recorded T3 keybinding interaction, exact source-backed default sizing and sidebar vocabulary; retain ll3nn Canvas and Universe domain types.
- Preserve recordings locally with hashes; index keybindings, home and issue/pull-request split views using original kit paths.
- Add library-persisted project containers and explicit settle/reopen. Existing workspaces remain unassigned; no bulk reassignment. Project membership is organizational, not a spatial relation. Store via existing metadata schema; validate IDs and transactional creation.
- Sidebar uses project identity or No project, recent order, pinned, active Canvas working shelf and bottom settled shelf; project creation/move, generated source monograms; keep current content/operations.
- Replace modal shortcut editor with inline recording/save, command groups, hover actions and functional add/unassign. No unsupported T3 environment conditions in ll3nn. Reset only superseded sizing defaults, preserve authored content.
- Test command persistence, search, grouping, inline capture and fixture backup. Package, verify native UI and sign before canonical replacement; same-version rollback.
