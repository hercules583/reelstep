// Build the portable editor with only Node. Sources use named, one-line imports.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
process.chdir(fileURLToPath(new URL('..', import.meta.url)))
const read = name => readFileSync('src/' + name, 'utf8').replaceAll('\r\n', '\n')
const modules = ['core', 'sample', 'projects', 'gif', 'player', 'media', 'editor']
const js = modules.map(name => {
  const source = read(name + '.mjs')
    .replace(/^import .+ from .+$/gm, '')
    .replace(/^export /gm, '')
  return '// ' + name + '.mjs\n' + source
}).join('\n')
const bundle = "'use strict';\n(() => {\n" + js + "\n})();"
new vm.Script(bundle)
if (/<\/script/i.test(bundle)) throw Error('Unescaped script terminator')
const html = read('studio.html').replace('/* STYLE */', () => read('studio.css'))
  .replace('/* APP */', () => bundle)
mkdirSync('dist', {recursive: true})
for (const path of ['index.html', 'dist/index.html']) writeFileSync(path, html)
console.log('Built portable index.html (' + Buffer.byteLength(html) + ' bytes)')
