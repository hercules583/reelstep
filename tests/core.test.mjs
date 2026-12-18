import test from 'node:test'
import assert from 'node:assert/strict'
import { compare, detect, suggest, fit, rect, moveScene, removeScene, nextIndex, parseProject, safeJSON, readTour, colors } from '../src/core.mjs'
import { makePlayer } from '../src/player.mjs'

const pixels = (count=0, light=255) => {
  const rgba = new Uint8Array(10*10*4)
  rgba.fill(light,0,count*4)
  return rgba
}
const samples = (...values) => values.map((n,i)=>({t:i/2,rgba:pixels(n)}))
const scene = id=>({id,image:'data:image/jpeg;base64,/9j/2Q==',title:id,note:'',pins:[],masks:[]})
const demo = ()=>({format:'reelstep/1',title:'Example',color:colors[0],scenes:['a','b','c'].map(scene)})
test('identical frames and compression noise do not add steps',()=>{
  assert.equal(compare(pixels(),pixels(100,8),10).ratio,0)
  assert.deepEqual(detect(samples(0,1,0,0,1),10),[0])
})
test('samples at rest and ignores a short-lived transition',()=>{
  assert.deepEqual(detect(samples(0,0,45,80,80,80,0,0),10),[0,1.5,3])
})
test('keeps a final change, prioritizes endpoints and enforces budget',()=>{
  assert.deepEqual(detect(samples(0,0,50,50,100),10,.03,2),[0,2])
  assert.deepEqual(detect(samples(0,0,50,50,100),10,.03,1),[0])
  assert.deepEqual(detect([],10),[])
})
test('sensitivity controls small changes',()=>{
  assert.deepEqual(detect(samples(0,0,2,2),10,.01),[0,1])
  assert.deepEqual(detect(samples(0,0,2,2),10,.1),[0])
})
test('small changes suggest a centroid, large changes fall back to center',()=>{
  assert.deepEqual(suggest(pixels(0),pixels(4),10),{x:.2,y:.05})
  assert.deepEqual(suggest(pixels(0),pixels(100),10),{x:.5,y:.5})
})
test('fit respects portrait images, no-upscale and fixed aspect ratio',()=>{
  assert.deepEqual(fit(900,1600,800,800),[450,800])
  assert.deepEqual(fit(320,200,1600,1600,false),[320,200])
  assert.deepEqual(fit(1600,900,800,600),[800,450])
})
test('redaction may be drawn in any direction',()=>{
  assert.deepEqual(rect({x:.75,y:.25},{x:.25,y:.5}),{x:.25,y:.25,w:.5,h:.25})
})
test('stable target IDs survive a move, removing a target restores next',()=>{
  const doc=demo(), s=doc.scenes
  s[0].pins.push({x:.5,y:.5,to:'c',label:'Next'})
  moveScene(s,2,1)
  assert.equal(nextIndex(s,0,'c'),1)
  assert.equal(s[1].id,'c')
  removeScene(doc,1)
  assert.equal(s[0].pins[0].to,'next')
  assert.equal(nextIndex(s,1),0)
  removeScene(doc,0);removeScene(doc,0)
  assert.equal(s.length,1)
})
test('validation strips unrecognized data and only accepts local raster images',()=>{
  const doc=demo()
  doc.debug='secret';doc.scenes[0].video='original'
  assert.deepEqual(parseProject(doc),demo())
  for (const src of ['https://example.com/image.jpg','data:image/svg+xml;base64,eA==','javascript:alert(1)']){
    doc.scenes[0].image=src
    assert.throws(()=>parseProject(doc))
  }
})
test('validation rejects out of range or dangling pointers and duplicate IDs',()=>{
  for(const pin of [{x:-1,y:0,to:'b'},{x:0,y:1.1,to:'next'},{x:0,y:0,to:'a'},{x:0,y:0,to:'absent'}]){
    const doc=demo()
    doc.scenes[0].pins=[{...pin,label:'Continue'}]
    assert.throws(()=>parseProject(doc))
  }
  const doc=demo()
  doc.scenes[1].id=doc.scenes[0].id
  assert.throws(()=>parseProject(doc))
})
test('captions cannot terminate the embedded JSON script',()=>{
  const doc=demo()
  doc.scenes[0].note='</script><b>你好 & "hi"</b>\u2028'
  const html=makePlayer(doc,true)
  assert.equal(html.match(/<\/script>/gi).length,2)
  assert.ok(!html.includes('<b>你好'))
  assert.deepEqual(JSON.parse(safeJSON(doc)),doc)
  assert.deepEqual(readTour(html),doc)
  assert.deepEqual(readTour(JSON.stringify(doc)),doc)
})
test('reimport ignores unrelated scripts and rejects unrelated pages',()=>{
  const doc=demo()
  const extra='<script>throw Error("should never run")</script>'
  assert.deepEqual(readTour(extra+makePlayer(doc,false)),doc)
  assert.throws(()=>readTour(extra))
})
