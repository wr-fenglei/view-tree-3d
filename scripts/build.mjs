import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { rollup } from 'rollup'

const source = fileURLToPath(new URL('../src/index.mjs', import.meta.url))
const assets = new URL('../skills/view-tree-3d/assets/', import.meta.url)
const entry = 'view-tree-3d.js'
const header = "// Generated from src/ by npm run build.\n'use strict';\n{"
const commonJS = "typeof module !== 'undefined' && typeof module.require === 'function'"

// Classic scripts work under file://. A block keeps the generated bindings local.
// Browser modules share only the table attached to their own script elements.
function prologue(chunk) {
  const lines = [header, 'const table = ' + commonJS + ' ? null : document.currentScript.viewTreeParts;']
  if (chunk.imports.length)
    lines.push('const require = table ? name => table[name] : module.require.bind(module);')
  if (chunk.exports.length)
    lines.push("const exports = table ? (table['./" + chunk.fileName + "'] = {}) : module.exports;")
  return lines.join('\n')
}

function loader(parts) {
  return `${header}
  const parts = [
${parts.map(name => "    '" + name + "',").join('\n')}
  ];
  if (${commonJS}) {
    module.exports = { ...module.require('./parts/index.js'), parts };
  } else if (!customElements.get('view-tree-3d')) {
    const base = document.currentScript.src;
    const table = Object.create(null);
    for (const path of parts) {
      const script = document.createElement('script');
      script.viewTreeParts = table;
      script.async = false;
      script.src = new URL(path, base).href;
      script.onload = () => script.remove();
      document.head.append(script);
    }
  }
}
`
}

// Download in parallel, execute dependencies before their consumers.
function distribution(chunks) {
  const lookup = new Map(chunks.map(chunk => [chunk.fileName, chunk]))
  const files = new Map()
  function visit(name) {
    const path = 'parts/' + name
    if (files.has(path)) return
    const chunk = lookup.get(name)
    if (!chunk || chunk.type !== 'chunk' || chunk.dynamicImports.length || name.includes('/'))
      throw Error('Expected a local static module: ' + name)
    chunk.imports.forEach(visit)
    files.set(path, chunk.code)
  }
  visit('index.js')
  if (files.size !== chunks.length) throw Error('Unreferenced build output')
  files.set(entry, loader([...files.keys()]))
  return files
}

async function build() {
  const bundle = await rollup({
    input: source,
    onwarn(warning) {
      throw new Error(warning.message)
    },
  })
  try {
    const { output } = await bundle.generate({
      format: 'cjs', preserveModules: true, generatedCode: 'es2015', esModule: false,
      strict: false, banner: prologue, footer: '}',
    })
    return distribution(output)
  } finally {
    await bundle.close()
  }
}

async function check(files) {
  const current = await readdir(assets, { recursive: true })
  const stale = current.filter(name => name.endsWith('.js') && !files.has(name))
  for (const [name, code] of files) {
    if (!current.includes(name) || (await readFile(new URL(name, assets), 'utf8')) !== code) stale.push(name)
  }
  if (stale.length) {
    console.error('Distribution differs from src/. Run npm run build and remove obsolete parts:', stale)
    process.exitCode = 1
  }
}

const files = await build()
if (process.argv.includes('--check')) await check(files)
else {
  await mkdir(new URL('parts/', assets), { recursive: true })
  for (const [name, code] of files) await writeFile(new URL(name, assets), code)
  console.log('Built ' + entry + ' and ' + (files.size - 1) + ' modules')
}
