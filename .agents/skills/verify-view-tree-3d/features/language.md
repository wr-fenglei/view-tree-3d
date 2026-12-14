# Language · 中英文切换

The language button translates the inspector and example without resetting the current view.

## Sub-features

- `language-start` checks the Chinese default in an English browser.
- `switch-en` translates visible labels and an inherited hidden-state description.
- `switch-zh` restores Chinese while retaining user choices.

## How to get to it (user POV)

Hide HStack, then click English at the upper right. Click 中文 in the same place to return.

## Driving it with Playwright WebKit

Preconditions:

- `npm run verify -- doctor` passes. The example has an HStack with a child Button · 适配.

Run `npm run verify -- language`.

- **Hide.** Click `[data-eye=h]` and record the projected scene.
- **English.** Click `#ri-language`. The row `[data-tree=fit]` now reads Button · Fit and its disabled eye announces Hidden with HStack. Only the language changes in the public state.
- **中文.** Click `#ri-language` again. The row reads Button · 适配 and the original description returns. HStack remains hidden.

## Gotchas

Framework and class identifiers are shared across languages. Check the button text and accessible label instead. For an English-first exported document also run `npm run verify -- export`.
