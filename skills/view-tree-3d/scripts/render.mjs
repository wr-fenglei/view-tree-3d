#!/usr/bin/env node
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { randomUUID } from 'node:crypto'
import component from '../assets/view-tree-3d.js'

const args = process.argv.slice(2)
const options = args.filter((s) => s.startsWith('--'))
const paths = args.filter((s) => !s.startsWith('--'))
const usage = 'node render.mjs tree.json output.html [--fragment] [--force]'
async function run() {
  if (args.includes('--help')) {
    console.log(usage)
    return
  }
  if (paths.length !== 2 || options.some((arg) => !['--force', '--fragment'].includes(arg)))
    throw Error(usage)
  const [input, output] = paths.map((s) => resolve(s))
  if (!/\.html$/i.test(output) || input === output) throw Error('Choose a separate .html output file.')
  const data = JSON.parse(await readFile(input, 'utf8'))
  component.normalize(data)
  const source = await readFile(new URL('../assets/view-tree-3d.js', import.meta.url), 'utf8')
  // Keep user-supplied text out of the HTML parser and the JavaScript source.
  const safe = JSON.stringify(data).replaceAll('<', '\\u003c')
  const id = 'vt-' + randomUUID()
  const tree = `<view-tree-3d id="${id}" lang="zh-CN"></view-tree-3d>
<script type="application/json" id="${id}-data">${safe}</script>
<script>
${source}
document.getElementById("${id}").data=JSON.parse(document.getElementById("${id}-data").textContent)
</script>`
  const html = options.includes('--fragment')
    ? tree
    : `<!doctype html>
<html lang="zh-CN">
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
  await writeFile(output, html + '\n', { flag: options.includes('--force') ? 'w' : 'wx' })
  console.log(output)
}
run().catch((e) => {
  console.error(e.message)
  process.exitCode = 1
})
