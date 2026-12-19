import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const [template, dir] = process.argv.slice(2)
const templates = ['puzzle', 'arcade', 'runner']
const usage = 'Usage: node new.js puzzle|arcade|runner <new-folder>'
if (template === '--help') {
  console.log(usage)
  process.exit(0)
}
if (!templates.includes(template) || !dir?.trim()) {
  console.error(usage)
  process.exit(1)
}

const root = fileURLToPath(new URL('.', import.meta.url))
const target = path.resolve(dir)
if (fs.existsSync(target)) {
  console.error('Choose a new folder. Nothing was changed:', target)
  process.exit(1)
}
const read = (name) => fs.readFileSync(path.join(root, name), 'utf8')
const write = (name, data) => fs.writeFileSync(path.join(target, name), data, { flag: 'wx' })
const { devDependencies: deps, engines } = JSON.parse(read('package.json'))
fs.mkdirSync(path.dirname(target), { recursive: true })
fs.mkdirSync(target)
fs.mkdirSync(path.join(target, 'src'))
for (const file of [
  'build.js',
  'dev.js',
  'shell.html',
  'src/index.js',
  'src/browser.js',
  'src/tools.js',
])
  write(file, read(file))
if (fs.existsSync(path.join(root, 'LICENSE'))) write('LICENSE', read('LICENSE'))
write('shared.js', read('examples/shared.js').replaceAll('../src/', './src/'))
const id = JSON.stringify(path.basename(target))
write(
  'game.js',
  read('examples/' + template + '.js')
    .replaceAll('../src/', './src/')
    .replace(/id:\s*'[^']+'/, () => 'id: ' + id),
)
write(
  'package.json',
  JSON.stringify(
    {
      private: true,
      type: 'module',
      engines,
      scripts: { build: 'node build.js', dev: 'node dev.js' },
      devDependencies: {
        esbuild: deps.esbuild,
        ...(template === 'runner' ? { three: deps.three } : {}),
      },
    },
    null,
    2,
  ) + '\n',
)
write(
  'README.md',
  [
    '# Your ASTRA game',
    '',
    'Use Node.js 22+. Run npm install, then npm run dev. Refresh after editing.',
    'Change the title, save ID and gameplay in game.js. Controls live in shared.js. Styles live in shell.html.',
    'Run npm run build. Share dist/index.html or publish only dist/ to a static host.',
    'Keep the ASTRA attribution in your export. See https://github.com/satyaxbt/astra-engine for the API.',
  ].join('\n'),
)
write('.gitignore', 'node_modules/\ndist/\n.env*\n')
console.log('Created', target, '\nNext: open that folder and run npm install, then npm run dev.')
