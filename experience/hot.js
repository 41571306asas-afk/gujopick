// 홈페이지 제작 화면(/order.html)의 '지금 뜨는 HOT' 다섯 자리와 견본 카테고리.
// 다섯 자리는 대표가 이 화면에서 바로 바꾼다. 단추를 숨기는 것은 보안이 아니다. 권한은 저장할 때 서버가 로그인으로 확인한다.
(()=>{
 const GROUPS=/*GROUPS*/[],HOT=/*HOT*/[],FIRST=9;let last=null
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),short=s=>s.structureLabel.replace(/ 구조$/,'')
 const groupOf=id=>GROUPS.find(g=>g.ids.includes(id))||{emoji:'✨',label:'견본'}
 const editOf=s=>'/maker.html#/try/'+encodeURIComponent(s.layout==='site'?s.id.split('-')[1]:s.id),pen='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1-5L16 4l4 4L9 19zM14 6l4 4"/></svg>'
 const same=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i])
 const post=async body=>{const r=await fetch('/api/projects',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',cache:'no-store',body:JSON.stringify(body)}),d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||'저장하지 못했습니다. 다시 시도해 주세요.');return d}
 const eye='<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/></svg>'
 const CSS=`:host{display:block;scroll-margin-top:84px}*{box-sizing:border-box}.w{max-width:80rem;margin:auto;padding:72px 32px 112px;color:#191f28;letter-spacing:-.025em;word-break:keep-all}
 button,a{font:inherit;color:inherit;letter-spacing:inherit}button{border:0;background:none;padding:0;cursor:pointer}:focus-visible{outline:3px solid #2064e8;outline-offset:3px}
 .top{display:flex;align-items:flex-end;justify-content:space-between;gap:24px}h2{margin:0;font-size:48px;line-height:1.14;font-weight:800;letter-spacing:-.045em}.top p{margin:14px 0 0;font-size:18px;line-height:1.65;color:#5f6b7a}
 .all{flex:none;display:inline-flex;align-items:center;min-height:48px;padding:0 22px;border-radius:99px;background:#f2f4f7;font-size:16px;font-weight:750;text-decoration:none}.all:hover{background:#e6eaf0}
 .grid{display:grid;grid-template-columns:2fr 1fr 1fr;grid-template-rows:308px 308px;gap:18px;margin-top:40px}
 .card{position:relative;border-radius:26px;overflow:hidden;background:#10151d;color:#fff}.card:first-child{grid-row:1/3}
 .open{position:absolute;inset:0;width:100%;height:100%;display:block;text-align:left;border-radius:inherit}.open:focus-visible{outline-offset:-5px;outline-color:#fff}
 .open img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transition:transform .6s cubic-bezier(.2,.7,.2,1)}.card:hover img{transform:scale(1.045)}
 .open:after{content:"";position:absolute;inset:0;background:linear-gradient(0deg,rgba(9,12,18,.9),rgba(9,12,18,.5) 34%,rgba(9,12,18,0) 66%)}
 .tag{position:absolute;z-index:1;top:16px;left:16px;padding:7px 12px;border-radius:99px;background:#fffffff2;color:#191f28;font-size:14px;line-height:1.3;font-weight:750}
 .cap{position:absolute;z-index:1;left:20px;right:20px;bottom:72px}.cap b{display:block;font-size:20px;line-height:1.32;font-weight:800;letter-spacing:-.035em}.cap small{display:block;margin-top:5px;font-size:15px;line-height:1.45;color:#ffffffd9}
 .card:first-child .cap{left:32px;right:32px;bottom:100px}.card:first-child .cap b{font-size:34px;line-height:1.22}.card:first-child .cap small{margin-top:10px;font-size:17px;line-height:1.6;max-width:31em}.go{display:inline-flex;align-items:center;gap:7px;min-height:50px;padding:0 21px;border-radius:99px;background:#fff;color:#191f28;font-size:16px;font-weight:750}.card:first-child .tag{top:24px;left:24px;font-size:15px;padding:8px 14px}
 .do{position:absolute;z-index:2;left:20px;bottom:19px;display:flex;gap:8px;pointer-events:none}.edit{pointer-events:auto;display:inline-flex;align-items:center;gap:6px;min-height:42px;padding:0 15px;border-radius:99px;background:#fff;color:#191f28;font-size:14.5px;font-weight:750;text-decoration:none}.edit:hover{background:#e8f0ff;color:#1746b8}.card:first-child .do{left:32px;bottom:30px;gap:10px}.card:first-child .edit{min-height:50px;padding:0 21px;font-size:16px;background:#2064e8;color:#fff}.card:first-child .edit:hover{background:#154bcf}
 .swap{position:absolute;z-index:2;top:12px;right:12px;min-height:44px;padding:0 16px;border-radius:99px;background:#2064e8;color:#fff;font-size:14px;font-weight:750;box-shadow:0 4px 16px #0005}.swap:hover{background:#154bcf}
 .bar{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-top:26px;padding:14px 20px;border-radius:16px;background:#edf4ff;color:#1746b8;font-size:15px;line-height:1.5;font-weight:650}.bar[hidden]{display:none}.bar button,.bar a{flex:none;display:inline-flex;align-items:center;min-height:40px;padding:0 14px;border-radius:99px;background:#fff;font-weight:750;text-decoration:none}
 dialog{border:0;padding:0;width:min(96vw,980px);max-height:min(88dvh,860px);border-radius:26px;color:#191f28;background:#fff;letter-spacing:-.025em;word-break:keep-all;overflow:hidden}dialog[open]{display:flex;flex-direction:column}dialog::backdrop{background:#0b111c99}
 .hd{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;padding:26px 28px 0}.hd h3{margin:0;font-size:24px;line-height:1.3;font-weight:800;letter-spacing:-.04em}.hd p{margin:5px 0 0;font-size:15px;color:#5f6b7a}.x{flex:none;width:44px;height:44px;border-radius:50%;background:#f2f4f7;font-size:20px}
 .chips{display:flex;gap:8px;padding:18px 28px 16px;overflow-x:auto;scrollbar-width:none;flex:none}.chips::-webkit-scrollbar{display:none}.chips button{flex:none;min-height:42px;padding:0 16px;border-radius:99px;background:#f2f4f7;font-size:15px;font-weight:700}.chips [aria-pressed=true]{background:#191f28;color:#fff}
 .pick{display:grid;grid-template-columns:repeat(4,1fr);gap:16px 14px;padding:4px 28px 28px;overflow-y:auto}.pick button{position:relative;text-align:left;align-self:start}.pick button[hidden]{display:none}.pick img{display:block;width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:14px;background:#eef1f5}.pick button:hover img{box-shadow:0 0 0 3px #2064e8}.pick b{display:block;margin-top:9px;font-size:15px;line-height:1.35;font-weight:750}.pick small{display:block;margin-top:2px;font-size:13px;line-height:1.4;color:#5f6b7a}.pick em{position:absolute;top:8px;left:8px;padding:5px 10px;border-radius:99px;background:#191f28;color:#fff;font-style:normal;font-size:13px;font-weight:700}.pick .me img{box-shadow:0 0 0 3px #191f28}
 @media(min-width:640px){.chips{flex-wrap:wrap}}
 @media(max-width:1023px){.w{padding:64px 32px 96px}.grid{grid-template-columns:1fr 1fr;grid-template-rows:400px 260px 260px}.card:first-child{grid-row:auto;grid-column:1/3}.pick{grid-template-columns:repeat(3,1fr)}}
 @media(max-width:639px){.w{padding:52px 20px 80px}.top{display:block}h2{font-size:33px}.top p{margin-top:10px;font-size:16px}.all{margin-top:18px;min-height:46px}.grid{gap:12px;margin-top:24px;grid-template-rows:350px 214px 214px}.card{border-radius:20px}.card:first-child .cap{left:20px;right:20px;bottom:80px}.card:first-child .cap b{font-size:25px}.card:first-child .cap small{font-size:15px;margin-top:7px}.go{min-height:46px;padding:0 17px;font-size:15px}.do{left:13px;bottom:13px}.edit{min-height:40px;padding:0 13px;font-size:14px}.card:first-child .do{left:20px;bottom:20px;gap:8px}.card:first-child .edit{min-height:46px;padding:0 17px;font-size:15px}.card:first-child .tag,.tag{top:12px;left:12px;font-size:13px;padding:6px 10px}.cap{left:15px;right:15px;bottom:62px}.cap b{font-size:17px}.cap small{font-size:13px;margin-top:3px}.swap{top:auto;bottom:auto;top:46px;left:12px;right:auto;min-height:40px;font-size:13px;padding:0 13px}.bar{align-items:flex-start;flex-direction:column;gap:10px}
  dialog{width:100vw;max-width:none;max-height:90dvh;margin:auto 0 0;border-radius:24px 24px 0 0}.hd{padding:22px 20px 0}.hd h3{font-size:21px}.chips{padding:14px 20px 12px}.pick{grid-template-columns:1fr 1fr;padding:4px 20px calc(24px + env(safe-area-inset-bottom))}}
 @media(prefers-reduced-motion:reduce){.open img{transition:none}.card:hover img{transform:none}}`
 class Hot extends HTMLElement{
  set gp(v){const first=!this._gp;this._gp=v;if(first&&v)this.start()}
  get gp(){return this._gp}
  // 화면이 먼저 그려지고 이 파일이 늦게 읽힌 경우에도 값을 이어받는다.
  connectedCallback(){if(Object.hasOwn(this,'gp')){const v=this.gp;delete this.gp;this.gp=v}}
  start(){
   this.by=new Map(this._gp.list.map(s=>[s.id,s]));this.ids=this.fit(last||HOT);this.root=this.attachShadow({mode:'open'})
   this.root.innerHTML=`<style>${CSS}</style><section class="w" aria-label="지금 뜨는 HOT 견본"><div class="top"><div><h2>지금 뜨는 HOT 🔥</h2><p>구조픽이 골라 둔 다섯 가지예요. 누르면 실제 화면이 열리고, ‘직접 수정’을 누르면 글자와 사진을 바로 바꿔볼 수 있어요.</p></div><a class="all" href="#samples">${this._gp.list.length}종 모두 보기</a></div><div class="bar" hidden></div><div class="grid"></div></section>`
   this.draw();this.root.addEventListener('click',e=>this.click(e));this.sync()
   // 켜 둔 화면에서 로그아웃하거나 다른 계정으로 바꿔도 단추가 남지 않게, 화면으로 돌아올 때마다 대표인지 다시 묻는다. 뒤로 가기로 되살아난 화면은 먼저 숨기고 묻는다.
   const again=()=>{if(this.boss&&this.isConnected&&!this.busy&&document.visibilityState==='visible')this.sync()}
   addEventListener('pageshow',e=>{if(e.persisted&&this.boss){this.guest();again()}});document.addEventListener('visibilitychange',again)
  }
  // 대표가 아닐 때의 화면: 노출 교체 단추와 안내, 고르던 창을 모두 치운다.
  guest(){if(!this.admin)return;this.admin=false;this.root.querySelectorAll('dialog').forEach(d=>d.remove());this.root.querySelector('.bar').hidden=true;this.draw()}
  // 등록이 사라진 견본이 있어도 늘 다섯 칸을 채운다.
  fit(ids){const out=[...new Set(ids)].filter(x=>this.by.has(x)).slice(0,HOT.length);for(const x of [...HOT,...this.by.keys()])if(out.length<HOT.length&&this.by.has(x)&&!out.includes(x))out.push(x);return out}
  async sync(){
   // 로그인은 서버만 알 수 있다(쿠키는 화면에서 읽지 못하고, 관리자 주소에서 로그인한 흔적도 이 화면에는 남지 않는다). 그래서 늘 서버에 묻는다.
   const get=q=>fetch('/api/projects?hot='+q,{credentials:'same-origin',...(q==='me'?{cache:'no-store'}:{})}).then(r=>r.ok?r.json():null).catch(()=>null)
   const [open,mine]=await Promise.all([get(1),get('me')])
   const ids=last=this.fit(mine?.ids||open?.ids||this.ids),boss=mine?.admin===true,fresh=boss&&!this.admin
   if(boss)this.boss=true;else this.guest()
   this.admin=boss
   if(fresh||!same(ids,this.ids)){this.ids=ids;this.draw()}
   if(!this.admin&&/[?&]hot=1/.test(location.search))this.say(!mine?'관리자인지 확인하지 못했어요. 새로고침해 주세요.':mine.user?'지금 로그인한 계정은 관리자가 아니에요. 관리자 계정으로 로그인하면 노출 교체 단추가 보여요.':'관리자로 로그인하면 노출 교체 단추가 보여요.',null,mine&&'/#/login')
  }
  draw(){
   this.root.querySelector('.grid').innerHTML=this.ids.map((id,i)=>{const s=this.by.get(id),g=groupOf(id);return `<article class="card"><button type="button" class="open" data-open="${esc(id)}" aria-label="${esc(s.name)} ${esc(short(s))} 견본 열어보기"><img src="${esc(s.photo)}" alt="" ${i?'loading="lazy"':''}><span class="tag">${g.emoji} ${esc(g.label)}</span><span class="cap"><b>${esc(short(s))}</b><small>${i?esc(s.name):esc(s.desc)}</small></span></button><div class="do">${i?'':`<span class="go" aria-hidden="true">${eye} 열어보기</span>`}<a class="edit" href="${editOf(s)}" aria-label="${esc(s.name)} 견본 직접 수정하기">${pen} 직접 수정${i?'':'하기'}</a></div>${this.admin?`<button type="button" class="swap" data-swap="${i}">노출 교체</button>`:''}</article>`}).join('')
   if(this.admin&&this.root.querySelector('.bar').hidden)this.say('대표 계정으로 로그인돼 있어서 ‘노출 교체’ 단추가 보여요. 손님과 일반 회원에게는 보이지 않아요. 누르고 바꿀 시안을 고르면 바로 저장돼요.')
  }
  say(text,undo,login){const b=this.root.querySelector('.bar');b.hidden=false;b.setAttribute('role','status');b.innerHTML=`<span>${esc(text)}</span>${undo?'<button type="button" data-undo>되돌리기</button>':''}${login?`<a href="${login}">관리자 로그인</a>`:''}`;this.undo=undo}
  click(e){
   if(e.target.closest('a[href$="/#/login"]'))try{sessionStorage.setItem('gp-login-back',JSON.stringify({to:'/order.html?hot=1#structures',at:Date.now()}))}catch{}
   const t=e.target.closest('button');if(!t)return
   if(t.dataset.open)return this._gp.open(this.by.get(t.dataset.open))
   if(t.dataset.swap)return this.choose(+t.dataset.swap)
   if(t.hasAttribute('data-undo'))return this.save(this.undo,true)
  }
  choose(at){
   const d=document.createElement('dialog');d.setAttribute('aria-label','노출할 시안 고르기')
   d.innerHTML=`<div class="hd"><div><h3>${at+1}번 자리에 보여줄 시안</h3><p>고르면 바로 바뀌어요. 이미 나와 있는 시안을 고르면 자리가 서로 바뀌어요.</p></div><button type="button" class="x" aria-label="닫기">✕</button></div><div class="chips"><button type="button" data-g="" aria-pressed="true">전체</button>${GROUPS.filter(g=>g.ids.length).map(g=>`<button type="button" data-g="${g.id}" aria-pressed="false">${g.emoji} ${esc(g.label)}</button>`).join('')}</div><div class="pick">${this._gp.list.map(s=>{const n=this.ids.indexOf(s.id);return `<button type="button" data-id="${esc(s.id)}"${n===at?' class="me"':''}><img loading="lazy" src="${esc(s.photo)}" alt="">${n<0?'':`<em>지금 ${n+1}번</em>`}<b>${esc(short(s))}</b><small>${esc(s.name)} · ${esc(s.category)}</small></button>`}).join('')}</div>`
   this.root.append(d);d.showModal();const close=()=>{d.close();d.remove();this.root.querySelector(`[data-swap="${at}"]`)?.focus()}
   d.addEventListener('cancel',e=>{e.preventDefault();close()})
   d.addEventListener('click',e=>{
    if(e.target===d)return close();const b=e.target.closest('button');if(!b)return;e.stopPropagation()
    if(b.className==='x')return close()
    if(b.dataset.g!==undefined){const g=GROUPS.find(x=>x.id===b.dataset.g);d.querySelectorAll('.chips button').forEach(x=>x.setAttribute('aria-pressed',x===b));d.querySelectorAll('.pick button').forEach(x=>x.hidden=!!g&&!g.ids.includes(x.dataset.id));d.querySelector('.pick').scrollTop=0;return}
    const id=b.dataset.id,next=[...this.ids],from=next.indexOf(id);close();if(from===at)return
    if(from>=0)next[from]=next[at];next[at]=id;this.save(next)
   })
  }
  async save(next,back){
   if(this.busy)return;this.busy=true;const old=this.ids;this.ids=next;this.draw();this.say('저장하고 있어요.')
   try{await post({action:'hot.save',ids:next});last=next;this.say(back?'되돌렸어요. 손님 화면에는 1분 안에 보여요.':'바꿨어요. 손님 화면에는 1분 안에 보여요.',back?null:old)}
   catch(e){this.ids=old;this.draw();this.say(e.message)}
   this.busy=false
  }
 }
 // 견본 목록 위의 카테고리. 전체는 아홉 개만 먼저 보이고, 카테고리를 고르면 그 안의 견본이 모두 보인다.
 class Tabs extends HTMLElement{
  connectedCallback(){
   if(this.ready)return;this.ready=true;requestAnimationFrame(()=>{
    const grid=this.nextElementSibling;if(!grid)return
    this.cards=[...grid.children].map(el=>[el,el.querySelector('[data-sample]')?.dataset.sample]);if(this.cards.some(([,id])=>!id))return
    const have=new Set(this.cards.map(x=>x[1])),count=g=>g.ids.filter(x=>have.has(x)).length
    this.innerHTML=`<style>gp-tabs{display:block;margin-top:34px}gp-tabs .c{display:flex;flex-wrap:wrap;gap:9px}gp-tabs .c button{display:inline-flex;align-items:center;gap:6px;min-height:46px;padding:0 18px;border-radius:99px;border:1px solid #d8dee7;background:#fff;color:#333d4b;font-size:16px;font-weight:750;letter-spacing:-.025em;white-space:nowrap;cursor:pointer}gp-tabs .c button:hover{border-color:#9aa7b8}gp-tabs .c [aria-pressed=true]{background:#2064e8;border-color:#2064e8;color:#fff}gp-tabs sup{font-size:13px;font-weight:700;opacity:.72;position:static;line-height:1}.gp-more{display:block;margin:34px auto 0;min-height:54px;padding:0 30px;border-radius:99px;border:1px solid #d8dee7;background:#fff;color:#191f28;font-size:16px;font-weight:750;letter-spacing:-.025em;cursor:pointer}.gp-more:hover{border-color:#9aa7b8}.gp-more[hidden]{display:none}@media(max-width:639px){gp-tabs{margin:26px -20px 0}gp-tabs .c{flex-wrap:nowrap;overflow-x:auto;padding:2px 20px;scrollbar-width:none}gp-tabs .c::-webkit-scrollbar{display:none}gp-tabs .c button{flex:none;min-height:44px;padding:0 15px;font-size:15px}}</style><div class="c" role="group" aria-label="견본 카테고리"><button type="button" data-g="" aria-pressed="true">전체 <sup>${this.cards.length}</sup></button>${GROUPS.filter(count).map(g=>`<button type="button" data-g="${g.id}" aria-pressed="false">${g.emoji} ${esc(g.label)} <sup>${count(g)}</sup></button>`).join('')}</div>`
    this.more=document.createElement('button');this.more.type='button';this.more.className='gp-more';grid.after(this.more)
    this.all=false;this.more.onclick=()=>{this.all=true;this.show('')};this.onclick=e=>{const b=e.target.closest('[data-g]');if(b)this.show(b.dataset.g)};this.show('')
   })
  }
  show(key){
   const g=GROUPS.find(x=>x.id===key);let n=0
   for(const [el,id] of this.cards){const on=g?g.ids.includes(id):this.all||n<FIRST;if(!g||on)n++;el.style.display=on?'':'none'}
   this.querySelectorAll('[data-g]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.g===key))
   this.more.hidden=!!g||this.all;this.more.textContent=`나머지 ${this.cards.length-FIRST}종 더 보기`
  }
 }
 customElements.define('gp-hot',Hot);customElements.define('gp-tabs',Tabs)
})()
