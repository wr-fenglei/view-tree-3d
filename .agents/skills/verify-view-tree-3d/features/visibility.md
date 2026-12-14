# Visibility · 子树显隐

A user can hide a subtree without losing independent choices made inside the branch.

## Sub-features

- `hide-image` and `show-image` control a leaf.
- `hide-bridge` and `show-bridge` control a subtree.
- `hide-window` and `show-window` cover the empty scene and recovery.

## How to get to it (user POV)

Use the eye buttons beside NSImageView, ReaderMagnifyingImage and NSWindow in the sidebar.

## Driving it with Playwright WebKit

Preconditions:

- `npm run verify -- doctor` passes. All instantiated views start visible.

Run `npm run verify -- visibility` and inspect the following checkpoints.

- **Leaf.** Click `[data-eye=img]`. The image disappears.
- **Parent.** Click `[data-eye=bridge]`. The bridge, scroll, clip, image and two scrollers are absent. The child eye is disabled. Unrelated layers retain their transforms.
- **Restore.** Click `[data-eye=bridge]` again. Only img remains hidden. Click `[data-eye=img]` again to restore it.
- **Root.** Click `[data-eye=win]`. The scene says 所有视图均已隐藏. Click it again. All initial planes and camera values return.

## Gotchas

A disabled child eye is expected while its parent is hidden. Restore the parent first. The conditional notice is nil and has no eye button.
