#!/usr/bin/env node
// Assemble a tour from local screenshots. No browser or package install required.
import { readFile, realpath, stat, writeFile } from 'node:fs/promises'
import { dirname, extname, isAbsolute, relative, resolve, sep } from 'node:path'
import { pathToFileURL } from 'node:url'
import { colors, LIMIT, parseProject } from '../src/core.mjs'
import { makePlayer } from '../src/player.mjs'

async function screenshot(root,file) {
  if(typeof file!=='string'||isAbsolute(file))throw Error('Expected a relative screenshot path')
  const path=await realpath(resolve(root,file))
  const rel=relative(root,path)
  if (isAbsolute(rel)||rel.split(sep).includes('..'))throw Error('Image outside the project directory')
  const stats=await stat(path)
  if(!stats.isFile()||stats.size>7_000_000)throw Error('Use files under 7 MB')
  const data=await readFile(path)
  const type=extname(path).toLowerCase()
  let mime
  if(type==='.png'&&data.subarray(0,8).toString('hex')==='89504e470d0a1a0a')mime='png'
  if(['.jpg','.jpeg'].includes(type)&&data.subarray(0,3).toString('hex')==='ffd8ff')mime='jpeg'
  if(!mime)throw Error('Expected a PNG or JPEG screenshot')
  return 'data:image/'+mime+';base64,'+data.toString('base64')
}

export async function compile(manifest) {
  const path=await realpath(manifest)
  const doc=JSON.parse(await readFile(path,'utf8'))
  if (!Array.isArray(doc.scenes)||!doc.scenes.length||doc.scenes.length>LIMIT)throw Error('Expected 1 to 40 scenes')
  const scenes=[]
  let size=0
  for(const [i,s] of doc.scenes.entries()){
    if('masks' in s)throw Error('Redact the source images first. The CLI never applies masks.')
    const image=await screenshot(dirname(path),s.file)
    size+=image.length
    if(size>145_000_000)throw Error('Combined size too large')
    scenes.push({id:s.id??'s'+(i+1),image,title:s.title??'',note:s.note??'',
      pins:(s.pins??[]).map(p=>({x:p.x,y:p.y,label:p.label??'',to:p.to??'next'}))})
  }
  const project=parseProject({format:'reelstep/1', title:doc.title??'Reelstep',color:doc.color??colors[0],scenes})
  return makePlayer(project,doc.lang==='zh')
}

if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  const [, ,input,output]=process.argv
  if(!input||!output||!output.toLowerCase().endsWith('.html')){
    console.error('Usage: node scripts/tour.mjs tour.json demo.html')
    process.exitCode=2
  }else{
    try{
      const html=await compile(input)
      await writeFile(output,html,{flag:'wx'})
      console.log('Saved '+output+' ('+Buffer.byteLength(html)+' bytes)')
    }catch(e){
      console.error('Reelstep: '+e.message)
      process.exitCode=1
    }
  }
}
