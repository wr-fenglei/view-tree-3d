# View Tree 3D guide

[Back to the README](../README.en.md) · [Live demo](https://wr-fenglei.github.io/view-tree-3d/?lang=en) · [简体中文](guide.md)

Open [index.html](../index.html) from your local checkout in a browser to try the demo offline. No installation is required. The [image preview example](../examples/reader.js) uses a predefined hierarchy and layout. It does not connect to a running macOS app.

## Language

Click **中文 / English** in the upper right to switch languages. The controls, hints, accessibility labels and sample content update together. The camera, selection and hidden branches stay in place.

The component opens in Chinese regardless of the page or browser language. Set `lang="en"` on the component to open it in English. Set `inspector.lang = 'en'` or `'zh'` to switch a single instance. Read the active language from `inspector.state.lang`.

Each node's `name`, `role`, `detail`, `badge`, `source` and `text` accept plain strings or a pair such as `{ zh: '标题', en: 'Title' }`. Plain strings keep their original wording. A single translation works in both languages. IDs, framework names and frames stay the same.

## Controls

| Action | Result |
| --- | --- |
| Click a node or layer | Show its details and outline the path to the root without moving the camera or changing fills |
| Click empty canvas space | Clear the selection and highlights while keeping the camera and hidden branches intact |
| Click an eye | Toggle a subtree and preserve any independently hidden descendants |
| Drag / double-click | Rotate the scene / zoom in on a view from the front |
| Two-finger pan / pinch | Move the scene / zoom around the gesture |
| Shift-drag or middle-drag / Ctrl-wheel | Pan / zoom with a mouse |
| Layers, Front or Angled, Spacing | Toggle the layer stack, switch perspective or adjust spacing |

## Embed the component

Copy the full [assets/](../skills/view-tree-3d/assets/) directory with its `parts/` folder. Load `view-tree-3d.js` once. Modules download in parallel and run in dependency order. You can assign `.data` immediately. Wait for `await customElements.whenDefined('view-tree-3d')` before reading `.state`. Each instance has its own shadow root. Reassigning `.data` resets the camera. The `view-tree-change` event provides the latest state in `event.detail`.

For a single classic script, run `node skills/view-tree-3d/scripts/standalone.mjs > /tmp/view-tree-3d.js` from the repository root. Offline pages and fragments already include all modules inline.

Omit `selected` to select the root. Set it to `null` to open the overview. Clearing the selection sets both `.state.selected` and the event's `selected` field to `null`.

```html
<view-tree-3d id="inspector"></view-tree-3d>
<script src="./skills/view-tree-3d/assets/view-tree-3d.js"></script>
<script>
  document.getElementById('inspector').data = {
    selected: 'title', zoom: 50, gap: 60,
    root: {
      id: 'host', name: 'NSHostingView', framework: 'AppKit',
      kind: 'paper', frame: [0, 0, 480, 300],
      children: [{
        id: 'title', name: 'Text', framework: 'SwiftUI', kind: 'label',
        frame: [16, 16, 100, 22],
        text: { zh: '预览标题', en: 'Preview' },
        detail: { zh: '左侧和顶部各留 16 pt。', en: 'The top and left insets are 16 pt.' }
      }]
    }
  }
</script>
```

All frames use points measured from the upper-left corner of the window. See [SKILL.md](../skills/view-tree-3d/SKILL.md#english) for the data format and a working JSON example. If you have a JSON file, use Node.js 18+ to generate a single offline page.

```sh
node skills/view-tree-3d/scripts/render.mjs tree.json view-tree.html --lang en
```

Exports open in Chinese by default. Use `--lang en` to open in English and `--fragment` to generate an embeddable fragment. Both formats include the language switch.

## Use with an agent

Install [skills/view-tree-3d](../skills/view-tree-3d) as a self-contained Agent Skill. For Codex, run the following from the repository root. The symlink keeps the installed skill in sync with the checkout.

```sh
skills_dir="${CODEX_HOME:-$HOME/.codex}/skills"
mkdir -p "$skills_dir"
ln -s "$PWD/skills/view-tree-3d" "$skills_dir/view-tree-3d"
```

In a new conversation, try “Use $view-tree-3d to visualize this Swift code, select the image view and identify any estimated frames.”

## Framework groups

Neighbors in the same framework stay close. A framework change adds space and a soft shadow. The example moves from AppKit to SwiftUI and back to AppKit. Spacing scales the groups together while preserving window coordinates.

See the [design rules and extension guide](../DESIGN.md#english). Edit [src/design.mjs](../src/design.mjs) for colors, surface roles, steps, radii, shadows and outlines. Run `npm run lint:design` for rule names, token paths and repair hints.

## Development and code quality

Use Node.js 22.x (22.13 or later) and run `npm ci` once. Maintain the component in [src/](../src/). `npm run build` uses Rollup to generate the Skill loader and `assets/parts/` from [src/index.mjs](../src/index.mjs). Commit them alongside the source. The example and offline renderer share these modules. Installing just the Skill requires no checkout or npm dependencies.

`npm run lint` checks code, design and distribution in sequence. `npm run lint:code` applies the same ESLint rules to the loader and all distributed modules. `npm run lint:bundle` checks the file list and contents against a fresh build in memory.

The [ESLint rules](../eslint.config.mjs) apply to all JS, MJS and CJS files, including examples, scripts, tests and skills. Line counts exclude blank and comment-only lines. Immediately invoked functions are checked too.

| Metric | Limit |
| --- | ---: |
| Lines per file | 300 |
| Lines per function | 60 |
| Cyclomatic complexity per function | 12 |
| Block nesting depth | 4 |
| Function parameters | 5 |

Checks also catch undefined and unused variables, unreachable code and dynamic code execution. Warnings fail the check and inline rule overrides are disabled. Update the [boundary tests](../test/code-lint.test.cjs) when changing limits.

## Tests

After installing the development dependencies, run all lint checks, rule boundary tests, model tests and offline export checks.

```sh
npm run check
```

Interaction tests use Playwright WebKit. Both benchmarks report the median and p95 of 60 animation frame callback intervals in dark mode at device scale factor 2. `bench:rotation` checks rotation and soft shadows during a drag. `bench:navigation` simulates pan, Safari pinch and Ctrl + wheel at 73%, 200% and 350% zoom. It checks input coalescing and reports the longest interval over 18 frames after release. Timings are for comparison only. Test a physical trackpad separately.

```sh
npx playwright install webkit
npm run test:browser
npm run bench:rotation
npm run bench:navigation
```

### Verify user journeys and retain evidence

After the setup above, use the project-local [verify-view-tree-3d](../.agents/skills/verify-view-tree-3d/SKILL.md) and its [feature map](../.agents/skills/verify-view-tree-3d/features/README.md) to inspect the actual example and exported pages.

```sh
npm run verify -- doctor
npm run verify -- all
```

Replace `all` with `selection`, `visibility`, `camera`, `language` or `export` for a focused run. Across these modes, `test-results/verify-view-tree-3d/` retains only the most recently completed run, including a failure. `doctor` leaves results untouched. The local `README.md` indexes screenshots and accessibility snapshots. Git ignores this directory. Copy evidence elsewhere before the next run if you need to keep it. Physical trackpad gestures require a separate check.
