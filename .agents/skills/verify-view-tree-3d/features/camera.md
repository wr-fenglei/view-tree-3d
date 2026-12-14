# Camera and spacing · 相机与间距

Inspect a small control, rotate the stack and separate the frameworks without unexpected zoom or selection changes.

## Sub-features

- `gap-right`, `layers-off` and `layers-on` adjust and restore separation.
- `front`, `angled` and `rotate` change viewing direction.
- `shift-pan`, `middle-pan`, `wheel-pan` and `ctrl-wheel` move or zoom the scene.
- `double-canvas` and `double-tree` focus a component.

## How to get to it (user POV)

Use the toolbar slider and buttons, drag in the canvas, pan with Shift-drag, middle-drag or scroll, and zoom with Ctrl-scroll. Double-click a visible component or a tree row. On a trackpad also use two fingers to pan and pinch to zoom.

## Driving it with Playwright WebKit

Preconditions:

- `npm run verify -- doctor` passes with a 93 pt gap.

Run `npm run verify -- camera`.

- **Spacing.** Press ArrowRight on `#ri-gap`. The label becomes 94 pt. Projected depths grow proportionally, with no change to the angles, zoom or focus. Toggle `#ri-expand` twice to collapse all depths to zero and restore the prior stack.
- **Pose.** Click `#ri-front` twice. The view goes head-on and then returns to the angled preset. Drag inside `#ri-stack`. The angle changes without zooming.
- **Pan.** Shift-drag, middle-drag and scroll in the canvas. Each changes only pan. Hold Control and scroll upward. Zoom increases.
- **Focus.** Reload the example, double-click the image at `g[data-pick=img] rect.ri-face` and then double-click `[data-tree=fit]`. The view faces forward and the focused button reaches at least 200% zoom.
- **Physical input.** On a Mac open `index.html`, pinch over the image, then slide two fingers without changing their separation. Confirm the image moves without changing scale or angle. Record a separate capture or report this path as unverified.

## Gotchas

The preset is 27° and −9°, while the initial Reader scene uses 33° and −7°. No zoom readout is displayed. Check the event and rendered change together. Automated wheel input covers the mouse paths only. Synthetic gestures in `npm run test:browser` are supplemental.
