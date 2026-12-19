import { build } from 'esbuild'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const single = fs.existsSync('game.js')
export const pages = single ? ['index'] : ['puzzle', 'arcade', 'runner', 'index']
const read = (file) => fs.readFileSync(file, 'utf8')

export async function buildPage(name) {
  if (!pages.includes(name)) throw Error('Unknown page')
  if (!single && name === 'index') {
    return read('gallery.html').replace(
      /PREVIEW_(puzzle|arcade|runner)/g,
      (_, id) =>
        'data:image/webp;base64,' + fs.readFileSync('docs/' + id + '.webp').toString('base64'),
    )
  }
  const html = read('shell.html')
  if (!html.includes('/*ASTRA*/')) throw Error('Restore /*ASTRA*/ inside the shell script')
  const result = await build({
    entryPoints: [single ? 'game.js' : 'examples/' + name + '.js'],
    bundle: true,
    minify: true,
    legalComments: 'inline',
    metafile: true,
    loader: {
      '.glb': 'binary',
      '.ogg': 'dataurl',
      '.mp3': 'dataurl',
      '.png': 'dataurl',
      '.webp': 'dataurl',
      '.jpg': 'dataurl',
      '.svg': 'dataurl',
      '.glsl': 'text',
    },
    target: 'es2020',
    write: false,
  })
  if (result.outputFiles.length !== 1)
    throw Error('Use inline CSS in shell.html for one-file exports')
  const code = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
  const three = Object.keys(result.metafile.inputs).some((id) => id.includes('node_modules/three/'))
  const notices = fs.existsSync('LICENSE') ? [read('LICENSE')] : []
  if (three) notices.push(read('node_modules/three/LICENSE'))
  const footer = notices.map((text) => '\n<!--\n' + text.replaceAll('--', '- -') + '\n-->').join('')
  return html.replace('/*ASTRA*/', () => code) + footer
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  fs.mkdirSync('dist', { recursive: true })
  for (const name of pages) {
    const file = 'dist/' + name + '.html'
    fs.writeFileSync(file, await buildPage(name))
    console.log(file, fs.statSync(file).size, 'bytes')
  }
}
