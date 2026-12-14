const fs = require('node:fs')
const path = require('node:path')

const runName = /^(all|selection|visibility|camera|language|export)-\d{13}-[a-zA-Z0-9]{6}$/
const artifacts = new Set([
  'evidence.json', 'README.md', 'trace.zip', 'failure.png', 'rotation.json', '.DS_Store',
  'tree.json', 'viewer.html', 'viewer-zh.html', 'part.html', 'embedded.html',
])

function evidenceRoot(root) {
  let dir = root
  for (const name of ['test-results', 'verify-view-tree-3d']) {
    dir = path.join(dir, name)
    fs.mkdirSync(dir, { recursive: true })
    if (!fs.lstatSync(dir).isDirectory()) throw Error('Expected a real evidence directory: ' + dir)
  }
  return dir
}

function isArtifact(entry) {
  return entry.isFile() &&
    (artifacts.has(entry.name) || /^\d{2,}-[a-z0-9-]+\.(?:png|aria\.yml)$/.test(entry.name))
}

function completedRun(parent, entry) {
  const match = runName.exec(entry.name)
  if (!entry.isDirectory() || !match) return null
  const dir = path.join(parent, entry.name)
  const files = fs.readdirSync(dir, { withFileTypes: true })
  if (!files.every(isArtifact)) return null
  const file = path.join(dir, 'evidence.json')
  const report = JSON.parse(fs.readFileSync(file, 'utf8'))
  if (report?.mode !== match[1] || !Array.isArray(report.steps) || !Array.isArray(report.commands)) return null
  // Intermediate snapshots have passed=false but no failure recorded yet.
  if (!(report.passed === true && report.closed === true) && !report.failure) return null
  return { dir, files, finished: fs.statSync(file, { bigint: true }).mtimeNs }
}

function inspect(parent, entry) {
  try {
    return completedRun(parent, entry)
  } catch (err) {
    // A report may be mid-write or already removed by another verifier.
    if (err.code === 'ENOENT' || err instanceof SyntaxError) return null
    throw err
  }
}

function removeRun({ dir, files }) {
  // Never recurse into unexpected subdirectories or unlink files added after inspection.
  for (const file of files) fs.rmSync(path.join(dir, file.name), { force: true })
  try {
    fs.rmdirSync(dir)
  } catch (err) {
    if (!['ENOENT', 'ENOTEMPTY'].includes(err.code)) throw err
  }
}

function retainLatest(root) {
  const parent = evidenceRoot(root)
  const runs = fs.readdirSync(parent, { withFileTypes: true })
    .map(entry => inspect(parent, entry))
    .filter(Boolean)
  // Completion order matters when an earlier, slower run finishes last.
  runs.sort((a, b) => Number(b.finished - a.finished) || b.dir.localeCompare(a.dir))
  for (const older of runs.slice(1)) removeRun(older)
}

module.exports = { evidenceRoot, retainLatest }
