// Writes the open-source notices shown in Settings: name, version, licence and the
// full licence text (MIT, Apache and OFL all ask for it to ship with the app).
// Run after changing dependencies: node tools/licenses.mjs
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const pkg = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'))

const MIT = `Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`

function licenseText(dir, meta) {
  const file = readdirSync(dir).find((name) => /^(licen[cs]e|copying)(\.|$)/i.test(name))
  if (file) return readFileSync(path.join(dir, file), 'utf8').trim()
  // Some packages publish without the file; MIT only needs the notice and the text
  if (meta.license === 'MIT') {
    const author =
      typeof meta.author === 'string' ? meta.author : (meta.author?.name ?? 'the authors')
    return `MIT License\n\nCopyright (c) ${author.replace(/\s*[<(].*$/, '')}\n\n${MIT}`
  }
  return ''
}

const rows = Object.keys(pkg.dependencies)
  .sort()
  .map((name) => {
    const dir = path.join(root, 'node_modules', name)
    const meta = JSON.parse(readFileSync(path.join(dir, 'package.json'), 'utf8'))
    const license =
      typeof meta.license === 'string' ? meta.license : (meta.license?.type ?? 'See package')
    return { name, version: meta.version, license, text: licenseText(dir, meta) }
  })

const assets = [
  {
    name: 'Be Vietnam Pro font',
    version: '',
    license: 'OFL-1.1',
    text: readFileSync(path.join(root, 'tools/licenses/BeVietnamPro-OFL.txt'), 'utf8').trim(),
  },
]

const missing = rows.filter((row) => !row.text).map((row) => row.name)
writeFileSync(
  path.join(root, 'src/features/settings/licenses.json'),
  `${JSON.stringify([...assets, ...rows])}\n`,
)
console.info(
  `Wrote ${rows.length + assets.length} notices; without a licence file: ${missing.join(', ') || 'none'}`,
)
if (!existsSync(path.join(root, 'tools/licenses/BeVietnamPro-OFL.txt'))) process.exitCode = 1
