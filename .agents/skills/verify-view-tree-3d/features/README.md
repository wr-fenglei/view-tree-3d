# View Tree 3D verification map · 验证地图

此处维护用户路径与验收条件。Read the relevant journey before changing the component or reporting a pass.

## Baseline preconditions

- Run `npm run verify -- doctor` from the checkout. Require `READY` and `PASS doctor`. See [setup and cleanup](../SKILL.md).
- The real Reader demo opens in Chinese with NSImageView selected, 18 rows, 17 planes, a 93 pt gap and 73% zoom. The export journey uses the documented four-node JSON instead.
- Verification commands open disposable WebKit contexts and unique evidence folders. No shared browser, server, port, login or user files.

## Driving conventions

Each command starts fresh. Prefer stable tree, eye, canvas and toolbar handles. Only choose a geometric point for blank canvas or gestures. Capture each public action and resulting visible state. A missing entry point or fixture fails that journey. Report the actual failing command and unmet condition under Gotchas when updating a feature.

## Proof and skip reporting

Use `npm run verify -- all` for all five journeys. Keep `README.md`, `evidence.json`, `trace.zip`, PNGs, ARIA snapshots and exported files in the printed directory. Check event details against the public state, read file hashes independently after CLI writes and require no remote requests or browser errors. Record skipped paths explicitly. Mouse input does not certify physical trackpad gestures.

## Features

- [Selection · 选中与取消](selection.md) covers the tree, canvas, blank area and ancestor path.
- [Visibility · 子树显隐](visibility.md) covers child, parent and whole-window controls.
- [Camera · 相机与间距](camera.md) covers spacing, layers, pose, rotation, pan, zoom and both focus entries.
- [Language · 中英文](language.md) covers both switch directions and hidden state.
- [Export · 离线导出](export.md) covers standalone, overwrite protection, forced replacement and embedding.
