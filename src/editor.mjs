import { LIMIT, colors, clamp, pad, clock, removeScene, moveScene, readTour, rect, fit, detect, suggest } from './core.mjs'
import { sample } from './sample.mjs'
import { projectExample } from './projects.mjs'
import { raster, loadImage, fingerprint, flatten, renderGif, openMovie, scanMovie } from './media.mjs'
import { makePlayer } from './player.mjs'

const $ = id => document.getElementById(id)
const paths={
  undo:'M9 4 3 10l6 6M3 10h10q8 0 8 9',redo:'m15 4 6 6-6 6M21 10H11q-8 0-8 9',
  save:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',play:'M6 3v18l15-9z',
  send:'M12 16V3M7 8l5-5 5 5M4 12v8h16v-8',upload:'M12 17V5M7 10l5-5 5 5M3 16v5h18v-5',
  plus:'M12 4v16M4 12h16',x:'m6 6 12 12M6 18 18 6',cursor:'M4 3l16 9-7 1 5 7-3 2-5-8-4 6z',
  target:'M12 3a9 9 0 1 1-.01 0M12 9a3 3 0 1 1-.01 0',
  mask:'M3 5h18v14H3zM3 12l7-7M4 19 18 5M12 19l9-9',image:'M3 4h18v16H3zM4 17l5-5 4 4 3-3 5 5M15 7a1.5 1.5 0 1 1-.01 0',
  help:'M12 2a10 10 0 1 1-.01 0M9 9c0-4 7-4 6 0q0 1-3 3v1M12 17h.01',
  left:'m15 6-6 6 6 6',right:'m9 6 6 6-6 6',up:'M12 20V4m-6 6 6-6 6 6',down:'M12 4v16m-6-6 6 6 6-6',
  copy:'M9 9h12v12H9zM15 6V3H3v12h3',trash:'M3 6h18m-16 0 1 15h12l1-15M9 6V3h6v3m-5 4v7m4-7v7',
  lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v2',record:'M2 4h20v14H2zM9 21h6M12 8a3 3 0 1 1-.01 0',
  film:'M2 4h20v16H2zM6 4v16M18 4v16M2 9h4M2 15h4M18 9h4m-4 6h4',file:'M5 2h9l5 5v15H5zM14 2v6h5M9 12h6m-6 4h4'
}
function icon(key){
  const node=document.createElementNS('http://www.w3.org/2000/svg','svg')
  node.setAttribute('viewBox','0 0 24 24')
  node.setAttribute('width','17');node.setAttribute('height','17')
  node.setAttribute('aria-hidden','true')
  const path=document.createElementNS(node.namespaceURI,'path')
  Object.entries({d:paths[key],fill:'none',stroke:'currentColor','stroke-width':'1.8',
    'stroke-linecap':'round','stroke-linejoin':'round'}).forEach(([k,v])=>path.setAttribute(k,v))
  node.append(path)
  return node
}
function el(tag,cls='',value=''){
  const node=document.createElement(tag)
  node.className=cls
  node.textContent=value
  return node
}
function button(caption,fn,cls=''){
  const b=el('button',cls,caption)
  b.onclick=fn
  return b
}
function place(node,r) {
  node.style.left=r.x*100+'%'
  node.style.top=r.y*100+'%'
  if(r.w!==undefined) {
    node.style.width=r.w*100+'%'
    node.style.height=r.h*100+'%'
  } else {
    node.classList.toggle('above',r.y>.5)
    node.classList.toggle('left',r.x>.5)
  }
}
let zh=navigator.language.toLowerCase().startsWith('zh')
const t=(en,cn)=>zh?cn:en
function translate(){
  document.documentElement.lang=zh?'zh-CN':'en'
  for (const n of document.querySelectorAll('[data-zh]')) {
    n.dataset.en ??= n.textContent
    n.textContent=t(n.dataset.en,n.dataset.zh)
  }
  for(const n of document.querySelectorAll('[data-tip],.close')){
    const [en,cn]=(n.dataset.tip||'Close|关闭').split('|')
    n.title=t(en,cn)
    n.setAttribute('aria-label',n.title)
  }
  document.title=t('Reelstep · Make a clickable walkthrough','Reelstep · 制作可点击的操作教程')
  $('liveExample').title=t('Example walkthrough','可点击的示例教程')
  $('language').textContent=t('中文','EN')
  $('seek').setAttribute('aria-label',t('Video time','视频时间'))
}
for(const n of document.querySelectorAll('[data-ico]')) n.prepend(icon(n.dataset.ico))
for(const b of document.querySelectorAll('.close')) b.onclick=()=>b.closest('dialog').close()
let project=projectExample(zh), at=0, active=0, mode='select', dirty=false, example='project'
const scene=()=>project.scenes[at]
const currentPin=()=>scene().pins[active]
const sceneName=(s,i)=>s.title || t('Scene ','步骤 ')+(i+1)
const uid=()=>'s'+Array.from(crypto.getRandomValues(new Uint32Array(3)),v=>v.toString(36)).join('')
const snapshot=()=>({project,at,active,example,dirty})
const past=[], future=[]
let typing=null, gesture=null, toastTimer
function toast(text) {
  clearTimeout(toastTimer)
  $('toast').textContent=text
  $('toast').hidden=false
  toastTimer=setTimeout(()=>$('toast').hidden=true,4500)
}
function historyButtons(){
  $('undo').disabled=!past.length
  $('redo').disabled=!future.length
}
// Structural sharing keeps full-resolution image strings out of the undo copies.
function edit(change, field=null){
  if(!field || field!==typing) {
    past.push(snapshot())
    if (past.length>45) past.shift()
    project={...project,scenes:project.scenes.map(s=>({...s,pins:s.pins.map(p=>({...p})),masks:s.masks.slice()}))}
  }
  typing=field
  change()
  dirty=true
  example=false
  future.length=0
  mode='select'
  if(!field) render()
  else historyButtons()
}
function restore(from,to) {
  if(!from.length)return
  const old=from.pop()
  to.push(snapshot())
  project=old.project;at=old.at;active=old.active;example=old.example
  dirty=true;typing=null;mode='select'
  render()
}
$('undo').onclick=()=>restore(past,future)
$('redo').onclick=()=>restore(future,past)
$('language').onclick=()=>{
  zh=!zh
  translate()
  if(example)project=example==='drift'?sample(zh):projectExample(zh)
  if(onStart()) showStart()
  render()
}
function go(i,pin=0){
  typing=null
  at=clamp(i,0,project.scenes.length-1)
  active=pin
  mode='select'
  render()
  const current=$('film').children[at]
  current.scrollIntoView({block:'nearest',inline:'nearest'})
}
function changeMode(next){
  if(next==='pin'&&scene().pins.length===8)return toast(t('Limit of 8 hotspots per scene.','每个步骤最多 8 个点击点。'))
  mode=next
  $('overlay').className=mode==='select'?'select':'placing'
  for (const key of ['select','pin','mask']) {
    $(key).classList.toggle('active',mode===key)
    $(key).setAttribute('aria-pressed',mode===key)
  }
  $('tip').textContent=mode==='mask'?t('Drag a rectangle over private details.','拖动框选需要遮挡的内容。'):
    mode==='pin'||!currentPin()?t('Click anywhere on the image to add a hotspot.','在画面上单击，添加点击点。'):
    t('Drag the dot onto a button. Choose Preview to try the click.','把圆点拖到按钮上。想试试点击效果，请点右上角「预览」。')
}
for(const key of ['select','pin','mask']) $(key).onclick=()=>changeMode(mode===key?'select':key)
$('addpin').onclick=()=>changeMode('pin')
function layout(){
  const img=$('shot')
  if(!img.naturalWidth)return
  const [w,h]=fit(img.naturalWidth,img.naturalHeight,$('desk').clientWidth,$('desk').clientHeight)
  $('sheet').style.width=w+'px'
  $('sheet').style.height=h+'px'
}
new ResizeObserver(layout).observe($('desk'))
$('shot').onload=layout
function overlay(){
  const layer=$('overlay')
  layer.replaceChildren()
  scene().masks.forEach((r,i)=>{
    const mask=button('',()=>edit(()=>scene().masks.splice(i,1)),'mask')
    mask.setAttribute('aria-label',t('Remove redaction','移除遮挡'))
    mask.append(icon('x'));place(mask,r);layer.append(mask)
  })
  scene().pins.forEach((pin,i)=>{
    const b=button(String(i+1),e=>{if(!e.detail)go(at,i)},'pin')
    b.dataset.index=i
    b.setAttribute('aria-label',pin.label||t('Hotspot ','点击点 ')+(i+1))
    if(i===active){
      b.classList.add('pick')
      if(pin.label)b.append(el('span','',pin.label))
    }
    place(b,pin);layer.append(b)
  })
}
let dragging=-1
function move(from,to){
  if(from===to||to<0||to>=project.scenes.length||from<0)return
  edit(()=>{moveScene(project.scenes,from,to);at=to;active=0})
  go(to)
}
function renderFilm() {
  const film=$('film')
  film.replaceChildren()
  project.scenes.forEach((s,i)=>{
    const b=button('',()=>go(i),'scene'+(i===at?' selected':''))
    b.draggable=true
    b.setAttribute('aria-current',i===at?'step':'false')
    const thumb=el('div','thumb')
    const img=el('img')
    img.alt=''; img.src=s.image; img.draggable=false
    img.loading='lazy'
    img.onload=()=>{thumb.style.aspectRatio=img.naturalWidth/img.naturalHeight}
    thumb.append(img)
    for(const r of s.masks){
      const mask=el('div','mask');place(mask,r);thumb.append(mask)
    }
    thumb.append(el('b','',pad(i+1)))
    b.append(thumb,el('div','sceneName',sceneName(s,i)))
    b.ondragstart=e=>{dragging=i;e.dataTransfer.setData('text/plain',String(i))}
    b.ondragover=e=>{if(dragging>=0){e.preventDefault();b.classList.add('over')}}
    b.ondragleave=()=>b.classList.remove('over')
    b.ondragend=()=>{dragging=-1;b.classList.remove('over')}
    b.ondrop=e=>{
      if(dragging<0)return
      e.preventDefault();move(dragging,i);dragging=-1;b.classList.remove('over')
    }
    film.append(b)
  })
}
function render(){
  const s=scene(), count=project.scenes.length
  active=clamp(active,0,Math.max(0,s.pins.length-1))
  document.documentElement.style.setProperty('--color',project.color)
  $('project').value=project.title
  $('total').textContent=count
  $('position').textContent=pad(at+1)+' / '+pad(count)
  $('sceneNo').textContent=pad(at+1)
  $('title').value=s.title;$('caption').value=s.note
  $('label').value=currentPin()?.label||''
  $('pfields').hidden=!currentPin()
  $('noPins').hidden=!!currentPin()
  $('tabs').hidden=s.pins.length<2
  $('tabs').replaceChildren(...s.pins.map((p,i)=>button(String(i+1),()=>go(at,i),active===i?'active':'')))
  const option=(label,id)=>new Option(label,id)
  $('dest').replaceChildren(option(at===count-1?t('Restart','回到开头'):t('Next scene','下一步'),'next'))
  project.scenes.forEach((other,i)=>{
    if(i!==at)$('dest').append(option(pad(i+1)+' · '+sceneName(other,i),other.id))
  })
  $('dest').value=currentPin()?.to||'next'
  $('swatches').replaceChildren(...colors.map(color=>{
    const b=button('',()=>edit(()=>project.color=color),'swatch')
    b.style.background=b.style.color=color
    b.setAttribute('aria-label',color);b.setAttribute('aria-pressed',color===project.color)
    return b
  }))
  $('before').disabled=$('up').disabled=at===0
  $('after').disabled=$('down').disabled=at===count-1
  $('delete').disabled=count===1
  $('clone').disabled=$('add').disabled=count>=LIMIT
  $('shot').src=s.image;$('shot').alt=sceneName(s,at)
  historyButtons();changeMode(mode);renderFilm();overlay();layout()
}
for(const key of ['project','title','caption','label']){
  const field=$(key)
  field.onblur=()=>{typing=null}
  field.oninput=()=>{
    edit(()=>{
      if(key==='project')project.title=field.value
      if(key==='title')scene().title=field.value
      if(key==='caption')scene().note=field.value
      if(key==='label')currentPin().label=field.value
    },field)
    if(key==='title')$('film').children[at].lastChild.textContent=sceneName(scene(),at)
    if(key==='label')overlay()
  }
}
$('dest').onchange=e=>edit(()=>currentPin().to=e.target.value)
$('remove').onclick=()=>edit(()=>scene().pins.splice(active,1))
$('before').onclick=()=>go(at-1)
$('after').onclick=()=>go(at+1)
$('up').onclick=()=>move(at,at-1)
$('down').onclick=()=>move(at,at+1)
$('delete').onclick=()=>edit(()=>{
  removeScene(project,at)
  at=Math.min(at,project.scenes.length-1);active=0
})
$('clone').onclick=()=>edit(()=>{
  const s=scene()
  project.scenes.splice(at+1,0,{...s,id:uid(),pins:s.pins.map(p=>({...p})),masks:s.masks.slice()})
  at++
})
const point=e=>{
  const b=$('overlay').getBoundingClientRect()
  return {x:clamp((e.clientX-b.left)/b.width),y:clamp((e.clientY-b.top)/b.height)}
}
$('overlay').onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary||e.target.closest('button.mask'))return
  const pin=e.target.closest('button.pin')
  const a=point(e), node=mode==='mask'?el('div','mask'):pin
  if(mode==='mask')$('overlay').append(node)
  gesture={a,node,pin:pin?Number(pin.dataset.index):-1,id:e.pointerId,tool:mode}
  $('overlay').setPointerCapture(e.pointerId)
  e.preventDefault()
}
$('overlay').onpointermove=e=>{
  const g=gesture
  if(!g||e.pointerId!==g.id||!g.node)return
  place(g.node,mode==='mask'?rect(g.a,point(e)):point(e))
}
$('overlay').onpointercancel=()=>{gesture=null;overlay()}
$('overlay').onpointerup=e=>{
  const g=gesture
  if(!g||g.id!==e.pointerId)return
  gesture=null
  const end=point(e), r=rect(g.a,end)
  if(g.tool==='mask'){
    if(r.w<.003||r.h<.003){overlay();return}
    edit(()=>scene().masks.push(r))
  }else if(g.pin!==-1&&r.w+r.h<.005)go(at,g.pin)
  else edit(()=>{
    if(g.tool==='pin'||!currentPin()){
      scene().pins.push({...end,to:'next',label:t('Continue','继续')})
      active=scene().pins.length-1
    }else{
      if(g.pin!==-1)active=g.pin
      Object.assign(currentPin(),end)
    }
  })
}
// The start screen plays a separate example. It never modifies an open draft.
const onStart=()=>document.body.classList.contains('starting')
function showStart(){
  document.body.classList.add('starting')
  const exampleDoc=example==='project'?project:projectExample(zh)
  $('liveExample').srcdoc=makePlayer(exampleDoc,zh)
  $('editExample').textContent=example==='project'&&!dirty?
    t('Edit this example','编辑这个示例'):t('Return to editor','返回编辑器')
  window.scrollTo(0,0)
}
function enterEditor(){
  if(!onStart())return
  document.body.classList.remove('starting')
  $('liveExample').removeAttribute('srcdoc')
  window.scrollTo(0,0)
  layout()
}
$('home').onclick=showStart
$('newTour').onclick=()=>importDialog(false)
$('editExample').onclick=enterEditor
$('help').onclick=()=>$('guide').showModal()
translate()
render()
showStart()

// File operations share a progress dialog. Commit changes only when every
// source decoded, so a bad file or cancellation cannot leave half a tour.
let cancelled=false
const abort=()=>new DOMException('Cancelled','AbortError')
function progress(value,total=1) {
  if(cancelled)throw abort()
  $('progress').value=value/total
}
async function task(message,fn,failure) {
  if($('busy').open)return
  cancelled=false
  $('cancel').textContent=t('Cancel','取消')
  $('status').textContent=message
  $('progress').removeAttribute('value')
  $('cancel').hidden=false
  $('cancel').onclick=()=>{cancelled=true;$('cancel').hidden=true}
  $('busy').oncancel=e=>{e.preventDefault();$('cancel').click()}
  $('busy').showModal()
  try {
    await fn()
  }catch(e) {
    if(e.name!=='AbortError'){
      console.error(e)
      if($('review').open)$('review').close()
      toast(failure || t('Could not process this file. Try another format.','处理失败，请尝试其他格式。'))
    }
  }finally{$('busy').close()}
}
const isImage=file=>/^image\/(png|jpeg|webp)$/.test(file.type)||/\.(png|jpe?g|webp)$/i.test(file.name)
const isMovie=file=>file.type.startsWith('video/')||/\.(mp4|webm|mov|m4v)$/i.test(file.name)
async function readPicture(file){
  if(!isImage(file))throw Error('Unsupported image')
  const url=URL.createObjectURL(file)
  try{return raster(await loadImage(url))}
  finally{URL.revokeObjectURL(url)}
}
function importDialog(append=false){
  $('append').checked=append
  $('append').parentElement.hidden=onStart()&&!!example
  $('importBox').showModal()
}
$('add').onclick=()=>importDialog(true)
$('start').onclick=()=>importDialog(false)
$('browse').onclick=()=>$('files').click()
$('files').onchange=e=>{
  const files=Array.from(e.target.files)
  e.target.value=''
  if(files.length)acceptFiles(files,$('append').checked)
}
$('swap').onclick=()=>$('replaceFile').click()
$('replaceFile').onchange=e=>{
  const file=e.target.files[0]
  e.target.value=''
  if(!file)return
  task(t('Preparing image…','正在处理图片…'),async()=>{
    const image=await readPicture(file)
    progress(1)
    edit(()=>{scene().image=image;scene().masks=[]})
    toast(t('Image replaced. Check positions and add fresh masks.','已替换图片，请核对点击位置并重新遮挡。'))
  })
}
function openProject(doc,isExample=false){
  edit(()=>{project=doc;at=active=0})
  example=isExample
  dirty=!isExample
  enterEditor()
  $('film').scrollTop=0
}
$('sample').onclick=()=>{
  $('importBox').close()
  openProject(projectExample(zh),'project')
}
$('music').onclick=()=>{
  $('importBox').close()
  openProject(sample(zh),'drift')
}

async function addImages(images,append){
  const offset=append?project.scenes.length:0
  const fingerprints=[]
  for(const image of images)fingerprints.push(fingerprint(await loadImage(image)))
  progress(1)
  const scenes=images.map((image,i)=>{
    const point=i+1<images.length?suggest(fingerprints[i],fingerprints[i+1],128):{x:.85,y:.82}
    return {id:uid(),image,title:t('Step ','步骤 ')+(offset+i+1),note:'',masks:[],
      pins:i===images.length-1?[]:[{...point,to:'next',label:t('Continue','继续')}]}
  })
  edit(()=>{
    if(append)project.scenes.push(...scenes)
    else project={format:'reelstep/1',title:t('Untitled tour','未命名演示'),color:colors[0],scenes}
    at=offset
    active=0
  })
  enterEditor()
  go(offset)
  toast(t('Review the suggested hotspots. Edit titles on the right.','请核对点击点并补充说明。'))
}

let movie=null, samples=[], marks=[], appendVideo=false, remaining=LIMIT, seeking=false, requestedTime=0
async function acceptFiles(files,append) {
  if(!files.length)return
  $('importBox').close()
  const [file]=files
  const available=LIMIT-(append?project.scenes.length:0)
  if (files.length===1&&/\.(json|html?)$/i.test(file.name)){
    return task(t('Opening project…','正在打开工程…'),async()=>{
      if(file.size>160*1024*1024)throw Error('Project too large')
      const doc=readTour(await file.text())
      for(const [i,s] of doc.scenes.entries()){
        progress(i,doc.scenes.length)
        s.image=raster(await loadImage(s.image))
      }
      progress(1)
      openProject(doc)
      dirty=false
    },t('Cannot open this project. Check the format and size.','无法打开工程，请检查格式和大小。'))
  }
  if (files.length>available)return toast(t('Up to 40 scenes per project.','每个项目最多 40 个步骤。'))
  if(files.length===1 && isMovie(file)) {
    return task(t('Finding still moments…','正在识别画面停顿…'),async()=>{
      let clip
      try{
        clip=await openMovie(file)
        const raw=await scanMovie(clip,progress)
        progress(1)
        await clip.seek(0)
        progress(1)
        movie=clip;samples=raw;remaining=available;appendVideo=append
        $('movie').replaceChildren(clip.video)
        $('seek').max=clip.end
        $('seek').value=0
        $('time').textContent=clock(0)
        $('sensitivity').value='.026'
        rescan()
        $('review').showModal()
      }catch(e){clip?.close();throw e}
    },t('This video could not be decoded. Try a shorter MP4, WebM or screenshots.','视频解码失败，请尝试较短的 MP4、WebM 或截图。'))
  }
  if(!files.every(isImage))return toast(t('Choose one video, a project, or a group of images.','请选择一个视频、一个工程或一组图片。'))
  return task(t('Preparing scenes…','正在准备步骤…'),async()=>{
    const images=[]
    for(const [i,item] of files.entries()){
      progress(i,files.length)
      images.push(await readPicture(item))
    }
    await addImages(images,append)
  })
}
function updateMarks(){
  const holder=$('frames')
  holder.replaceChildren()
  marks.forEach(({time,thumb},i)=>{
    const item=el('div','frame')
    const seek=button('',()=>seekReview(time))
    seek.setAttribute('aria-label',clock(time))
    const img=el('img');img.alt='';img.src=thumb
    seek.append(img)
    const del=button('×',()=>{marks.splice(i,1);updateMarks()})
    del.setAttribute('aria-label',t('Remove ','移除 ')+clock(time))
    item.append(seek,el('span','',clock(time)),del)
    holder.append(item)
  })
  $('apply').textContent=t('Use '+marks.length+' frames','使用 '+marks.length+' 帧')
  $('apply').disabled=seeking||!marks.length
  $('keep').disabled=seeking||marks.length>=remaining
}
function rescan(){
  const times=detect(samples,128,Number($('sensitivity').value),remaining)
  marks=times.map(time=>({time,thumb:samples.find(s=>s.t===time).thumb}))
  updateMarks()
}
$('scan').onclick=rescan
$('clear').onclick=()=>{marks=[];updateMarks()}
$('keep').onclick=()=>{
  const time=movie.video.currentTime
  if(!marks.some(m=>Math.abs(m.time-time)<.045)) {
    marks.push({time,thumb:raster(movie.video,180)})
    marks.sort((a,b)=>a.time-b.time)
    updateMarks()
  }
}
async function seekReview(time){
  requestedTime=time
  $('seek').value=time
  $('time').textContent=clock(time)
  if(seeking)return
  const source=movie
  seeking=true
  $('keep').disabled=$('apply').disabled=true
  try{
    do{
      time=requestedTime
      await source.seek(time)
    }while(time!==requestedTime&&movie===source)
  }catch{
    if(source===movie){$('review').close();toast(t('Could not seek this video.','无法定位该帧。'))}
  }finally{
    if(source===movie){seeking=false;updateMarks()}
  }
}
$('seek').oninput=e=>seekReview(Number(e.target.value))
$('review').onclose=()=>{
  movie?.close()
  movie=null;seeking=false;samples=[];marks=[]
  $('movie').replaceChildren()
  $('frames').replaceChildren()
}
$('apply').onclick=()=>task(t('Extracting frames…','正在提取关键帧…'),async()=>{
  const images=[]
  for(const [i,m] of marks.entries()){
    progress(i,marks.length)
    await movie.seek(m.time)
    images.push(raster(movie.video))
  }
  await addImages(images,appendVideo)
  $('review').close()
})

$('record').disabled=!navigator.mediaDevices?.getDisplayMedia||!window.MediaRecorder
$('record').onclick=async()=>{
  const append=$('append').checked
  $('importBox').close()
  let stream, recorder, clockTimer, limit
  const stop=()=>{
    clearTimeout(limit);clearInterval(clockTimer)
    stream?.getTracks().forEach(track=>track.stop())
    $('busy').close()
  }
  try{
    stream=await navigator.mediaDevices.getDisplayMedia({video:{frameRate:15},audio:false})
    const chunks=[]
    recorder=new MediaRecorder(stream)
    const finish=()=>{if(recorder.state==='recording')recorder.stop()}
    const start=Date.now()
    const tick=()=>{$('status').textContent=t('Recording · ','录制中 · ')+clock((Date.now()-start)/1000)}
    recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
    recorder.onerror=()=>{recorder.onstop=null;stop();toast(t('Recording interrupted.','录制意外中断。'))}
    recorder.onstop=()=>{
      stop()
      if(!chunks.length)return toast(t('Empty recording.','录屏内容为空。'))
      const file=new File(chunks,['capture',recorder.mimeType.includes('mp4')?'mp4':'webm'].join('.'),{type:recorder.mimeType})
      acceptFiles([file],append)
    }
    stream.getVideoTracks()[0].onended=finish
    recorder.start()
    tick()
    clockTimer=setInterval(tick,250)
    limit=setTimeout(finish,180000)
    $('progress').removeAttribute('value')
    $('cancel').hidden=false
    $('cancel').textContent=t('Stop and review','停止并预览')
    $('busy').oncancel=e=>{e.preventDefault();finish()}
    $('cancel').onclick=finish
    $('busy').showModal()
  }catch{
    stop()
    toast(t('Recording unavailable or cancelled. You can import a file instead.','录制已取消或不可用，也可以导入本地文件。'))
  }
}

function saveBlob(blob,ext){
  const a=el('a')
  const name=project.title.trim().replace(/[^\p{L}\p{N}_-]+/gu,'-').slice(0,72)
  a.download=(name||'Reelstep')+'.'+ext
  a.href=URL.createObjectURL(blob)
  document.body.append(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
$('theater').onclose=()=>$('previewFrame').removeAttribute('srcdoc')
$('preview').onclick=()=>task(t('Preparing preview…','正在生成预览…'),async()=>{
  const clean=await flatten(project)
  progress(1)
  $('previewFrame').srcdoc=makePlayer(clean,zh)
  $('theater').showModal()
})
$('export').onclick=()=>$('exportBox').showModal()
for(const id of ['html','gif','save'])$(id).onclick=()=>{
  $('exportBox').close()
  task(id==='gif'?t('Rendering GIF…','正在合成 GIF…'):t('Preparing file…','正在准备文件…'),async()=>{
    const clean=await flatten(project)
    progress(0)
    if(id==='html')saveBlob(new Blob([makePlayer(clean,zh)],{type:'text/html;charset=utf-8'}),'html')
    if(id==='save'){
      saveBlob(new Blob([JSON.stringify(clean)],{type:'application/json'}),'reelstep.json')
      dirty=false
    }
    if(id==='gif'){
      const blob=await renderGif(clean,progress,Number($('width').value),Number($('duration').value))
      progress(1)
      saveBlob(blob,'gif')
    }
  },t('Export failed. Try fewer scenes or a smaller size.','导出失败，请减少步骤或降低尺寸。'))
}

window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}})
window.addEventListener('keydown',e=>{
  if(onStart()||document.querySelector('dialog[open]')||e.isComposing||gesture)return
  const key=e.key.toLowerCase()
  if((e.metaKey||e.ctrlKey)&&key==='s'){e.preventDefault();$('save').click();return}
  if(e.target.matches('input,textarea,select'))return
  if((e.ctrlKey||e.metaKey)&&key==='z'){e.preventDefault();$(e.shiftKey?'redo':'undo').click();return}
  if(e.altKey||e.ctrlKey||e.metaKey)return
  if(key==='escape')changeMode('select')
  if(key==='arrowleft'||key==='arrowright'){e.preventDefault();go(at+(key==='arrowleft'?-1:1))}
})
window.addEventListener('paste',e=>{
  if(e.target.matches('input,textarea')||document.querySelector('dialog[open]'))return
  const images=Array.from(e.clipboardData.files).filter(isImage)
  if(images.length){e.preventDefault();acceptFiles(images,!example&&!onStart())}
})
window.addEventListener('dragover',e=>{
  if(!e.dataTransfer.types.includes('Files'))return
  e.preventDefault()
  if(!document.querySelector('dialog[open]'))$('dropZone').hidden=false
})
window.addEventListener('dragleave',e=>{if(!e.relatedTarget)$('dropZone').hidden=true})
window.addEventListener('drop',e=>{
  if(!e.dataTransfer.types.includes('Files'))return
  e.preventDefault()
  $('dropZone').hidden=true
  if(document.querySelector('dialog[open]')&&!$('importBox').open)return
  acceptFiles(Array.from(e.dataTransfer.files),$('importBox').open?$('append').checked:!example&&!onStart())
})
