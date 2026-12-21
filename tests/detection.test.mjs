import test from 'node:test'
import assert from 'node:assert/strict'
import { detect } from '../src/core.mjs'

// Work at the same thumbnail size and sample interval as a short recording.
const width=128, height=72
function screen(...boxes) {
  const rgba=new Uint8ClampedArray(width*height*4)
  for(const [x,y,w,h,level=220] of boxes){
    for(let row=y;row<y+h;row++){
      const start=4*(row*width+x)
      rgba.fill(level,start,start+w*4)
    }
  }
  return rgba
}
const blank=screen()
const menu=screen([99,25,16,10])
const copied=screen([53,59,21,5])
const hold=frame=>Array(7).fill(frame)
const clip=(...frames)=>frames.map((rgba,i)=>({t:i/3.5,rgba}))
const sharing=clip(...hold(blank),...hold(menu),...hold(copied),...hold(blank))

test('balanced keeps a small menu, confirmation and return to the initial screen',()=>{
  assert.deepEqual(detect(sharing,width),[0,2,4,6])
  assert.deepEqual(detect(sharing,width,.006),[0,2,4,6])
  assert.deepEqual(detect(sharing,width,.08),[0])
  assert.deepEqual(detect(sharing,width,.026,2),[0,6])
})

test('a stable detail can reach the image edge and tolerate small codec differences',()=>{
  const frames=[220,226,218].map(level=>screen([0,65,10,7,level]))
  assert.deepEqual(detect(clip(...hold(blank),...frames),width),[0,2])
})

test('balanced ignores short flashes, moving patches and isolated changes',()=>{
  const scattered=screen(...Array.from({length:100},(_,i)=>[i%10*5,Math.floor(i/10)*4,1,1]))
  const moving=Array.from({length:12},(_,i)=>screen([5+i*8,15,10,7]))
  for(const seq of [[menu,menu,...hold(blank)], [menu], moving, hold(scattered), hold(screen([70,2,3,4]))]){
    assert.deepEqual(detect(clip(...hold(blank),...seq),width),[0])
  }
})

test('small changes must stay visually stable, not just occupy the same area',()=>{
  const changing=Array.from({length:14},(_,i)=>screen([0,0,12,8,i%2?120:220]))
  assert.deepEqual(detect(clip(...hold(blank),...changing),width),[0])
  const flicker=[23,17,17].map(level=>screen([32,18,12,8,level]))
  assert.deepEqual(detect(clip(...hold(blank),...flicker),width),[0])
})

test('a large final change still takes priority when there are only two slots',()=>{
  const mixed=clip(...hold(blank),...hold(menu),...hold(blank),screen([0,0,100,60]))
  assert.deepEqual(detect(mixed,width),[0,2,4,6])
  assert.deepEqual(detect(mixed,width,.026,2),[0,6])
})
