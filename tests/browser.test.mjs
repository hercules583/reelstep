import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { createInterface } from 'node:readline'
import { setTimeout as delay } from 'node:timers/promises'
import { pathToFileURL } from 'node:url'
import { readTour } from '../src/core.mjs'

// Use the Chrome and ChromeDriver pair on the Ubuntu runner. No npm dependencies.
const enabled = process.env.GITHUB_ACTIONS === 'true' || process.env.REELSTEP_BROWSER === '1'
async function startBrowser(t, downloads) {
  const driver = spawn('chromedriver', ['--port=0'], {stdio:['ignore','pipe','inherit']})
  t.after(() => driver.kill())
  const port = await new Promise((ok, fail) => {
    driver.once('error', fail)
    driver.once('exit', code => fail(Error('ChromeDriver exited with ' + code)))
    createInterface({input:driver.stdout}).on('line', line => {
      const match = line.match(/started successfully on port (\d+)/i)
      if (match) ok(match[1])
    })
  })
  async function request(path, body, method = body ? 'POST' : 'GET') {
    const response = await fetch('http://127.0.0.1:' + port + path, {
      method, headers:{'content-type':'application/json'}, body:JSON.stringify(body),
      signal:AbortSignal.timeout(20000)
    })
    const {value} = await response.json()
    if (!response.ok) throw Error(value.message)
    return value
  }
  const {sessionId} = await request('/session', {capabilities:{alwaysMatch:{
    browserName:'chrome', timeouts:{implicit:10000},
    'goog:chromeOptions':{args:['--headless','--window-size=1360,900'], prefs:{
      'download.default_directory':downloads, 'download.prompt_for_download':false
    }}
  }}})
  const call = (path,body,method) => request('/session/' + sessionId + path,body,method)
  const action = async (selector, suffix, body) => {
    const ref = await call('/element', {using:'css selector', value:selector})
    const id = ref['element-6066-11e4-a52e-4f735466cecf']
    return call('/element/' + id + suffix, body)
  }
  return {
    open: file => call('/url', {url:pathToFileURL(file).href}),
    click: selector => action(selector,'/click',{}),
    text: selector => action(selector,'/text'),
    importFile: async file => {
      await action('#newTour','/click',{})
      await action('#files','/value',{text:resolve(file)})
    },
    quit: () => call('',undefined,'DELETE')
  }
}

async function downloaded(dir, suffix) {
  for (let i=0; i<100; i++) {
    const name = (await readdir(dir)).find(file => file.endsWith(suffix))
    if (name) return join(dir,name)
    await delay(100)
  }
  throw Error('Missing download: ' + suffix)
}

test('Chrome imports three recordings and plays the exported guide offline', {
  skip: enabled ? false : 'Set REELSTEP_BROWSER=1 with ChromeDriver on PATH',
  timeout:90000
}, async t => {
  const dir = await mkdtemp(join(tmpdir(),'reelstep-'))
  t.after(() => rm(dir,{recursive:true,force:true}))
  const browser = await startBrowser(t,dir)
  const {open,click,text,importFile} = browser
  try {
    await open('index.html')
    for (const file of ['examples/projects.webm','examples/drift.webm','tests/fixtures/share.webm']) {
      await importFile(file)
      const review = await text('#review[open] #frames')
      const times = [...review.matchAll(/0:(\d+\.\d)/g)].map(m=>Number(m[1]))
      t.diagnostic(file + ' → ' + times.join(', ') + ' s')
      assert.equal(times.length,4)
      times.forEach((time,i)=>assert.ok(Math.abs(time-2*i)<.4))
      if (file.startsWith('examples/')) await click('#review .close')
    }
    await click('#apply')
    assert.equal(await text('body:not(.starting) #total'),'4')
    await click('#save')
    await downloaded(dir,'.json')
    await click('#export')
    await click('#html')
    const html = await downloaded(dir,'.html')
    const {scenes} = readTour(await readFile(html,'utf8'))
    assert.deepEqual(scenes.map(s=>s.pins.length),[1,1,1,0])
    await open(html)
    for (let step=1;step<=4;step++) {
      assert.equal(await text('#counter'),step+' / 4')
      if (step<4) await click('#frame .spot')
    }
    await click('#back')
    assert.equal(await text('#counter'),'3 / 4')
    await open('index.html')
    await importFile(html)
    assert.equal(await text('body:not(.starting) #total'),'4')
  } finally {
    await browser.quit()
  }
})
