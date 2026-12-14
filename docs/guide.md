# View Tree 3D 使用指南

[返回首页](../README.md) · [在线体验](https://wr-fenglei.github.io/view-tree-3d/) · [English](guide.en.md)

直接用浏览器打开仓库根目录的 [index.html](../index.html) 即可离线体验，无需安装依赖。[图片预览示例](../examples/reader.js) 使用预先整理的视图层级和布局数据，不会连接运行中的 macOS 应用。

## 中英文切换

单击右上角的 **English / 中文** 切换语言。界面、提示、无障碍标签和示例内容会同步更新，保留选择、隐藏的子树和相机位置。

组件默认显示中文，不受网页或浏览器语言影响。在组件上设置 `lang="en"` 可让它以英文打开。也可用 `inspector.lang = 'zh'` 或 `'en'` 切换单个实例的语言。`inspector.state.lang` 返回当前语言。

节点的 `name`、`role`、`detail`、`badge`、`source`、`text` 可以是字符串，也可以是 `{ zh: '标题', en: 'Title' }`。组件原样显示普通字符串。只提供一种译文时，两种语言共用该译文。ID、框架名和布局坐标共用同一份数据。

## 操作

| 操作 | 效果 |
| --- | --- |
| 单击树节点或画布组件 | 更新说明并沿直接父级高亮到根节点，保持当前相机与组件底色 |
| 单击画布空白 | 取消选中并清除两侧高亮，保持视角、缩放、平移和隐藏状态 |
| 点击眼睛 | 隐藏或显示整个子树，保留后代单独设置的隐藏状态 |
| 拖动 / 双击 | 旋转视图 / 正视并放大目标 |
| 双指平移 / 捏合 | 移动焦点 / 围绕手势位置缩放 |
| Shift 拖动或中键拖动 / Ctrl 滚轮 | 用鼠标平移 / 缩放 |
| 分层、正视或斜视、层间距 | 切换分层，切换视角或调整图层间距 |

## 在网页中复用

只需复制 [view-tree-3d.js](../skills/view-tree-3d/assets/view-tree-3d.js) 并加载一次。每个实例使用独立的 Shadow DOM。重新赋值 `.data` 会载入一棵新树并重置相机。用 `.state` 读取当前状态，或监听 `view-tree-change` 事件获取 `event.detail`。

省略 `selected` 时默认选中根视图。设为 `null` 可直接打开无高亮的概览。取消选中后，`.state.selected` 和事件中的 `selected` 均为 `null`。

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

所有 frame 都以窗口左上角为原点，单位为 pt。完整的数据约定和可直接运行的 JSON 见 [SKILL.md](../skills/view-tree-3d/SKILL.md)。已有 JSON 时，可用 Node.js 18+ 导出单个离线页面。

```sh
node skills/view-tree-3d/scripts/render.mjs tree.json view-tree.html
```

导出页面默认显示中文。使用 `--lang en` 可让页面以英文打开。传入 `--fragment` 可以生成内嵌片段。两种导出方式都保留语言切换按钮。

## 给 Agent 使用

[skills/view-tree-3d](../skills/view-tree-3d) 是自包含的 Skill。将这个目录装入支持 Agent Skills 的客户端即可。使用 Codex 时，可在仓库根目录运行以下命令建立软链接，仓库更新后无需复制组件。

```sh
skills_dir="${CODEX_HOME:-$HOME/.codex}/skills"
mkdir -p "$skills_dir"
ln -s "$PWD/skills/view-tree-3d" "$skills_dir/view-tree-3d"
```

在新会话中可直接请求「用 $view-tree-3d 把这段 Swift 代码绘制成分层视图树，默认选中图片视图，并标明估算的布局」。

## 三段留白设计系统

组件按直接父子关系区分框架。同一框架内紧排，进入另一框架时增加留白和柔影。示例中的三段依次是 AppKit、SwiftUI 和 AppKit。层间距滑块调整基准距离，所有窗口坐标保持原值。

详见[设计规则与扩展示例](../DESIGN.md#中文)。在 [src/design.mjs](../src/design.mjs) 中维护颜色、材质、步长、圆角、阴影和选中轮廓。运行 `npm run lint:design` 会检查实际使用的设计值，违规时输出规则名、字段路径和修复提示。

## 开发与代码规范

开发推荐使用 Node.js 22.13+ 的 22.x 版本，首次运行 `npm ci` 安装锁定的依赖。组件源码从 [src/index.mjs](../src/index.mjs) 开始。修改 `src/` 后运行 `npm run build`，将生成的 [view-tree-3d.js](../skills/view-tree-3d/assets/view-tree-3d.js) 和源码一起提交。使用组件和离线导出时仍无需安装依赖。

运行 `npm run lint` 会依次检查代码、设计规则和发布文件。可单独运行 `npm run lint:code` 或 `npm run lint:bundle`。发布文件由 Rollup 生成，跳过源码行数检查，改由构建脚本逐字节核对，检查时不会覆盖文件。

[ESLint 规则](../eslint.config.mjs) 适用于手写的 JS、MJS 和 CJS，包括示例、脚本、测试和 Skill。空行和纯注释行不计入行数，立即执行函数也要检查。

| 指标 | 上限 |
| --- | ---: |
| 单文件代码行数 | 300 |
| 单函数代码行数 | 60 |
| 单函数圈复杂度 | 12 |
| 控制结构嵌套深度 | 4 |
| 函数参数个数 | 5 |

同时检查未定义、未使用的变量、不可达代码、动态执行代码等问题。警告也会导致检查失败，无法通过行内注释关闭规则。调整上限时同步更新[边界测试](../test/code-lint.test.cjs)。

## 测试

安装开发依赖后，运行全部 lint、规则边界测试、模型测试和离线导出测试。

```sh
npm run check
```

交互回归测试使用 Playwright WebKit。GitHub Actions 会在推送和拉取请求时运行两组检查。

```sh
npx playwright install webkit
npm run test:browser
```

### 验证用户操作并留存证据

安装上述依赖后，可使用仓库内的 [verify-view-tree-3d](../.agents/skills/verify-view-tree-3d/SKILL.md)。先检查本地示例是否可用，再按[功能地图](../.agents/skills/verify-view-tree-3d/features/README.md)操作页面和导出的文件。

```sh
npm run verify -- doctor
npm run verify -- all
```

也可以把 `all` 换成 `selection`、`visibility`、`camera`、`language` 或 `export`。每次验证在 `test-results/verify-view-tree-3d/` 下生成独立目录。打开其中的 `README.md` 可逐步查看截图和无障碍快照。浏览器关闭后，事件、文件校验值和 Playwright 轨迹仍会保留。真实触控板手势需另行验证。
