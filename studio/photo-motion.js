// Work with the catalogue's own image slots. Never manufacture unseen product angles.
;(()=>{
 const {profile:p,images}=JSON.parse(document.getElementById('gp-payload').textContent)
 const keys=['cover','second','third','fourth','fifth','space'].filter(k=>images[k])
 if(!keys.length)return
 const first=p.treatment?.[keys[0]]
 const hex=first?.color||'8194aa',rgb=[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16))
 const swatch=rgb.map(v=>Math.round(v*.68+78)).join(',')
 const bg='radial-gradient(ellipse at 66% 39%,rgb('+rgb.map(v=>Math.round(v*.45+17)).join(',')+'),#191b21 62%,#090a0e)'
 const reduce=matchMedia('(prefers-reduced-motion:reduce)')
 function start(){
  const style=document.createElement('style')
  style.textContent=`
   :root{overflow-x:clip;--gp-tone:#${hex};--gp-highlight:rgb(${swatch});--gp-stage:${bg}}
   img.gp-isolated{object-fit:contain!important;padding:clamp(8px,3vw,50px);box-sizing:border-box;background:var(--gp-stage)}
   img.gp-photo{transition:scale .7s ease}
   @media(hover:hover) and (prefers-reduced-motion:no-preference){img.gp-photo:hover{scale:1.028}}
   .gp-film{background:var(--gp-stage);overflow:hidden}
   .gp-film img.gp-isolated{padding:0;background:none;filter:drop-shadow(0 22px 17px #0005)}
   #glPoster.gp-film img{object-fit:contain!important;padding:13vh 10vw}
   #gpContact summary::marker{color:var(--gp-highlight)}
   .gp-hero.gp-isolated{object-fit:contain!important;background:none!important;padding:7vh 5vw 9vh 38vw!important;filter:drop-shadow(0 25px 20px #0007)}
   @media(max-width:760px){.gp-hero.gp-isolated{padding:8vh 5vw 28vh!important}#glPoster.gp-film img{padding:22vh 9vw 19vh 3vw}}
   @media(prefers-reduced-motion:reduce){.gp-photo{transition:none!important}}
  `
  document.head.append(style)
  const $=s=>document.querySelector(s)
  const known=new Map(keys.map(k=>[images[k],k]))
  const tagged=new Set()
  function tag(img){
   const k=known.get(img.getAttribute('src'))
   if(!k)return
   img.classList.add('gp-photo')
   img.classList.toggle('gp-isolated',!!p.treatment?.[k]?.cut)
   tagged.add(img)
  }
  document.querySelectorAll('img').forEach(tag)
  const watch=new MutationObserver(list=>{
   for(const event of list){
    if(event.type==='attributes')tag(event.target)
    for(const node of event.addedNodes)if(node.nodeType===1){
     if(node.matches('img'))tag(node);else node.querySelectorAll('img').forEach(tag)
    }
   }
   for(const el of tagged)if(!el.isConnected)tagged.delete(el)
  })
  watch.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['src']})
  const hero=$('#layerCity img')||$('#win img')||$('main section img.gp-photo')||$('img.gp-photo')
  if(p.template==='hair'&&hero?.classList.contains('gp-isolated')){
   hero.parentElement.style.overflow='hidden'
   hero.parentElement.style.background=bg
   style.append('main section:first-child img.hero-zoom.gp-isolated{padding:2vh 6vw 36vh;animation:none;background:none;min-height:550px}main section:first-child h1{font-size:clamp(26px,4vw,49px)}')
  }
  if(hero)hero.dataset.productMotion='active'
  if(p.template==='supercar'){
   style.append(':root{--accent:var(--gp-highlight)}.hero-model{max-width:14ch}.hero-lede{color:var(--gp-highlight)}.hero-phase{pointer-events:none}.hero-ctas{pointer-events:auto}.hero-phase .hero-ctas button{max-width:42vw}.angle-read,.angle-sub,#angleRead{display:none}#glPoster{opacity:1}.studio-title{font-size:clamp(22px,3vw,44px)}@media(max-width:760px){#anno{display:none}}')
   for(const el of document.querySelectorAll('#layerCity,#layerCar,#glPoster')){
    el.classList.add('gp-film')
    if(el.id!=='glPoster')el.querySelector('img').classList.add('gp-hero')
   }
   $('.hero-ctas .btn-line').textContent='제품 보기'
   $('.studio-title').textContent=keys.length>1?'제품 사진':'제품 자세히 보기'
   $('#orbitHint').textContent=keys.length>1?'좌우로 밀어 사진을 넘기세요':'＋ 버튼으로 확대해 보세요'
   $('#glWrap').setAttribute('aria-label','제품 사진 확대 보기')
   document.querySelectorAll('[data-orbit^=pitch],.angle-sub').forEach(x=>x.style.display='none')
   document.querySelectorAll('[data-view]').forEach((x,i)=>{x.style.display=i<keys.length?'':'none'})
   const marker=$('#angleRead')?.parentElement
   if(marker)marker.style.display='none'
   const labels=document.querySelectorAll('#nav a,footer a')
   for(const a of labels)if(a.getAttribute('href')==='#studio')a.textContent='제품 사진'
   const poster=$('#cockpitPoster')
   if(poster&&first?.cut)poster.parentElement.classList.add('gp-film')
  }
  if(p.template==='detailing'){
   const video=$('#film video'),pic=new Image()
   pic.className='gp-hero';pic.alt=p.shop;pic.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:cover'
   video.parentElement.classList.add('gp-film');video.after(pic);video.hidden=true
   const update=()=>{pic.src=video.getAttribute('poster')||images[keys[0]];tag(pic);pic.animate([{opacity:.52},{opacity:1}],{duration:reduce.matches?0:300})}
   new MutationObserver(update).observe(video,{attributes:true,attributeFilter:['poster']});update()
   style.append('#gpContact{bottom:12px}#film .media{position:absolute;inset:0;width:100%;height:100%;transform:none;mask-image:none;-webkit-mask-image:none}#film .copy{max-width:48vw}#film .copy h1{font-size:clamp(30px,5vw,76px)}@media(max-width:760px){#film .copy{max-width:90vw}}')
  }
  let scheduled=false
  function update(){
   scheduled=false
   for(const img of tagged){
    if(!img.isConnected)continue
    const r=img.getBoundingClientRect()
    if(r.bottom<0||r.top>innerHeight||r.height<95||r.width<100)continue
    const track=img.closest('#top,#film,header.hero-scroll')||(p.template==='cinematic'?img.closest('section')?.parentElement:null)
    const progress=track&&track.offsetHeight>innerHeight*1.35?-track.getBoundingClientRect().top/(track.offsetHeight-innerHeight):null
    const ratio=Math.min(1,Math.max(-1,progress===null?(innerHeight-r.top-r.bottom)/(innerHeight+r.height):progress*2-1))
    img.style.translate=reduce.matches||!img.classList.contains('gp-isolated')?'none':'0 '+(ratio*2.6).toFixed(2)+'%'
    if(img===hero||img.classList.contains('gp-hero'))img.style.scale=reduce.matches?'1':String(1.008+.052*(ratio+1))
   }
  }
  function queue(){if(!scheduled){scheduled=true;requestAnimationFrame(update)}}
  addEventListener('scroll',queue,{passive:true});addEventListener('resize',queue);reduce.addEventListener('change',queue)
  update()
  if(hero&&!reduce.matches)hero.animate([{opacity:.2,scale:'.97'},{opacity:1,scale:hero.style.scale||'1'}],{duration:900,easing:'cubic-bezier(.2,.7,.3,1)'})
  document.documentElement.dataset.photoStudio=first?.cut?'isolated':'preserved'
 }
 addEventListener('DOMContentLoaded',()=>requestAnimationFrame(()=>requestAnimationFrame(start)))
})()
