// Procedural product props. No customer images leave the page.
(() => {
 const T=window.THREE
 const {profile:p,images}=JSON.parse(document.getElementById('gp-payload').textContent)
 const photos=['cover','second','third','fourth','fifth','space'].map(k=>images[k]).filter(Boolean)
 const items=(p.items||p.industry||p.shop||'').split('\n').map(x=>x.split('|')[0].trim()).filter(Boolean)
 const kinds=[
  ['phone',/중고폰|아이폰|스마트폰|갤럭시|휴대폰|핸드폰|통신사|모바일|phone/i,0x799aca],
  ['laptop',/컴퓨터|맥북|노트북|전자제품|PC|IT서비스/i,0x8ca6bb],
  ['cup',/카페|커피|베이커리|디저트|커피숍|cafe|coffee/i,0xb78158],
  ['dryer',/미용실|헤어|이발|바버|살롱|hair/i,0xb88572],
  ['beauty',/네일|화장품|피부|뷰티|향수|코스메틱|beauty/i,0xce869e],
  ['fitness',/헬스|휘트니스|피트니스|필라테스|요가|운동|체육|gym/i,0x9ecf63],
  ['food',/식당|음식|맛집|요리|고깃집|한식|일식|중식|주점|주막|분식|레스토랑|외식/,0xdb784a],
  ['house',/펜션|건축|인테리어|숙박|부동산|주택|호텔|공간|스테이/,0x639f99],
  ['car',/자동차|중고차|세차|랩핑|카센터|렌터카|신차|모터스/,0x4287ca],
  ['bag',/의류|쇼핑|패션|가방|옷가게|잡화/,0xbe8058],
  ['camera',/사진|촬영|영상|포토|카메라/,0x698192]
 ]
 const select=text=>kinds.find(x=>x[1].test(text))
 const base=select(p.industry)||select(items.join(' '))||['brand',null,0x6a83b4]
 const kind=i=>select(p.industry)||select(items[i%items.length])||base
 const pic=i=>photos[i%photos.length]||images.logo
 const name=i=>items[i%items.length]||p.industry||p.shop||' '
 const makeCanvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h})
 function label(i,w,h,color){
  const c=makeCanvas(w,h),ctx=c.getContext('2d'),tex=new T.CanvasTexture(c)
  tex.colorSpace=T.SRGBColorSpace
  function draw(im){
   const g=ctx.createLinearGradient(0,0,w,h)
   g.addColorStop(0,'#'+color.toString(16));g.addColorStop(1,'#101623')
   ctx.fillStyle=g;ctx.fillRect(0,0,w,h)
   if(im){
    const k=Math.max(w/im.width,h/im.height)
    ctx.drawImage(im,(w-im.width*k)/2,(h-im.height*k)/2,im.width*k,im.height*k)
    const fade=ctx.createLinearGradient(0,h*.42,0,h)
    fade.addColorStop(0,'transparent');fade.addColorStop(1,'#030711ec')
    ctx.fillStyle=fade;ctx.fillRect(0,0,w,h)
   }
   ctx.fillStyle='white';ctx.textAlign='center'
   ctx.font='bold '+Math.round(Math.min(w*.13,h*.16))+'px sans-serif'
   ctx.fillText(p.shop||p.industry||'',w/2,h*.79,w*.88)
   ctx.font='bold '+Math.round(Math.min(w*.075,h*.085))+'px sans-serif'
   ctx.fillText(name(i),w/2,h*.91,w*.85);tex.needsUpdate=true
  }
  draw()
  if(pic(i)){const image=new Image();image.crossOrigin='anonymous';image.onload=()=>draw(image);image.src=pic(i)}
  return tex
 }
 function prop(i){
  const [type,,accent]=kind(i),root=new T.Group(),silver=0xc5c9d1,black=0x151a23,ivory=0xfff2df
  root.name=type
  function mesh(geo,col,x,y,z,metal=.2,rough=.33){
   const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:col,metalness:metal,roughness:rough}))
   m.position.set(x,y,z);root.add(m);return m
  }
  const box=(w,h,d,c,x=0,y=0,z=0)=>mesh(new T.BoxGeometry(w,h,d),c,x,y,z)
  const cyl=(a,b,h,c,x=0,y=0,z=0)=>mesh(new T.CylinderGeometry(a,b,h,48),c,x,y,z)
  const ring=(r,s,c,x=0,y=0,z=0)=>mesh(new T.TorusGeometry(r,s,14,60),c,x,y,z)
  const disc=(r,h,c,x,y,z)=>{const m=cyl(r,r,h,c,x,y,z);m.rotation.x=Math.PI/2;return m}
  function badge(w,h,x,y,z){
   const tex=label(i,512,Math.round(512*h/w),accent)
   const face=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex}))
   face.position.set(x,y,z);root.add(face);return face
  }
  function rounded(w,h,d,r,c){
   const a=w/2,b=h/2,s=new T.Shape()
   s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r);s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b)
   return mesh(new T.ExtrudeGeometry(s,{depth:d,bevelSize:.022,bevelThickness:.022,bevelSegments:4}),c,0,0,-d/2,.48,.24)
  }
  switch(type){
   case 'phone':
    rounded(1.22,2.48,.12,.18,accent)
    badge(1.15,2.33,0,0,.084)
    box(.34,.067,.018,black,0,1.08,.093)
    for(const [x,y] of [[.36,.98],[.36,.64],[.07,.81]]){
     disc(.155,.075,silver,x,y,-.115);disc(.137,.08,black,x,y,-.125);disc(.08,.035,0x203453,x,y,-.16)
    }
    box(.04,.34,.065,silver,.63,.3,0);break
   case 'laptop':
    box(2.58,.09,1.54,silver,0,-.78,.05);box(2.27,.018,.84,black,0,-.73,-.14)
    for(let j=0;j<5;j++)box(2.26,.015,.02,silver,0,-.716,-.48+j*.16)
    box(.89,.012,.37,0x888e98,0,-.729,.55);box(2.54,1.56,.09,silver,0,.02,-.68);badge(2.42,1.43,0,.02,-.625);break
   case 'cup':
    cyl(.78,.57,1.27,ivory,0,-.03);cyl(.71,.71,.025,0x512615,0,.614)
    ring(.745,.04,ivory,0,.618).rotation.x=Math.PI/2
    ring(.38,.095,ivory,.81,.015);cyl(1.12,.96,.12,ivory,0,-.71)
    ring(.29,.026,0xe5c092,0,.63).rotation.x=Math.PI/2
    for(let j=0;j<3;j++)mesh(new T.SphereGeometry(.14,24,12),ivory,(j-1)*.11,.633,0).scale.set(.58,.05,1.55-j*.3)
    break
   case 'dryer':
    cyl(.54,.36,1.36,accent,0,.47).rotation.z=Math.PI/2
    cyl(.32,.36,.43,black,.87,.47).rotation.z=Math.PI/2
    cyl(.44,.44,.09,black,-.7,.47).rotation.z=Math.PI/2
    cyl(.21,.17,1.33,accent,-.36,-.51).rotation.z=-.16
    box(.09,.2,.12,black,-.1,-.42);break
   case 'beauty':
    cyl(.59,.62,1.18,accent,0,-.47);cyl(.38,.53,.21,silver,0,.22)
    cyl(.28,.29,.91,black,0,.77);cyl(.296,.296,.065,0xf8d380,0,.42);break
   case 'fitness':
    cyl(.095,.095,2.65,silver).rotation.z=Math.PI/2
    for(const side of [-1,1])for(let j=0;j<3;j++)cyl(.74-j*.09,.74-j*.09,.21,j===1?accent:black,side*(.69+j*.225)).rotation.z=Math.PI/2
    break
   case 'food':
    cyl(1.03,.48,.88,ivory,0,-.24);cyl(.98,.98,.04,accent,0,.21)
    for(let j=0;j<14;j++)mesh(new T.SphereGeometry(.19,16,12),[0xa6bf55,0xe39c47,ivory][j%3],.68*Math.sin(j*2.4),.27,.68*Math.cos(j*2.4)).scale.y=.54
    for(let j=0;j<2;j++)cyl(.026,.043,2.37,0xa66c35,.48+j*.15,.58,.02).rotation.z=-1.29
    break
   case 'house':
    box(2,1.46,1.6,ivory,0,-.22);box(2.5,.12,2.1,accent,0,-1)
    for(let j of [-1,1])box(1.48,.13,1.91,accent,j*.574,.89).rotation.z=-j*.62
    box(.48,.98,.06,0x754a38,0,-.46,.8)
    for(let j of [-1,1])box(.42,.54,.06,0x344553,j*.62,-.14,.8)
    break
   case 'car':
    box(2.58,.52,1.15,accent,0,-.21);box(1.51,.48,1.03,black,-.16,.27)
    box(1.55,.09,1.08,accent,-.16,.52)
    for(let x of [-.85,.85])for(let z of [-.56,.56]){disc(.34,.2,black,x,-.41,z);disc(.19,.216,silver,x,-.41,z)}
    break
   case 'bag':
    box(1.73,1.85,.66,accent,0,-.23)
    for(let z of [-.18,.18])ring(.4,.04,ivory,0,.73,z)
    badge(1.43,1.44,0,-.22,.335);break
   case 'camera':
    box(2.12,1.38,.7,black);box(.72,.3,.55,black,0,.75)
    disc(.62,.65,accent,0,0,.55);disc(.54,.12,black,0,0,.9);disc(.38,.04,0x354f79,0,0,.98);break
   default:
    rounded(1.91,2.25,.32,.09,accent);badge(1.82,2.15,0,0,.19);badge(1.82,2.15,0,0,-.19).rotation.y=Math.PI
  }
  if(type==='cup'||type==='beauty'){
   const c=makeCanvas(512,196),x=c.getContext('2d')
   x.fillStyle=type==='cup'?'#522a18':'#fff';x.font='bold 68px sans-serif';x.textAlign='center'
   x.fillText(p.shop||p.industry,256,120,465)
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
   const wrap=type==='cup'?new T.CylinderGeometry(.71,.646,.38,44,1,true,-.81,1.62):new T.CylinderGeometry(.605,.615,.38,44,1,true,-.81,1.62)
   const logo=new T.Mesh(wrap,new T.MeshBasicMaterial({map,transparent:true}))
   logo.position.y=type==='cup'?-.03:-.47;root.add(logo)
  }
  return root
 }
 function lights(scene){
  scene.add(new T.HemisphereLight(0xf7faff,0x8f94a8,1.65))
  for(const [color,power,x,y,z] of [[0xffedda,3,4,6,4],[0xaedfff,4,-4,4,-3],[0xffffff,1,-1,0,3]]){
   const l=new T.DirectionalLight(color,power);l.position.set(x,y,z);scene.add(l)
  }
 }
 function hall(room){
  if(photos.length)return
  const bays=room.hall.bays
  lights(bays[0].slot.parent)
  bays.forEach(({slot},i)=>{
   const model=prop(i);model.position.y=1.5;model.rotation.y=(i%2?-1:1)*.72;slot.add(model)
   slot.userData.prop=model
   const base=new T.Mesh(new T.CylinderGeometry(1.45,1.5,.14,48),new T.MeshStandardMaterial({color:0x292c37}))
   base.position.y=.07;slot.add(base)
  })
  room.c.dataset.models=bays.map(x=>x.slot.userData.prop.name).join(',')
  const overlay=room.on.frame
  room.on.frame=(s,w)=>{overlay(s,w);bays.forEach(({slot},i)=>{slot.userData.prop.rotation.y=(i%2?-1:1)*.9+(s-2-i)*2})}
 }
 function setup(){
  if(p.template==='dealer-3d'||!T)return
  const by=id=>document.getElementById(id)
  const reduced=matchMedia('(prefers-reduced-motion:reduce)')
  const studio=by('glWrap'),bike=p.template==='bike'
  let videos=[...document.querySelectorAll('#cityVideo,#heroVideo,#cockpitVideo,#film .media video')]
  if(p.template==='cinematic'||bike){
   const target=bike?by('hero'):document.querySelector('main section')
   if(!target)return
   const v=document.createElement('video')
   v.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none;opacity:0'
   if(bike){v.style.zIndex=2;target.append(v)}
   else target.querySelector('img')?.after(v)
   videos=[v]
  }
  if(!videos.length)return
  const output=makeCanvas(720,720),ctx=output.getContext('2d')
  let renderer
  try{renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'})}catch{}
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.1,80),models=new Map()
  camera.position.set(0,.44,6);camera.lookAt(0,0,0);lights(scene)
  const sources=photos.slice(0,5).map(src=>{const im=new Image();im.crossOrigin='anonymous';im.src=src;return im})
  const gl=renderer?.domElement
  const surface=makeCanvas(720,720),sc=surface.getContext('2d')
  if(studio&&gl){
   studio.append(surface);surface.style.pointerEvents='none'
   by('glPoster').style.opacity='.19'
  }
  let stream
  try{stream=output.captureStream(24)}catch{}
  if(studio&&!gl){
   document.querySelector('.hero-ctas .btn-line').textContent='사진 보기'
   if(!pic(0))by('glPoster').style.background='radial-gradient(#36465e,#0e1219)'
  }
  const active=new Set(),fallback=new Map()
  function canvasInstead(v){
   if(fallback.has(v))return
   const c=makeCanvas(720,720);c.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none;z-index:'+(bike?2:0)
   v.after(c);fallback.set(v,c)
  }
  for(const v of videos){
   v.muted=true;v.playsInline=true;v.setAttribute('muted','');v.setAttribute('aria-hidden','true')
   v.onplaying=()=>{v.classList.add('ready');v.style.opacity='1'}
   if(stream){v.srcObject=stream;v.play().catch(()=>canvasInstead(v))}else canvasInstead(v)
  }
  let theta=0,tilt=0,drag=null,zoom=1,manual=false,paused=reduced.matches,ended=false
  if(studio){
   studio.onpointerdown=e=>{drag=[e.clientX,e.clientY];studio.setPointerCapture(e.pointerId)}
   studio.onpointermove=e=>{if(!drag)return;theta+=(e.clientX-drag[0])*.017;tilt=T.MathUtils.clamp(tilt+(e.clientY-drag[1])*.01,-1,1);drag=[e.clientX,e.clientY];manual=true}
   studio.onpointerup=studio.onpointercancel=()=>{drag=null}
   studio.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){theta+=e.key==='ArrowRight'?.35:-.35;manual=true;e.preventDefault()}}
   document.querySelectorAll('[data-orbit]').forEach(b=>b.addEventListener('click',()=>{
    const k=b.dataset.orbit
    if(k==='reset'){zoom=1;theta=tilt=0;manual=false}
    if(k.startsWith('pitch')){tilt=T.MathUtils.clamp(tilt+(k==='pitch-up'?.25:-.25),-1,1);manual=true}
    if(k.startsWith('zoom'))zoom=T.MathUtils.clamp(zoom+(k==='zoom-in'?.2:-.2),1,2)
    by('zoomRead').textContent=Math.round(zoom*100)+'%'
   }))
   document.querySelector('.studio-title').textContent='돌려보세요'
   by('orbitHint').textContent='좌우로 드래그해 모형을 돌려보세요'
   by('angleRead').parentElement.append('°')
   studio.setAttribute('aria-label',p.industry+' 입체 모형 · 드래그 또는 방향키로 회전')
  }
  const button=by('play')
  if(button){button.textContent=paused?'▶ 재생':'Ⅱ 일시정지';button.onclick=()=>{paused=!paused;button.textContent=paused?'▶ 재생':'Ⅱ 일시정지'}}
  function skip(){
   ended=true;by('skip').hidden=true
   for(const v of videos){v.hidden=true;fallback.get(v)?.remove();v.srcObject=null}
   stream?.getTracks().forEach(t=>t.stop());renderer?.dispose()
  }
  if(bike){by('skip').hidden=false;by('skip').textContent='건너뛰기';by('skip').onclick=skip;if(paused)return skip()}
  let last=0,elapsed=0,current,raf=0
  function draw(now){
   if(ended||!active.size||document.hidden){raf=0;return}
   raf=requestAnimationFrame(draw)
   if(now-last<41)return
   const dt=Math.min(100,now-last);last=now
   if(!paused)elapsed+=dt
   if(bike&&elapsed>3300)return skip()
   const viewing=studio&&active.has(studio)&&gl
   const target=viewing?studio:videos.find(v=>active.has(v))
   if(!target)return
   const ratio=Math.max(.4,Math.min(2.5,target.clientWidth/Math.max(1,target.clientHeight)))
   const size=target.clientWidth>1050?1280:840
   const w=Math.round(size*Math.min(1,ratio)),h=Math.round(size/Math.max(1,ratio))
   const plane=viewing?surface:output,pen=viewing?sc:ctx
   if(plane.width!==w||plane.height!==h){plane.width=w;plane.height=h}
   if(gl&&(gl.width!==w||gl.height!==h)){renderer.setSize(w,h,false);camera.aspect=ratio;camera.updateProjectionMatrix()}
   const phase=elapsed/4400
   const index=viewing?Number(studio.dataset.product||0):p.template==='detailing'?Number(target.dataset.scene||0):Math.floor(phase)%Math.max(1,Math.min(5,Math.max(items.length,photos.length)))
   const [type,,accent]=kind(index)
   const bg=new T.Color(accent)
   const grad=pen.createRadialGradient(w*.6,h*.42,0,w*.5,h*.5,Math.max(w,h)*.73)
   grad.addColorStop(0,'#'+bg.getHexString());grad.addColorStop(1,'#080c14')
   pen.fillStyle=grad;pen.fillRect(0,0,w,h)
   const im=sources[index%sources.length]
   if(im?.naturalWidth){
    const k=Math.max(w/im.width,h/im.height)
    pen.globalAlpha=gl ? .22 : .83;pen.drawImage(im,(w-im.width*k)/2,(h-im.height*k)/2,im.width*k,im.height*k);pen.globalAlpha=1
   }
   if(gl){
    if(!models.has(index))models.set(index,prop(index))
    const model=models.get(index)
    if(current!==model){if(current)scene.remove(current);scene.add(model);current=model}
    const angle=viewing?(manual?theta:(paused?0:elapsed*.00032)+Number(studio.dataset.turn||0)):phase*2*Math.PI+.34
    if(viewing&&!manual)theta=angle
    model.rotation.set(viewing?tilt:Math.sin(phase*3)*.12,angle,.045*Math.cos(phase*3))
    model.scale.setScalar(Math.min(1,ratio*1.04)*(viewing?zoom:.96+.065*Math.sin(phase*3)))
    model.position.y=viewing&&ratio<.8?-.23:viewing?0:.16+.07*Math.sin(phase*6)
    const shade=pen.createRadialGradient(0,0,1,0,0,w*.34)
    shade.addColorStop(0,'#0008');shade.addColorStop(1,'#0000')
    pen.save();pen.translate(w*.5,h*(.5+.35*Math.min(1,ratio)));pen.scale(1,.14);pen.fillStyle=shade;pen.fillRect(-w,-w,2*w,2*w);pen.restore()
    renderer.render(scene,camera);pen.drawImage(gl,0,0)
    target.dataset.angle=angle.toFixed(3)
    if(viewing)by('angleRead').textContent=Math.round((angle*180/Math.PI%360+360)%360)
   }else{
    pen.fillStyle='#fff';pen.font='bold '+Math.round(w*.065)+'px sans-serif';pen.textAlign='center'
    pen.fillText(name(index),w/2,h*.38,w*.85)
    pen.fillRect(w*.18,h*.42,w*.64*(phase%1),3)
   }
   target.dataset.model=gl?type:'photo';target.dataset.frames=String((+target.dataset.frames||0)+1)
   if(!viewing)for(const c of fallback.values()){if(c.width!==w||c.height!==h){c.width=w;c.height=h}c.getContext('2d').drawImage(output,0,0)}
  }
  const resume=()=>{if(!raf&&!ended&&active.size&&!document.hidden)raf=requestAnimationFrame(draw)}
  const observer=new IntersectionObserver(entries=>{for(const e of entries)e.isIntersecting?active.add(e.target):active.delete(e.target);resume()})
  for(const v of [...videos,...(studio?[studio]:[])])observer.observe(v)
  document.addEventListener('visibilitychange',resume)
  addEventListener('pagehide',e=>{if(!e.persisted){ended=true;observer.disconnect();stream?.getTracks().forEach(t=>t.stop());renderer?.dispose()}})
 }
 window.gpIndustry={hall}
 addEventListener('DOMContentLoaded',()=>requestAnimationFrame(()=>requestAnimationFrame(setup)))
})()
