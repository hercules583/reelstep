import { fit, pad, clamp } from './core.mjs'
import { Gif } from './gif.mjs'

export function surface(width,height,read=false) {
  const canvas=document.createElement('canvas')
  canvas.width=width
  canvas.height=height
  return canvas.getContext('2d',{willReadFrequently:read})
}

export async function loadImage(src) {
  const image = new Image()
  image.src=src
  await image.decode()
  return image
}

export function raster(source,max=1600) {
  const [w,h]=fit(source.naturalWidth || source.videoWidth,source.naturalHeight || source.videoHeight,max,max,false)
  const c=surface(w,h)
  c.fillStyle='white'
  c.fillRect(0,0,w,h)
  c.drawImage(source,0,0,w,h)
  return c.canvas.toDataURL('image/jpeg',.92)
}

export function fingerprint(source) {
  const c=surface(128,72,true)
  c.drawImage(source,0,0,128,72)
  return c.getImageData(0,0,128,72).data
}

// Imported pictures have already been rasterized. Burn masks into the copy
// that leaves the editor. Never include the original video or undo log.
export async function flatten(project) {
  const scenes=[]
  for(const scene of project.scenes) {
    if (!scene.masks.length) { scenes.push({...scene,masks:[]});continue }
    const image=await loadImage(scene.image)
    const w=image.naturalWidth,h=image.naturalHeight,c=surface(w,h)
    c.drawImage(image,0,0)
    c.fillStyle='#20222e'
    for(const r of scene.masks) {
      const x=Math.floor(w*r.x), y=Math.floor(h*r.y)
      c.fillRect(x,y,Math.ceil((r.x+r.w)*w)-x,Math.ceil((r.y+r.h)*h)-y)
    }
    scenes.push({...scene,image:c.canvas.toDataURL('image/jpeg',.94),masks:[]})
  }
  return {...project,scenes}
}

function onMedia(video,event,trigger) {
  return new Promise((resolve,reject)=>{
    const done=ok=>{
      clearTimeout(timer)
      video.removeEventListener('error',fail)
      video.removeEventListener(event,pass)
      if(ok)resolve()
      else reject(Error('Video decode failed'))
    }
    const fail=()=>done(false), pass=()=>done(true)
    const timer=setTimeout(fail,15000)
    video.addEventListener('error',fail)
    video.addEventListener(event,pass)
    try { trigger() } catch { fail() }
  })
}

export async function openMovie(file){
  const video=document.createElement('video')
  video.muted=true
  video.playsInline=true
  video.preload='auto'
  const url=URL.createObjectURL(file)
  const close=()=>{video.removeAttribute('src');video.load();URL.revokeObjectURL(url)}
  try{
    await onMedia(video,'loadeddata',()=>{video.src=url})
    if(!Number.isFinite(video.duration)){
      await onMedia(video,'seeked',()=>{video.currentTime=1e7})
    }
    if(!Number.isFinite(video.duration)||video.duration<=0||!video.videoWidth) throw Error('Duration unknown')
    const end=Math.max(0,video.duration-.06)
    return {video,end,close,async seek(t){
      const time=clamp(t,0,end)
      if(Math.abs(time-video.currentTime)<.0001 && !video.seeking) return
      await onMedia(video,'seeked',()=>{video.currentTime=time})
    }}
  }catch(err){close();throw err}
}

export async function scanMovie(movie,progress){
  const count=Math.max(1,Math.min(480,Math.ceil(movie.end*3.5)))
  const samples=[]
  for(let i=0;i<=count;i++){
    const t=i*movie.end/count
    progress(i,count)
    await movie.seek(t)
    samples.push({t,rgba:fingerprint(movie.video),thumb:raster(movie.video,180)})
  }
  return samples
}

function shorten(c,str,width) {
  if (c.measureText(str).width<=width) return str
  const chars=Array.from(str)
  while(chars.length && c.measureText(chars.join('')+'…').width>width) chars.pop()
  return chars.join('')+'…'
}

// The GIF is linear. A scene's first hotspot is the visual cue.
export async function renderGif(project,progress=()=>{},width=800,hold=180) {
  const first=await loadImage(project.scenes[0].image)
  const ratio=clamp(first.naturalHeight/first.naturalWidth,.45,1.35)
  const h=Math.round(width*ratio), footer=Math.round(width*.082)
  const c=surface(width,h+footer,true)
  const gif=new Gif(width,h+footer)
  const size=width/800
  let cursor=[width*.5,h*.65]
  for(let i=0;i<project.scenes.length;i++){
    const scene=project.scenes[i]
    const image=i===0?first:await loadImage(scene.image)
    const [sw,sh]=fit(image.naturalWidth,image.naturalHeight,width,h)
    const base=surface(width,h+footer)
    base.fillStyle='#161621';base.fillRect(0,0,width,h+footer)
    base.imageSmoothingQuality='high'
    base.drawImage(image,(width-sw)/2,(h-sh)/2,sw,sh)
    base.fillStyle=project.color
    base.fillRect(0,h,width*(i+1)/project.scenes.length,4*size)
    base.fillStyle='#bbbaca'
    base.font='bold '+Math.round(16*size)+'px sans-serif'
    base.fillText(pad(i+1)+' / '+pad(project.scenes.length),22*size,h+footer*.63)
    base.fillStyle='white'
    base.font='bold '+Math.round(21*size)+'px sans-serif'
    base.fillText(shorten(base,scene.title||project.title,width-138*size),112*size,h+footer*.63)
    const pin=scene.pins[0]
    if(!pin) {
      gif.add(base.getImageData(0,0,width,h+footer).data,hold+64,true)
      progress(i+1,project.scenes.length)
      await new Promise(r=>setTimeout(r,0))
      continue
    }
    const x=(width-sw)/2+sw*pin.x, y=(h-sh)/2+sh*pin.y
    for(let f=0;f<=12;f++){
      c.drawImage(base.canvas,0,0)
      c.save();c.translate(x,y);c.scale(size,size)
      const pulse=f<=8?1:(f-8)/4
      c.strokeStyle='white';c.lineWidth=3
      c.fillStyle=project.color
      c.beginPath();c.arc(0,0,10,0,Math.PI*2);c.fill();c.stroke()
      c.globalAlpha=.28
      c.beginPath();c.arc(0,0,f<=8?17+Math.sin(f*.65)*3:11+pulse*20,0,Math.PI*2);c.fill()
      c.restore()
      const ease=1-(1-clamp(f/8))**3
      c.save();c.translate(cursor[0]+(x-cursor[0])*ease,cursor[1]+(y-cursor[1])*ease)
      const scale=size*(f===9?.8:1)
      c.scale(scale,scale)
      c.beginPath();c.moveTo(0,0)
      for(const [dx,dy] of [[3,24],[9,18],[14,27],[19,24],[14,15],[23,14],[0,0]])c.lineTo(dx,dy)
      c.fillStyle='#15151b';c.fill();c.lineJoin='round';c.lineWidth=2.4;c.strokeStyle='#fff';c.stroke()
      c.restore()
      gif.add(c.getImageData(0,0,width,h+footer).data, f===0 ? hold-28 : f===12 ? 26 : 6, f===0)
      if(f%3===0){
        progress(i+(f+1)/13,project.scenes.length)
        await new Promise(r=>setTimeout(r,0))
      }
    }
    cursor=[x,y]
  }
  return gif.finish()
}
