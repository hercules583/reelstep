import { safeJSON } from './core.mjs'

// This function is also shipped inside the exported file. Keep it self-contained.
export function playTour() {
  const byId = name => document.getElementById(name)
  const {project, chinese} = JSON.parse(byId('tour').textContent)
  const {scenes, title, color} = project
  const tr = (en, zh) => chinese ? zh : en
  const history = []
  let current = 0, timer = 0
  const last = () => current === scenes.length-1
  const name = i => scenes[i].title || tr('Scene ', '步骤 ') + (i+1)
  const page = byId('stage'), frame = byId('frame'), photo = byId('photo')
  document.documentElement.style.setProperty('--color',color)
  document.title = byId('name').textContent = title || 'Reelstep'
  byId('back').textContent = tr('← Back','← 返回')
  byId('again').textContent = tr('Restart','重新开始')
  byId('auto').textContent = tr('▶ Play','▶ 播放')
  byId('again').onclick = () => {stop();history.length=0;show(0)}
  byId('back').onclick = back
  byId('advance').onclick = () => advance()
  byId('auto').onclick = () => {
    if (timer) return stop()
    if (last()) { history.length=0; show(0) }
    byId('auto').textContent = tr('Ⅱ Pause','Ⅱ 暂停')
    timer = setInterval(() => {
      if (last()) return stop()
      history.push(current)
      show(current+1)
      if (last()) stop()
    }, 3200)
  }
  if (scenes.length === 1) byId('auto').hidden = true
  function stop() {
    clearInterval(timer)
    timer = 0
    byId('auto').textContent = tr('▶ Play','▶ 播放')
  }
  function advance(to) {
    stop()
    const branch = scenes.findIndex(s => s.id === to)
    const i = branch === -1 ? (current+1)%scenes.length : branch
    if (last() && branch === -1) history.length=0
    else history.push(current)
    show(i)
  }
  function back() {
    stop()
    if (history.length) show(history.pop())
  }
  function fitImage() {
    if (!photo.naturalWidth) return
    const scale = Math.min(page.clientWidth/photo.naturalWidth,page.clientHeight/photo.naturalHeight)
    frame.style.width = Math.floor(photo.naturalWidth*scale)+'px'
    frame.style.height = Math.floor(photo.naturalHeight*scale)+'px'
  }
  function show(index) {
    current = index
    const scene = scenes[index]
    byId('back').disabled = history.length === 0
    byId('title').textContent = name(index)
    byId('note').textContent = scene.note
    byId('counter').textContent = (index+1)+' / '+scenes.length
    byId('advance').textContent = last() ? tr('Replay ↺','重播 ↺') : tr('Next →','下一步 →')
    byId('bar').style.width = 100*(index+1)/scenes.length+'%'
    photo.onload = fitImage
    photo.alt = name(index)
    photo.src = scene.image
    frame.querySelectorAll('button').forEach(el => el.remove())
    scene.pins.forEach((pin, i) => {
      const b = document.createElement('button')
      const label = document.createElement('span')
      label.textContent = pin.label || tr('Continue','继续')
      b.className = 'spot'+(pin.x>.52?' left':'')+(pin.y>.55?' up':'')+(i?' extra':'')
      b.setAttribute('aria-label',label.textContent)
      b.style.left = pin.x*100+'%'
      b.style.top = pin.y*100+'%'
      b.onclick = () => advance(pin.to)
      b.append(label)
      frame.append(b)
    })
  }
  document.addEventListener('keydown',e => {
    if (e.altKey || e.metaKey || e.ctrlKey) return
    if (e.key==='ArrowRight') { e.preventDefault();advance() }
    if (e.key==='ArrowLeft') { e.preventDefault();back() }
    if (e.key===' ' && e.target.tagName!=='BUTTON') {e.preventDefault();byId('auto').click()}
  })
  new ResizeObserver(fitImage).observe(page)
  show(0)
}

export function makePlayer(project,chinese) {
  return `<!doctype html>
<html lang="`+(chinese?'zh-CN':'en')+`">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>Reelstep</title>
<style>
*{box-sizing:border-box}
body{font:15px/1.4 system-ui,sans-serif;color:#202029;background:#f6f6fa;margin:0;height:100vh;height:100dvh;display:grid;grid-template-rows:auto 1fr auto;overflow:hidden}
header,footer{display:flex;align-items:center;gap:14px;background:white;padding:13px max(3vw,16px)}
header{border-bottom:1px solid #e4e4eb} #name{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;flex:1}
.mark{background:var(--color);width:21px;height:21px;border-radius:7px;transform:rotate(-12deg);box-shadow:inset 0 0 0 5px #ffffff50;flex-shrink:0}
button{border:0;background:#f0f0f5;color:inherit;cursor:pointer;font:600 14px/1.3 system-ui;border-radius:10px;padding:11px 17px;white-space:nowrap}
button:disabled{opacity:.42;cursor:default}
button:enabled:hover{filter:brightness(.94)}
button:focus-visible{outline:3px solid #fca720;outline-offset:4px}
#auto,#again{font-size:13px}#again{background:transparent}#advance{background:var(--color);color:white}
#stage{position:relative;min-width:0;min-height:0;display:grid;place-items:center;margin:clamp(12px,3vh,36px) 3vw}
#frame{position:absolute;width:0;height:0;box-shadow:0 8px 28px #22223823;border-radius:12px}
#photo{display:block;width:100%;height:100%;border-radius:inherit}
.spot{position:absolute;transform:translate(-50%,-50%);width:29px;height:29px;background:var(--color);box-shadow:0 1px 10px #2224;border:4px solid white;border-radius:100%;padding:0;color:white;z-index:2}
.spot:after{content:"";position:absolute;inset:-14px;border-radius:100%;background:var(--color);animation:ring 1.9s ease-out infinite;pointer-events:none}
@keyframes ring{0%{transform:scale(.55);opacity:.48}100%{transform:scale(1.28);opacity:0}}
.spot span{position:absolute;top:36px;left:-8px;white-space:normal;overflow-wrap:anywhere;width:max-content;max-width:min(27vw,215px);background:var(--color);border-radius:10px;padding:10px 14px;box-shadow:0 5px 18px #14141b2b;pointer-events:none}
.left span{left:auto;right:-8px}.up span{top:auto;bottom:36px}.extra span{display:none}
#frame:has(.spot:is(:focus,:hover)) span{display:none}
#frame .spot:is(:focus,:hover) span{display:block}
#frame .spot:is(:focus,:hover){z-index:3}
footer{border-top:1px solid #dddde8;position:relative;padding-block:20px}
#bar{background:var(--color);height:3px;position:absolute;top:-2px;left:0;transition:width .25s}
#counter{color:var(--color);font-weight:700;white-space:nowrap;font-variant-numeric:tabular-nums}
#caption{flex:1;overflow-wrap:anywhere;max-height:25vh;overflow:auto}
#title{font-weight:700;font-size:18px}#note{font-size:14px;color:#5d5e6a;white-space:pre-wrap}
@media(max-width:640px){header,footer{gap:8px}footer{flex-wrap:wrap;padding-block:12px}#caption{flex-basis:100%;order:-1}#counter{flex:1}button,#auto,#again{padding:9px 11px;font-size:12px}#title{font-size:16px}.spot{width:23px;height:23px;border-width:3px}.spot span{font-size:12px;padding:7px 8px;max-width:33vw}}
@media(prefers-reduced-motion:reduce){.spot:after{animation:none;opacity:.22}#bar{transition:none}}
</style>
<header><div class="mark"></div><strong id="name"></strong><button id="again"></button><button id="auto"></button></header>
<main id="stage"><div id="frame"><img id="photo" alt=""></div></main>
<footer><div id="bar"></div><div id="counter"></div><div id="caption" aria-live="polite"><div id="title"></div><div id="note"></div></div><button id="back"></button><button id="advance"></button></footer>
<script type="application/json" id="tour">`+safeJSON({project,chinese})+`<\/script>
<script>(`+playTour.toString()+`)()<\/script></html>`
}
