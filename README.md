# View Tree 3D

**简体中文** · [English](README.en.md)

一个可直接嵌入网页的 AppKit 与 SwiftUI 三维源码树组件。左侧显示声明和嵌入关系，右侧按窗口坐标绘制分层视图。原生 Web Component，运行时无需构建、外部库或网络。

直接打开 [index.html](index.html) 即可查看 [图片预览窗口示例](examples/reader.js)。示例默认选中 NSImageView，层间距为 93 pt，缩放为 73%。示例展示固定状态下的源码关系，布局数据由调用方提供。组件不会连接运行中的 macOS 应用。

## 中英文切换

单击右上角的 **English / 中文** 切换语言。界面、提示、无障碍标签和示例内容会同步更新，保留选择、隐藏的子树和相机位置。

组件优先使用自身或最近祖先的 `lang`，再匹配浏览器偏好语言。支持 `zh`、`en` 及其地区变体，未匹配时使用英文。设置 `inspector.lang = 'zh'` 或 `'en'` 可以控制单个实例。`inspector.state.lang` 返回当前语言。

节点的 `name`、`role`、`detail`、`badge`、`source`、`text` 可以是字符串，也可以是 `{ zh: '标题', en: 'Title' }`。组件原样显示普通字符串。只提供一种译文时，两种语言共用该译文。ID、框架名和布局坐标共用同一份数据。

## 操作

| 操作 | 效果 |
| --- | --- |
| 单击树节点或画布组件 | 更新说明并沿直接父级高亮到根节点，保持当前相机与组件底色 |
| 单击画布空白或说明行右侧的「取消选中」 | 清除两侧的高亮，保持视角、缩放、平移和隐藏状态 |
| 点击眼睛 | 隐藏或显示整个子树，保留后代单独设置的隐藏状态 |
| 拖动 / 双击 | 旋转视图 / 正视并放大目标 |
| 双指平移 / 捏合 | 移动焦点 / 围绕手势位置缩放 |
| Shift 拖动或中键拖动 / Ctrl 滚轮 | 用鼠标平移 / 缩放 |
| 分层、正视或斜视、层间距 | 切换分层，切换视角或调整图层间距 |
| 重置 | 恢复载入时的缩放倍率并居中，保留角度、层间距、选中项和隐藏状态 |

## 在网页中复用

只需复制 [view-tree-3d.js](skills/view-tree-3d/assets/view-tree-3d.js) 并加载一次。每个实例使用独立的 Shadow DOM。重新赋值 `.data` 会载入一棵新树并重置相机。用 `.state` 读取当前状态，或监听 `view-tree-change` 事件获取 `event.detail`。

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

所有 frame 都以窗口左上角为原点，单位为 pt。完整的数据约定和可直接运行的 JSON 见 [SKILL.md](skills/view-tree-3d/SKILL.md)。已有 JSON 时，可用 Node.js 18+ 导出单个离线页面。

```sh
node skills/view-tree-3d/scripts/render.mjs tree.json view-tree.html --lang zh
```

`--lang zh` 和 `--lang en` 指定打开页面时的语言，省略时自动匹配。两种导出方式都保留切换按钮。传入 `--fragment` 可以生成内嵌片段。

## 给 Agent 使用

[skills/view-tree-3d](skills/view-tree-3d) 是自包含的 Skill。将这个目录装入支持 Agent Skills 的客户端即可。使用 Codex 时，可在仓库根目录运行以下命令建立软链接，仓库更新后无需复制组件。

```sh
skills_dir="${CODEX_HOME:-$HOME/.codex}/skills"
mkdir -p "$skills_dir"
ln -s "$PWD/skills/view-tree-3d" "$skills_dir/view-tree-3d"
```

在新会话中可直接请求「用 $view-tree-3d 把这段 Swift 代码绘制成分层视图树，默认选中图片视图，并标明估算的布局」。

## 测试

```sh
node --test test/model.test.cjs
```

交互回归测试使用 Playwright WebKit，可按需安装测试依赖。

```sh
npm install --no-save --no-package-lock playwright
npx playwright install webkit
node test/browser.cjs
```
