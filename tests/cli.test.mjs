import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,writeFile,mkdir,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {compile} from '../scripts/tour.mjs'
import {readTour} from '../src/core.mjs'

async function fixture(t){
  const root=await mkdtemp(join(tmpdir(),'reelstep-'))
  t.after(()=>rm(root,{recursive:true,force:true}))
  const work=join(root,'project')
  await mkdir(work)
  const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64')
  await writeFile(join(work,'one.png'),png)
  await writeFile(join(root,'other.png'),png)
  const path=join(work,'tour.json')
  return async scenes=>{
    await writeFile(path,JSON.stringify({title:'A tour',scenes}))
    return compile(path)
  }
}
test('CLI produces an editable HTML tour from a screenshot manifest',async t=>{
  const run=await fixture(t)
  const html=await run([{file:'one.png',pins:[{x:.4,y:.1,to:'end'}]},{id:'end',file:'one.png'}])
  const tour=readTour(html)
  assert.equal(tour.scenes[0].pins[0].to,'end')
  assert.ok(tour.scenes[0].image.startsWith('data:image/png;base64,'))
  assert.ok(!html.includes('one.png'))
})
test('CLI rejects files outside project, wrong signatures and unapplied masks',async t=>{
  const run=await fixture(t)
  await assert.rejects(run([{file:'../other.png'}]),/outside/)
  await assert.rejects(run([{file:'tour.json'}]),/PNG/)
  await assert.rejects(run([{file:'one.png',masks:[]}]),/Redact/)
})
