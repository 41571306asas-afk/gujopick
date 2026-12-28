// 첫 화면의 업종 검색, 주소 입력, 실제 시안 시연. 외부 요청이나 추적은 하지 않는다.
(()=>{
 const LIST=/*LIVE*/[],TPL='/*TPL*/',SPOTS=[['',x=>['사진',x.photo]],['preview-menu',x=>['목록',x.items]],['preview-quote',x=>['버튼',x.action]]]
 const go=(kind,q)=>{location.href='/maker.html#/new/'+kind+(q?'/'+encodeURIComponent(q):'')}
 class Make extends HTMLElement{
  connectedCallback(){
   if(this.ready)return;this.ready=true
   this.addEventListener('submit',e=>{e.preventDefault();const f=e.target,q=f.elements.q.value.trim();if(!q&&f.dataset.go==='url'){f.elements.q.focus();return}go(f.dataset.go,q)})
   const box=this.querySelector('.mk-demo');if(!box||!LIST.length)return
   box.innerHTML=`<div class="mk-tabs">${LIST.map((x,i)=>`<button type="button" data-i="${i}" aria-pressed="${!i}">${x.label}</button>`).join('')}</div><div class="mk-screen"></div><div class="mk-spots"></div><p>카페 견본 하나에 업종만 바꿔 넣은 실제 시안이에요. 상호와 사진은 예시입니다. <a href="/maker.html#/new/${TPL}">이 디자인으로 만들기</a></p>`
   const screen=box.querySelector('.mk-screen'),spots=box.querySelector('.mk-spots'),frames=[],phone=matchMedia('(max-width:850px)').matches,W=phone?390:1280
   let at=0,spot=0,step=0,timer=0,hand=false
   const fit=()=>{const k=screen.clientWidth/W;screen.style.setProperty('--k',k);screen.style.setProperty('--fh',Math.ceil(screen.clientHeight/k)+'px')}
   const frame=i=>{if(frames[i])return frames[i];const f=document.createElement('iframe');f.title=LIST[i].label+' 시안';f.tabIndex=-1;f.setAttribute('sandbox','allow-scripts');f.style.width=W+'px';f.onload=()=>{f.dataset.on=1;if(i===at)show()};f.src='/live/'+LIST[i].id+'.html';screen.append(f);return frames[i]=f}
   const show=()=>{
    const f=frame(at);if(f.dataset.on){frames.forEach((x,i)=>x?.classList.toggle('on',i===at));f.contentWindow?.postMessage({gpSpot:SPOTS[spot][0]},'*')}
    box.querySelectorAll('.mk-tabs button').forEach((b,i)=>b.setAttribute('aria-pressed',i===at))
    spots.innerHTML=SPOTS.map(([,v],i)=>{const [k,t]=v(LIST[at]);return `<button type="button" data-s="${i}" aria-pressed="${i===spot}"><span>${k}</span>${t}</button>`}).join('')
   }
   box.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;hand=true;clearInterval(timer);if(b.dataset.i){at=+b.dataset.i;spot=0}else spot=+b.dataset.s;show()})
   const still=matchMedia('(prefers-reduced-motion:reduce)').matches,plan=[[0,0],[1,0],[1,1],[1,2],[2,0],[2,1],[3,0],[3,1]]
   fit();new ResizeObserver(fit).observe(screen)
   const start=()=>{show();if(!still&&!navigator.connection?.saveData)timer=setInterval(()=>{if(hand)return clearInterval(timer);if(document.hidden||screen.getBoundingClientRect().bottom<0)return;const n=plan[(step+1)%plan.length];if(!frame(n[0]).dataset.on)return;step++;[at,spot]=n;show()},3400)}
   new IntersectionObserver((x,o)=>{if(!x.some(v=>v.isIntersecting))return;o.disconnect();(window.requestIdleCallback||(f=>setTimeout(f,300)))(start,{timeout:1200})},{rootMargin:'120px'}).observe(screen)
  }
  disconnectedCallback(){}
 }
 customElements.define('gp-make',Make)
})()
