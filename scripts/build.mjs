import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { rollup } from 'rollup'

const source = fileURLToPath(new URL('../src/index.mjs', import.meta.url))
const target = new URL('../skills/view-tree-3d/assets/view-tree-3d.js', import.meta.url)

async function bundleComponent() {
  const bundle = await rollup({
    input: source,
    onwarn(warning) {
      // In particular, never emit a distribution with unresolved runtime imports.
      throw new Error(warning.message)
    },
  })
  try {
    const { output } = await bundle.generate({
      format: 'iife',
      indent: '  ',
      banner: '// Generated from src/index.mjs by npm run build. Edit src/ and rebuild.\n;',
    })
    if (output.length !== 1 || output[0].type !== 'chunk') throw Error('Expected a single offline script')
    return output[0].code
  } finally {
    await bundle.close()
  }
}

const code = await bundleComponent()
if (process.argv.includes('--check')) {
  const current = await readFile(target, 'utf8').catch((error) => {
    if (error.code !== 'ENOENT') throw error
    return null
  })
  if (current !== code) {
    console.error('view-tree-3d.js 与 src/ 不一致。Run npm run build and commit the generated file.')
    process.exitCode = 1
  }
} else {
  await writeFile(target, code)
  console.log('Built ' + fileURLToPath(target))
}
