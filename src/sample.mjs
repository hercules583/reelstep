// The fictional Drift app is painted locally. No sample images or fonts to fetch.
export function sampleArt(canvas, step, chinese = false) {
  const t = (en, zh) => chinese ? zh : en
  canvas.width = 1440
  canvas.height = 900
  const c = canvas.getContext('2d')
  let seed = 42
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  function box(x,y,w,h,r,color) {
    c.beginPath(); c.roundRect(x,y,w,h,r); c.fillStyle = color; c.fill()
  }
  function circle(x,y,r,color) {
    c.fillStyle = color; c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fill()
  }
  function text(s,x,y,size,weight=500,color='#fff',align='left') {
    c.fillStyle = color; c.font = weight+' '+size+'px "Arial", sans-serif'
    c.textAlign = align; c.fillText(s,x,y)
  }
  function stroke(coords, color, width) {
    c.strokeStyle=color; c.lineWidth=width; c.lineJoin='round'; c.lineCap='round'
    c.beginPath()
    coords.forEach(([x,y],i) => i ? c.lineTo(x,y) : c.moveTo(x,y))
    c.stroke()
  }
  function sky(theme) {
    const fog = theme === 2
    const shades = [
      ['#514a94','#a571a9','#f78e79','#ffb56e','#ffe2ac'],
      ['#1b2259','#444a93','#937fbf','#e9aac4','#ffdcc0'],
      ['#0d3f55','#298080','#71a99e','#b9d3b9','#ffe5ae']
    ][theme]
    const g = c.createLinearGradient(0,0,0,570)
    shades.forEach((s,i)=>g.addColorStop(i/4,s))
    box(0,0,1440,900,0,g)
    for(let i=0;i<170;i++) circle(random()*1440,random()*315,random()*1.8,'#fff9')
    const halo = c.createRadialGradient(973,366,85,973,366,315)
    halo.addColorStop(0,'#ffe39444'); halo.addColorStop(1,'#ffc47900')
    box(620,0,780,700,0,halo)
    circle(973,366,113,theme ? '#fff4d9' : '#ffeab2')
    for (let i=0;i<46;i++) {
      const x=random()*1450-80, y=230+random()*240
      box(x,y,random()*250+22,random()*6+1,4,'#fff1c433')
    }
    const ridges = [
      [440,350,390,416,457,383,411,390,466,426,378,363,428,392,293,326],
      [428,462,419,450,380,418,441,470,486,440,461,431,374,408,393,359],
      [402,459,485,468,441,484,498,532,487,498,530,491,446,454,388,372],
      [470,476,509,533,550,502,526,553,544,587,561,491,513,478,417,475],
      [470,501,537,568,560,622,588,580,644,608,580,577,552,510,545,475],
      [590,623,656,674,631,686,699,729,681,676,638,666,644,596,600,537],
      [710,747,738,750,804,778,810,784,751,787,785,764,727,708,630,651]
    ]
    const rock = fog ? ['#81aba2','#5c9592','#427d80','#25606a','#224b5b','#183544','#0c2433'] :
      theme ? ['#ab87aa','#886e9f','#605785','#453f75','#342f59','#1c203c','#13172b'] :
        ['#ea8780','#d26d7a','#aa5776','#834a72','#583961','#35284b','#201d37']
    ridges.forEach((line,k)=>{
      c.beginPath();c.moveTo(-1,901)
      for(let x=0;x<=1440;x+=2) {
        const i = Math.min(14, Math.floor(x/96)), f=x/96-i
        const y=line[i]*(1-f)+line[i+1]*f + 6*Math.sin(x/15+k)+Math.sin(x/4)*2+9*random()
        c.lineTo(x,y)
        if(k>=4 && random()<.36) {
          const h = (random() * 26+4) * (k-3)
          for(let j=0;j<4;j++) {
            c.lineTo(x-h*(.13-j*.021),y-h*j*.18)
            c.lineTo(x,y-h*(.44+j*.18))
            c.lineTo(x+h*(.13-j*.021),y-h*j*.18)
          }
          c.lineTo(x,y)
        }
      }
      c.lineTo(1441,901);c.fillStyle=rock[k];c.fill()
    })
    for (let i=0; i<7; i++) {
      const x=700+random()*155,y=260+random()*108,w=3+random()*9
      stroke([[x-w,y-w*.55],[x-2,y-1],[x,y+3],[x+3,y-2],[x+w,y-w*.45]],'#482d50',2.2)
    }
    const shade = c.createLinearGradient(0,100,0,900)
    shade.addColorStop(0,'#10112200');shade.addColorStop(.45,'#13132811');shade.addColorStop(1,'#0c0d20fa')
    box(0,0,1440,900,0,shade)
    for(let i=0;i<42000;i++) box(random()*1440,random()*900,1,1,0,random()<.5?'#ffffff20':'#170d231c')
  }
  const library = step === 3
  if (library) box(0,0,1440,900,0,'#171727')
  else sky(step === 2 ? 1 : 0)
  box(0,0,1440,112,0,'#100d211c')
  for (let i=0;i<3;i++) stroke([[63+i*12,72],[78+i*12,40]],'#fff',7)
  text('Drift',123,69,36,700)
  text(t('Discover','探索'),582,65,25,600,library?'#c8c5df':'#fff','center')
  text(t('My mixes','我的混音'),792,65,25,600,library?'#fff':'#e4dcef','center')
  box(library?773:564,84,36,4,2,'white')
  circle(1350,56,27,'#ffdcbb')
  text('J',1350,65,24,700,'#563a63','center')
  if (library) {
    text(t('My mixes','我的混音'),80,219,60,700)
    text(t('Your collection of personal soundscapes','你收藏的声音风景'),82,271,26,400,'#bbb8d1')
    for(let i=0;i<3;i++){
      const x=80+i*436
      c.save(); c.beginPath(); c.roundRect(x,330,406,278,20); c.clip()
      c.translate(x,330); c.scale(406/1440,278/900); sky([1,2,0][i]); c.restore()
      text([t('Dusk & rain','暮色微雨'),t('Quiet woods','林间小憩'),t('Last light','落日余晖')][i],x,668,31,600)
      text([t('Rain · Wind','雨声 · 风声'),t('Birdsong · Creek','鸟鸣 · 溪流'),t('Wind · Pines','风声 · 松林')][i],x,710,23,400,'#afacc5')
    }
    box(81,786,289,64,32,'#f5f0ff')
    text(t('Back to Discover','返回探索'),225,827,23,700,'#261d39','center')
    return
  }
  text(t('S O U N D S C A P E     /     0 4','声 景 系 列     /     0 4'),81,489,19,700)
  text(step===2?t('Dusk & rain','暮色微雨'):t('Last light','落日余晖'),76,596,93,700)
  text(step===2?t('Soft rain over a mountain breeze','薄雾山间，细雨和风'):t('A slow evening in the mountains','在群山间，听风入夜'),82,651,29,400,'#fff3f6')
  box(78,740,1284,102,51,'#ffffff1e')
  circle(139,791,33,'#ffffff')
  box(129,778,7,26,2,'#29253f'); box(142,778,7,26,2,'#29253f')
  for(let i=0;i<80;i++){
    const h=4+random()*33*(.6+.4*Math.sin(i*.3))
    box(207+i*7.5,791-h/2,3,h,1.5,i<38?'#fff':'#ffffff66')
  }
  text('12:04',849,800,22,500,'#eee8ff')
  box(1044,757,286,68,34,'#faf6ff')
  const mix = step===2?t('Save mix','保存混音'):t('Open mixer','打开混音器')
  for(let i=0;i<3;i++){
    stroke([[1085,781+10*i],[1116,781+10*i]],'#262138',3)
    circle(i%2?1107:1093,781+i*10,4,'#262138')
  }
  text(mix,1138,800,25,700,'#262138')
  if(step===1){
    box(0,0,1440,900,0,'#13142a50')
    box(852,172,500,535,31,'#1f1c35fa')
    text(t('Sound mixer','混音器'),901,254,39,700)
    ;[t('Wind','风声'),t('Rain','雨声'),t('Forest','森林')].forEach((name,i)=>{
      const y=336+i*125
      text(name,903,y,28,500)
      box(904,y+37,394,6,3,'#5e5a73');box(904,y+37,[192,0,82][i],6,3,'#d1baff')
      circle([1096,904,986][i],y+40,10,'white')
      box(1236,y-30,62,36,18,i===1?'#69677e':'#c3a2ff')
      circle(i===1?1254:1280,y-12,13,'white')
    })
  }
}

export function sample(chinese) {
  const titles = chinese ? ['打开混音器','加一点雨声','保存混音','查看收藏'] :
    ['Open the mixer','Add some rain','Save your mix','Find your mixes']
  const notes = chinese ?
    ['用山间晚风做底，调一段自己的环境音。','打开雨声，让它和松林里的风声混在一起。','把这段声音存到「我的混音」里。','下次直接从这里播放，也可以回到探索页。'] :
    ['Start with a mountain breeze and make it yours.','Switch on rain to layer it over the wind in the pines.',
     'Keep this soundscape in your personal collection.','Play your new mix anytime, or return to Discover.']
  const labels = chinese ? ['打开混音器','开启雨声','保存混音','重新体验'] :
    ['Open mixer','Turn on rain','Save mix','Try again']
  return {format:'reelstep/1', title:chinese?'Drift · 定制环境音':'Drift · A personal soundscape',color:'#7452ed',
    scenes: titles.map((title,i)=>{
      const canvas=document.createElement('canvas')
      sampleArt(canvas,i,chinese)
      const pins=[{x:[1302,1277,1302,345][i]/1440, y:[790,449,790,819][i]/900, to:'next', label:labels[i]}]
      if(i===0)pins.push({x:868/1440,y:56/900,to:'drift3',label:chinese?'直接查看收藏':'Go to my mixes'})
      return {title, id:'drift'+i, note:notes[i], image:canvas.toDataURL('image/jpeg',.91), masks:[], pins}
    })}
}
