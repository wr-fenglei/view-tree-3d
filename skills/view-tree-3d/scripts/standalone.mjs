// Concatenate only for single-file delivery. No bundler or npm install required.
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import component from '../assets/view-tree-3d.js'

export async function standalone() {
  const sources = await Promise.all(component.parts.map(name =>
    readFile(new URL('../assets/' + name, import.meta.url), 'utf8')))
  return [
    "'use strict';",
    'document.currentScript.viewTreeParts = Object.create(null);',
    ...sources,
    'delete document.currentScript.viewTreeParts;',
  ].join('\n')
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
  process.stdout.write(await standalone())
