(()=>{
const $=s=>document.querySelector(s),all=(s,r=document)=>[...r.querySelectorAll(s)],app=$('#app'),err=$('#err'),dlg=$('#dlg'),toast=$('#toast')
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const num=n=>Number(n||0).toLocaleString('ko-KR'),pt=n=>(n>0?'+':'')+num(n)+'P',won=n=>num(n)+'원'
const day=v=>v?String(v).slice(0,10).replaceAll('-','.'):'',local=v=>new Date(Date.parse(v)+32400000).toISOString(),kst=v=>v?local(v).slice(0,16).replace('T',' ').replaceAll('-','.'):''
const said=v=>{const d=new Date(String(v).slice(0,10)+'T00:00:00Z');return (d.getUTCMonth()+1)+'월 '+d.getUTCDate()+'일'},week=v=>'일월화수목금토'[new Date(String(v).slice(0,10)+'T00:00:00Z').getUTCDay()]+'요일'
const today=()=>new Date(Date.now()+32400000).toISOString().slice(0,10)
const shift=(d,m,n=0)=>{const x=new Date(d+'T00:00:00Z');x.setUTCMonth(x.getUTCMonth()+m);x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)}
const link=(code,tag='')=>'gujo.me/r/'+code+(tag?'-'+tag:'')
const kinds={first:'신규 계약',repeat:'반복매출',tier:'10건 달성 추가',refund:'환불 차감',cost:'외주비 반영',adjust:'포인트 조정'},states={draft:['정산 예정','b1'],confirmed:['정산 확정','b1'],held:['지급 보류','h'],paid:['지급 완료','d']}
// 선 아이콘. 다른 회사 로고는 쓰지 않는다.
const paths={home:'<path d="M4 11.2 12 4l8 7.2V19a1.5 1.5 0 0 1-1.5 1.5H15V15H9v5.5H5.5A1.5 1.5 0 0 1 4 19z"/>',list:'<path d="M5 6.5h14M5 12h14M5 17.5h9"/>',route:'<circle cx="6" cy="18" r="2.2"/><circle cx="18" cy="6" r="2.2"/><path d="M8.2 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.8"/>',people:'<circle cx="9" cy="8.5" r="3.5"/><path d="M2.8 19.5c.5-3.6 3-5.5 6.2-5.5s5.7 1.9 6.2 5.5M16 5.3a3.5 3.5 0 0 1 0 6.4M17.5 14.4c2 .7 3.3 2.4 3.7 5.1"/>',doc:'<path d="M6 5a1.5 1.5 0 0 1 1.5-1.5h6L18 8v11a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 19zM13.3 3.8V8H18M9 12.5h6M9 16h4"/>',check:'<circle cx="12" cy="12" r="8.5"/><path d="m8.4 12.3 2.5 2.5 4.8-5.3"/>',tune:'<path d="M4 7h9M17.5 7H20M4 17h2.5M11 17h9"/><circle cx="15.2" cy="7" r="2.2"/><circle cx="8.8" cy="17" r="2.2"/>',wallet:'<rect x="3.5" y="6" width="17" height="13" rx="3"/><path d="M3.5 10h17M15.5 14.5h1.5"/>',chev:'<path d="m9.5 6 6 6-6 6"/>',back:'<path d="m14.5 6-6 6 6 6"/>',copy:'<rect x="8.5" y="8.5" width="11.5" height="11.5" rx="2.5"/><path d="M15.5 5.6A2 2 0 0 0 13.6 4H6.5A2.5 2.5 0 0 0 4 6.5v7.1a2 2 0 0 0 1.6 1.9"/>',share:'<path d="M12 15V4M8 7.7 12 4l4 3.7M6 11.5h-.5A1.5 1.5 0 0 0 4 13v5.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V13a1.5 1.5 0 0 0-1.5-1.5H18"/>',qr:'<rect x="4" y="4" width="6.2" height="6.2" rx="1.5"/><rect x="13.8" y="4" width="6.2" height="6.2" rx="1.5"/><rect x="4" y="13.8" width="6.2" height="6.2" rx="1.5"/><path d="M14 14h2.5v2.5M20 14v.01M20 20h-2.5M14 20v-.01"/>',link:'<path d="M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.3l-1.2 1.2M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1.2-1.2"/>',chat:'<path d="M12 4.5c4.7 0 8.5 3 8.5 6.8s-3.8 6.8-8.5 6.8c-.7 0-1.4-.1-2-.2L6 20.5l.7-3.8c-2-1.2-3.2-3.1-3.2-5.4 0-3.8 3.8-6.8 8.5-6.8z"/>',msg:'<path d="M7 5h10a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3h-5l-4 3.2V17H7a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3zM8.5 9.7h7M8.5 12.7h4"/>',photo:'<path d="M4 9a2 2 0 0 1 2-2h1.8l1.3-2h5.8l1.3 2H18a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><circle cx="12" cy="12.8" r="3.3"/>',pen:'<path d="m5 19 .9-3.8L16.2 4.9a1.6 1.6 0 0 1 2.3 0l.6.6a1.6 1.6 0 0 1 0 2.3L8.8 18.1zM14.5 6.6l2.9 2.9"/>',pin:'<path d="M12 20.5s6.5-5.6 6.5-10.5a6.5 6.5 0 0 0-13 0c0 4.9 6.5 10.5 6.5 10.5z"/><circle cx="12" cy="10" r="2.4"/>',mail:'<rect x="3.5" y="5.5" width="17" height="13" rx="3"/><path d="m4.5 8 7.5 5.5L19.5 8"/>',cup:'<path d="M5 9h11v5.5a4.5 4.5 0 0 1-4.5 4.5h-2A4.5 4.5 0 0 1 5 14.5zM16 10.5h1.5a2.2 2.2 0 0 1 0 4.5H16M8.5 3.5v2M12.5 3.5v2"/>',globe:'<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.3 3.7 5.2 3.7 8.5s-1.2 6.2-3.7 8.5c-2.5-2.3-3.7-5.2-3.7-8.5s1.2-6.2 3.7-8.5z"/>',find:'<circle cx="10.8" cy="10.8" r="6.3"/><path d="m15.5 15.5 4.5 4.5"/>',play:'<rect x="3.5" y="5.5" width="17" height="13" rx="4"/><path d="m10.5 9.5 4 2.5-4 2.5z"/>',phone:'<path d="M7.5 4h2l1.3 4-2 1.5a11 11 0 0 0 5.7 5.7l1.5-2 4 1.3v2A3.5 3.5 0 0 1 16.5 20 12.5 12.5 0 0 1 4 7.5 3.5 3.5 0 0 1 7.5 4z"/>',person:'<circle cx="12" cy="8" r="4"/><path d="M4.5 20c.7-4 3.7-6 7.5-6s6.8 2 7.5 6"/>',plus:'<path d="M12 5.5v13M5.5 12h13"/>',turn:'<path d="M17 4l3 3-3 3M20 7H8a4 4 0 0 0-4 4M7 20l-3-3 3-3M4 17h12a4 4 0 0 0 4-4"/>',undo:'<path d="M8.5 5 4.5 9l4 4M5 9h9a5 5 0 0 1 0 10h-4"/>',down:'<path d="M12 4v11M8 11.5l4 3.8 4-3.8M5 20h14"/>',print:'<path d="M7 8.5V4h10v4.5M7 16.5H5.5A1.5 1.5 0 0 1 4 15v-5a1.5 1.5 0 0 1 1.5-1.5h13A1.5 1.5 0 0 1 20 10v5a1.5 1.5 0 0 1-1.5 1.5H17M7 14h10v6H7z"/>',x:'<path d="m6.5 6.5 11 11M17.5 6.5l-11 11"/>',clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',alert:'<path d="M12 8v5M12 16.3v.01"/><circle cx="12" cy="12" r="8.5"/>',more:'<path d="M6 12v.01M12 12v.01M18 12v.01" stroke-width="3"/>'}
const ic=n=>'<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">'+paths[n]+'</svg>',tile=(n,c='')=>'<span class="tile '+c+'">'+ic(n)+'</span>'
// 유입 경로 이름. 앞의 여덟 곳은 링크를 보낼 때 고를 수 있다(링크 끝에 붙는 글자).
const ways={kakao:['카카오톡','chat','k'],sms:['문자','msg','m'],instagram:['인스타그램','photo','i'],blog:['블로그','pen','b'],daangn:['당근','pin','d'],cafe:['카페','cup','c'],qr:['QR·명함','qr','q'],email:['이메일','mail','e'],naver:['네이버 검색','find'],google:['구글 검색','find'],daum:['다음','find'],youtube:['유튜브','play'],threads:['스레드','chat'],facebook:['페이스북','people'],band:['밴드','people'],web:['다른 사이트','globe'],direct:['경로 확인 안 됨','link'],phone:['전화번호로 연결','phone'],manual:['직접 지정','person']}
const way=(s,host)=>(['web','blog','cafe'].includes(s)&&host?(s==='web'?'':ways[s][0]+' ')+host:(ways[s]||ways.web)[0])
let me,turn=0,tab,person='',range='now',own={},picked='kakao',timer,part2='deals',only='all'
const say=t=>{toast.textContent=t;toast.classList.add('on');clearTimeout(timer);timer=setTimeout(()=>toast.classList.remove('on'),2600)}
async function call(op,p={}){const r=await fetch('/api/tm',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,p})});return [r.ok,await r.json()]}
const tm=async(op,p)=>{const [ok,d]=await call(op,p);if(!ok||d.error)throw Error(d.error||'요청을 처리하지 못했습니다. 잠시 후 다시 시도하세요.');return d}
// 불러오는 사이에 다른 화면으로 옮겼으면 늦게 온 답은 버린다
const reads=/^(customers|leads|sources|ledger|qr|partner\.(board|report))$/,fresh=()=>{const a=$('#box'),b=a.cloneNode(false);a.replaceWith(b);return b}
async function api(op,p){
 const now=turn,[ok,d]=await call('sales.'+op,p)
 if(now!==turn&&reads.test(op))throw Error('')
 if(d.auth===false){login();throw Error('')}
 if(!ok||d.error)throw Error(d.error||'요청을 처리하지 못했습니다. 잠시 후 다시 시도하세요.')
 return d
}
const run=fn=>async e=>{
 e?.preventDefault?.();const b=e?.submitter||e?.currentTarget,off=b?.tagName==='BUTTON';if(off)b.disabled=true;err.textContent=''
 try{await fn(e)}catch(x){if(x.message){const box=dlg.open&&dlg.querySelector('[data-err]');if(box)box.textContent=x.message;else{if(dlg.open)dlg.close();err.textContent=x.message;scrollTo({top:0})}}}finally{if(off)b.disabled=false}
}
const on=(s,fn,r=document)=>{for(const b of all(s,r))b.onclick=run(()=>fn(b))}

// 공통 모양
const card=(title,body,side='',cls='')=>'<section class="card '+cls+'">'+(title?'<div class="hd"><h2>'+title+'</h2>'+side+'</div>':'')+body+'</section>'
const head=(t,side='',back='')=>'<div class="head"><div>'+(back?'<button class="back" id="back">'+ic('back')+back+'</button>':'')+'<h1>'+t+'</h1></div>'+side+'</div>'
const tag=(t,c='')=>'<span class="tag '+c+'">'+t+'</span>'
const none=(icon,t)=>'<div class="none">'+tile(icon)+t+'</div>'
const row=o=>{const el=o.on?'button':'div';return '<'+el+(o.on?' type="button" '+o.on:'')+' class="row">'+(o.icon||'')+'<span class="m'+(o.icon?'':' w')+'"><span class="t">'+o.t+'</span>'+(o.sub||[]).filter(Boolean).map(x=>'<small>'+x+'</small>').join('')+(o.bar?'<span class="track"><i style="width:'+o.bar.toFixed(1)+'%"></i></span>':'')+'</span>'+(o.n!=null||o.rs?'<span class="e">'+(o.n!=null?'<span class="n '+(o.nc||'')+'">'+o.n+'</span>':'')+(o.rs?'<small>'+o.rs+'</small>':'')+'</span>':'')+(o.on?ic('chev'):'')+(o.act?'<span class="act">'+o.act+'</span>':'')+'</'+el+'>'}
const btn=(t,attr='',cls='',icon='')=>'<button type="button" class="b '+cls+'" '+attr+'>'+(icon?ic(icon):'')+t+'</button>'
const face=n=>'<span class="tile dark">'+esc(String(n||'?').trim().slice(0,1))+'</span>'

// 창: 휴대폰에서는 아래에서 올라오고 PC에서는 가운데 뜬다
function show(html,soft=true){
 dlg.innerHTML='<div class="pane">'+html+'<button type="button" class="x" data-x aria-label="닫기">'+ic('x')+'</button></div>'
 dlg.querySelector('[data-x]').onclick=()=>dlg.close();dlg.onclick=e=>{if(soft&&e.target===dlg)dlg.close()}
 if(!dlg.open)dlg.showModal();dlg.scrollTop=0
}
const field=f=>f.type==='check'?'<label class="c">'+esc(f.label)+'<input type="checkbox" name="'+f.name+'"'+(f.value?' checked':'')+'></label>':'<label>'+esc(f.label)+(f.options?'<select name="'+f.name+'">'+f.options.map(([v,t])=>'<option value="'+esc(v)+'"'+(String(v)===String(f.value??'')?' selected':'')+'>'+esc(t)+'</option>').join('')+'</select>':'<input name="'+f.name+'" type="'+(f.type||'text')+'" value="'+esc(f.value??'')+'"'+(f.need===false?'':' required')+(f.type==='number'?' step="1" inputmode="numeric"':'')+' autocomplete="off" '+(f.attr||'')+'>')+'</label>'
function ask(title,fields,button,go,note=''){
 show('<h2>'+esc(title)+'</h2>'+(note?'<p class="note">'+note+'</p>':'')+'<form>'+fields.map(field).join('')+'<p data-err role="alert"></p><button class="b p">'+esc(button)+'</button></form>',false)
 dlg.querySelector('form').onsubmit=run(async e=>{
  const v=Object.fromEntries(new FormData(e.target))
  for(const f of fields){if(f.type==='check')v[f.name]=e.target.elements[f.name].checked;if(f.type==='number')v[f.name]=Number(v[f.name])}
  await go(v);dlg.close()
 })
}
const reason=(value='',label='사유')=>({name:'reason',label:label+' (기록에 남습니다)',value,attr:'minlength="2" maxlength="300"'})
const act=(op,p)=>async v=>{await api(op,{...p,...v});await load();say('저장했습니다')}
function menu(title,items,note=''){
 show('<h2>'+esc(title)+'</h2>'+(note?'<p class="note">'+note+'</p>':'')+'<div class="rows">'+items.map((x,i)=>row({on:'data-k="'+i+'"',icon:tile(x[0],x[3]||''),t:x[1]})).join('')+'</div>')
 on('[data-k]',b=>items[b.dataset.k][2](),dlg)
}
const lines=list=>'<dl class="lines">'+list.filter(x=>x&&x[1]!=null&&x[1]!=='').map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')+'</dl>'
async function save(op,p){
 const d=await api(op,p),a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([Uint8Array.from(atob(d.data),c=>c.charCodeAt(0))],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));a.download=d.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)
}

// 로그인과 메뉴
function login(){
 me=null;$('#nav').innerHTML='';$('#user').innerHTML='';if(dlg.open)dlg.close();window.gpAdmin?.unmount()
 app.innerHTML='<form class="login"><h1>직원 로그인</h1><label>사번<input name="id" required autocomplete="username" inputmode="numeric"></label><label>비밀번호<input name="password" type="password" required minlength="12" autocomplete="current-password"></label><button class="b p">로그인</button><small>처음 로그인하거나 비밀번호를 잊었다면 <a href="/tm.html">TM 영업관리</a>에서 발급 코드로 설정하세요.</small></form>'
 $('.login').onsubmit=run(async e=>{const [,d]=await call('login',Object.fromEntries(new FormData(e.target)));if(d.error)throw Error(d.error);await load()})
}
const tabs=()=>me.owner?[['todo','할 일','check',todo().length],['staff','직원별 실적','people'],['report','유입·결제 보고서','doc'],['source','유입','route'],['pay','정산','wallet'],['partner','파트너','link',me.partnerTodo],['rule','설정','tune']]:[['home','내 실적','home'],['ledger','적립','list'],['source','유입','route'],['people','고객','people'],['sheets','정산서','doc']]
async function load(){
 me=await api('me');$('#ex').hidden=!me.sample
 if(!me.owner)$('#user').innerHTML='<button type="button" id="whoami"><span class="av">'+esc(me.who.slice(0,1))+'</span>'+esc(me.who)+'</button>'
 if(!me.owner)$('#whoami').onclick=()=>menu(me.who,[['phone','TM 영업관리',()=>location.assign('/tm.html')],['x','로그아웃',async()=>{await call('logout');login()}]])
 if(!tab)[tab,person='']=location.hash.slice(1).split('/')
 if(!tabs().some(t=>t[0]===tab))[tab,person]=[me.owner?'staff':'home','']
 if(tab==='partner'&&person)range='all'
 await draw()
}
// 주소 뒤에 탭을 적어 두어 뒤로 가기와 관리자 메뉴의 바로가기가 통한다. 예: /sales.html#staff/사번
async function open(t,p=''){tab=t;person=p;history.pushState(null,'','#'+t+(p?'/'+p:''));await draw();scrollTo(0,0)}
addEventListener('popstate',()=>{if(!me)return;[tab,person='']=location.hash.slice(1).split('/');if(!tabs().some(t=>t[0]===tab))[tab,person]=[me.owner?'staff':'home',''];if(dlg.open)dlg.close();run(draw)()})
async function draw(){
 turn++
 if(me.owner){
  if(!['staff','partner'].includes(tab))person=''
  const go=t=>()=>run(()=>open(t))()
  window.gpAdmin?.mount(tab,{own:{...Object.fromEntries(tabs().map(([t])=>[t,go(t)])),person:id=>run(()=>open('staff',id))()},person:tab==='staff'?person:'',staff:me.staff,count:{todo:todo().length,partner:me.partnerTodo||0},sample:!!me.sample})
  if(tab==='partner'&&person)return mate(person)
  return person&&me.staff.some(s=>s.id===person)?worker(me.staff.find(s=>s.id===person)):views[tab]()
 }
 $('#nav').innerHTML=tabs().map(([k,t,i,n])=>'<button type="button" data-tab="'+k+'"'+(k===tab?' aria-current="page"':'')+'>'+ic(i)+t+(n?'<em aria-label="'+n+'건">'+n+'</em>':'')+'</button>').join('')
 on('[data-tab]',b=>open(b.dataset.tab))
 await views[tab]()
}

// 구간 눈금: 한 칸이 계약 한 건
function gauge(s){
 if(!s.rule)return '<div class="gauge"><small>인센티브율이 아직 등록되지 않았습니다. 등록 전 결제는 적립 대기로 보관됩니다.</small></div>'
 const {upto,low,high}=s.rule,left=upto-s.count
 if(upto<=0)return '<div class="gauge"><div class="now"><span>신규 계약 '+num(s.count)+'건</span><small>신규 계약에 '+high+'% 적용</small></div></div>'
 const label='누적 신규 계약 '+num(s.count)+'건, 기준 '+upto+'건'
 return '<div class="gauge"><div class="now"><span>신규 계약 '+num(s.count)+'건</span><small>'+(left>0?left+'건 더 채우면 '+high+'%':'신규 계약에 '+high+'% 적용 중')+'</small></div>'+(upto<=60?'<div class="ticks" role="img" aria-label="'+label+'">'+Array.from({length:upto},(_,i)=>'<i style="--i:'+i+'" class="'+(i<s.count?'on':'')+'"></i>').join('')+'</div>':'<div class="track" role="img" aria-label="'+label+'"><i style="width:'+Math.min(100,s.count/upto*100)+'%"></i></div>')+'<div class="ends"><span>1건부터 <b>'+low+'%</b></span><span>'+(upto+1)+'건부터 <b>'+high+'%</b></span></div></div>'
}
function steps(f){
 const list=[['링크 클릭',f.clicks],['회원가입',f.joined],['제작 신청',f.applied],['제작 시작',f.started],['결제 완료',f.paid]].filter(x=>x[1]!=null),top=Math.max(1,...list.map(x=>x[1]))
 return '<dl class="steps">'+list.map(([t,n],i)=>'<div><dt>'+t+'</dt><dd>'+num(n)+'</dd><div class="track"><i style="width:'+(n/top*100).toFixed(1)+'%"></i></div><small>'+(i&&n&&n<=f.clicks?'클릭의 '+Math.round(n/f.clicks*100)+'%':'')+'</small></div>').join('')+'</dl><p style="margin-top:14px"><small>제작 신청은 신청서를 낸 고객, 제작 시작은 편집기에서 홈페이지를 만들기 시작한 고객입니다. 둘 중 하나만 한 고객도 있습니다.</small></p>'
}

// 보낼 곳을 고르면 그곳 전용 링크로 바뀐다
const sender=code=>'<div data-send="'+code+'"><div class="chan" role="radiogroup" aria-label="보낼 곳">'+Object.entries(ways).filter(x=>x[1][2]).map(([k,[t,i]])=>'<button type="button" role="radio" data-way="'+k+'">'+tile(i)+t+'</button>').join('')+'</div><p class="url"></p><small></small><div class="btns">'+btn('링크 복사','data-copy','p g','copy')+btn('보내기','data-share','g','share')+btn('QR','data-qr','g','qr')+'</div></div>'
function bindSend(root=document){
 for(const box of all('[data-send]',root)){
  const code=box.dataset.send,at=()=>link(code,ways[picked][2])
  const paint=()=>{for(const b of all('[data-way]',box))b.setAttribute('aria-checked',b.dataset.way===picked);box.querySelector('.url').textContent=at();box.querySelector('.url+small').textContent='이 링크로 들어온 고객은 유입 경로에 “'+ways[picked][0]+'” 이름으로 표시됩니다.'}
  for(const b of all('[data-way]',box))b.onclick=()=>{picked=b.dataset.way;paint()}
  on('[data-copy]',async()=>{await navigator.clipboard.writeText('https://'+at());say(ways[picked][0]+' 링크를 복사했습니다')},box)
  const share=box.querySelector('[data-share]');share.hidden=!navigator.share
  share.onclick=run(async()=>{try{await navigator.share({title:'구조픽 홈페이지 제작',text:'구조픽 홈페이지 제작 안내입니다.',url:'https://'+at()})}catch(e){if(e.name!=='AbortError')throw e}})
  on('[data-qr]',async()=>{const tagged=code+'-q',{src}=await api('qr',{code:tagged});show('<h2>영업 링크 QR</h2><p class="note">명함이나 전단에 넣으세요. 찍고 들어오면 QR·명함으로 기록됩니다.</p><img class="qr" alt="영업 링크 QR코드" src="'+src+'"><a class="b p" download="구조픽_영업링크_QR.png" href="'+src+'">'+ic('down')+'그림으로 저장</a>')},box)
  paint()
 }
}
const sendTo=(title,code,note='')=>{show('<h2>'+esc(title)+'</h2>'+(note?'<p class="note">'+note+'</p>':'')+sender(code));bindSend(dlg)}

// 기간 고르기. 적립 내역과 유입 경로가 함께 쓴다
function period(){const t=today(),base=t.slice(0,8)+'20',end=t.slice(8)>='20'?shift(base,1):base;return {from:shift(end,-1),to:shift(end,0,-1)}}
const spans=s=>({day:['오늘',today(),today()],now:['이번 정산기간',s.from,s.to],last:['지난 정산기간',shift(s.from,-1),shift(s.from,0,-1)],m3:['최근 3개월',shift(today(),-3),today()],m6:['최근 6개월',shift(today(),-6),today()],all:['전체','2000-01-01','2999-01-01']})
const dates=s=>{const x=spans(s)[range];return x?[x[1],x[2]]:[own.from,own.to]}
const chips=s=>'<div class="chips" role="group" aria-label="기간">'+Object.entries(spans(s)).map(([k,[t]])=>'<button type="button" data-range="'+k+'" aria-pressed="'+(k===range)+'">'+t+'</button>').join('')+'<button type="button" data-range="own" aria-pressed="'+(range==='own')+'">'+(range==='own'?day(own.from)+'~'+day(own.to):'직접 설정')+'</button></div>'
function bindChips(box,s,again){
 on('[data-range]',async b=>{
  if(b.dataset.range==='own')return ask('기간 설정',[{name:'from',label:'시작일',type:'date',value:own.from||s.from},{name:'to',label:'종료일',type:'date',value:own.to||today()}],'이 기간 보기',async v=>{if(v.from>v.to)throw Error('종료일이 시작일보다 빠릅니다.');own=v;range='own';await again()})
  range=b.dataset.range;await again()
 },box)
}
// 날짜별로 묶은 적립 내역. 누르면 주문번호와 적용률까지 보인다
const mark=r=>r.kind==='first'?tile('plus','in'):r.kind==='repeat'?tile('turn','in'):r.kind==='adjust'?tile('pen'):tile('undo','out')
function ledgerRows(rows){
 if(!rows.length)return none('list','이 기간에는 적립 내역이 없습니다')
 let last='',out=''
 rows.forEach((r,i)=>{
  const d=local(r.at).slice(0,10);if(d!==last){out+=(last?'</div>':'')+'<p class="date">'+(d===today()?'오늘':said(d)+' '+week(d))+'</p><div class="rows">';last=d}
  out+=row({on:'data-row="'+i+'"',icon:mark(r),t:esc(r.shop||(r.kind==='adjust'?'포인트 조정':'상호 없음')),sub:[r.kind==='adjust'?esc(r.reason):esc(r.product||'')+', '+(r.kind==='first'?(r.nth?r.nth+'번째 ':'')+'신규':kinds[r.kind])],n:pt(r.points),nc:r.points>0?'in':'',rs:(r.points>0&&r.rate!=null?r.rate+'% ':'')+esc(r.status)})
 })
 return out+'</div>'
}
async function ledger(box,s,p={}){
 const [from,to]=dates(s),{rows}=await api('ledger',{...p,from,to}),total=rows.reduce((n,r)=>n+r.points,0),holds=p.staff?[]:me.holds||[]
 box.innerHTML=chips(s)+(holds.length&&!me.owner?card('적립을 기다리는 결제 '+holds.length+'건',waits(holds)):'')+card('합계 '+num(total)+'P',ledgerRows(rows),btn('엑셀','id="xl"','s','down'))
 bindChips(box,s,()=>ledger(box,s,p));on('#xl',()=>save('xlsx',{...p,from,to}),box);on('[data-row]',b=>{
  const r=rows[b.dataset.row];show('<h2>'+esc(r.shop||kinds[r.kind])+'</h2><p class="sum" style="font-size:38px;margin:-8px 0 0">'+pt(r.points)+'</p>'+lines([['구분',kinds[r.kind]+(r.nth&&r.kind==='first'?' '+r.nth+'번째':'')],['상품',esc(r.product||'')],['결제금액',r.amount?won(r.amount):''],['적용률',r.rate!=null?r.rate+'%':''],['상태',esc(r.status)],['적립 일시',kst(r.at)],['정산일',day(r.period)],['사유',esc(r.reason||'')],['주문번호',esc(r.receipt||'')]]))
 },box)
}
const waits=list=>'<div class="rows">'+list.map(h=>row({icon:tile('clock','wait'),t:esc(h.shop||'상호 없음'),sub:[esc(h.product)+', '+esc(h.why)+(h.kind?', 확인되면 '+h.rate+'%':'')],n:won(h.amount),rs:kst(h.at)})).join('')+'</div>'

// 유입 경로
function plot(days,from,to){
 if(!days.length)return ''
 const first=from<days[0].day&&from<'2001'?days[0].day:from,end=to>today()?today():to,span=(Date.parse(end)-Date.parse(first))/86400000+1,size=span<=35?1:span<=130?7:30,count=Math.max(1,Math.ceil(span/size)),bins=Array(count).fill(0)
 for(const d of days){const i=Math.floor((Date.parse(d.day)-Date.parse(first))/86400000/size);if(i>=0&&i<count)bins[i]+=Number(d.clicks)}
 const top=Math.max(1,...bins),name=i=>{const a=shift(first,0,i*size),b=shift(first,0,i*size+size-1);return size===1?said(a)+' '+week(a):said(a)+'부터 '+said(b>end?end:b)}
 return '<div class="plot"><div class="cols" role="group" aria-label="날짜별 클릭">'+bins.map((n,i)=>'<button type="button" tabindex="'+(n?0:-1)+'" data-tip="'+name(i)+', '+num(n)+'회" aria-label="'+name(i)+', '+num(n)+'회"><i style="height:'+(n/top*100).toFixed(1)+'%"></i></button>').join('')+'</div><div><span>'+said(first)+'</span><span>'+(size===1?'하루':size===7?'일주일':'30일')+' 단위, 가장 많은 때 '+num(top)+'회</span><span>'+(end===today()?'오늘':said(end))+'</span></div></div>'
}
function bindPlot(box){
 for(const b of all('[data-tip]',box)){
  const open=()=>{box.querySelector('.tip')?.remove();const t=document.createElement('div'),w=b.parentNode.parentNode;t.className='tip';t.textContent=b.dataset.tip;w.append(t);const x=b.offsetLeft+b.offsetWidth/2,h=t.offsetWidth/2;t.style.left=Math.min(Math.max(x,h),w.offsetWidth-h)+'px'}
  b.onpointerenter=b.onfocus=b.onclick=open;b.onpointerleave=b.onblur=()=>box.querySelector('.tip')?.remove()
 }
}
async function sources(box,s,p={}){
 const [from,to]=dates(s),d=await api('sources',{...p,from,to}),add=k=>d.rows.reduce((n,r)=>n+Number(r[k]),0),top=Math.max(1,...d.rows.map(r=>r.clicks)),clicks=add('clicks'),multi=me.owner&&!p.staff&&me.staff.length>1
 box.innerHTML=chips(s)+card('','<dl class="nums w5">'+[['링크 클릭',num(clicks)+'회'],['가입',num(add('joined'))+'명'],['제작 신청',num(add('applied'))+'명'],['결제',num(add('paid'))+'명'],['결제금액',won(add('spent'))]].map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')+'</dl>'+plot(d.days,from,to))+
 card('어디에서 들어왔나',d.rows.length?'<div class="rows">'+d.rows.map(r=>row({icon:tile((ways[r.source]||ways.web)[1]),t:(ways[r.source]||ways.web)[0],sub:['가입 '+num(r.joined)+'명, 신청 '+num(r.applied)+'명, 결제 '+num(r.paid)+'명'+(Number(r.spent)?', '+won(r.spent):'')],bar:r.clicks/top*100,n:r.clicks?num(r.clicks)+'회':null,rs:r.clicks&&clicks?Math.round(r.clicks/clicks*100)+'%':''})).join('')+'</div>':none('route','이 기간에는 링크로 들어온 기록이 없습니다'))+
 card('최근 들어온 사람',d.recent.length?'<div class="rows">'+d.recent.map(r=>row({icon:tile((ways[r.source]||ways.web)[1],r.state==='방문'?'':'in'),t:esc(r.shop||r.lead||way(r.source,r.host))+(r.state==='방문'?'':' '+tag(r.state==='신청'?'제작 신청':r.state,r.state==='결제'?'d':r.state==='신청'?'b1':'')),sub:[[r.shop||r.lead?esc(way(r.source,r.host)):'',r.mobile?'휴대폰':'PC',multi?esc(who(r.staff)):''].filter(Boolean).join(', ')],rs:kst(r.at).slice(5)})).join('')+'</div>':none('clock','아직 들어온 사람이 없습니다'))+
 '<p style="padding:4px 6px"><small>같은 사람은 하루 한 번만 셉니다. 보낼 곳을 고르지 않은 링크는 메신저나 사이트가 알려 주는 경우에만 경로를 알 수 있습니다. 가입하지 않은 방문자는 업체별 링크를 보낸 경우에만 업체명이 보입니다.</small></p>'
 bindChips(box,s,()=>sources(box,s,p));bindPlot(box)
}

// 고객
const stageTag=c=>tag(esc(c.stage),c.stage==='결제 완료'?'d':c.stage==='미결제'?'h':c.stage==='제작 신청'?'b1':'')
const goods={homepage:'홈페이지','place-setup':'플레이스 세팅','review-care':'리뷰 관리',logo:'로고 제작',reels:'릴스·쇼츠','menu-photo':'메뉴 사진 변환','menu-qr':'메뉴판·QR','instagram-start':'인스타 시작','detail-page':'상세페이지','store-setup':'스토어·배달앱 입점','season-campaign':'시즌 캠페인','subscription-basic':'월 구독 베이직','subscription-standard':'월 구독 스탠다드','subscription-premium':'월 구독 프리미엄',portfolio:'작업 사례 문의'}
const asked={new:'신규 접수',consulting:'상담중',draft_sent:'시안발송',contracted:'계약',in_progress:'제작중',completed:'완료',closed:'종료'}
const wants=a=>(Array.isArray(a.services)&&a.services.length?a.services.map(x=>goods[x]||x).join(', '):'상담')+' 신청'
const applies=c=>c.applied?.length?'<h3>신청 내역</h3><div class="rows">'+c.applied.map(a=>row({icon:tile('doc','in'),t:esc(wants(a))+' '+tag(esc(asked[a.status]||a.status),'b1'),sub:[kst(a.at)]})).join('')+'</div>':''
const people=rows=>rows.length?'<div class="rows">'+rows.map((c,i)=>row({on:'data-who="'+i+'"',icon:face(c.shop||c.name),t:esc(c.shop||c.name)+' '+stageTag(c)+(c.state==='review'?tag('담당자 확인 중','h'):''),sub:[c.applied?.length&&c.stage!=='결제 완료'?esc(wants(c.applied[0]))+', '+kst(c.applied[0].at).slice(5):'',esc(way(c.source))+', '+said(local(c.joined))+' 가입'+(c.next?', 재통화 '+esc(c.next.slice(5,16).replace('-','.').replace('T',' ')):'')],n:c.spent?won(c.spent):null})).join('')+'</div>':none('people','해당하는 고객이 없습니다')
const bindPeople=(rows,box)=>on('[data-who]',b=>{const c=rows[b.dataset.who];show('<h2>'+esc(c.shop||c.name)+'</h2>'+lines([['단계',esc(c.stage)],['이름',esc(c.name)],['유입 경로',esc(way(c.source,c.host))],['연결한 날',day(local(c.joined))],['결제금액',c.spent?won(c.spent):''],['통화',esc(c.call||'')],['계약',esc(c.deal||'')],['재통화',esc((c.next||'').replace('T',' '))],['메모',esc((c.memo||'').slice(0,300))]])+applies(c)+'<div class="btns">'+(c.phone?'<a class="b p g" href="tel:'+esc(c.phone)+'">'+ic('phone')+esc(c.phone)+'</a>':'')+(me.owner?'':'<a class="b g" href="/tm.html">통화 기록 쓰기</a>')+'</div>')},box)

// 가입하지 않고 신청서만 낸 고객
const guests=list=>list?.length?card('가입 전 신청 '+list.length+'건','<div class="rows">'+list.map(g=>row({icon:face(g.shop||g.name),t:esc(g.shop||g.name||'이름 없음')+' '+tag('제작 신청','b1'),sub:[esc(wants(g))+', '+kst(g.at).slice(5)+', '+esc(way(g.source,g.host)),(g.phone?'<a href="tel:'+esc(g.phone)+'">'+esc(g.phone)+'</a>':'')]})).join('')+'</div><p style="margin-top:8px"><small>같은 휴대폰으로 가입하거나 접수번호를 연결하면 담당 고객으로 등록됩니다.</small></p>'):''

// 누가 데려온 손님이 무엇을 주문하고 결제했는지. 보고서, 파트너, 직원 화면이 함께 쓴다. 자료는 DB의 gp.partner_report 한 곳에서 온다.
const unit=(id,n)=>String(id).startsWith('P')?won(n):num(n)+'P',sold=o=>o.paid?o.amount-o.refunded:0,full=o=>o.paid&&o.refunded>=o.amount
const good=o=>esc(o.product==='홈페이지'&&o.way==='url'?'참고 사이트 홈페이지':o.product||'상품'),came=c=>!c?'':c.via==='give'?'만들어서 넘긴 홈페이지':esc(way(c.source,c.host))
const orderTag=o=>tag(esc(o.label),o.paid?(o.refunded>0?'x':'d'):'h'),earned=o=>!o.paid||!o.staff?'':o.note?esc(o.note.split(':')[0]):'적립 '+unit(o.staff,o.points)
const when=v=>{const t=local(v);return Date.now()-Date.parse(v)<300*864e5?said(t):day(t)}
const phone=v=>{const t=String(v||'').replace(/\D/g,'');return t?'<a href="tel:'+t+'">'+esc(t.replace(/^(01\d|02|0\d\d)(\d{3,4})(\d{4})$/,'$1-$2-$3'))+'</a>':''}
const plus=(list,f)=>list.reduce((n,x)=>n+Number(f(x)||0),0)
function tally(d){
 const P=d.orders.filter(o=>o.paid),buyers=new Set(P.filter(o=>!full(o)).map(o=>o.member))
 return {came:d.customers.filter(c=>c.fresh).length,buyers:buyers.size,count:P.filter(o=>!full(o)).length,won:plus(P,sold),back:plus(P,o=>o.refunded),wait:d.orders.filter(o=>!o.paid).length,points:plus(P,o=>o.points)}
}
const figures=(list,c='')=>'<dl class="nums w3 '+c+'">'+list.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')+'</dl>'
const label=(d,id)=>id?esc(d.people.find(p=>p.id===id)?.label||id):'링크 없이 온 손님'
const buyer=(d,o)=>d.customers.find(c=>c.id===o.member&&c.staff===o.staff)
const orderRow=(d,o,i)=>row({on:'data-o="'+i+'"',icon:tile(full(o)?'undo':o.paid?'check':'clock',full(o)?'out':o.paid?'in':'wait'),t:esc(o.shop||buyer(d,o)?.shop||'상호 없음')+' '+orderTag(o),sub:[good(o)+(o.given?', 넘긴 홈페이지':buyer(d,o)?', '+came(buyer(d,o)):''),when(o.at)+(o.paid?' 결제':' 주문')],n:won(o.paid?sold(o):o.amount),rs:earned(o)})
function orderBox(d,o){
 const c=buyer(d,o)||{};show('<h2>'+esc(o.shop||c.shop||'상호 없음')+'</h2>'+lines([['상태',orderTag(o)],['상품',good(o)],[o.paid?'결제금액':'주문금액',won(o.amount)],['환불',o.refunded?won(-o.refunded):''],['적립',o.paid&&o.staff?(o.note?esc(o.note):unit(o.staff,o.points)+(o.rate!=null?', '+o.rate+'%':'')):''],['데려온 사람',label(d,o.staff)],['들어온 길',o.given?'만들어서 넘긴 홈페이지':came(c)],['손님',esc(c.name||'')],['연락처',phone(c.phone)],[o.paid?'결제한 때':'주문한 때',kst(o.at)],['주문번호','<span style="font-size:14px">'+esc(o.receipt)+'</span>']]))
}
const bought=(d,c)=>d.orders.filter(o=>o.member===c.id&&o.staff===c.staff)
const customerRow=(d,c,i)=>{const L=bought(d,c),P=L.filter(o=>o.paid);return row({on:'data-c="'+i+'"',icon:face(c.shop||c.name),t:esc(c.shop||c.name)+' '+tag(esc(c.stage),c.stage==='결제 완료'?'d':c.stage==='결제 전'?'h':c.stage==='제작 신청'?'b1':'')+(c.state==='review'?tag('확인 중','h'):''),sub:[came(c)+', '+when(c.at)+(c.via==='give'?' 받음':' 가입'),...L.slice(0,3).map(o=>when(o.at)+' '+good(o)+' '+(L.length>1||!o.paid?won(o.amount)+' ':'')+(o.paid?(full(o)?'전액 환불':o.refunded?won(o.refunded)+' 환불':'결제'):esc(o.label))),L.length>3?'외 '+(L.length-3)+'건':''],n:P.length?won(plus(P,sold)):null,rs:P.length&&c.staff?'적립 '+unit(c.staff,plus(P,o=>o.points)):''})}
function customerBox(d,c){
 const L=bought(d,c);show('<h2>'+esc(c.shop||c.name)+'</h2>'+lines([['단계',esc(c.stage)],['이름',esc(c.name)],['연락처',phone(c.phone)],['데려온 사람',label(d,c.staff)],['들어온 길',came(c)],[c.via==='give'?'받은 날':'가입한 날',kst(c.at)]])+'<h3>주문과 결제 '+L.length+'건</h3>'+(L.length?'<div class="rows">'+L.map((o,i)=>orderRow(d,o,i)).join('')+'</div>':none('list','아직 주문이 없습니다')))
 on('[data-o]',b=>orderBox(d,L[b.dataset.o]),dlg)
}
// 한 사람이 만든 주문과 결제, 데려온 손님
async function deals(box,staff,s,kind){
 const [from,to]=dates(s),d=await api('partner.report',{staff,from,to}),t=tally(d),again=()=>deals(box,staff,s,kind)
 const sorts={all:['전체',d.orders],paid:['결제',d.orders.filter(o=>o.paid&&!full(o))],wait:['결제 전',d.orders.filter(o=>!o.paid)],back:['환불',d.orders.filter(o=>o.refunded>0)]};if(!sorts[only])only='all'
 const L=kind==='who'?d.customers:sorts[only][1]
 box.innerHTML=chips(s)+card('',figures([['데려온 손님',num(t.came)+'명'],['결제한 손님',num(t.buyers)+'명'],['결제',num(t.count)+'건'],['결제금액',won(t.won)],['환불',won(t.back)],['적립',unit(staff,t.points)]],'tight'))+
  (kind==='who'?card('데려온 손님 '+num(L.length)+'명',L.length?'<div class="rows">'+L.map((c,i)=>customerRow(d,c,i)).join('')+'</div>':none('people','이 기간에 데려온 손님이 없습니다'),btn('엑셀','data-book','s','down')):
  '<div class="chips" role="group" aria-label="주문 상태">'+Object.entries(sorts).map(([k,[n,r]])=>'<button type="button" data-only="'+k+'" aria-pressed="'+(k===only)+'">'+n+' '+r.length+'</button>').join('')+'</div>'+card('주문·결제 '+num(L.length)+'건',L.length?'<div class="rows">'+L.map((o,i)=>orderRow(d,o,i)).join('')+'</div>':none('list','이 기간에는 해당하는 내역이 없습니다'),btn('엑셀','data-book','s','down')))
 bindChips(box,s,again);on('[data-only]',b=>{only=b.dataset.only;return again()},box);on('[data-o]',b=>orderBox(d,L[b.dataset.o]),box);on('[data-c]',b=>customerBox(d,L[b.dataset.c]),box);on('[data-book]',()=>save('partner.reportBook',{staff,from,to}),box)
}

// 정산서
const sheetRow=(x,o={})=>row({icon:tile('doc',x.state==='paid'?'':'in'),t:said(x.period)+' 정산 '+tag(...states[x.state]),sub:[me.owner&&esc(x.label),'세전 '+won(x.payable)+', 원천징수 '+won(x.tax+x.local_tax)+(x.paid&&x.state!=='paid'?', 지금까지 '+won(x.paid)+' 지급':'')+(x.carry_out?', 다음 달로 '+num(x.carry_out)+'P 이월':''),x.note&&esc(x.note)],n:won(x.net),rs:'실지급액',...o})
async function sheet(id){
 const x=await api('sheet',{id})
 app.innerHTML=head('정산명세서','<div class="btns">'+btn('PDF','id="pdf"','s','print')+btn('엑셀','id="xl"','s','down')+'</div>','목록')+'<section class="card paper"><h2>인센티브 정산명세서</h2><p style="margin-top:6px">'+esc(x.label)+' '+tag(...states[x.state])+'<br><small>'+day(x.from)+'부터 '+day(x.to)+'까지, 지급 예정일 '+day(x.period)+'</small></p><table style="margin-top:20px"><tbody>'+[['적립 합계',x.plus],['취소 및 차감',x.minus],['지난달에서 이월',x.carry_in],['지급 대상 (세전)',x.payable],['소득세',-x.tax],['지방소득세',-x.local_tax]].map(([k,v])=>'<tr><td>'+k+'</td><td class="r">'+won(v)+'</td></tr>').join('')+'</tbody></table><div class="total"><span>실지급액</span><b>'+won(x.net)+'</b></div>'+(x.carry_out?'<p><small>'+num(x.carry_out)+'P는 다음 정산에서 차감합니다.</small></p>':'')+(x.payouts.length?'<h3>지급 기록</h3><table><tbody>'+x.payouts.map(p=>'<tr><td>'+day(p.date)+'</td><td>'+esc(p.memo)+'</td><td class="r">'+won(p.amount)+'</td></tr>').join('')+'</tbody></table>':'')+'<h3>상세 내역 '+x.items.length+'건</h3><div class="scroll"><table><thead><tr><th>일시</th><th>고객과 상품</th><th>구분</th><th class="r">결제금액</th><th class="r">포인트</th></tr></thead><tbody>'+x.items.map(r=>'<tr><td>'+kst(r.at)+'</td><td>'+esc(r.shop||'')+'<br><small>'+esc(r.product||r.reason)+'</small></td><td>'+kinds[r.kind]+(r.rate!=null?' '+r.rate+'%':'')+'</td><td class="r">'+(r.amount?num(r.amount):'')+'</td><td class="r">'+num(r.points)+'</td></tr>').join('')+'</tbody></table></div><p style="margin-top:16px"><small>포인트는 부가세와 외주비를 뺀 금액에 적용률을 곱한 값입니다. 1P는 1원이며, 원천징수세액은 지급일의 세율로 계산했습니다.</small></p></section>'
 scrollTo(0,0);on('#back',draw);$('#pdf').onclick=()=>print();on('#xl',()=>save('xlsx',{id}))
}

const todo=()=>[...me.reviews.map(x=>({t:'review',...x})),...me.holds.filter(h=>h.why!=='담당자 확인').map(x=>({t:'hold',...x})),...me.candidates.map(x=>({t:'cand',...x})),...me.statements.filter(x=>x.state==='draft').map(x=>({t:'sheet',...x})),...me.errors.map(x=>({t:'error',...x}))]
const who=id=>me.staff?.find(s=>s.id===id)?.label||id
const staffOptions=()=>me.staff.filter(s=>!s.left).map(s=>[s.id,s.label+' ('+s.id+')'])
const seg=(list,now)=>'<div class="seg" role="group">'+list.map(([k,t])=>'<button type="button" data-seg="'+k+'" aria-pressed="'+(k===now)+'">'+t+'</button>').join('')+'</div>'
let part='rule'
const views={
 home(){
  const s=me.summary,left=Math.round((Date.parse(s.payday)-Date.parse(today()))/86400000)
  app.innerHTML=head('내 실적')+'<section class="card hero"><p class="k">이번 정산 예정</p><p class="sum">'+num(s.expected)+'<em>P</em></p><p class="s"><b>'+said(s.payday)+' '+week(s.payday)+' 지급</b>'+(left>0?', '+left+'일 남음':'')+'</p>'+(s.expected<0?'<p class="s">환불 차감이 적립보다 커서 부족분은 다음 정산에서 뺍니다.</p>':'')+gauge(s)+'</section>'+
  '<div class="two">'+card('나의 영업 링크',s.link?sender(s.link.code):'<p class="none">아직 발급된 링크가 없습니다. 관리자에게 요청하세요.</p>')+card('한눈에 보기',lines([['보유 포인트',num(s.balance)+'P'],['누적 지급',won(s.paidOut)],['이번 기간 신규',num(s.firstNow)+'건'],['이번 기간 반복매출',num(s.repeatNow)+'P'],s.rule&&['반복매출 비율',s.rule.again+'%'],['집계 기간',said(s.from)+'~'+said(s.to)]])+(s.rule?'<p style="margin-top:10px"><small>'+(s.rule.vat?'부가세와 외주비':'외주비')+'를 뺀 금액으로 계산하고, 지급할 때 세금을 원천징수합니다.</small></p>':''))+'</div>'+
  (me.holds.length?card('적립을 기다리는 결제 '+me.holds.length+'건',waits(me.holds)):'')+card('링크에서 결제까지',steps(s.funnel),btn('경로 보기','id="go"','s'))+
  card('업체별 링크','<form class="find" id="find"><input name="q" placeholder="업체명 또는 전화번호" aria-label="업체 찾기"><button class="b t">찾기</button></form><p style="margin-top:10px"><small>업체마다 다른 링크를 보내면 어느 업체가 눌렀는지 알 수 있습니다.</small></p><div id="found" style="margin-top:8px"></div>')
  bindSend();on('#go',()=>open('source'))
  $('#find').onsubmit=run(async e=>{
   const {rows}=await api('leads',{q:new FormData(e.target).get('q')})
   $('#found').innerHTML=rows.length?'<div class="rows">'+rows.map((r,i)=>row({on:'data-lead="'+i+'"',icon:face(r.name),t:esc(r.name),sub:[esc(r.phone)],rs:r.code?'링크 있음':'링크 만들기'})).join('')+'</div>':none('find','담당 업체 중에 찾는 곳이 없습니다. TM 영업관리에 먼저 등록하세요.')
   on('[data-lead]',async b=>{const r=rows[b.dataset.lead],{code}=await api('leadLink',{lead:r.id});r.code=code;sendTo(r.name+' 전용 링크',code,'이 업체가 누르면 고객 탭과 유입 탭에 업체명으로 표시됩니다.')})
  })
 },
 async ledger(){app.innerHTML=head('적립 내역')+'<div id="box" class="stack"></div>';await ledger($('#box'),me.summary)},
 async source(){
  const pick=me.owner&&me.staff.length>1,p=()=>{const v=$('#one')?.value;return v?{staff:v}:{}},s=me.summary||period()
  app.innerHTML=head('유입 경로',pick?'<label style="width:180px"><select id="one" aria-label="직원"><option value="">모든 직원</option>'+me.staff.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.label)+'</option>').join('')+'</select></label>':'')+'<div id="box" class="stack"></div>'
  if(pick)$('#one').onchange=run(()=>sources($('#box'),s,p()));await sources($('#box'),s,p())
 },
 async people(){
  const d=await api('customers'),now=new Date(Date.now()+32400000).toISOString().slice(0,16),of=t=>d.rows.filter(c=>c.stage===t)
  const groups={all:['전체',d.rows],join:['가입만',of('가입')],ask:['제작 신청',of('제작 신청')],make:['제작 중',of('제작 중')],wait:['미결제',of('미결제')],paid:['결제 완료',of('결제 완료')],call:['재통화',d.rows.filter(c=>c.next&&c.next<=now)]}
  let g='all';const paint=()=>{
   app.innerHTML=head('내 고객','<a class="b s" href="/tm.html">'+ic('phone')+'TM</a>')+'<div class="chips" role="group" aria-label="고객 단계">'+Object.entries(groups).map(([k,[t,r]])=>'<button type="button" data-g="'+k+'" aria-pressed="'+(k===g)+'">'+t+' '+r.length+'</button>').join('')+'</div>'+card('',people(groups[g][1]))+guests(d.guests)+card('눌러 보고 가입하지 않은 업체',d.visits.length?'<div class="rows">'+d.visits.map(v=>row({icon:face(v.shop),t:esc(v.shop),sub:['<a href="tel:'+esc(v.phone)+'">'+esc(v.phone)+'</a>'+(v.call?', 통화 '+esc(v.call):'')+(v.next?', 재통화 '+esc(v.next.replace('T',' ')):'')],n:num(v.hits)+'회',rs:kst(v.last).slice(5)})).join('')+'</div>':none('link','업체별 링크를 보내면 여기에 표시됩니다'))
   on('[data-g]',b=>{g=b.dataset.g;paint()});bindPeople(groups[g][1],app)
  };paint()
 },
 sheets(){app.innerHTML=head('정산서')+card('',me.statements.length?'<div class="rows">'+me.statements.map(x=>sheetRow(x,{on:'data-sheet="'+x.id+'"'})).join('')+'</div>':none('doc','매월 20일 0시 5분에 정산서가 만들어집니다'));on('[data-sheet]',b=>sheet(Number(b.dataset.sheet)))},

 todo(){
  const list=todo()
  const item=(x,i)=>{
   const mk=(icon,t,sub,btns)=>row({icon:tile(icon,'wait'),t,sub,act:btns.map(([k,b,p])=>btn(b,'data-do="'+i+':'+k+'"','s'+(p?' p':''))).join('')})
   if(x.t==='review')return mk('person',esc(x.shop||x.name)+' '+tag('담당자 확인','h'),[esc(x.why),esc(who(x.staff))+' 링크로 '+kst(x.at)+' 가입'],[['yes','이 직원 고객으로 승인',1],['no','담당자 없음']])
   if(x.t==='cand')return mk('phone',esc(x.shop||x.name)+' '+tag('담당자 후보','h'),['TM에 등록된 '+esc(x.leadName)+' 번호로 가입했습니다',esc(who(x.staff))+' 담당, '+kst(x.joined)+' 가입'],[['yes','이 직원 고객으로 연결',1],['no','후보에서 빼기']])
   if(x.t==='sheet')return mk('wallet',esc(who(x.staff))+' '+said(x.period)+' 정산 '+tag('확정 전','h'),['실지급액 '+won(x.net)],[['confirm','금액 확정',1],['sheet','명세서 보기']])
   if(x.t==='error')return mk('alert','자동 적립 오류',[esc(x.src),esc(x.msg),kst(x.at)],[])
   return mk('clock',esc(x.shop||'상호 없음')+' '+tag('적립 대기','h'),[esc(x.product)+' '+won(x.amount)+(x.staff?', '+esc(who(x.staff)):''),esc(x.why)],x.why==='외주비 확인'?[['cost','외주비 입력하고 적립',1]]:x.why==='상품 확인'?[['product','상품 기준 정하기',1]]:[['rule','인센티브율 등록',1]])
  }
  app.innerHTML=head(list.length?'할 일 '+list.length+'건':'할 일')+card('',list.length?'<div class="rows">'+list.map(item).join('')+'</div>':none('check','지금 처리할 일이 없습니다'))
  on('[data-do]',b=>{
   const [i,k]=b.dataset.do.split(':'),x=list[i]
   if(k==='sheet')return sheet(x.id)
   if(k==='rule'){part='rule';return open('rule')}
   if(k==='confirm')return ask('정산 금액 확정',[reason('금액 확인')],'금액 확정',act('confirm',{id:x.id}),esc(who(x.staff))+' '+said(x.period)+' 정산, 실지급액 '+won(x.net)+'입니다. 확정한 뒤 생긴 환불은 다음 정산에서 차감합니다.')
   if(k==='cost')return ask('외주비 확인',[{name:'cost',label:'외주비·광고비·도메인비 합계 (부가세 포함, 없으면 0)',type:'number',value:x.cost??0,attr:'min="0" max="'+x.amount+'"'},reason()],'저장하고 적립',act('cost',{key:x.key}),esc(x.shop)+' '+esc(x.product)+', 결제 '+won(x.amount))
   if(k==='product')return ask('상품 기준',productFields({name:x.product,first:false,cost:false,active:true}),'기준 저장',act('product',{name:x.product}),esc(x.product))
   ask(k==='yes'?'담당자 연결':'담당자 없음으로 처리',[...(k==='yes'&&x.t==='cand'?[{name:'past',label:'이미 결제한 금액도 적립하기',type:'check',value:true}]:[]),reason()],k==='yes'?'연결':'처리',k==='yes'?act('assign',{member:x.member,staff:x.staff,...(x.lead?{lead:x.lead}:{})}):act('assign',{member:x.member,staff:'',...(x.lead?{lead:x.lead}:{})}),esc(x.shop||x.name)+', '+esc(who(x.staff)))
  })
 },
 staff(){
  const sum=k=>me.staff.reduce((n,s)=>n+Number(k(s)),0)
  app.innerHTML=head('직원별 실적',btn('직원 추가','id="add"','s','plus'))+me.staff.map(s=>'<section class="card"><div class="row" style="padding:0">'+face(s.label)+'<span class="m"><span class="t" style="font-size:19px">'+esc(s.label)+(s.left?tag(day(s.left)+' 퇴사','x'):s.ready?'':tag('로그인 전','h'))+'</span><small>사번 '+esc(s.id)+'</small></span><span class="e"><small>이번 정산 예정</small><span class="n" style="font-size:24px">'+num(s.expected)+'P</span></span></div>'+gauge(s)+'<dl class="nums w3" style="margin:26px 0 24px">'+[['링크 클릭',num(s.funnel.clicks)+'회'],['회원가입',num(s.funnel.joined)+'명'],['제작 신청',num(s.funnel.applied)+'명'],['이번 기간 신규 계약',num(s.firstNow)+'건'],['반복매출',num(s.repeatNow)+'P'],['누적 지급',won(s.paidOut)]].map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')+'</dl><div class="btns">'+(s.link?btn('링크 보내기','data-s="'+s.id+':send"','p g','share'):btn('링크 발급','data-s="'+s.id+':link"','p g','link'))+btn('실적 보기','data-s="'+s.id+':view"','g')+btn('관리','data-s="'+s.id+':menu"','g','tune')+'</div></section>').join('')+(me.staff.length>1?card('전체',lines([['이번 정산 예정',num(sum(s=>s.expected))+'P'],['누적 지급',won(sum(s=>s.paidOut))]])):'')
  $('#add').onclick=()=>ask('직원 추가',[{name:'staff',label:'사번 (숫자 4~6자리)',attr:'inputmode="numeric" pattern="[0-9]{4,6}"'},{name:'label',label:'이름',attr:'minlength="2" maxlength="20"'},reason('직원 추가')],'추가',async v=>{await tm('addStaff',v);await load();say('직원을 추가했습니다. 관리에서 로그인 코드를 발급하세요.')},'추가한 직원은 본인 고객, 본인 업체, 본인 정산만 볼 수 있습니다.')
  on('[data-s]',b=>{
   const [id,k]=b.dataset.s.split(':'),s=me.staff.find(x=>x.id===id)
   const go={
    send:()=>sendTo(s.label+' 영업 링크',s.link.code),
    link:()=>ask(s.link?'링크 새로 발급':'링크 발급',[reason(s.link?'':'첫 발급')],'발급',act('link',{staff:id}),s.link?'지금 링크는 바로 멈춥니다. 이미 누른 고객의 기록은 유지됩니다.':esc(s.label)+' 전용 링크를 만듭니다.'),
    off:()=>ask('링크 중지',[reason()],'중지',act('linkOff',{code:s.link.code}),'업체별 링크는 따로 멈추지 않습니다. 퇴사일을 넣으면 모두 멈춥니다.'),
    adjust:()=>ask('포인트 조정',[{name:'points',label:'더하거나 뺄 포인트 (빼려면 앞에 - )',type:'number'},reason()],'조정 기록',act('adjust',{staff:id}),esc(s.label)+'의 이번 정산에 새 줄로 기록됩니다.'),
    info:()=>ask('연락처와 퇴사일',[{name:'phone',label:'직원 휴대전화 (본인 추천 확인용)',value:s.phone,need:false,type:'tel'},{name:'email',label:'직원 이메일 (본인 추천 확인용)',value:s.email,need:false,type:'email'},{name:'left',label:'퇴사일 (재직 중이면 비워 두기)',value:s.left,need:false,type:'date'},reason()],'저장',act('staff',{staff:id}),'퇴사일 다음 날부터 확인된 결제는 적립하지 않습니다.'),
    code:()=>ask('로그인 코드 발급',[],'코드 발급',async()=>{const {code}=await tm('issue',{staff:id});await load();setTimeout(()=>{show('<h2>'+esc(s.label)+' 일회용 코드</h2><p class="note">24시간 안에 <b>gujo.me/tm.html</b>의 “처음 로그인”에서 사번 '+esc(id)+'번과 함께 입력하면 비밀번호를 정할 수 있습니다. 이 창을 닫으면 다시 볼 수 없습니다.</p><p class="url" style="margin:0">'+esc(code)+'</p>'+btn('코드 복사','data-code','p','copy'),false);on('[data-code]',async()=>{await navigator.clipboard.writeText(code);say('코드를 복사했습니다')},dlg)})},s.ready?'지금 쓰는 비밀번호와 로그인이 바로 해제됩니다.':'직원이 처음 로그인할 때 쓰는 코드를 만듭니다.'),
    stop:()=>ask('로그인 정지',[],'정지',async()=>{await tm('disable',{staff:id});await load();say('로그인을 정지했습니다')},'비밀번호와 로그인이 바로 해제됩니다. 실적과 정산 기록은 그대로 남습니다.'),
    menu:()=>menu(s.label,[['phone','TM 업체 보기',()=>location.assign('/tm.html?staff='+encodeURIComponent(id))],['tune','로그인 코드 발급',()=>go.code()],['pen','포인트 조정',()=>go.adjust()],['person','연락처와 퇴사일',()=>go.info()],['link',s.link?'링크 새로 발급':'링크 발급',()=>go.link()],...(s.link?[['x','링크 중지',()=>go.off(),'out']]:[]),...(s.ready?[['alert','로그인 정지',()=>go.stop(),'out']]:[])]),
    view:()=>open('staff',id)}
   return go[k]()
  })
 },
 pay(){
  const rows=me.statements.map(x=>({...x,label:who(x.staff)})),due=rows.filter(x=>x.state==='confirmed').reduce((n,x)=>n+x.net-x.paid,0),next=me.staff[0]?.payday
  const more={hold:['clock','지급 보류'],resume:['undo','보류 해제'],payCancel:['undo','지급 기록 취소']}
  const can=x=>x.state==='draft'?['confirm','hold']:x.state==='confirmed'?['pay','hold',...(x.paid?['payCancel']:[])]:x.state==='held'?['resume']:x.net?['payCancel']:[]
  app.innerHTML=head('정산')+'<section class="card hero"><p class="k">지금 보낼 금액</p><p class="sum">'+num(due)+'<em>원</em></p><p class="s">'+(next?'다음 정산은 <b>'+said(next)+' '+week(next)+'</b>입니다. ':'')+'송금은 직접 한 뒤 지급 처리를 눌러 주세요.</p></section>'+card('월별 정산서',rows.length?'<div class="rows">'+rows.map(x=>{const c=can(x),main=c.find(k=>k==='confirm'||k==='pay');return sheetRow(x,{act:(main?btn(main==='pay'?'지급 처리':'금액 확정','data-p="'+x.id+':'+main+'"','s p'):'')+btn('명세서','data-sheet="'+x.id+'"','s')+(c.some(k=>more[k])?btn('더 보기','data-m="'+x.id+'"','s'):'')})}).join('')+'</div>':none('doc','매월 20일 0시 5분에 정산서가 만들어집니다'),btn('빠진 정산서 만들기','id="close"','s'))
  on('[data-sheet]',b=>sheet(Number(b.dataset.sheet)));on('#close',async()=>{const {made}=await api('close');await load();say(made?'정산서 '+made+'장을 만들었습니다':'새로 만들 정산서가 없습니다')})
  const go=(id,k)=>{
   const x=rows.find(r=>r.id===Number(id)),text=esc(x.label)+' '+said(x.period)+' 정산, 실지급액 '+won(x.net)
   if(k==='pay')return ask('지급 처리',[{name:'amount',label:'보낸 금액 (남은 금액 '+won(x.net-x.paid)+')',type:'number',value:x.net-x.paid,attr:'min="1" max="'+(x.net-x.paid)+'"'},{name:'date',label:'보낸 날짜',type:'date',value:today()},reason('','이체 메모')],'지급 완료로 기록',act('pay',{id:x.id}),text+'. 이 화면은 돈을 보내지 않고 기록만 합니다.')
   ask({confirm:'정산 금액 확정',hold:'지급 보류',resume:'보류 해제',payCancel:'지급 기록 취소'}[k],[reason(k==='confirm'?'금액 확인':'')],{confirm:'금액 확정',hold:'보류',resume:'해제',payCancel:'기록 취소'}[k],act(k,{id:x.id}),text)
  }
  on('[data-p]',b=>go(...b.dataset.p.split(':')));on('[data-m]',b=>{const x=rows.find(r=>r.id===Number(b.dataset.m));menu(x.label+' '+said(x.period)+' 정산',can(x).filter(k=>more[k]).map(k=>[...more[k],()=>go(x.id,k)]))})
 },
 // 유입·결제 보고서: 누가 어떤 손님을 데려왔고 그 손님이 무엇을 얼마에 결제했는지
 async report(){
  const s=period(),[from,to]=dates(s),d=await api('partner.report',{from,to}),t=tally(d),span=range==='all'?'전체 기간':range==='day'?'오늘':day(from)+' ~ '+day(to)
  const team=[...d.people,...(d.orders.some(o=>!o.staff)?[{id:'',label:'링크 없이 온 손님',clicks:0,none:true}]:[])].map(p=>{const L={people:d.people,customers:d.customers.filter(c=>c.staff===p.id),orders:d.orders.filter(o=>o.staff===p.id)};return {...p,d:L,t:tally(L)}}).filter(p=>!p.gone||p.d.orders.length||p.d.customers.length).sort((a,b)=>!!a.none-!!b.none||b.t.won-a.t.won||b.t.came-a.t.came||b.clicks-a.clicks)
  const top=Math.max(1,...team.map(p=>p.t.won)),kind=p=>p.none?'':p.partner?tag('파트너'):tag('직원','b1'),busy=team.filter(p=>p.none?p.d.orders.length:p.d.customers.length||p.d.orders.length),SHOW=8
  const P=team.filter(p=>p.partner),S=team.filter(p=>!p.partner&&!p.none),pay=(L,id)=>unit(id,plus(L,p=>p.t.points))
  app.innerHTML=head('유입·결제 보고서')+'<div class="noprint stack">'+chips(s)+'</div>'+
   card('<span class="onlyprint">구조픽 유입·결제 보고서, </span>'+span,figures([['링크 클릭',num(plus(team,p=>p.clicks))+'회'],['데려온 손님',num(t.came)+'명'],['결제',num(t.count)+'건'+(t.count?' ('+num(t.buyers)+'명)':'')],['결제금액',won(t.won)],['환불',won(t.back)],...(P.length?[['파트너 적립',pay(P,'P')]]:[]),...(S.length?[['직원 적립',pay(S,'0')]]:[]),['적립을 뺀 금액',won(t.won-plus([...P,...S],p=>p.t.points))],['결제 전 주문',num(t.wait)+'건']]),'<div class="btns noprint" style="flex-wrap:nowrap">'+btn('엑셀','id="xl"','s','down')+btn('인쇄','id="pdf"','s','print')+'</div>')+
   card('사람별 실적',team.length?'<div class="rows">'+team.map((p,i)=>row({...(p.none?{}:{on:'data-t="'+i+'"'}),icon:p.none?tile('person'):face(p.label),t:esc(p.label)+' '+kind(p),sub:[p.none?'담당자가 없는 결제 '+num(p.t.count)+'건':'클릭 '+num(p.clicks)+'회, 손님 '+num(p.t.came)+'명, 결제 '+num(p.t.count)+'건'],bar:p.t.won/top*100,n:won(p.t.won),rs:p.none?'':'적립 '+unit(p.id,p.t.points)})).join('')+'</div>':none('people','직원이나 파트너를 먼저 등록하세요'))+
   busy.map((p,k)=>{const k2=team.indexOf(p),L=p.none?p.d.orders:p.d.customers;return card(esc(p.label)+' '+kind(p)+(p.none?' ':' 손님 ')+num(p.none?new Set(L.map(o=>o.member)).size:L.length)+'명','<div class="rows" data-list="'+k2+'">'+L.map((x,i)=>(p.none?orderRow:customerRow)(p.d,x,k2+':'+i).replace('<button ','<button '+(i>=SHOW?'data-over hidden ':''))).join('')+'</div>'+(L.length>SHOW?'<div class="btns noprint" style="margin-top:12px">'+btn(num(L.length)+(p.none?'건':'명')+' 모두 보기','data-more="'+k2+'"','g')+'</div>':''),'<b style="white-space:nowrap">'+won(p.t.won)+'</b>')}).join('')+
   (busy.length?'':card('',none('route','이 기간에는 데려온 손님과 결제가 없습니다')))+'<p style="padding:4px 6px"><small>손님은 가입한 날, 넘긴 홈페이지는 사장님이 받은 날을 기준으로 셉니다. 기간 전에 온 손님도 이 기간에 결제했으면 목록에 나옵니다. 결제금액은 환불을 뺀 금액이고, 환불은 그 결제를 한 기간에서 뺍니다. 그래서 지난달 결제를 이번 달에 환불하면 정산서의 금액과 다를 수 있습니다.</small></p>'
  const pick=b=>{const [k,i]=(b.dataset.c||b.dataset.o).split(':');return [team[k],team[k].d,+i]},open2=k=>{for(const b of all('[data-list="'+k+'"] [data-over]'))b.hidden=false;app.querySelector('[data-more="'+k+'"]')?.parentNode.remove()}
  bindChips(app,s,()=>views.report());on('#xl',()=>save('partner.reportBook',{from,to}));on('[data-more]',b=>open2(b.dataset.more));$('#pdf').onclick=()=>{for(const b of all('[data-more]'))open2(b.dataset.more);print()}
  on('[data-t]',b=>{const p=team[b.dataset.t];part2=at='deals';return open(p.partner?'partner':'staff',p.id)});on('[data-c]',b=>{const [,x,i]=pick(b);customerBox(x,x.customers[i])});on('[data-o]',b=>{const [,x,i]=pick(b);orderBox(x,x.orders[i])})
 },
 // 파트너: 등록 승인, 정산 보내기, 세무 자료. 계산은 모두 DB(db/partners.sql)가 한다.
 async partner(){
  const d=await api('partner.board'),by=Object.fromEntries(d.partners.map(p=>[p.staff,p])),wait=d.partners.filter(p=>p.state==='wait'),list=d.partners.filter(p=>p.state==='on'||p.state==='off'&&p.began),turned=d.partners.filter(p=>p.state==='off'&&!p.began),due=d.statements.filter(x=>x.state!=='paid'),sent=d.statements.filter(x=>x.state==='paid')
  const pay=list.find(p=>p.now)?.now,coming=plus(list,p=>Math.max(0,p.now.net))
  app.innerHTML=head('파트너','<a class="b s" href="/partner" target="_blank" rel="noopener">모집 화면</a>')+
   '<section class="card hero"><p class="k">'+(pay?said(pay.payday)+'에 보낼 돈':'다음 정산')+'</p><p class="sum">'+num(coming)+'<em>원</em></p><p class="s">세금을 뺀 금액입니다. 지금 '+num(list.filter(p=>p.state==='on').length)+'명이 활동하고, 이번 정산 기간에 '+num(plus(list,p=>p.now.count))+'건이 결제됐습니다.</p></section>'+
   (wait.length?card('등록 신청 '+wait.length+'건','<div class="rows">'+wait.map(p=>row({icon:face(p.name),t:esc(p.name)+' '+sort(p),sub:[phone(p.phone)+(p.email?', '+esc(p.email):''),p.kind==='biz'?esc(p.biz_name)+', '+bizNo(p.biz_no):'',bank(p),kst(p.agreed||p.made)+' 신청'],act:btn('승인','data-a="on:'+p.staff+'"','s p')+btn('거절','data-a="off:'+p.staff+'"','s')})).join('')+'</div>'):'')+
   (d.reviews.length?card('확인할 손님 '+d.reviews.length+'명','<div class="rows">'+d.reviews.map((x,i)=>row({icon:tile('person','wait'),t:esc(x.shop||x.name),sub:[esc(x.why.replace('직원','파트너')),esc(by[x.staff]?.name)+' 링크로 '+kst(x.at)+' 가입'],act:btn('적립하기','data-r="'+i+':yes"','s p')+btn('적립 안 함','data-r="'+i+':no"','s')})).join('')+'</div>'):'')+
   card('보낼 정산',due.length?payRows(due,by):none('doc','매월 20일 0시 5분에 정산서가 만들어집니다'))+
   card('파트너 '+list.length+'명',list.length?'<div class="rows">'+list.map(p=>row({on:'data-p2="'+p.staff+'"',icon:face(p.name),t:esc(p.name)+' '+(p.state==='off'?tag('종료','x'):sort(p))+(p.account?'':tag('계좌 없음','x')),sub:['이번 정산 '+num(p.now.count)+'건, '+rateOf(p.now)+'% 적용','링크 클릭 '+num(p.now.clicks)+'회, 가입 '+num(p.now.joined)+'명'],n:won(Math.max(0,p.now.net)),rs:p.kind==='biz'?'보낼 금액':'세금 뺀 금액'})).join('')+'</div><p style="margin-top:10px"><small>이름을 누르면 그 파트너가 데려온 손님과 주문, 결제를 볼 수 있습니다.</small></p>':none('people','아직 파트너가 없습니다'),btn('보고서','id="rep"','s','doc'))+
   (sent.length?card('보낸 정산',payRows(sent.slice(0,24),by)):'')+
   (turned.length?card('거절한 신청 '+turned.length+'건','<div class="rows">'+turned.map(p=>row({icon:face(p.name),t:esc(p.name)+' '+sort(p),sub:[phone(p.phone)],act:btn('다시 승인','data-a="on:'+p.staff+'"','s')})).join('')+'</div>'):'')+
   card('세무 자료',(d.months.length?'<div class="btns">'+d.months.slice(0,12).map(m=>btn(m.replace('-','년 ').replace(/ 0?(\d+)$/,' $1월'),'data-x="month:'+m+'"','s','down')).join('')+[...new Set(d.months.map(m=>m.slice(0,4)))].map(y=>btn(y+'년 전체','data-x="year:'+y+'"','s','down')).join('')+'</div>':none('doc','정산을 보내면 달마다 자료가 만들어집니다'))+'<p style="margin-top:12px"><small>그 달에 실제로 보낸 돈을 사람마다 모은 엑셀입니다. 직원 인센티브도 함께 들어 있습니다. 주민등록번호는 저장하지 않아 빈 칸이니, 본인에게 받아 세무사에게 직접 전해 주세요.</small></p>')
  $('#rep')&&on('#rep',()=>open('report'))
  on('[data-a]',b=>{const [k,id]=b.dataset.a.split(':'),p=by[id];ask(k==='on'?'파트너 승인':'등록 거절',[],k==='on'?'승인':'거절',async()=>{await api('partner.'+k,{staff:id});redo(k==='on'?'전용 링크가 만들어졌습니다':'거절했습니다')},k==='on'?esc(p.name)+'님의 전용 링크가 만들어지고, 계정에 “사장님에게 넘기기” 단추가 나타납니다.':esc(p.name)+'님의 신청을 닫습니다.')})
  on('[data-r]',b=>{const [i,k]=b.dataset.r.split(':'),x=d.reviews[i];ask(k==='yes'?'이 손님 적립하기':'적립하지 않기',[reason(k==='yes'?'다른 사람 확인':'파트너 본인')],k==='yes'?'적립':'저장',async v=>{await api('assign',{member:x.member,staff:k==='yes'?x.staff:'',...v});redo('저장했습니다')},esc(x.shop||x.name)+', '+esc(x.why.replace('직원','파트너')))})
  on('[data-x]',b=>{const [k,v]=b.dataset.x.split(':');return save('partner.book',{[k]:v})});bindPays(d.statements,by)
  on('[data-p2]',b=>{range='all';only='all';part2='deals';return open('partner',b.dataset.p2)})
 },
 rule(){
  app.innerHTML=head('설정')+seg([['rule','인센티브 기준'],['log','변경 기록']],part)+'<div id="box" class="stack"></div>'
  on('[data-seg]',b=>{part=b.dataset.seg;views.rule()});(part==='log'?log:rules)($('#box'))
 }
}
const bank=p=>p.account?esc(p.bank+' '+p.account+' '+p.holder):tag('계좌 없음','x'),sort=p=>p.kind==='biz'?tag('사업자'):tag('개인'),bizNo=v=>esc(String(v).replace(/^(\d{3})(\d\d)(\d{5})$/,'$1-$2-$3')),rateOf=n=>n.count>=n.rule.many?n.rule.high:n.rule.low
// 창이 닫힌 뒤에 다시 그린다
const redo=t=>setTimeout(()=>run(async()=>{me=await api('me');await draw();say(t)})())
const payRows=(list,by,named=true)=>'<div class="rows">'+list.map(x=>{const p=by[x.staff],paid=x.state==='paid';return row({icon:tile(paid?'check':'wallet',paid?'':x.state==='held'?'wait':'in'),t:(named?esc(p.name)+' ':'')+said(x.period)+' 정산 '+(x.state==='held'?tag('보류','h'):''),sub:['적립 '+won(x.payable)+(x.tax?', 세금 '+won(x.tax+x.local):p.kind==='biz'?', 세금계산서 받기':''),paid?(x.on?said(x.on)+'에 보냄':'보낼 금액 없음'):bank(p)],n:won(paid?x.net:x.net-x.paid),rs:paid?'':'보낼 금액',act:(paid?'':x.state==='held'?btn('보류 해제','data-s2="resume:'+x.id+'"','s p'):btn('보냈어요','data-s2="paid:'+x.id+'"','s p')+btn('보류','data-s2="hold:'+x.id+'"','s'))+btn('내역','data-s2="items:'+x.id+'"','s')+(paid&&x.net?btn('기록 취소','data-s2="payCancel:'+x.id+'"','s'):'')})}).join('')+'</div>'
function bindPays(list,by){
 on('[data-s2]',async b=>{
  const [k,id]=b.dataset.s2.split(':'),x=list.find(s=>String(s.id)===id),p=by[x.staff],name=esc(p.name)+' '+said(x.period)+' 정산'
  if(k==='items'){const {items}=await api('partner.sheet',{id:x.id});return show('<h2>'+name+'</h2>'+lines([['적립',won(x.payable)],['소득세',won(-x.tax)],['지방소득세',won(-x.local)],['보낼 금액',won(x.net)],['계좌',bank(p)]])+'<div class="rows">'+items.map(i=>row({icon:tile(i.points<0?'undo':'plus',i.points<0?'out':'in'),t:esc(i.shop||i.reason||'조정'),sub:[[i.product,i.given?'넘긴 홈페이지':i.amount!=null?'링크':'',kst(i.at)].filter(Boolean).map(esc).join(', ')],n:won(i.points),nc:i.points>0?'in':'',rs:i.amount==null?'':i.refunded>=i.amount?'환불됨':i.rate+'%'})).join('')+'</div>')}
  if(k==='paid'&&!p.account)throw Error(p.name+'님의 계좌가 없습니다. 파트너에게 gujo.me/partner/my 에서 계좌를 적어 달라고 알려 주세요.')
  if(k==='paid')return ask('정산금을 보냈나요?',[{name:'date',label:'보낸 날짜',type:'date',value:today()}],'보냈어요',async v=>{await api('partner.paid',{id:x.id,...v});redo('지급 완료로 기록했습니다')},name+', <b>'+won(x.net-x.paid)+'</b><br>'+bank(p)+'<br>이 화면은 돈을 보내지 않습니다. 은행에서 보낸 뒤 눌러 주세요.'+(p.kind==='biz'?' 세금계산서도 받았는지 확인하세요.':''))
  ask({hold:'지급 보류',resume:'보류 해제',payCancel:'지급 기록 취소'}[k],[reason()],{hold:'보류',resume:'해제',payCancel:'기록 취소'}[k],async v=>{await api(k,{id:x.id,...v});redo('저장했습니다')},name)
 })
}
// 파트너 한 명: 이 사람이 데려온 손님, 주문과 결제, 정산, 계좌
async function mate(id){
 const d=await api('partner.board'),p=d.partners.find(x=>x.staff===id&&x.now);if(!p)return open('partner')
 const n=p.now,by={[id]:p},mine=d.statements.filter(x=>x.staff===id),url='gujo.me/r/'+n.link
 app.innerHTML=head(esc(p.name)+' '+(p.state==='off'?tag('종료','x'):sort(p)),n.link?btn('링크 복사','id="cp"','s','copy'):'','파트너')+'<section class="card hero"><p class="k">'+said(n.payday)+'에 보낼 돈</p><p class="sum">'+num(Math.max(0,n.net))+'<em>원</em></p><p class="s">이번 정산 '+num(n.count)+'건, '+rateOf(n)+'% 적용'+(n.count<n.rule.many?' ('+(n.rule.many-n.count)+'건 더 결제되면 모두 '+n.rule.high+'%)':'')+'. 적립 '+won(n.gross)+(p.kind==='biz'?', 세금계산서로 정산':', 세금 '+won(n.tax+n.local))+'.</p></section>'+seg([['deals','주문·결제'],['who','데려온 손님'],['pay','정산'],['info','정보']],part2)+'<div id="box" class="stack"></div>'
 on('#back',()=>open('partner'));$('#cp')&&on('#cp',async()=>{await navigator.clipboard.writeText('https://'+url);say('링크를 복사했습니다')})
 const paint=async()=>{
  for(const b of all('[data-seg]'))b.setAttribute('aria-pressed',b.dataset.seg===part2)
  const box=fresh();if(part2==='deals'||part2==='who')return deals(box,id,n,part2)
  if(part2==='pay'){box.innerHTML=card('정산 '+mine.length+'번',mine.length?payRows(mine,by,false):none('doc','첫 정산서는 '+said(n.payday)+'에 만들어집니다'));return bindPays(mine,by)}
  box.innerHTML=card('정보',lines([['구분',p.kind==='biz'?'사업자, '+esc(p.biz_name)+' '+bizNo(p.biz_no):'개인'],['연락처',phone(p.phone)],['이메일',esc(p.email||'탈퇴한 계정')],['계좌',bank(p)],['전용 링크',n.link?esc(url):'꺼짐'],['링크 클릭',num(n.clicks)+'회'],['가입한 손님',num(n.joined)+'명'],['세금',p.kind==='biz'?'떼지 않음':String(Math.round(n.percent*10)/10)+'%'],['지금까지 보낸 돈',won(n.paidOut)],['등록한 날',day(local(p.agreed||p.made))]])+'<div class="btns" style="margin-top:16px">'+(p.kind==='biz'?'':btn('세율 바꾸기','data-k="tax"','g'))+(p.state==='on'?btn('파트너 종료','data-k="off"','g'):btn('다시 시작','data-k="on"','g'))+'</div>')
  on('[data-k]',c=>{
   const k=c.dataset.k
   if(k==='tax')return ask('세율 바꾸기',[{name:'percent',label:'개인에게 뗄 세금',value:p.percent==null?'':String(p.percent),options:[['','자동 (2027년부터 2.2%)'],['2','2.2% (소득세 2% + 지방소득세)'],['3','3.3% (소득세 3% + 지방소득세)']]}],'저장',async v=>{await api('partner.percent',{staff:id,...v});redo('저장했습니다')},'세무사가 3.3%로 알려 준 사람만 바꾸세요. 이미 나온 정산서는 그대로이고 다음 정산서부터 적용됩니다.')
   ask(k==='off'?'파트너 종료':'다시 시작',[],k==='off'?'종료':'시작',async()=>{await api('partner.'+k,{staff:id});redo(k==='off'?'종료했습니다':'다시 시작했습니다')},k==='off'?'링크와 넘기기 단추가 꺼지고 내일부터의 결제는 적립하지 않습니다. 쌓인 금액은 다음 정산일에 그대로 나옵니다.':'링크와 넘기기 단추가 다시 켜집니다.')
  },box)
 }
 on('[data-seg]',async b=>{part2=b.dataset.seg;await paint()});await paint()
}
// 직원 한 명의 실적. 대표만 볼 수 있고, 직원 본인 화면(home)과 같은 숫자다.
let at='deals'
async function worker(s){
 app.innerHTML=head(esc(s.label),btn('TM 업체','id="tm"','s','phone'),'직원별 실적')+'<section class="card hero"><p class="k">이번 정산 예정</p><p class="sum">'+num(s.expected)+'<em>P</em></p><p class="s">'+said(s.payday)+' '+week(s.payday)+' 지급, 누적 지급 '+won(s.paidOut)+'</p>'+gauge(s)+'</section>'+card('링크에서 결제까지',steps(s.funnel))+seg([['deals','주문·결제'],['who','고객'],['ledger','적립'],['source','유입'],['sheets','정산서']],at)+'<div id="box" class="stack"></div>'
 on('#back',()=>open('staff'));$('#tm').onclick=()=>location.assign('/tm.html?staff='+encodeURIComponent(s.id))
 const paint=async()=>{
  for(const b of all('[data-seg]'))b.setAttribute('aria-pressed',b.dataset.seg===at)
  const box=fresh(),mine=me.statements.filter(x=>x.staff===s.id)
  if(at==='deals')await deals(box,s.id,s);else if(at==='ledger')await ledger(box,s,{staff:s.id});else if(at==='source')await sources(box,s,{staff:s.id})
  else if(at==='who'){const {rows,guests:g}=await api('customers',{staff:s.id});box.innerHTML=guests(g)+card('유치 고객 '+rows.length+'명',people(rows));bindPeople(rows,box)}
  else{box.innerHTML=card('',mine.length?'<div class="rows">'+mine.map(x=>sheetRow(x,{on:'data-sheet="'+x.id+'"'})).join('')+'</div>':none('doc','아직 정산서가 없습니다'));on('[data-sheet]',b=>sheet(Number(b.dataset.sheet)))}
 }
 on('[data-seg]',async b=>{at=b.dataset.seg;await paint()});await paint()
}
function rules(box){
 const now=me.policies[0]
 box.innerHTML=card('인센티브율',(now?'<div class="rate"><div><small>1~'+now.upto+'건</small><b>'+now.low+'%</b></div><div><small>'+(now.upto+1)+'건부터</small><b>'+now.high+'%</b></div><div><small>반복매출</small><b>'+now.again+'%</b></div></div>'+'<div style="margin-top:14px">'+lines([['구간','직원별 누적 신규 계약'],['계산 기준',now.vat?'부가세 뺀 금액':'결제금액 그대로'],['링크 클릭 후 인정 기간',now.days+'일'],['적용 대상',now.staff?esc(who(now.staff)):'모든 직원']])+'</div><p style="margin-top:8px"><small>바꾸면 그 뒤에 확인된 결제부터 적용되고, 지난 적립은 그대로입니다.</small></p>':none('tune','아직 등록하지 않았습니다. 등록 전 결제는 적립 대기로 보관됩니다.')),btn(now?'비율 변경':'인센티브율 등록','id="set"','s'+(now?'':' p')))+
 card('담당자 직접 지정','<form class="find" id="find"><input name="q" minlength="2" required placeholder="상호, 이름, 이메일, 전화번호" aria-label="회원 찾기"><button class="b t">찾기</button></form><div id="found" style="margin-top:8px"></div>')+
 card('상품별 기준','<div class="rows">'+me.products.map((p,i)=>row({on:'data-prod="'+i+'"',t:esc(p.name),sub:[(p.first?'최초 계약 인정':'반복매출로 계산')+(p.cost?', 외주비 확인 후 적립':'')],rs:p.active?'':'지급 제외'})).join('')+'</div>')
 $('#set').onclick=()=>ask('인센티브율',[{name:'low',label:'신규 계약 첫 구간 (%)',type:'number',value:now?.low,attr:'min="0" max="100"'},{name:'upto',label:'첫 구간에 넣을 누적 건수',type:'number',value:now?.upto,attr:'min="0"'},{name:'high',label:'그 다음 건부터 (%)',type:'number',value:now?.high,attr:'min="0" max="100"'},{name:'again',label:'반복매출 (%)',type:'number',value:now?.again,attr:'min="0" max="100"'},{name:'days',label:'링크 클릭 후 가입 인정 기간 (일)',type:'number',value:now?.days??30,attr:'min="1" max="180"'},{name:'vat',label:'부가세를 빼고 계산',type:'check',value:now?.vat??true},{name:'staff',label:'적용할 직원',options:[['','모든 직원'],...staffOptions()]},reason()],'저장',v=>act('policy',{})({...v,staff:v.staff||null}))
 on('[data-prod]',b=>{const p=me.products[b.dataset.prod];ask('상품 기준',productFields(p),'기준 저장',act('product',{name:p.name}),esc(p.name))},box)
 $('#find').onsubmit=run(async e=>{
  const {rows}=await api('members',{q:new FormData(e.target).get('q')})
  $('#found').innerHTML=rows.length?'<div class="rows">'+rows.map((r,i)=>row({on:'data-mem="'+i+'"',icon:face(r.shop||r.name),t:esc(r.shop||r.name),sub:[esc(r.name)+', '+esc(r.phone)+', '+day(local(r.joined))+' 가입'],rs:r.staff&&r.state!=='rejected'?esc(who(r.staff)):'담당 없음'})).join('')+'</div>':none('find','찾는 회원이 없습니다')
  on('[data-mem]',b=>{const r=rows[b.dataset.mem];ask('담당자 지정',[{name:'staff',label:'담당 직원',value:r.staff,options:[['','담당자 없음'],...staffOptions()]},{name:'past',label:'담당자 없이 이미 결제한 금액도 적립하기',type:'check'},reason()],'지정',act('assign',{member:r.id}),esc(r.shop||r.name)+'. 담당자를 바꾸면 앞으로의 결제부터 새 담당자에게 적립됩니다.')},box)
 })
}
const log=box=>{box.innerHTML=card('',me.audit.length?'<div class="rows">'+me.audit.map(a=>row({t:esc(a.act)+' <small style="display:inline">'+esc(a.after?.shop||a.target.replace(/^(\S+) (\d{4}-\d\d-\d\d)$/,(_,s,d)=>who(s)+' '+said(d)+' 정산').replace(/^\d+$/,who))+'</small>',sub:[diff(a.before,a.after),'사유: '+esc(a.reason)],rs:kst(a.at).slice(2)})).join('')+'</div>':none('clock','아직 변경한 기록이 없습니다'))}
const productFields=p=>[{name:'first',label:'첫 결제면 최초 계약으로 인정',type:'check',value:p.first},{name:'cost',label:'외주비를 확인한 뒤 적립',type:'check',value:p.cost},{name:'active',label:'인센티브 지급 대상',type:'check',value:p.active},reason()]
const words={low:'신규 첫 구간(%)',upto:'첫 구간 건수',high:'신규 다음 구간(%)',again:'반복매출(%)',vat:'부가세 빼고 계산',days:'인정 기간(일)',staff:'담당 직원',state:'상태',points:'포인트',cost:'외주비',left:'퇴사일',phone:'전화',email:'이메일',first:'최초 계약',active:'지급 대상',code:'링크 코드',paid:'지급한 금액'}
const tell=(k,v)=>v===null||v===undefined||v===''?'없음':v===true?'예':v===false?'아니요':k==='state'?({active:'연결',review:'확인 중',rejected:'담당자 없음'}[v]||states[v]?.[0]||v):k==='staff'?who(v):typeof v==='number'?num(v):String(v)
const diff=(a,b)=>Object.keys(words).filter(k=>JSON.stringify(a?.[k]??null)!==JSON.stringify(b?.[k]??null)).map(k=>words[k]+' '+(a?esc(tell(k,a[k]))+' → ':'')+esc(tell(k,b?.[k]))).join(', ')
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
run(load)()
})()
