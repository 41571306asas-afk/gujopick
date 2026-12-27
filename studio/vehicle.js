// The media below is a design demonstration, never a claim about a seller's inventory.
if(pBiz.originalMotion){
 const movie=(id,a,b,track)=>{
  const video=id==='video'?document.querySelector('#film video'):document.getElementById(id)
  if(!video||!track)return
  video.src=matchMedia('(orientation: portrait)').matches?b:a
  video.muted=true;video.playsInline=true;video.preload='metadata'
  let pending=false
  const seek=()=>{
   pending=false
   if(!Number.isFinite(video.duration)||video.seeking)return
   const r=track.getBoundingClientRect()
   const t=Math.min(1,Math.max(0,-r.top/Math.max(1,r.height-innerHeight)))*(video.duration-.04)
   if(Math.abs(t-video.currentTime)>.045)video.currentTime=t
  }
  const update=()=>{if(!pending){pending=true;requestAnimationFrame(seek)}}
  video.addEventListener('loadedmetadata',seek);video.addEventListener('seeked',update)
  video.addEventListener('loadeddata',()=>{video.classList.add('ready');video.style.opacity='1'})
  addEventListener('scroll',update,{passive:true});addEventListener('resize',update)
 }
 const hint=document.createElement('small')
 hint.textContent='차량 연출 예시'
 hint.style.cssText='position:fixed;left:12px;bottom:12px;color:white;background:#111b;z-index:90;padding:5px 10px'
 document.body.append(hint)
 if(gpFrame.id==='15')movie('video','/forge13.mp4','/g63-mobile.mp4',document.getElementById('film'))
 if(gpFrame.id==='16'){
  const src=/*SOURCES*/
  movie('heroVideo',src.hero,src.heroP,document.getElementById('top'))
  movie('cityVideo',src.city,src.cityP,document.getElementById('top'))
  movie('cockpitVideo',src.drive,src.driveP,document.getElementById('cockpit'))
  const studioEl=document.getElementById('studio')
  const clamp=(v,a,b)=>Math.max(a,Math.min(v,b))
  let paint,hex='#e86b22'
  window.__velora={studioEl,initialHex:hex,getSelectedHex:()=>hex,setPaintTarget:t=>paint=t,clamp,lerp:(a,b,t)=>a+(b-a)*t,ease:t=>t*t*(3-2*t),reduced:matchMedia('(prefers-reduced-motion:reduce)').matches,topOf:e=>e.getBoundingClientRect().top+scrollY,heightOf:e=>e.offsetHeight,vh:()=>innerHeight,pinProgress:e=>clamp(-e.getBoundingClientRect().top/Math.max(1,e.offsetHeight-innerHeight),0,1)}
  const credit=document.createElement('p')
  credit.textContent='3D · Lamborghini Huracan Evo by Apple · CC BY 4.0 · ZeroXR 경유, 경량화'
  gpContacts.append(credit)
  const box=document.getElementById('swatches')
  for(const [name,color] of [['오렌지','#e86b22'],['화이트','#fbfbfb'],['블루','#176bd2'],['블랙','#101116'],['레드','#d23434']]){
   const b=document.createElement('button');b.type='button';b.title=name;b.setAttribute('aria-label',name)
   b.style.cssText='height:29px;width:29px;border-radius:50%;border:2px solid #aaa;background:'+color
   b.onclick=()=>{hex=color;paint?.set(color);window.dispatchEvent(new Event('velora:paint'))}
   box.append(b)
  }
  /*CAR3D*/
 }
}
