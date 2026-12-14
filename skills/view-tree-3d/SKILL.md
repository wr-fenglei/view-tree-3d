---
name: view-tree-3d
description: 将 AppKit 和 SwiftUI 源码、布局记录或截图绘制成可交互的中英文三维视图树。Visualize AppKit and SwiftUI code, layout records or screenshots as a 3D hierarchy with selectable paths, hosting boundaries and hideable subtrees.
---

# View Tree 3D

[中文](#中文) · [English](#english) · [tree.json](#treejson)

## 中文

使用随 Skill 提供的 [组件](assets/view-tree-3d.js) 和 [生成器](scripts/render.mjs)。组件接收一棵已定位的视图树。Agent 负责从材料建立树并求出布局，组件负责投影、选择、隐藏与相机交互。

### 构造数据

选定一个具体窗口尺寸和应用状态。优先读取实际布局记录，用源码确定声明、嵌入顺序及条件分支。仅有截图或推算布局时，在对应的 `detail` 中注明估算依据。行号只填能核对的值。

- 根节点的 `frame` 是 `[0, 0, 宽, 高]`。全部子节点也用**相对窗口左上角**的 `[x, y, 宽, 高]`，单位为 pt，Y 向下。嵌套不会再次累加父偏移。将本地坐标、滚动偏移、裁剪和缩放整理成窗口里的可见矩形。像素截图有已知比例时先换算为 pt。
- `children` 写直接子节点，同层按从后到前排列。保留 `NSHostingView → SwiftUI 根视图` 和 `NSViewRepresentable → 具体 NSView` 的边界。SwiftUI 的布局声明不能直接当作运行时 NSView 实例。按实际框架填写 `framework`。
- 每个节点需要唯一字符串 `id`、显示名 `name`、`framework` 和 `frame`。未创建的条件节点写 `frame: null`，树上显示 nil。其余宽高必须为正。坐标未知时先估算并标明，避免用 nil 代替未知。
- `kind` 默认 `panel`。常用外观有 `window`、`paper`、`scroll`、`clip`、`label`、`button`、`spacer`、`outline` 和 `image`。`text` 是窗口标题、按钮或标签文字。`image` 需要 `src`，使用可见部分的 PNG、JPEG、WebP 或 SVG 的 base64 data URI。没有图片时用 `panel` 占位并说明。可选 `radius` 为圆角半径，`focus` 为双击聚焦的窗口矩形。
- `role`、`source`、`detail` 分别用于上方的角色、出处和一句解释。`badge` 是祖先路径上的短标记，例如「SwiftUI 宿主」或「桥接」。用 `selected` 指定用户关注的节点。用户希望看整体时设为 `null`，省略时默认选中根视图。
- 可选的初始相机参数为 `gap`（0 到 160 pt）、`zoom`（46 到 1200，单位为百分比）、`yaw`（−180 到 180°）和 `pitch`（−90 到 90°）。不填时为 90、100、27、−9。角度和深度只用于展示。

节点的 `name`、`role`、`detail`、`badge`、`source`、`text` 可使用字符串或包含 `zh` 和 `en` 的对象。双语展示时为面向用户的文字写两种译文，标识符和行号共用。普通字符串按原文显示。

「三段留白」按父子框架自动分组。用真实的 `kind`、`framework` 和直接父子关系描述视图。SwiftUI 的圆角裁剪与描边可用 `SwiftUI` 的 `paper` 表示。层间距是基准值，组件会自动拉开跨框架边界。保留窗口原坐标，无需为空隙插入额外节点。

## English

Use the bundled [component](assets/view-tree-3d.js) and [renderer](scripts/render.mjs). Build a tree and provide its frames. The component handles projection, selection, visibility and camera interaction.

### Model the hierarchy

Choose one window size and application state. Prefer measured frames. Use source code to establish nesting, conditional branches and hosting boundaries. Explain estimated positions in the relevant node's `detail` and use only verified line numbers.

- Start the root at `[0, 0, width, height]`. All descendants use `[x, y, width, height]` in **window points from the upper left** with Y increasing downward. Convert local coordinates, scroll offsets, clipping and zoom to visible window rectangles. The renderer does not add parent offsets. Convert pixels to points if the screenshot scale is known.
- List direct `children` from back to front. Keep the boundaries from NSHostingView to its SwiftUI root and from NSViewRepresentable to its AppKit view. SwiftUI declarations need not have corresponding NSView instances.
- Each node needs a unique string `id`, `name`, `framework` (AppKit or SwiftUI) and `frame`. Only use `frame: null` for absent conditional nodes. Otherwise use positive dimensions and note any estimates.
- The default `kind` is `panel`. Other options are `window`, `paper`, `scroll`, `clip`, `label`, `button`, `spacer`, `outline` and `image`. Use `text` for a title, button or label. Images require a base64 PNG, JPEG, WebP or SVG data URI in `src`. If the image is unavailable, use a panel and explain the substitution. Optional `radius` sets the corner radius and `focus` gives the window rectangle for double-click zoom.
- Use `role`, `source` and `detail` for the description above the canvas. Give hosts and bridges a short `badge` on the selected path. Use `selected` for the initial node ID or `null` for an overview. Omitting it selects the root.
- The initial settings are `gap` (0–160 pt), `zoom` (46–1200 percent), `yaw` (−180° to 180°) and `pitch` (−90° to 90°). Defaults are 90, 100, 27 and −9. Angles and depth are illustrative.
- The fields `name`, `role`, `detail`, `badge`, `source` and `text` accept strings or objects with `zh` and `en` keys. For bilingual output provide both translations of user-facing copy. Use shared strings for identifiers and line numbers. Plain strings appear unchanged.

Framework groups are automatic. Supply the real `kind`, `framework` and parent relationships. A rounded SwiftUI clip and border can use SwiftUI `paper`. The spacing control sets a baseline and the component adds extra space at framework boundaries. Preserve window coordinates and omit artificial spacer nodes for group separation.

## tree.json

```json
{
  "selected": "title", "zoom": 52, "gap": 72,
  "root": {
    "id": "window", "name": "NSWindow", "framework": "AppKit",
    "frame": [0, 0, 520, 340], "kind": "window", "text": {"zh": "预览", "en": "Preview"},
    "children": [{
      "id": "host", "name": "NSHostingView", "framework": "AppKit",
      "frame": [0, 32, 520, 308], "kind": "paper", "badge": {"zh": "SwiftUI 宿主", "en": "SwiftUI host"},
      "children": [{
        "id": "stack", "name": "VStack", "framework": "SwiftUI",
        "frame": [16, 48, 488, 276], "detail": {"zh": "内容区四周留出 16 pt。", "en": "Content has 16 pt of padding."},
        "children": [{
          "id": "title", "name": "Text", "framework": "SwiftUI",
          "frame": [24, 56, 80, 22], "kind": "label", "text": {"zh": "文档标题", "en": "Document"},
          "role": {"zh": "标题", "en": "Title"}, "detail": {"zh": "标题相对 VStack 左上角各偏移 8 pt。", "en": "The title sits 8 pt from the top and left of the VStack."}
        }]
      }]
    }]
  }
}
```

## 生成与验证 / Render and verify

从本 SKILL.md 所在目录定位生成器。用 Node.js 18 或更高版本运行，输入输出可用绝对路径。将文件写入本次任务的工作目录或指定交付位置。

Set `SKILL_DIR` to the directory containing this file and `WORK_DIR` to the task directory. Use Node.js 18+.

```sh
node "$SKILL_DIR/scripts/render.mjs" "$WORK_DIR/tree.json" "$WORK_DIR/view-tree.html"
```

默认生成中文的离线独立页面。用户希望以英文打开时加 `--lang en`。右上角可随时切换语言。若目标支持包含脚本的内嵌 HTML 片段，加 `--fragment` 并按宿主的展示方式交付。覆盖已确认可替换的生成物时加 `--force`。嵌入现有网页时复制整个 `assets/` 目录（含 `parts/`），只需加载一次 `assets/view-tree-3d.js`，给 `<view-tree-3d>` 元素的 `.data` 属性赋上面的对象。设置组件的 `.lang` 可切换语言。 读取 `.state` 前先等待 `customElements.whenDefined('view-tree-3d')`。单 JS 文件可用 `node scripts/standalone.mjs` 输出。

检查生成页面中选中节点、祖先链和主要边界。若首次打开裁掉关键视图，适当减小初始 `zoom` 或 `gap`。验证点选只更新轮廓，隐藏父节点后整棵子树消失。双指捏合缩放或平移后，单击画布空白应清除高亮，并保持当前缩放和画面位置。向用户给出可用的交互结果并说明布局中仍需核实的部分。

The offline page opens in Chinese by default. Use `--lang en` when the user requests English. The language switch is in the upper right. Use `--fragment` for a host supporting inline HTML and scripts, and `--force` only for an intended overwrite. To embed, copy all of `assets/` including `parts/`, load `assets/view-tree-3d.js` once and assign the model to the `<view-tree-3d>` element's `.data` property. Change `.lang` to switch languages. Wait for `customElements.whenDefined('view-tree-3d')` before reading `.state`. Run `node scripts/standalone.mjs` to print a single classic script.

Check the selected path and main boundaries. Reduce `zoom` or `gap` if key views are cropped. Confirm that hiding a parent hides the subtree. After pinching to zoom or panning with two fingers, click empty canvas space and verify that the highlights disappear while the camera stays fixed. Deliver the interactive result and call out any estimated geometry.
