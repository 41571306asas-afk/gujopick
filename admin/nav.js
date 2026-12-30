// 대표 전용 화면이 함께 쓰는 메뉴. 관리자, 영업·정산, TM, 홈페이지 신청·납품, 포토 입금 확인, 견본 관리에서 같은 메뉴가 나온다.
// 메뉴를 숨기는 것은 보안이 아니다. 자료를 볼 수 있는지는 각 서버와 DB가 로그인으로 확인한다.
(()=>{
if(window.gpAdmin)return
const paths={mega:'<path d="M4 10.2v3.6a1.6 1.6 0 0 0 1.6 1.6H8l8.5 4V4.6L8 8.6H5.6A1.6 1.6 0 0 0 4 10.2zM8 8.6v6.8M9.5 15.8l1 4.2M19.5 10a3 3 0 0 1 0 4"/>',link:'<path d="M10.2 13.8a3.6 3.6 0 0 0 5.1 0l3-3a3.6 3.6 0 0 0-5.1-5.1l-1.1 1.1M13.8 10.2a3.6 3.6 0 0 0-5.1 0l-3 3a3.6 3.6 0 0 0 5.1 5.1l1.1-1.1"/>',home:'<path d="M4 11.2 12 4l8 7.2V19a1.5 1.5 0 0 1-1.5 1.5H15V15H9v5.5H5.5A1.5 1.5 0 0 1 4 19z"/>',chat:'<path d="M12 4.5c4.7 0 8.5 3 8.5 6.8s-3.8 6.8-8.5 6.8c-.7 0-1.4-.1-2-.2L6 20.5l.7-3.8c-2-1.2-3.2-3.1-3.2-5.4 0-3.8 3.8-6.8 8.5-6.8z"/>',people:'<circle cx="9" cy="8.5" r="3.5"/><path d="M2.8 19.5c.5-3.6 3-5.5 6.2-5.5s5.7 1.9 6.2 5.5M16 5.3a3.5 3.5 0 0 1 0 6.4M17.5 14.4c2 .7 3.3 2.4 3.7 5.1"/>',pen:'<path d="m5 19 .9-3.8L16.2 4.9a1.6 1.6 0 0 1 2.3 0l.6.6a1.6 1.6 0 0 1 0 2.3L8.8 18.1zM14.5 6.6l2.9 2.9"/>',badge:'<rect x="4" y="5" width="16" height="14.5" rx="3"/><circle cx="12" cy="11" r="2.4"/><path d="M8 16.6c.6-1.7 2.1-2.5 4-2.5s3.4.8 4 2.5M10 3.5h4"/>',check:'<circle cx="12" cy="12" r="8.5"/><path d="m8.4 12.3 2.5 2.5 4.8-5.3"/>',route:'<circle cx="6" cy="18" r="2.2"/><circle cx="18" cy="6" r="2.2"/><path d="M8.2 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.8"/>',wallet:'<rect x="3.5" y="6" width="17" height="13" rx="3"/><path d="M3.5 10h17M15.5 14.5h1.5"/>',tune:'<path d="M4 7h9M17.5 7H20M4 17h2.5M11 17h9"/><circle cx="15.2" cy="7" r="2.2"/><circle cx="8.8" cy="17" r="2.2"/>',phone:'<path d="M7.5 4h2l1.3 4-2 1.5a11 11 0 0 0 5.7 5.7l1.5-2 4 1.3v2A3.5 3.5 0 0 1 16.5 20 12.5 12.5 0 0 1 4 7.5 3.5 3.5 0 0 1 7.5 4z"/>',doc:'<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><path d="M3.5 9h17M7 6.8v.01M9.5 6.8v.01M7.5 13h5M7.5 16h9"/>',photo:'<path d="M4 9a2 2 0 0 1 2-2h1.8l1.3-2h5.8l1.3 2H18a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><circle cx="12" cy="12.8" r="3.3"/>',menu:'<path d="M4.5 7h15M4.5 12h15M4.5 17h15"/>',x:'<path d="m6.5 6.5 11 11M17.5 6.5l-11 11"/>',out:'<path d="M14 7V5.5A1.5 1.5 0 0 0 12.5 4h-6A1.5 1.5 0 0 0 5 5.5v13A1.5 1.5 0 0 0 6.5 20h6a1.5 1.5 0 0 0 1.5-1.5V17M9.5 12H20M17 8.8l3.2 3.2-3.2 3.2"/>',person:'<circle cx="12" cy="8" r="4"/><path d="M4.5 20c.7-4 3.7-6 7.5-6s6.8 2 7.5 6"/>',chev:'<path d="m9.5 6 6 6-6 6"/>'}
const ic=n=>'<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">'+paths[n]+'</svg>'
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),num=n=>Number(n||0).toLocaleString('ko-KR')
const groups=[
 ['운영',[['dashboard','대시보드','home','/#/admin'],['applications','상담신청','chat','/?tab=applications#/admin'],['members','회원','people','/?tab=members#/admin'],['revisions','수정 요청','pen','/?tab=revisions#/admin']]],
 ['광고',[['ads','이벤트 링크 성과','mega','/ads.html']]],
 ['구조픽 ME',[['me','ME 현황','link','/me-admin.html']]],
 ['영업과 정산',[['staff','직원별 실적','badge','/sales.html#staff'],['todo','정산 할 일','check','/sales.html#todo'],['source','유입 경로','route','/sales.html#source'],['pay','정산','wallet','/sales.html#pay'],['rule','인센티브 기준','tune','/sales.html#rule'],['tm','TM 영업관리','phone','/tm.html']]],
 ['제작과 납품',[['people','고객별 홈페이지','people','/maker-admin.html#/people'],['projects','홈페이지 신청·납품','doc','/projects.html'],['photo','포토 입금 확인','photo','/menu-photo#/admin'],['maker','홈페이지 견본 관리','pen','/maker-admin.html'],['hot','만들기 첫 화면 바꾸기','tune','/maker.html?own=1#/new']]]]
const dock=[['dashboard','홈'],['applications','상담'],['staff','직원'],['pay','정산']]
const base='*{box-sizing:border-box}a,button{font:inherit;color:inherit;letter-spacing:inherit;text-decoration:none;border:0;background:none;cursor:pointer;text-align:left}:focus-visible{outline:2px solid #1f62f2;outline-offset:2px}.ic{width:21px;height:21px;flex:none;fill:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round}em{font-style:normal;min-width:20px;height:20px;padding:0 6px;border-radius:10px;background:#cf3a26;color:#fff;font-size:12px;font-weight:700;line-height:20px;text-align:center}'
const css=base+`:host{all:initial;font:600 15px/1.4 "Pretendard Variable",Pretendard,-apple-system,"Apple SD Gothic Neo","Noto Sans KR",system-ui,sans-serif;letter-spacing:-.015em;color:#161a20;-webkit-font-smoothing:antialiased}
aside{position:fixed;z-index:45;inset:0 auto 0 0;width:256px;padding:24px 14px 16px;overflow-y:auto;background:#f3f4f7;scrollbar-width:thin;scrollbar-color:#d5dae2 transparent}
.brand{display:block;padding:2px 12px 14px;font-size:20px;font-weight:750;letter-spacing:-.035em}.brand span{color:#5c6573;font-weight:600;font-size:15px;margin-left:5px;letter-spacing:-.02em}
.g{margin:18px 12px 5px;font-size:13px;color:#5c6573;font-weight:600}
.i{display:flex;align-items:center;gap:11px;width:100%;min-height:42px;padding:0 12px;border-radius:12px;color:#4a5463;transition:background .15s}.i:hover{background:#e7eaef}.i[aria-current]{background:#fff;color:#161a20;font-weight:700}.i em{margin-left:auto}.i[aria-current] .ic{stroke-width:2.1}
.s{display:flex;align-items:center;gap:9px;width:calc(100% - 32px);margin-left:32px;min-height:36px;padding:0 10px;border-radius:10px;font-size:14px;color:#4a5463}.s:hover{background:#e7eaef}.s[aria-current]{background:#fff;color:#161a20}.s b{display:grid;place-items:center;width:22px;height:22px;border-radius:50%;background:#161a20;color:#fff;font-size:11px}
.end{margin-top:18px;padding-top:12px;border-top:1px solid #e3e6eb}.end .i{color:#5c6573;font-weight:550}
.top,.dock{display:none}dialog{border:0;padding:0;width:100%;max-width:none;max-height:88dvh;margin:auto 0 0;border-radius:26px 26px 0 0;color:#161a20;background:#fff}dialog::backdrop{background:#0b111c80}.sheet{padding:18px 14px calc(18px + env(safe-area-inset-bottom))}.sheet .i[aria-current]{background:#f1f3f6}.sheet .hd{display:flex;justify-content:space-between;align-items:center;padding:4px 8px 2px 12px;font-size:21px;font-weight:750;letter-spacing:-.03em}.sheet .hd button{display:grid;place-items:center;width:44px;height:44px;border-radius:50%}.sheet .i{min-height:48px;font-size:16px}
@media(max-width:999px){aside{display:none}.top{position:fixed;z-index:44;inset:0 0 auto 0;height:54px;padding:0 18px;display:flex;align-items:center;justify-content:space-between;background:#f3f4f7e0;backdrop-filter:saturate(1.8) blur(18px);-webkit-backdrop-filter:saturate(1.8) blur(18px)}.top .brand{padding:0;font-size:18px}.top a:last-child{color:#5c6573;font-size:14px}
.dock{position:fixed;z-index:45;inset:auto 0 0 0;display:flex;padding:6px 8px calc(6px + env(safe-area-inset-bottom));background:#ffffffe6;backdrop-filter:saturate(1.8) blur(20px);-webkit-backdrop-filter:saturate(1.8) blur(20px);border-top:1px solid #0000000d}.dock>*{flex:1;display:grid;justify-items:center;gap:2px;padding:6px 0;min-height:52px;font-size:12px;color:#6b7482;position:relative}.dock [aria-current]{color:#161a20}.dock [aria-current] .ic{stroke-width:2.2}.dock em{position:absolute;top:1px;left:calc(50% + 5px);min-width:18px;height:18px;line-height:18px;padding:0 5px}}
@media print{:host{display:none}}`
const page=`html.gpn-on{background:#f3f4f7!important}html.gpn-on body{background:#f3f4f7!important;padding:0 0 0 256px!important}html.gpn-on .gpa{padding-left:256px}
html.gpn-on :is(gp-header,gp-quick,body>header,body>footer,#__next>header,nav[aria-label="구조픽 전체 서비스"],[aria-label="AI 채팅 상담 열기"]){display:none!important}
@media(max-width:999px){html.gpn-on body{padding:54px 0 calc(72px + env(safe-area-inset-bottom))!important}html.gpn-on .gpa{padding:54px 0 calc(72px + env(safe-area-inset-bottom))}}@media print{html.gpn-on body{padding:0!important}}`+skins()
// 고객과 함께 쓰는 화면과 견본 관리는 대표가 볼 때만 같은 모양으로 바꾼다.
function maker(font){const at='html.gpn-on[data-gpn=maker] ';return [['body','background:#f3f4f7;'+font],['.bar','background:none;border:0;max-width:1080px;margin:0 auto;height:auto;padding:26px 32px 0'],['.bar>.ic,'+at+'.bar>b','display:none'],['.page','max-width:1080px;padding:6px 32px 80px'],['.page h1','font-size:30px;font-weight:750;letter-spacing:-.035em;margin:4px 4px 0'],['.page h1+p','margin:6px 4px 18px;color:#5c6573;font-size:15px'],['button','border:0;border-radius:13px;font-weight:650;font-size:15px'],['.bar .ghost','background:#fff'],['.go','background:#1f62f2;color:#fff'],['.adm','gap:12px'],['.adm-r','border:0;border-radius:22px;background:#fff;padding:18px 20px'],['.adm-r .tb','border:0;border-radius:14px'],['.tools input,'+at+'.tools select','border:0!important;background-color:#fff!important;border-radius:14px!important'],['.adm-r select,'+at+'.adm-r input:not([type=checkbox])','border:0!important;background-color:#f1f3f6!important;border-radius:11px!important'],['.tag2','border-radius:7px;background:#e8efff;color:#184fc6;font-size:13px;font-weight:650'],['.tag2.off','background:#f1f3f6;color:#5c6573']].map(([a,b])=>at+a+'{'+b+'}').join('')+'@media(max-width:999px){'+at+'.bar{padding:18px 16px 0}'+at+'.page{padding:6px 16px 40px}}'}
function skins(){
 const fit=s=>s.split('}').map(x=>{const [a,b]=x.split('{');return b?a.split('|').map(y=>'html.gpn-on[data-gpn='+(y.startsWith('@')?'photo] #app '+y.slice(1):'projects] '+y)).join(',')+'{'+b+'}':''}).join('')
 const input='border:0;border-radius:14px;background-color:#f1f3f6;box-shadow:none;font-weight:550;font-size:16px;color:#161a20',btn='border:0;border-radius:13px;background:#f1f3f6;color:#38414f;font-weight:650;font-size:15px;min-height:44px;padding:0 16px',font='font-family:"Pretendard Variable",Pretendard,-apple-system,"Apple SD Gothic Neo","Noto Sans KR",system-ui,sans-serif;letter-spacing:-.015em;color:#161a20;font-variant-numeric:tabular-nums'
 return maker(font)+fit('body{'+font+'}main{max-width:960px;padding:30px 32px 80px}h1{font-size:30px;font-weight:750;letter-spacing:-.035em;line-height:1.25;margin:0 4px 16px}h2{font-size:20px;font-weight:700;letter-spacing:-.025em}h3{font-size:17px;letter-spacing:-.02em}section|article{border:0;border-radius:22px;padding:24px 26px;margin:0 0 14px}small{color:#5c6573;font-size:14px}a{color:#1f62f2;font-weight:650}input:not([type=checkbox],[type=file])|select|textarea{'+input+';padding:13px 16px}input:focus|select:focus|textarea:focus{outline:0;background-color:#fff;box-shadow:inset 0 0 0 2px #1f62f2}main>input[type=search]{background-color:#fff;margin-bottom:14px}button{'+btn+'}button:hover{background:#e6e9ee}button[type=submit]|.blue{background:#1f62f2;color:#fff}button[type=submit]:hover{background:#184fc6}.chart button{min-height:2px;padding:0;border-radius:4px}article>span|.row span|main>span{border-radius:7px;background:#e8efff;color:#184fc6;font-size:13px;font-weight:650;padding:2px 8px}summary{font-weight:650}article details{border-top:1px solid #eceef2}.kpis{gap:10px}.kpis>div{background:#f7f8fa;border-radius:16px}.kpis strong{font-weight:740;letter-spacing:-.045em}.kpis .accent{background:#1f62f2}.kpis .accent small{color:#dfe9ff}.urgent{background:#fff2dc;color:#8f5600}#msg:not(:empty){border-radius:16px;margin:12px 32px 0}')+
 fit('@{'+font+';max-width:960px;margin:0 auto;padding:30px 32px 80px}@section{padding:0}@h2{font-size:30px;font-weight:750;letter-spacing:-.035em;margin:0 4px 16px}@h3{font-size:19px;font-weight:700;letter-spacing:-.025em;margin:26px 4px 12px}@.grid{grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin:14px 0}@.card{border:0;border-radius:22px;padding:22px 24px;margin:0 0 12px;box-shadow:none}@.grid .card{margin:0;padding:18px 20px}@.grid .muted{margin:0;font-size:14px}@.price{font-size:30px;font-weight:760;letter-spacing:-.05em;line-height:1.25;margin:0;color:#161a20}@.muted{color:#5c6573;font-size:15px}@.btn{'+btn+';background:#1f62f2;color:#fff;display:inline-flex;align-items:center}@.btn.ghost{background:#fff;color:#38414f}@.card .btn.ghost|@.chip{'+btn+'}@.muted>.chip{background:#fff}@.chip{min-height:40px}@.chip:hover{background:#e6e9ee}@.status{display:inline-block;border-radius:7px;background:#e8efff;color:#184fc6;font-size:13px;font-weight:650;padding:2px 8px}@input:not([type=checkbox],[type=file])|@select|@textarea{'+input+';padding:13px 16px}@summary{font-weight:650}').replaceAll('#app @','#app ').replaceAll('#app {','#app{')+
 '@media(max-width:999px){html.gpn-on[data-gpn=projects] main,html.gpn-on[data-gpn=photo] #app{padding:18px 16px 40px}html.gpn-on[data-gpn=projects] :is(section,article){padding:20px 18px}html.gpn-on[data-gpn=photo] #app .grid{grid-template-columns:repeat(2,minmax(0,1fr))}}'
}
let host,root,state={at:'',own:{},count:{},staff:null,person:'',sample:false},wait
const url=u=>state.sample&&u.startsWith('/sales.html')?u.replace('/sales.html','/sales.html?as=owner'):u
const item=([id,label,icon,href],cls='i')=>{const n=state.count[id];return '<a class="'+cls+'" data-tab="'+id+'" href="'+esc(url(href))+'"'+(state.at===id&&!(id==='staff'&&state.person)?' aria-current="page"':'')+'>'+ic(icon)+'<span>'+label+'</span>'+(n?'<em aria-label="'+n+'건">'+n+'</em>':'')+'</a>'+(id==='staff'&&cls==='i'?(state.staff||[]).map(s=>'<a class="s" data-person="'+esc(s.id)+'" href="'+esc(url('/sales.html#staff/'+s.id))+'"'+(state.person===s.id?' aria-current="page"':'')+'><b>'+esc(s.label.slice(0,1))+'</b>'+esc(s.label)+'</a>').join(''):'')}
const list=()=>groups.map(([g,items])=>'<p class="g">'+g+'</p>'+items.map(x=>item(x)).join('')).join('')+'<div class="end"><a class="i" href="/#/mypage">'+ic('person')+'<span>마이페이지</span></a><a class="i" href="/">'+ic('home')+'<span>구조픽 홈페이지</span></a><button class="i" data-out>'+ic('out')+'<span>로그아웃</span></button></div>'
function draw(){
 if(!root)return
 const top=root.querySelector('aside')?.scrollTop||0,all=groups.flatMap(g=>g[1])
 root.innerHTML='<style>'+css+'</style><aside><a class="brand" href="/#/admin"><img src="/brand/mark.webp?v=1" width="28" height="28" alt="" style="display:inline-block;width:28px;height:28px;vertical-align:-7px;margin-right:6px">구조픽<span>관리자</span></a><nav aria-label="관리자 메뉴">'+list()+'</nav></aside><div class="top"><a class="brand" href="/#/admin"><img src="/brand/mark.webp?v=1" width="28" height="28" alt="" style="display:inline-block;width:28px;height:28px;vertical-align:-7px;margin-right:6px">구조픽<span>관리자</span></a><a href="/">사이트 보기</a></div><nav class="dock" aria-label="관리자 주요 메뉴">'+dock.map(([id,label])=>{const x=all.find(i=>i[0]===id);return item([id,label,x[2],x[3]],'')}).join('')+'<button data-all'+(dock.some(d=>d[0]===state.at)?'':' aria-current="page"')+'>'+ic('menu')+'<span>전체</span></button></nav><dialog><div class="sheet"><div class="hd">전체 메뉴<button data-close aria-label="닫기">'+ic('x')+'</button></div>'+list()+'</div></dialog>'
 root.querySelector('aside').scrollTop=top
 const box=root.querySelector('dialog')
 root.querySelector('[data-all]').onclick=()=>box.showModal();root.querySelector('[data-close]').onclick=()=>box.close();box.onclick=e=>{if(e.target===box)box.close()}
 for(const a of root.querySelectorAll('[data-tab],[data-person]'))a.addEventListener('click',e=>{
  if(e.metaKey||e.ctrlKey||e.shiftKey)return
  const go=a.dataset.person?state.own.person&&(()=>state.own.person(a.dataset.person)):state.own[a.dataset.tab]
  if(go){e.preventDefault();if(box.open)box.close();go()}
 })
 for(const b of root.querySelectorAll('[data-out]'))b.onclick=async()=>{b.disabled=true;try{await fetch('/api/account',{method:'POST',headers:{'Content-Type':'application/json'},body:'{"op":"logout","p":{}}'})}finally{location.assign('/')}}
}
// 직원 목록과 할 일 수. 대표가 아니면 서버가 거절하므로 비어 있게 된다.
const sales=()=>wait||=fetch('/api/tm',{method:'POST',headers:{'Content-Type':'application/json'},body:'{"op":"sales.me","p":{}}'}).then(r=>r.json()).then(d=>{if(!d.owner)throw Error(d.error||'영업 자료를 불러오지 못했습니다.');return d}).catch(e=>{wait=null;throw e})
const todo=d=>d.reviews.length+d.candidates.length+d.errors.length+d.holds.filter(h=>h.why!=='담당자 확인').length+d.statements.filter(s=>s.state==='draft').length
function mount(at,o={}){
 Object.assign(state,{at:o.mark||at,own:o.own||{},person:o.person||''},o.staff?{staff:o.staff}:{},o.sample!=null?{sample:o.sample}:{});Object.assign(state.count,o.count||{})
 if(!host){
  host=document.createElement('gp-admin-menu');root=host.attachShadow({mode:'open'});const st=document.createElement('style');st.id='gpn-page';st.textContent=page;document.head.append(st)
  if(!document.querySelector('link[href*=pretendard]')){const f=document.createElement('link');f.rel='stylesheet';f.href='https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css';document.head.append(f)}
 }
 if(!host.isConnected)document.body.append(host)
 document.documentElement.classList.add('gpn-on');document.documentElement.dataset.gpn=at;draw()
 if(!state.staff)sales().then(d=>{state.staff=d.staff;state.sample=!!d.sample;state.count.todo=todo(d);draw()}).catch(()=>{})
}
function unmount(){host?.remove();document.documentElement.classList.remove('gpn-on')}
window.gpAdmin={mount,unmount,sales,todo}
// 구조픽 관리자(#/admin) 안에서 쓰는 두 조각
customElements.define('gp-admin-nav',class extends HTMLElement{
 static observedAttributes=['at','fresh','edits']
 show(){if(this.isConnected&&window.gpAdminTab){const go=id=>()=>{window.gpAdminTab(id);if(location.search)history.replaceState(null,'','/#/admin')};mount(this.getAttribute('at'),{own:Object.fromEntries(['dashboard','applications','members','revisions'].map(id=>[id,go(id)])),count:{applications:Number(this.getAttribute('fresh')),revisions:Number(this.getAttribute('edits'))}})}}
 connectedCallback(){this.show()} attributeChangedCallback(){this.show()} disconnectedCallback(){unmount()}
})
customElements.define('gp-sales-brief',class extends HTMLElement{
 async connectedCallback(){
  if(this.done)return;this.done=true
  this.innerHTML='<section class="gpa-card"><div class="gpa-hd"><h3>직원별 실적</h3></div><p class="gpa-sub">불러오는 중</p></section>'
  try{
   const d=await sales(),q=d.sample?'?as=owner':'',n=todo(d)
   this.innerHTML='<section class="gpa-card"><div class="gpa-hd"><h3>직원별 실적</h3><a class="gpa-b" href="/sales.html'+q+'#staff">전체 보기</a></div>'+(n?'<a class="gpa-row" href="/sales.html'+q+'#todo"><span class="gpa-tile wait">'+ic('check')+'</span><span class="gpa-m"><b>정산 할 일 '+n+'건</b><small>확인하면 적립과 정산이 이어집니다</small></span>'+ic('chev')+'</a>':'')+d.staff.map(s=>'<a class="gpa-row" href="/sales.html'+q+'#staff/'+esc(s.id)+'"><span class="gpa-tile face">'+esc(s.label.slice(0,1))+'</span><span class="gpa-m"><b>'+esc(s.label)+'</b><small>신규 '+num(s.count)+'건, 링크 클릭 '+num(s.funnel.clicks)+'회, 제작 신청 '+num(s.funnel.applied)+'명</small></span><span class="gpa-n"><b>'+num(s.expected)+'P</b><small>이번 정산 예정</small></span>'+ic('chev')+'</a>').join('')+'</section>'
  }catch(e){this.innerHTML='<section class="gpa-card"><div class="gpa-hd"><h3>직원별 실적</h3></div><p class="gpa-sub">'+esc(e.message)+'</p></section>'}
 }
})
// 대시보드 첫 줄의 구조픽 ME 숫자와 아이디 조회. 자세한 내용은 /me-admin.html 에 있다
customElements.define('gp-me-brief',class extends HTMLElement{
 async connectedCallback(){
  if(this.done)return;this.done=true
  const box=body=>{this.innerHTML='<section class="gpa-card"><div class="gpa-hd"><h3>구조픽 ME</h3><a class="gpa-b" href="/me-admin.html">전체 보기</a></div>'+body+'<form class="gpa-find"><label><span>gujo.me/</span><input name="q" aria-label="구조픽 ME 아이디" placeholder="아이디" maxlength="120" autocomplete="off" autocapitalize="none" spellcheck="false"></label><button>조회</button></form></section>'
   this.querySelector('form').onsubmit=e=>{e.preventDefault();const v=e.target.elements.q.value.trim().normalize('NFC').toLowerCase().replace(/^(https?:\/\/)?((www\.)?(gujo\.me|gujopick\.com)\/)?@?/,'').replace(/[/?#].*$/,'');if(v)location.assign('/me-admin.html#'+(/[@.\s]/.test(v)?'q=':'@')+encodeURIComponent(v))}}
  box('<p class="gpa-sub">불러오는 중</p>')
  try{
   const d=await window.gpCall('meOverview'),t=d.traffic,m=d.money
   box('<div class="gpa-four">'+[['만든 사람',num(d.makers)+'명','페이지 '+num(d.pages)+'개'],['오늘 방문자',num(t.today.visitors)+'명','조회 '+num(t.today.views)+'회'],['총방문자',num(t.all.visitors)+'명','링크 클릭 '+num(t.all.clicks)+'회'],['확인된 결제금액',num(m.gross-m.refund+m.stripe)+'원','이용권 회원 '+num(d.plans.plus+d.plans.premium)+'명']].map(([a,b,c])=>'<div><small>'+a+'</small><b>'+b+'</b><small>'+c+'</small></div>').join('')+'</div>')
  }catch(e){box('<p class="gpa-sub">'+esc(e.message)+'</p>')}
 }
})
// 고객과 함께 쓰는 화면(홈페이지 신청·납품, 포토)은 대표로 로그인했을 때만 메뉴를 붙인다.
const shared=document.currentScript?.dataset.page
if(shared){
 // 견본 편집 화면(#/edit/…)은 화면 전체를 쓰므로 메뉴를 뺀다
 const inside=()=>shared==='photo'?location.hash==='#/admin':shared==='maker'?!location.hash.startsWith('#/edit'):true
 let boss
 const check=async()=>{
  if(!inside())return unmount()
  if(boss===undefined)try{const r=await fetch('/api/account',{method:'POST',headers:{'Content-Type':'application/json'},body:'{"op":"getViewerAccess","p":{}}'});boss=!!(await r.json()).isOwner}catch{boss=false}
  if(boss&&inside())mount(shared,shared==='maker'&&/^#\/(people|person)/.test(location.hash)?{mark:'people'}:{});else unmount()
 }
 addEventListener('hashchange',check);check()
}
})()
