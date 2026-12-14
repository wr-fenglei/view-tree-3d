---
name: verify-view-tree-3d
description: "验证 View Tree 3D 的真实交互和离线导出。Use after changes to the Web Component, the Reader example, gestures, localization or render.mjs to drive Playwright WebKit and collect reproducible proof."
---

# Verify View Tree 3D

先读 [功能地图](features/README.md)，选择改动影响的入口。Run from the repository root (the directory containing `index.html`). The public surfaces are the Reader example and the offline renderer. Use this project skill for verification. Use [view-tree-3d](../../../skills/view-tree-3d/SKILL.md) to build a new tree.

## Launch

Use Node 22.x (22.13 or later). On a clean checkout install the locked development tools once. On Linux use `npx playwright install --with-deps webkit` in place of the WebKit install below.

When developing the component, run `npm run build` after changes to `src/` before testing the page. When verifying an existing checkout, let `npm run check` report a stale bundle so the mismatch is visible.

```sh
npm ci
npx playwright install webkit
npm run check
npm run verify -- doctor
```

Each verification command launches its own headless WebKit, loads this checkout through `file:` and closes it on exit. No server, port, credentials, persistent profile, database or migration. The seed is `examples/reader.js`. Independent runs can overlap after dependency setup. Do not reinstall dependencies during a run.

## Doctor

Run `npm run verify -- doctor` first if anything looks off. This read-only check prints the Git revision when available, component SHA-256, Node, locked Playwright version, WebKit version and file URL. Require `READY` with 18 rows, 17 planes, NSImageView, 93 pt and 73%, followed by `PASS doctor`. It also checks the Chinese initial state and visible image. An absent conditional notice has a tree row but no plane. A wrong path, missing seed or engine error is a failed precondition. Do not substitute a hand-built model.

## Drive

```sh
npm run verify -- all
```

For a focused run select `selection`, `visibility`, `camera`, `language` or `export` instead of `all`. The [feature map](features/README.md) lists each command and its expected observations. Drive `view-tree-3d` using Playwright locators that pierce its open shadow root, including `[data-tree=trim]`, `[data-eye=bridge]`, `g[data-pick=img] rect.ri-face` and `#ri-gap`. Use the public `view-tree-change` event and read-only `.state` to observe real clicks, keys, drags and wheel input. Never assign state or dispatch synthetic events as proof of a user path.

Keep `npm run test:browser` for the broader regression suite, including narrow layouts and simulated gesture events. Physical trackpad motion requires a separate hands-on check.

## Evidence

Each drive prints a fresh `EVIDENCE` directory under `test-results/verify-view-tree-3d/`. Use the exact path from that run. The local `README.md` indexes action-by-action PNGs and accessibility snapshots. `evidence.json` records the build, state, events, transforms, colors, CLI arguments, exit codes, stdout, stderr, file hashes, network attempts and page errors. `trace.zip` captures the actions and DOM snapshots. For exports keep the input and both actual outputs. The minimal embedding page only wraps the generated fragment.

A pass requires exit 0, `passed` and `closed` true, empty `external` and `errors`, and surviving files. Compare before and after, check every mapped entry point and report any untested ones. HTTP(S) and WebSocket requests are blocked and fail the proof. No application responses are mocked. For a failure, inspect `current`, `failure`, the trace and `failure.png` when available. Do not upload local traces by default.

## Cleanup

The helper stops tracing and closes its own context and WebKit in `finally`, even on failure. It checks artifacts after shutdown. Never terminate other browsers by name.

所有验证模式合计保留最近完成的一次结果，包含失败记录。需要对照时，请在下次验证前把上一份复制到结果目录之外。`doctor` 不创建或清理结果。

After writing a final report, the helper keeps the most recently completed run across all modes, including failures. It skips unfinished runs, links and folders containing unrelated files. Copy any baseline you need outside the results folder before running another verification. `doctor` leaves evidence untouched.

## Helpers

The executable [verify.cjs](scripts/verify.cjs) backs `npm run verify`. Direct invocation from the repository root works too.

```sh
.agents/skills/verify-view-tree-3d/scripts/verify.cjs doctor
.agents/skills/verify-view-tree-3d/scripts/verify.cjs selection
```
