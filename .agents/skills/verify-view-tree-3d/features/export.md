# Offline export · 离线导出

Turn a documented tree into an interactive offline document or an embeddable fragment, with explicit overwrite protection.

## Sub-features

- `standalone` opens the default Chinese document.
- `overwrite` rejects an existing destination and allows intentional replacement.
- `forced` opens the replacement in English.
- `embedded` loads a fragment in a minimal host and exercises its controls.

## How to get to it (user POV)

Run the bundled `skills/view-tree-3d/scripts/render.mjs` with a JSON tree and an HTML destination. Open the generated file directly, or embed the `--fragment` output in a page that permits scripts.

## Driving it with Playwright WebKit and Node.js

Preconditions:

- `npm run verify -- doctor` passes. The JSON block in `skills/view-tree-3d/SKILL.md` contains window, host, stack and title. The helper writes only in its new evidence directory.

Run `npm run verify -- export`. The helper uses this checkout's absolute renderer path for the following actions.

- **Document.** Render `tree.json viewer.html`. Require exit 0. Open it in WebKit, click `[data-tree=stack]` and check the Chinese inset explanation. Click `#ri-language` to see English.
- **Refusal.** Render `tree.json viewer.html --lang en`. Require exit 1, EEXIST and an unchanged file SHA-256. Keep `viewer-zh.html` as a copy of this original.
- **Replacement.** Render `tree.json viewer.html --force --lang en`. Require a new hash and an English-first page. Repeat the stack and language checks in reverse.
- **Fragment.** Render `tree.json part.html --fragment --lang en`. Open `embedded.html` containing this fragment. Check the four rows, window → host → stack path, English explanation and switch to Chinese. No remote requests or page errors are allowed on any page.

## Gotchas

Only run `--force` on the scratch copy created by this journey. The expected failed write is part of the proof. The example model in the authoring skill has four rows and different defaults from the Reader demo. Reading HTML text alone cannot verify the controls.
