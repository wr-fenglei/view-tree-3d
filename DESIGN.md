# 三段留白 · Framework groups

[中文](#中文) · [English](#english)

## 中文

渲染和导出共用 [`design`](src/design.mjs) 和 [`layerFor`](src/model.mjs)。[设计检查](scripts/lint-design.cjs) 直接读取源码中的设计值。应用运行时仍只需一个 JS 文件。

### 如何读这张图

从根节点沿父子关系向下走。父子框架相同的容器彼此靠近，切换框架时拉开距离。Reader 示例形成 **AppKit → SwiftUI → AppKit** 三段。别的树可以只包含一段，也可以反复跨越框架。

- `faces` 按 `kind` 给出底色角色、组内步长和默认圆角。`bridges` 描述包含跨框架直接子视图的 `paper` 或 `panel`。是否存在桥接只取决于实际创建的节点。
- `frameworks` 将同一角色映射到各自的浅色和深色。外层用 `shell`，普通布局用 `layout`，裁剪或滚动容器用 `inset`，桥接内容或文档视口用 `content`。SwiftUI 的裁剪层保持暖色。原图和文字保留自身内容。
- `layerFor` 沿树累加相对步长。进入 SwiftUI 用 2.25，回到 AppKit 用 2.34。全树统一缩放到原有最大层级深度，再乘工具条的 `gap`。滑块表示基准间距。节点 `d`、窗口坐标和尺寸保持原样。选中、隐藏和切换语言都不重新分配深度。
- `shadow` 为实体容器提供柔和投影，每段开头额外叠加同色系柔影。短边不足 32 pt 的小组件免投影。`stroke` 只控制边缘，选中路径统一使用 `ui.trail` 的紫色，按真实遮挡顺序绘制。

### 维护规则

| 检查 | 约束 |
| --- | --- |
| `tokens/*`、`theme/pair` | 颜色集中在 `design`，每个颜色提供浅色和深色两个六位十六进制值。组件其余位置会扫描十六进制及常用 CSS 颜色函数。 |
| `framework/tint`、`surface/*` | AppKit 偏冷，允许中性的外壳。SwiftUI 偏暖。每个角色都要在两框架中存在。浅色相对亮度至少 0.82，深色至多 0.075。布局与内嵌层保留亮度差。 |
| `text/contrast` | 主文字与面板、窗口标题栏及按钮底色的对比度至少为 4.5 倍。 |
| `depth/*` | 组内步长为 0.35–1。跨框架步长至少为最大组内步长的两倍，至多为 3。 |
| `shadow/*`、`trail/*` | 投影保持柔和，组首投影更明显。选中路径从祖先到当前节点逐级加强，禁止填色。 |

### 扩展一个组件

1. 先复用现有角色。例如在 `design.faces` 增加 `sheet: { surface: 'inset', step: 0.52, radius: 8 }`，输入树即可使用 `kind: 'sheet'`。需要新色阶时，在两个 `frameworks.*.surfaces` 下增加同名的双色值。
2. 特殊内容在 [`paintFace`](src/faces.mjs) 中绘制，保留统一的底色、投影和选中轮廓。避免依赖示例的名称、ID 或层数。
3. 首次开发先运行 `npm ci`。修改源码后运行 `npm run build`，再用 `npm run lint` 检查代码、设计和生成文件。例如把 SwiftUI 的 `inset` 换成纯白会报告 `[framework/tint] frameworks.SwiftUI.surfaces.inset.light` 并返回非零退出码。增加新的设计字段时，同步给它写规则和[违规用例](test/design.test.cjs)。
4. 运行 `npm run check`，再按 [使用指南](docs/guide.md#测试) 运行 WebKit 测试。前者检查数值、参考树深度和导出，后者核对实际颜色、遮挡顺序及交互。提交和拉取请求也会执行这些检查。

## English

Rendering and offline export share the [`design` tokens](src/design.mjs) and [`layerFor` resolver](src/model.mjs). [Design lint](scripts/lint-design.cjs) reads the tokens directly from source. Embedding still takes one JS file.

### Reading the scene

A new group starts at the root and whenever a child switches frameworks. The Reader example has three groups, **AppKit → SwiftUI → AppKit**. Other trees can have any number of groups.

- `faces` maps each kind to a surface, an internal step and a default radius. `bridges` covers panels and papers with instantiated children in the other framework.
- `frameworks` supplies light and dark pairs for outer shells, layouts, insets and content. SwiftUI clipping surfaces keep their warm tint. Text and images retain their own pixels.
- Steps accumulate along each branch. The weights for entering SwiftUI and AppKit are 2.25 and 2.34. The entire tree is normalized once to the original maximum level and scaled by the spacing control. Selection, hiding and language changes preserve depth, tree indentation and window coordinates.
- Group heads get an extra soft tinted shadow. The default minimum short side for shadows is 32 pt. The selected path shares a violet outline, painted in normal occlusion order.

### Extending the system

1. Reuse an existing role, for example `sheet: { surface: 'inset', step: 0.52, radius: 8 }` in `design.faces`. This registers `kind: 'sheet'`. A new role needs a light and dark hex pair under each framework's `surfaces`. Draw special content in [`paintFace`](src/faces.mjs) independently of sample IDs and selection.
2. Run `npm ci` once. After source edits run `npm run build` and then `npm run lint` to check code, design and the generated script. The design checks cover paired colors, cool AppKit and warm SwiftUI tints, relative luminance (light ≥ 0.82, dark ≤ 0.075), distinct inset levels, primary text contrast (≥ 4.5×), spacing, shadows and outline emphasis. Internal steps range from 0.35 to 1. Boundary steps are at least twice the largest internal step and at most 3. A source scan flags raw hex and functional CSS colors outside the tokens.
3. A violation exits nonzero with a rule and a token path. A white SwiftUI inset triggers `[framework/tint] frameworks.SwiftUI.surfaces.inset.light`. Add a failing [fixture](test/design.test.cjs) for each new rule.
4. Run `npm run check` and the [WebKit suite](docs/guide.en.md#tests) to check the model, exports, rendered colors and interaction. CI runs both on pushes and pull requests.
