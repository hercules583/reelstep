import {test} from 'node:test'
import assert from 'node:assert/strict'
import { Gif, palette, lzw } from '../src/gif.mjs'

// A decoder independent of the encoder checks code-size and dictionary boundaries.
function decode(bytes){
  let offset=0,bits=9,entries,prev=null,values=[]
  while(offset < bytes.length*8){
    let code=0
    for(let i=0;i<bits;i++,offset++)code |= ((bytes[offset>>3]>>(offset%8))&1)<<i
    if(code===257)return Uint8Array.from(values)
    if(code===256){
      bits=9
      entries=Array.from({length:258},(_,i)=>[i])
      prev=null
      continue
    }
    let word=entries[code]
    if(code===entries.length&&prev)word=prev.concat(prev[0])
    assert.ok(word,'valid dictionary entry')
    values.push(...word)
    if(prev){
      entries.push(prev.concat(word[0]))
      if(entries.length===2**bits&&bits<12)bits++
    }
    prev=word
  }
  throw Error('Missing end marker')
}
test('LZW survives repeated pixels, bit growth, and dictionary resets',()=>{
  let v=27
  for(const length of [1,255,256,257,258,4096,81000]){
    const data=Uint8Array.from({length},()=>((v=v*48271%2147483647)>>7)&255)
    assert.deepEqual(decode(lzw(data)),data)
  }
  const constant=new Uint8Array(50000).fill(42)
  assert.deepEqual(decode(lzw(constant)),constant)
})
test('palette retains exact flat colors and can map an incoming cursor',()=>{
  const {lookup,rgb}=palette([0,0,0,255,40,100,255,255,255,255,255,255])
  const i=lookup(40,100,255)*3
  assert.deepEqual([...rgb.slice(i,i+3)],[40,100,255])
  assert.equal(lookup(250,252,255),lookup(255,255,255))
})
test('GIF has correct dimensions, loop extension and frame delays',async()=>{
  const gif=new Gif(2,2)
  const pixels=new Uint8Array(16).fill(255)
  gif.add(pixels,100,true)
  pixels.fill(0,0,4)
  gif.add(pixels,12)
  const bytes=Buffer.from(await gif.finish().arrayBuffer())
  assert.equal(bytes.toString('ascii',0,6),'GIF89a')
  assert.equal(bytes.readUInt16LE(6),2)
  assert.equal(bytes.readUInt16LE(8),2)
  assert.ok(bytes.includes('NETSCAPE2.0'))
  assert.ok(bytes.includes(Buffer.from([33,249,4,4,100,0])))
  assert.ok(bytes.includes(Buffer.from([33,249,4,4,12,0])))
  assert.equal(bytes.at(-1),59)
  assert.throws(()=>gif.add(new Uint8Array(3),2))
})
