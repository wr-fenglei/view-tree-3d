// Frames use window coordinates in points. This is an illustrative source hierarchy.
document.querySelector('view-tree-3d').data = {
  selected: 'img',
  gap: 93,
  zoom: 73,
  yaw: 33,
  pitch: -7,
  root: {
    id: 'win',
    name: 'NSWindow',
    framework: 'AppKit',
    kind: 'window',
    frame: [0, 0, 672, 464],
    role: { zh: '本轮画面', en: 'Preview' },
    source: 'L30–37',
    detail: {
      zh: 'ReaderImagePreviewController.show() 创建或复用窗口，每次都安装新宿主，再置为键盘输入窗口。',
      en: 'show() creates or reuses the window, installs a fresh host, then makes the window key.',
    },
    text: { zh: '本轮画面', en: 'Preview' },
    children: [
      {
        id: 'host',
        name: 'NSHostingView',
        framework: 'AppKit',
        kind: 'paper',
        frame: [0, 32, 672, 432],
        role: { zh: '窗口的 contentView', en: 'Window contentView' },
        source: 'L34',
        detail: {
          zh: '它是 NSView，承载 SwiftUI 根视图，协调尺寸协商和事件投递。',
          en: 'This NSView hosts the SwiftUI root and coordinates sizing and event delivery.',
        },
        badge: { zh: 'SwiftUI 宿主', en: 'SwiftUI host' },
        radius: 8,
        children: [
          {
            id: 'root',
            name: 'ReaderImagePreview',
            framework: 'SwiftUI',
            kind: 'panel',
            frame: [0, 32, 672, 432],
            role: 'rootView',
            source: 'L41–65',
            detail: {
              zh: '持有快照、关闭闭包与 @State fitRevision。body 由 VStack、背景和样式组成。',
              en: 'Holds the snapshot, close action and fitRevision. Its body styles a VStack and its background.',
            },
            radius: 8,
            children: [
              {
                id: 'v',
                name: 'VStack',
                framework: 'SwiftUI',
                kind: 'panel',
                frame: [16, 48, 640, 400],
                role: { zh: '纵向布局', en: 'Vertical stack' },
                source: 'L46–64',
                detail: {
                  zh: '四周留 16 pt，子项间隔 12 pt。父级提议尺寸，子级回报所需尺寸，父级摆放。',
                  en: 'The stack proposes sizes and places its children with 16 pt of padding and 12 pt of spacing.',
                },
                children: [
                  {
                    id: 'h',
                    name: 'HStack',
                    framework: 'SwiftUI',
                    kind: 'panel',
                    frame: [16, 48, 640, 28],
                    role: { zh: '工具栏', en: 'Toolbar' },
                    source: 'L47–55',
                    detail: {
                      zh: '依次排入名称、弹性空白、手势提示和两个按钮，间隔 12 pt。',
                      en: 'The name, spacer, gesture hint and two buttons are spaced 12 pt apart.',
                    },
                    focus: [474, 48, 182, 28],
                    children: [
                      {
                        id: 'name',
                        name: { zh: 'Text · 名称', en: 'Text · Name' },
                        framework: 'SwiftUI',
                        kind: 'label',
                        frame: [16, 54.5, 48, 15],
                        role: 'snapshot.name',
                        source: 'L48–49',
                        detail: {
                          zh: '名称限一行，空间不足时从中间截断。',
                          en: 'The name fits on a single line and truncates in the middle when space runs out.',
                        },
                        text: { zh: '示例图片', en: 'Sample' },
                      },
                      {
                        id: 'spacer',
                        name: 'Spacer',
                        framework: 'SwiftUI',
                        kind: 'spacer',
                        frame: [76, 48, 386, 28],
                        role: 'minLength 8',
                        source: 'L50',
                        detail: {
                          zh: '吸收水平方向的剩余空间，把后面的提示和按钮推向右侧。',
                          en: 'Fills the available width and pushes the hint and buttons to the right.',
                        },
                      },
                      {
                        id: 'tip',
                        name: { zh: 'Text · 操作提示', en: 'Text · Gesture hint' },
                        framework: 'SwiftUI',
                        kind: 'label',
                        frame: [474, 54.5, 48, 15],
                        role: 'fitMode',
                        source: 'L51–52',
                        detail: {
                          zh: '这段手势提示文字本身没有注册手势。',
                          en: 'The hint describes the gesture. The text itself has no gesture handler.',
                        },
                        text: { zh: '双指缩放', en: 'Pinch' },
                      },
                      {
                        id: 'fit',
                        name: { zh: 'Button · 适配', en: 'Button · Fit' },
                        framework: 'SwiftUI',
                        kind: 'button',
                        frame: [534, 48, 68, 28],
                        role: 'fitRevision += 1',
                        source: 'L53',
                        detail: {
                          zh: '点击后重新应用当前图片的适配模式。',
                          en: 'Reapplies the current fit mode to the image.',
                        },
                        text: { zh: '适配窗口', en: 'Fit window' },
                      },
                      {
                        id: 'close',
                        name: { zh: 'Button · 关闭', en: 'Button · Close' },
                        framework: 'SwiftUI',
                        kind: 'button',
                        frame: [614, 48, 42, 28],
                        role: 'Esc',
                        source: 'L54, 34',
                        detail: {
                          zh: '按钮和取消快捷键共用 close 闭包，经弱引用调用 panel?.close()。',
                          en: 'The button and Escape key share a close action that calls panel?.close() via a weak reference.',
                        },
                        text: { zh: '关闭', en: 'Close' },
                      },
                    ],
                  },
                  {
                    id: 'notice',
                    name: 'Text · notice',
                    framework: 'SwiftUI',
                    kind: 'label',
                    frame: null,
                    role: { zh: '条件分支', en: 'Conditional view' },
                    source: 'L56–59',
                    detail: {
                      zh: '示例没有通知内容，因此这行文字未创建。',
                      en: 'The sample has no notice, so this text view is absent.',
                    },
                  },
                  {
                    id: 'trim',
                    name: { zh: '圆角裁剪与描边', en: 'Rounded clip and border' },
                    framework: 'SwiftUI',
                    kind: 'paper',
                    frame: [16, 88, 640, 360],
                    role: 'clipShape + overlay',
                    source: 'L61–62',
                    detail: {
                      zh: 'SwiftUI 处理 8 pt 圆角和边框。AppKit 的 NSClipView 另行控制文档的可见范围。',
                      en: 'SwiftUI draws the 8 pt corners and border. NSClipView controls the visible document area.',
                    },
                    radius: 8,
                    children: [
                      {
                        id: 'bridge',
                        name: 'ReaderMagnifyingImage',
                        framework: 'SwiftUI',
                        kind: 'panel',
                        frame: [16, 88, 640, 360],
                        role: 'NSViewRepresentable',
                        source: 'L60–75',
                        detail: {
                          zh: 'makeNSView 创建滚动视图，updateNSView 在版本变化时让同一实例重新适配。',
                          en: 'makeNSView creates the scroll view. When the revision changes, updateNSView refits it.',
                        },
                        badge: { zh: '桥接', en: 'Bridge' },
                        radius: 8,
                        children: [
                          {
                            id: 'scroll',
                            name: 'ReaderImageScrollView',
                            framework: 'AppKit',
                            kind: 'scroll',
                            frame: [16, 88, 640, 360],
                            role: 'NSScrollView',
                            source: 'L78–120',
                            detail: {
                              zh: 'SwiftUI 决定外框。内部先走 super.layout()，再按 followsFit 和视口变化决定是否适配。',
                              en: 'SwiftUI sets the frame. After super.layout(), followsFit and viewport changes determine refitting.',
                            },
                            children: [
                              {
                                id: 'clip',
                                name: 'ReaderCenteredClipView',
                                framework: 'AppKit',
                                kind: 'clip',
                                frame: [16, 88, 640, 360],
                                role: { zh: '滚动区的 contentView', en: 'Scroll view contentView' },
                                source: 'L88, 122–129',
                                detail: {
                                  zh: '可见区域由 bounds 决定，文档小于视口时图片居中。',
                                  en: 'The bounds define the visible area. Smaller images are centered in the viewport.',
                                },
                                children: [
                                  {
                                    id: 'img',
                                    name: 'NSImageView',
                                    framework: 'AppKit',
                                    kind: 'image',
                                    frame: [216, 88, 240, 360],
                                    role: 'documentView',
                                    source: 'L92–95',
                                    detail: {
                                      zh: '图片按 image.size 建立，宽高至少 1 pt。滚动视图改变倍率，文档 frame 保持原尺寸。',
                                      en: 'Uses image.size (at least 1 pt per side). Zoom preserves the document frame.',
                                    },
                                    src: landscape(),
                                  },
                                ],
                              },
                              {
                                id: 'sx',
                                name: { zh: 'NSScroller · 横向', en: 'NSScroller · Horizontal' },
                                framework: 'AppKit',
                                kind: 'spacer',
                                frame: [16, 431, 640, 17],
                                role: { zh: '水平滚动条', en: 'Horizontal scroller' },
                                source: 'L90, 114',
                                detail: {
                                  zh: '沿滚动区底边排列，图片没有超出可视宽度时自动隐藏。',
                                  en: 'Runs along the bottom edge and hides when the image fits the visible width.',
                                },
                              },
                              {
                                id: 'sy',
                                name: { zh: 'NSScroller · 纵向', en: 'NSScroller · Vertical' },
                                framework: 'AppKit',
                                kind: 'spacer',
                                frame: [639, 88, 17, 360],
                                role: { zh: '垂直滚动条', en: 'Vertical scroller' },
                                source: 'L90, 114',
                                detail: {
                                  zh: '沿滚动区右边排列，图片没有超出可视高度时自动隐藏。',
                                  en: 'Runs along the right edge and hides when the image fits the visible height.',
                                },
                              },
                            ],
                          },
                        ],
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
}

// Original vector illustration for this example. No external assets are needed.
function landscape() {
  const bg = '#ffffff',
    kit = '#2865d6',
    ink = '#1b1d21'
  function mix(color, weight, base = bg) {
    const channel = (c, i) => parseInt(c.slice(i, i + 2), 16)
    return (
      '#' +
      [1, 3, 5]
        .map((i) =>
          Math.round((channel(color, i) * weight + channel(base, i) * (100 - weight)) / 100)
            .toString(16)
            .padStart(2, '0'),
        )
        .join('')
    )
  }
  const p = []
  const rect = (p, x, y, w, h, c) =>
    p.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`)
  const circ = (p, x, y, r, c) => p.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`)
  const path = (p, d, c) => p.push(`<path d="${d}" fill="${c}"/>`)
  const line = (p, x, y, x2, y2, c, w) =>
    p.push(`<path d="M${x} ${y} L${x2} ${y2}" stroke="${c}" stroke-width="${w}"/>`)

  rect(p, 0, 0, 800, 1200, mix(kit, 22))
  circ(p, 574, 196, 83, mix(bg, 95))
  path(p, 'M0 270 L95 240 160 251 331 189 444 275 509 249 684 314 800 241 V620 H0 Z', mix(kit, 32))
  path(
    p,
    'M0 422 L86 353 166 388 285 252 333 269 386 228 448 307 535 389 616 325 725 267 800 318 V700H0Z',
    mix(kit, 53),
  )
  path(
    p,
    'M165 389 L285 252 333 269 386 228 448 307 417 291 381 273 370 312 337 290 309 309 286 278 240 346 233 329 Z',
    mix(bg, 90),
  )
  path(
    p,
    'M0 351 L107 445 199 485 289 510 363 493 398 534 511 475 605 452 727 397 800 420 V780H0Z',
    mix(ink, 26, mix(kit, 66)),
  )
  path(p, 'M0 492 Q185 530 299 648 T800 460 V782H0Z', mix(ink, 47, mix(kit, 75)))
  rect(p, 0, 678, 800, 522, mix(kit, 35))
  path(p, 'M0 678 H800 V790 L663 737 497 749 550 716 258 725Z', mix(kit, 50))
  path(p, 'M0 784 Q200 728 391 807 C520 858 530 948 800 886 V1200H0Z', mix(kit, 45))
  for (let i = 0; i < 28; i++) {
    const y = 719 + ((i * 57) % 390),
      x = 28 + ((i * 171) % 607)
    line(p, x, y, x + 24 + ((i * 37) % 106), y, mix(bg, 58, mix(kit, 38)), 3 + (i % 4))
  }
  path(p, 'M0 565Q140 669 310 692L0 739Z M800 520 Q655 652 537 674 L800 689Z', mix(ink, 68, mix(kit, 70)))
  path(p, 'M800 887 Q685 902 560 990 T0 1091 V1200H800Z', mix(ink, 51, mix(kit, 65)))
  for (let i = 0; i < 32; i++) {
    const x = 25 + ((i * 71) % 745),
      y = 1130 - x * 0.18 + Math.sin(i * 23) * 36,
      h = 27 + ((i * 37) % 137)
    path(
      p,
      'M' + x + ' ' + (y - h) + 'l' + -0.2 * h + ' ' + h + 'h' + 0.4 * h + 'Z',
      mix(ink, 66, mix(kit, 55)),
    )
  }
  path(p, 'M0 965 Q194 1116 399 1108 T800 1012 V1200H0Z', mix(ink, 78, mix(kit, 70)))
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1200">' + p.join('') + '</svg>'
  return 'data:image/svg+xml;base64,' + btoa(svg)
}
