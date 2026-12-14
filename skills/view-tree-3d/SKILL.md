---
name: view-tree-3d
description: 将 AppKit、SwiftUI 或混合嵌套的视图源码、布局记录和截图整理成可交互的 3D 源码树。适用于用户想像 Lookin 一样查看各层位置、宿主与桥接关系、选中路径或隐藏子树时。
---

# View Tree 3D

使用随 Skill 提供的 [组件](assets/view-tree-3d.js) 和 [生成器](scripts/render.mjs)。组件接收一棵已定位的视图树。Agent 负责从材料建立树并求出布局，组件负责投影、选择、隐藏与相机交互。

## 构造数据

选定一个具体窗口尺寸和应用状态。优先读取实际布局记录，用源码确定声明、嵌入顺序及条件分支。仅有截图或推算布局时，在对应的 `detail` 中注明估算依据。行号只填能核对的值。

- 根节点的 `frame` 是 `[0, 0, 宽, 高]`。全部子节点也用**相对窗口左上角**的 `[x, y, 宽, 高]`，单位为 pt，Y 向下。嵌套不会再次累加父偏移。将本地坐标、滚动偏移、裁剪和缩放整理成窗口里的可见矩形。像素截图有已知比例时先换算为 pt。
- `children` 写直接子节点，同层按从后到前排列。保留 `NSHostingView → SwiftUI 根视图` 和 `NSViewRepresentable → 具体 NSView` 的边界。SwiftUI 的布局声明不能直接当作运行时 NSView 实例。按实际框架填写 `framework`。
- 每个节点需要唯一字符串 `id`、显示名 `name`、`framework` 和 `frame`。未创建的条件节点写 `frame: null`，树上显示 nil。其余宽高必须为正。坐标未知时先估算并标明，避免用 nil 代替未知。
- `kind` 默认 `panel`。常用外观有 `window`、`paper`、`scroll`、`clip`、`label`、`button`、`spacer`、`outline` 和 `image`。`text` 是窗口标题、按钮或标签文字。`image` 需要 `src`，使用可见部分的 PNG、JPEG、WebP 或 SVG 的 base64 data URI。没有图片时用 `panel` 占位并说明。可选 `radius` 为圆角半径，`focus` 为双击聚焦的窗口矩形。
- `role`、`source`、`detail` 分别用于上方的角色、出处和一句解释。`badge` 是祖先路径上的短标记，例如「SwiftUI 宿主」或「桥接」。用 `selected` 指定用户关注的节点。用户希望看整体时设为 `null`，省略时默认选中根视图。
- 可选的初始相机参数为 `gap`（0 到 160 pt）、`zoom`（46 到 1200，单位为百分比）、`yaw`（−180 到 180°）和 `pitch`（−90 到 90°）。不填时为 90、100、27、−9。角度和深度只用于展示。

## 可直接使用的 tree.json

```json
{
  "selected": "title", "zoom": 52, "gap": 72,
  "root": {
    "id": "window", "name": "NSWindow", "framework": "AppKit",
    "frame": [0, 0, 520, 340], "kind": "window", "text": "预览",
    "children": [{
      "id": "host", "name": "NSHostingView", "framework": "AppKit",
      "frame": [0, 32, 520, 308], "kind": "paper", "badge": "SwiftUI 宿主",
      "children": [{
        "id": "stack", "name": "VStack", "framework": "SwiftUI",
        "frame": [16, 48, 488, 276], "detail": "内容区四周留出 16 pt。",
        "children": [{
          "id": "title", "name": "Text", "framework": "SwiftUI",
          "frame": [24, 56, 80, 22], "kind": "label", "text": "文档标题",
          "role": "标题", "detail": "标题相对 VStack 左上角各偏移 8 pt。"
        }]
      }]
    }]
  }
}
```

## 生成与验证

从本 SKILL.md 所在目录定位生成器。用 Node.js 18 或更高版本运行，输入输出可用绝对路径。将文件写入本次任务的工作目录或指定交付位置。

```sh
node "$SKILL_DIR/scripts/render.mjs" "$WORK_DIR/tree.json" "$WORK_DIR/view-tree.html"
```

默认生成可离线打开的独立页面。若目标支持包含脚本的内嵌 HTML 片段，加 `--fragment` 并按宿主的展示方式交付。覆盖已确认可替换的生成物时加 `--force`。嵌入现有网页时加载一次 `assets/view-tree-3d.js`，给 `<view-tree-3d>` 元素的 `.data` 属性赋上面的对象。

检查生成页面中选中节点、祖先链和主要边界。若首次打开裁掉关键视图，适当减小初始 `zoom` 或 `gap`。验证点选只更新轮廓，隐藏父节点后整棵子树消失。单击画布空白或「取消选中」应清除高亮并保持画面位置。「重置」应恢复输入的 `zoom` 并居中，保留当前角度和层间距。向用户给出可用的交互结果并说明布局中仍需核实的部分。
