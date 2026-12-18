// A fictional project board. The same four stills are used in both the
// viewer and the editable example. Each pin points at a control in the image.
export function projectShot(canvas, step, chinese) {
  const t = (en,zh) => chinese ? zh : en
  canvas.width=1280
  canvas.height=800
  const c=canvas.getContext('2d')
  const ink='#152f30', soft='#597374', white='#fff', paper='#f4f7f5'
  function box(x,y,w,h,r,fill) {
    c.fillStyle=fill
    c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
  }
  function type(value,x,y,size,weight=500,fill=ink,align='left'){
    c.font=weight+' '+size+'px Arial, "Noto Sans CJK SC", "Microsoft YaHei", sans-serif'
    c.fillStyle=fill;c.textAlign=align;c.fillText(value,x,y)
  }
  function buttonFace(label,x,y,w){
    box(x,y,w,76,18,ink)
    type(label,x+26,y+49,29,650,white)
  }
  function cover(x,y,w,h,i){
    const [bg,light,dark,disc]=[
      ['#90d3cc','#d7f4ca','#216962','#fbf5ca'],
      ['#ddd3fb','#c1b1ee','#6654a6','#fff6d8'],
      ['#ffca95','#ff995d','#ce5748','#fff2bf']
    ][i]
    c.save();c.translate(x,y);c.scale(w/360,h/200)
    c.beginPath();c.roundRect(0,0,360,200,20);c.clip()
    box(0,0,360,200,0,bg)
    if(i===1) {
      for(let j=0;j<6;j++){
        c.beginPath();c.arc(135,211,191-j*31,0,Math.PI*2)
        c.fillStyle=[light,dark,bg][j%3];c.fill()
      }
      box(265,32,61,61,31,disc)
    }else{
      box(i?73:228,31,88,88,44,disc)
      for(let j=0;j<3;j++){
        c.beginPath();c.moveTo(0,200)
        for(let k=0;k<=361;k+=2) c.lineTo(k,114+j*34+32*Math.sin(k/67+j*1.1+i))
        c.lineTo(360,200)
        c.fillStyle=[light,dark,ink][j];c.fill()
      }
    }
    c.restore()
  }
  function face(x,y,initial='A',background='#ffddad'){
    box(x,y,48,48,24,background);type(initial,x+24,y+33,23,650,ink,'center')
  }
  function nav(title){
    box(0,0,1280,800,0,paper)
    box(0,0,1280,100,0,white)
    box(60,28,44,44,14,ink)
    box(69,48,7,15,3,'#c3fda8');box(80,40,7,23,3,'#c3fda8');box(91,36,6,27,3,'#c3fda8')
    type('Daymark',121,63,35,700)
    type('/',318,62,32,400,'#a4b4b6')
    type(title,354,61,28,600,soft)
    face(1160,26)
  }
  const projects=t('Projects','项目'), launch=t('Product launch','产品发布'), name=t('Spring launch','春季新品发布')
  nav(step===0?projects:step===3?name:t('New project','新建项目'))
  if(step===0||step===1) {
    const first=step===0
    type(first?t('My projects','我的项目'):t('Choose a template','选择模板'),60,213,53,700)
    type(first?t('3 active projects','3 个进行中的项目'):t('Start with a ready-made task list','选择一个模板，自动添加任务清单'),62,273,30,400,soft)
    if(first)buttonFace(t('+ New project','＋ 新建项目'),935,152,283)
    const names=first?[t('Brand refresh','品牌升级'),t('Design sprint','设计冲刺'),t('Team offsite','团队活动')]:
      [launch,t('Design review','设计评审'),t('Weekly plan','每周计划')]
    names.forEach((title,i)=>{
      const x=60+i*397
      box(x,332,365,377,26,white)
      cover(x+14,346,337,183,first?i:2-i)
      type(title,x+23,590,33,650)
      if(first){
        type([t('8 tasks','8 个任务'),t('6 tasks','6 个任务'),t('4 tasks','4 个任务')][i],x+24,650,26,400,soft)
        face(x+270,615,'A')
        face(x+300,615,'J','#c5e8dd')
      }else{
        box(x+22,618,320,65,13,'#e6f1ec')
        type(t('Use template','使用模板'),x+43,661,27,650)
        type('→',x+287,661,30)
      }
    })
  }else if(step===2){
    type(t('Review project','确认项目信息'),60,209,51,700)
    box(62,266,1156,456,28,white)
    cover(100,308,411,243,2)
    type(launch,103,612,33,700)
    type(t('Includes 3 starter tasks','包含 3 个初始任务'),103,659,26,400,soft)
    type(t('Project name','项目名称'),570,337,27,600,soft)
    box(570,360,591,84,15,paper)
    type(name,593,414,32,600)
    type(t('Visibility','可见范围'),570,498,27,600,soft)
    type(t('Project members only','仅项目成员可见'),570,548,30,600)
    buttonFace(t('Create project','创建项目'),878,602,286)
  }else{
    box(59,135,1160,77,17,'#d6f2df')
    type(t('✓   Project created','✓   项目已创建'),86,185,29,650,'#16654b')
    type(name,59,308,53,700)
    type(t('3 tasks  /  Board view','3 个任务  /  看板视图'),63,362,28,400,soft)
    const columns=[t('To do','待办'),t('In progress','进行中'),t('Done','已完成')]
    const tasks=[t('Write release notes','撰写发布说明'),t('Design the banner','设计宣传图'),t('Set launch date','确定发布日期')]
    columns.forEach((title,i)=>{
      const x=60+397*i
      box(x,419,365,292,23,'#e8eeeb')
      box(x+23,456,15,15,8,['#aa84e4','#ff9652','#32a57c'][i])
      type(title,x+54,474,29,650)
      box(x+16,506,333,184,15,white)
      type(tasks[i],x+34,568,27,600)
      face(x+35,607,['J','L','A'][i],['#c5e8dd','#e7dafa','#ffddad'][i])
    })
  }
}

export function projectExample(chinese, create=()=>document.createElement('canvas')){
  const tr=(en,zh)=>chinese?zh:en
  const rows=[
    [1127,190,tr('Start a project','新建项目'),tr('New project','新建项目'),tr('Click the purple dot on New project.','点击「新建项目」上的紫色圆点。')],
    [371,650,tr('Choose a template','选择模板'),tr('Use template','使用模板'),tr('Pick Product launch to start with a task list.','选择「产品发布」模板，带入任务清单。')],
    [1101,640,tr('Confirm the details','确认项目信息'),tr('Create project','创建项目'),tr('The name is filled in. See what the team board will look like.','已填好项目名称。点击「创建项目」查看看板效果。')],
    [0,0,tr('Your board is ready','查看项目看板'),'',tr('This is the final screenshot. No project was created.','演示到此结束。这是结果截图，没有创建真实项目。')]
  ]
  return {format:'reelstep/1',title:tr('How to create a project','如何创建项目'),color:'#7452ed',
    scenes:rows.map(([x,y,title,label,note],i)=>{
      const canvas=create()
      projectShot(canvas,i,chinese)
      return {id:'project'+i,title,note,image:canvas.toDataURL('image/jpeg',.94),masks:[],
        pins:label?[{x:x/1280,y:y/800,label,to:'next'}]:[]}
    })}
}
