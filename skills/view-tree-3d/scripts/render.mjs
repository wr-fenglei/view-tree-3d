#!/usr/bin/env node
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { randomUUID } from 'node:crypto'
import { parseArgs } from 'node:util'
import component from '../assets/view-tree-3d.js'

const usage = `node render.mjs tree.json output.html [--lang zh|en] [--fragment] [--force]
  --lang      初始语言，默认跟随浏览器 / Initial language (browser default)
  --fragment  生成嵌入片段 / Write an embeddable fragment
  --force     覆盖已有文件 / Overwrite the output file`
async function run() {
  const { values, positionals: paths } = parseArgs({
    allowPositionals: true,
    options: {
      help: { type: 'boolean' },
      fragment: { type: 'boolean' },
      force: { type: 'boolean' },
      lang: { type: 'string' },
    },
  })
  if (values.help) {
    console.log(usage)
    return
  }
  if (paths.length !== 2 || (values.lang !== undefined && !['zh', 'en'].includes(values.lang)))
    throw Error(usage)
  const [input, output] = paths.map((s) => resolve(s))
  if (!/\.html$/i.test(output) || input === output) throw Error('Choose a separate .html output file.')
  const data = JSON.parse(await readFile(input, 'utf8'))
  component.normalize(data)
  const source = await readFile(new URL('../assets/view-tree-3d.js', import.meta.url), 'utf8')
  // Keep user-supplied text out of the HTML parser and the JavaScript source.
  const safe = JSON.stringify(data).replaceAll('<', '\\u003c')
  const id = 'vt-' + randomUUID()
  const language = values.lang ? ` lang="${values.lang}"` : ''
  const tree = `<view-tree-3d id="${id}"${language}></view-tree-3d>
<script type="application/json" id="${id}-data">${safe}</script>
<script>
${source}
document.getElementById("${id}").data=JSON.parse(document.getElementById("${id}-data").textContent)
</script>`
  const html = values.fragment
    ? tree
    : `<!doctype html>
<html${language}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>View Tree 3D</title>
<style>
:root{color-scheme:light dark}
body{margin:0 auto;max-width:1024px;padding:clamp(12px,2.5vw,28px);background:light-dark(#fff,#191919)}
</style>
</head>
<body>
${tree}
</body>
</html>`
  await writeFile(output, html + '\n', { flag: values.force ? 'w' : 'wx' })
  console.log(output)
}
run().catch((e) => {
  console.error(e.message)
  process.exitCode = 1
})
