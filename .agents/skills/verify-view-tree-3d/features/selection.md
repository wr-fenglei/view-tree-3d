# Selection · 选中与取消

The tree and canvas identify the same view. Selection highlights the path without moving the scene or recoloring surfaces.

## Sub-features

- `tree-trim` selects 圆角裁剪与描边 and its ancestors.
- `canvas-image` selects the foreground image.
- `canvas-blank` clears the path and returns to the overview.

## How to get to it (user POV)

Click a name in the sidebar, click the picture in the 3D scene, then click clear canvas outside the projected window.

## Driving it with Playwright WebKit

Preconditions:

- `npm run verify -- doctor` passes on the Reader seed.

Run `npm run verify -- selection`. The trace must contain all three actions in order.

- **Tree.** Click `[data-tree=trim]`. The detail mentions `clipShape` and the path is win → host → root → v → trim.
- **Canvas.** Click `g[data-pick=img] rect.ri-face`. The path extends through bridge, scroll and clip to img. The sidebar also selects NSImageView.
- **Blank.** Click the top-left empty area inside `#ri-stack`. Selection becomes null, all path highlights clear and no camera value, projected transform or surface fill changes.

## Gotchas

The seed starts on img. Clicking it first cannot prove that the other entry point updates the selection. The absent notice row has no canvas target. Do not use the window as blank space.
