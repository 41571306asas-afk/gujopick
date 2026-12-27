(()=>{
 if(window!==window.top||document.querySelector('gp-quick'))return
 const host=document.createElement('gp-quick')
 document.body.append(host)
 const root=host.attachShadow({mode:'open'})
 const links=[
 ['AI 무료진단','/diagnosis','M10 3Q10 12 2 12Q10 12 10 21Q10 12 18 12Q10 12 10 3M19 2V8M16 5H22'],
 ['전화','tel:07080271512','M3 4L8 3L10 8L7 10Q9 15 14 17L16 14L21 16L20 21C11 22 2 13 3 4Z'],
 ['포트폴리오','/portfolio','M3 6H21V21H3ZM8 6V3H16V6M3 11H21M10 11V13H14V11'],
 ['상담문의','/contact','M4 4H20Q22 4 22 7V15Q22 18 19 18H11L5 22V18H4Q2 18 2 15V7Q2 4 4 4ZM7 11H7.1M12 11H12.1M17 11H17.1'],
 ['홈','/','M2 11L12 3L22 11M5 9V21H10V15H14V21H19V9']
 ]
 root.innerHTML=`<style>
 :host{all:initial;position:fixed;z-index:39;right:14px;top:48%;transform:translateY(-50%);font-family:Pretendard,"Apple SD Gothic Neo",sans-serif;color:#172339}
 :host([hidden]){display:none}
 nav{padding:6px;background:#fffffff7;border-radius:36px;box-shadow:0 6px 32px #0e275322,0 0 0 1px #15214b0a;display:grid;gap:3px}
 a,button{border:0;text-decoration:none;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;line-height:1.2;font-family:inherit;font-size:11px;font-weight:700;letter-spacing:-.06em;color:inherit;transition:.2s;width:64px;height:60px;border-radius:32px}
 a:first-child,button{background:#205ef4;color:white}a:nth-child(4){background:#fff06d}a:hover,a:focus-visible{background:#13234c;color:#fff;transform:translateY(-2px)}
 button{display:none;cursor:pointer}svg{width:22px;height:22px}
 @media(max-width:1170px),(max-height:690px){
 :host{top:auto;bottom:calc(100px + env(safe-area-inset-bottom));right:0;transform:none}
 button{display:flex;width:32px;height:54px;letter-spacing:0;writing-mode:vertical-rl;border-radius:14px 0 0 14px;box-shadow:0 5px 22px #00114030;margin-left:auto}
 nav{display:none;margin-bottom:8px}nav.open{display:grid;margin-right:8px;max-height:calc(100dvh - 190px);overflow:auto}
 a{height:52px}
 }
 </style><nav aria-label="빠른 메뉴" id="quick">${links.map(([t,url,d])=>`<a href="${url}" title="${t==='전화'?'070-8027-1512':t}"><svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="${d}"/></svg>${t}</a>`).join('')}</nav><button aria-label="빠른 메뉴" aria-controls="quick" aria-expanded="false">메뉴</button>`
 const btn=root.querySelector('button'),menu=root.querySelector('nav')
 function toggle(open){menu.classList.toggle('open',open);btn.setAttribute('aria-expanded',open);btn.textContent=open?'닫기':'메뉴'}
 btn.onclick=()=>toggle(!menu.classList.contains('open'))
 menu.onclick=()=>toggle(false)
 function visibility(){host.hidden=/^#\/(admin|my|login|signup|auth)/.test(location.hash)||location.hostname.startsWith('me.')}
 visibility();addEventListener('hashchange',visibility)
 document.addEventListener('click',e=>{
  if(e.target!==host)toggle(false)
  for(const d of document.querySelectorAll('.gp-drop[open]'))if(!d.contains(e.target)||e.target.closest('a'))d.open=false
 })
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){toggle(false);for(const d of document.querySelectorAll('.gp-drop[open]'))d.open=false}})
 let current
 function mount(){
  const canvas=document.querySelector('.gp-visual canvas')
  if(canvas===current)return
  current=canvas
  if(!canvas)return
  const ctx=canvas.getContext('2d'),pause=document.querySelector('#gp-motion'),word=document.querySelector('#gp-key')
  const calm=matchMedia('(prefers-reduced-motion:reduce)').matches
  const labels=['상세페이지','광고영상','로고 디자인','플레이스','SNS 콘텐츠']
  const dots=[]
  for(let i=0;i<4;i++){
   const ox=135+i%2*217,oy=74+(i>>1)*217-(i===1?35:0)
   for(let x=0;x<19;x++)for(let y=0;y<19;y++){
    if(Math.hypot(Math.max(0,Math.abs(x-9)-6),Math.max(0,Math.abs(y-9)-6))>3.6)continue
    const t=dots.length*.276
    dots.push([ox+x*10,oy+y*10,340+Math.cos(t)*(120+80*Math.sin(t*.126)),270+Math.sin(t)*(170+55*Math.sin(t*.126)),i,t])
   }
  }
  let elapsed=0,last=0,playing=!calm,active=false,frame=0
  function render(now){
   if(!canvas.isConnected)return
   if(last)elapsed+=Math.min(80,now-last)
   last=now
   const t=elapsed/1000,cycle=(t+2)%10
   const mix=cycle<5?0:Math.sin(Math.PI*(cycle-5)/5)**2
   const label=labels[Math.floor(t/2.5)%labels.length]
   if(word.textContent!==label){word.textContent=label;word.animate([{opacity:0,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:350})}
   ctx.clearRect(0,0,680,540)
   for(const [x,y,sx,sy,i,z] of dots){
    const a=t*.52+z
    const px=x+(sx-x)*mix+Math.cos(t+i)*6+mix*18*Math.cos(a)
    const py=y+(sy-y)*mix+Math.sin(t*1.5+i)*9+mix*18*Math.sin(a)
    ctx.fillStyle=['#96b7ff','#1855fa','#5489ff','#346bff'][i]
    ctx.beginPath();ctx.arc(px,py,3.4+.65*Math.sin(t*2+x*.012+y*.009),0,Math.PI*2);ctx.fill()
   }
   if(playing&&active)frame=requestAnimationFrame(render)
  }
  pause.hidden=calm
  function update(){cancelAnimationFrame(frame);last=0;render(performance.now())}
  pause.onclick=()=>{playing=!playing;pause.textContent=playing?'Ⅱ':'▶';pause.setAttribute('aria-label',playing?'애니메이션 일시정지':'애니메이션 재생');update()}
  const io=new IntersectionObserver(([e])=>{if(!canvas.isConnected){io.disconnect();return}active=e.isIntersecting;update()})
  io.observe(canvas)
 }
 const app=document.querySelector('[data-generated-space-root]')
 if(app){mount();new MutationObserver(mount).observe(app,{childList:true,subtree:true})}
})()
