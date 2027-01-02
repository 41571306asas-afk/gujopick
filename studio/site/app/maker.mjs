// 고객 시작 화면: 내 홈페이지 목록 → 업종 적기 → 디자인 고르기 → 가게 이름 넣고 바로 보기 → 편집. 첫 화면은 start.mjs 에 있다. 사진은 원하는 고객만 먼저 넣는다.
import {giveable,giveBox,takePage} from './give.mjs'
import {$,$$,h,ic,api,toast,dialog,ask,addPhoto,url,pageOf,fullscreen,thumb,infoField,paperPick,paperAsk,holdPhotos,heldPhotos,sendPhotos,dropPhotos,LOGIN,JOIN,TRYHOST} from './kit.mjs'
import {DEMO,Q,sample} from './people-sample.mjs'
import {INFO,compose,cleanInfo,fill,words} from '../model.mjs'
import {understand,trades,tradeWords,norm} from '../trade.mjs'
import {composeOrig} from '../orig-model.mjs'
import {blocks} from '../blocks.mjs'
import {openEditor} from './edit.mjs'
import {openSettle,shopApi,sheet} from './shop.mjs'
import {openDesk} from './desk.mjs'
import {FREE,WAYS,span,won} from '../price.mjs'
import {NEAR,ranked,fits} from '../pick.mjs'
import {tryDoc,homeOf,ownInfo} from '../try.mjs'
import {fitPaper} from '../paper.mjs'
import {startPage,early,top,pill,card,orderNow} from './start.mjs'
// 만들기는 gujo.me 에서만 연다. 다른 서비스 주소(photo.gujo.me 등)에서는 로그인과 만들던 내용이 보이지 않는다.
if(/^(me|ad|photo|shop|dm|admin)\.gujo\.me$/.test(location.hostname))location.replace('https://gujo.me/maker.html'+location.search+(location.hash||'#/new'))
if(location.hash.startsWith('#/new'))early()
const app=$('#app');let me,templates,W=null,editor=null
// step: way 첫 화면, trade 업종 되묻기, tpl 디자인, url 참고 주소, name 가게 이름과 미리보기, photos 사진. go: 로그인하고 돌아오면 이어서 할 일(url 분석, create 저장)
const blank=()=>({step:'way',way:'sample',go:'',tpl:null,pkg:null,industry:'',choice:'',url:'',refer:null,fail:null,turn:0,info:{},photos:{},logoColor:true,color:null,bg:''})
// 로그인하러 다녀오거나 새로고침해도 고르던 내용이 남는다. 하루가 지나면 지운다.
const DRAFT='gp-maker-new',keepW=()=>{if(!W)return;try{localStorage.setItem(DRAFT,JSON.stringify({at:Date.now(),W:{step:W.step,way:W.way,go:W.go,tpl:W.tpl,industry:W.industry,choice:W.choice,url:W.url,turn:W.turn,info:W.info,refer:W.refer,bg:W.bg}}))}catch{}},dropW=()=>{try{localStorage.removeItem(DRAFT)}catch{}}
async function backW(){try{const d=JSON.parse(localStorage.getItem(DRAFT)||'null');if(!d||Date.now()-d.at>86400000)return null;const w={...blank(),...d.W};if(w.way!=='url')w.way='sample';if(w.step==='see')w.step='name';if(w.refer)w.pkg=w.refer.pkg;else if(w.tpl)w.pkg=await pkgOf(w.tpl);return w}catch{return null}}
const packages=new Map()
async function pkgOf(id){if(!packages.has(id))packages.set(id,(await api('site.template',{template:id})).pkg);return packages.get(id)}
const bar=(title,back)=>`<header class="bar">${back?`<a class="ic" href="${back}" aria-label="뒤로">${ic('back','').match(/<svg.*svg>/)[0]}</a>`:''}<b>${h(title)}</b><span class="sp"></span><a href="/projects.html">내 프로젝트</a></header>`
const flags={new:'신규',popular:'인기',recommended:'추천'}
const guest=()=>me?.role==='guest',TRY=TRYHOST
async function boot(){
 if(me)return true
 try{const r=await api('site.catalog');me=r.user;templates=r.templates;return true}catch(e){
  app.innerHTML=bar('홈페이지 만들기')+`<main class="page box"><h1>지금은 열 수 없습니다</h1><p>${h(e.message)}</p><button type="button" class="go" onclick="location.reload()">다시 시도</button></main>`;return false
 }
}
// 저장이 필요한 순간에만 로그인을 부탁한다. 고르던 내용은 그대로 남는다.
async function enter(btn){btn.disabled=true;btn.textContent='들어가는 중입니다';const r=await fetch('/api/account',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'guest',p:{}})}).catch(()=>null);if(r?.ok){me=null;return boot()}btn.disabled=false;btn.textContent='바로 시험해 보기';toast('들어가지 못했습니다. 잠시 뒤 다시 눌러 주세요.');return false}
function login(why,then){
 keepW();const d=dialog(`<div class="dlg"><h2>로그인하고 이어서 할게요</h2><p>${h(why)} 지금까지 한 내용은 그대로 남아 있습니다.</p><div class="acts" style="justify-content:flex-start"><a class="btnlike" href="${LOGIN}">로그인</a><a class="btnlike sub" href="${JOIN}">처음이에요 · 회원가입</a><button type="button" data-close>나중에</button></div>${TRY?'<hr class="sep"><p class="hint">시험용 화면이라 아이디 없이 바로 둘러볼 수 있습니다. 하루 뒤에 자동으로 로그아웃됩니다.</p><button type="button" class="ghost" data-guest>바로 시험해 보기</button>':''}</div>`)
 $('[data-guest]',d)?.addEventListener('click',async e=>{if(await enter(e.target)){d.close();then()}})
}
function loginPage(){
 keepW();app.innerHTML=bar('홈페이지 만들기')+'<main class="page box"><h1>로그인하고 시작하세요</h1><p>로그인하면 만들던 홈페이지가 계정에 저장되고, 다른 기기에서도 이어서 수정할 수 있습니다.</p><p><a class="btnlike" href="'+LOGIN+'">로그인</a> <a class="btnlike sub" href="'+JOIN+'">회원가입</a> <a class="btnlike sub" href="#/new">로그인 없이 먼저 만들어 보기</a></p>'+(TRY?'<hr class="sep"><h2>시험용 화면입니다</h2><p>아이디와 비밀번호 없이 바로 둘러볼 수 있습니다. 하루 뒤에 자동으로 로그아웃됩니다.</p><p><button type="button" class="go" data-guest>바로 시험해 보기</button></p>':'')+'</main>'
 $('[data-guest]')?.addEventListener('click',async e=>{if(await enter(e.target))route()})
}
let turn=0 // 화면을 빨리 옮기면 먼저 연 화면의 답이 늦게 와서 덮어쓰지 않게 센다
async function route(){
 turn++
 $('.toast')?.remove();$$('dialog.dk-draw,dialog.dk-sheet').forEach(d=>d.close())
 if(editor){const ok=await editor.close();editor=null;if(!ok)return}
 holdPhotos(false)
 if(!await boot())return
 const [,page,id,...more]=location.hash.split('/')
 if(page==='try'&&id)return tryOut(id)
 if(page==='see'&&id)return see(id)
 if(page==='take'&&id)return takePage(app,id,{bar,me,thumb:t=>'/originals/thumbs/'+t+'.webp',enter,again:route})
 if(page==='boss'&&id)return boss(id,more[0]||'',more[1])
 if(guest()&&!location.hash)return location.replace('#/new')
 if(guest()&&page!=='new')return loginPage()
 if(page==='edit'&&id){editor=await openEditor(app,id,{templates,thumb,first:more[0]});if(!editor)location.hash='#/';return}
 if(page==='shop'&&id){const v=['money','people'].includes(more[0])?more[0]:'orders';history.replaceState(null,'','#/desk/'+id+'/'+v);return desk(id,v)} // 예전 주소와 주문 알림
 if(page==='desk'&&id)return desk(id,more[0])
 if(page==='sites')return home()
 if(page==='settle')return openSettle(app,{bar})
 if(page==='new'){
  // 메인 화면에서 업종이나 주소를 적고 온 경우: #/new/trade/미용실, #/new/sample/카페, #/new/url/it49.kr, #/new/<견본 번호>. 업종을 적고 왔으면 바로 디자인을, 주소를 적고 왔으면 바로 분석을 시작한다.
  // 뜻이 여럿인 업종은 메인에서 고른 뜻을 물결표 뒤에 붙여 온다: 스튜디오~pack:studio
  const open=a=>{let v='';try{v=decodeURIComponent(a.join('/'))}catch{}const m=/~((?:pack|kind|word):[^~]{1,40})$/.exec(v);return [(m?v.slice(0,m.index):v).trim(),m?m[1]:'']}
  const [whole,mean]=open(more),said=whole.slice(0,id==='url'?300:40)
  if(id){W=blank();at=''
   if(id==='url'){W.way='url';W.url=said;W.step='url';W.go=said?'url':''}
   else if(id==='pick'){const v=open(more.slice(1))[0].slice(0,40),x=templates.find(x=>x.id===more[0]&&x.engine===2);W.industry=v;W.choice=mean;if(x)W.tpl=x.id;if(v)W.go=x?'pick':'trade'} // 메인에서 디자인을 고르고 왔으면 업종과 함께 가져와 바로 가게 이름을 묻는다
   else if(id==='trade'||id==='sample'){W.industry=said;W.choice=mean;if(said)W.go='trade';else if(id==='sample')at='designs'}
   else{const t=templates.find(t=>t.id===id&&t.engine===2),old=await backW();if(t)try{W.pkg=await pkgOf(t.id);W.tpl=t.id;W.industry=old?.industry||'';W.step='trade'}catch{}}
   history.replaceState(null,'','#/new')
  }else if(!W)W=await backW()||blank()
  return onward()}
 return desk()
}
// ---- 총관리자가 고객의 관리 화면을 그대로 보기. 서버에는 읽기만 부탁하므로 무엇을 눌러도 고객 홈페이지는 바뀌지 않는다.
async function see(id){
 const ask1=DEMO?sample:api;let got;try{got=await ask1('own.see',{id,do:'open'})}catch(e){app.innerHTML=bar('고객 화면 보기')+`<main class="page box"><h1>${e.status===401?'관리자 로그인이 필요합니다':'열 수 없습니다'}</h1><p>${h(e.message)}</p><p><a class="btnlike" href="${e.status===401?'/#/login':'/maker-admin.html#/people'}">${e.status===401?'로그인':'고객 목록으로'}</a></p></main>`;return}
 holdPhotos(true)
 const NO=NOSEE,look=(d,b)=>ask1('own.see',{id,do:d,...(b?.v!==undefined?{v:b.v}:{})})
 const trial={view:true,tpl:'',hash:'#/see/'+id,back:h('/maker-admin.html'+Q+'#/person/'+got.who),backLabel:'고객 정보로',saved:'보기 전용',bells:got.bells,
  note:`<div class="trying seeing"><p><b>${h(got.email||'고객')} 님의 관리 화면입니다.</b> ${DEMO?'지어낸 예시이고 실제 고객이 아닙니다.':'눌러 보셔도 고객 홈페이지에는 저장되지 않습니다.'}</p>${ic('x','안내 닫기','data-note')}</div>`,
  save(){toast('보기 전용이라 게시할 수 없습니다.')},
  async api(act,b={}){
   if(act==='site.open')return structuredClone(got)
   if(act==='site.save')return {rev:b.rev+1}
   if(['site.version','site.stats','site.qr'].includes(act))return look(act.slice(5),b)
   if(act==='site.leads')return ask1('own.leads',{id})
   if(['site.catalog','site.template'].includes(act))return api(act,b)
   throw Error(NO)
  }}
 editor=await openEditor(app,'see-'+id,{templates,thumb,trial});$('[data-note]')?.addEventListener('click',()=>$('.trying').remove())
}
// 사장님 관리페이지를 그대로 보기. 같은 화면(desk.mjs)을 쓰고, 자료만 대표 전용 읽기 통로에서 받는다.
const NOSEE='보기 전용이라 바꿀 수 없습니다.'
let listed=null
async function boss(key,site,view){
 const my=turn
 const ask1=DEMO?sample:api
 try{
  const V=$('.dk-body')&&listed?.k===key?listed.V:await ask1('own.home',{key});if(my!==turn)return;listed={k:key,V};site||=(V.sites.find(s=>s.order?.paid)||V.sites.find(s=>s.order)||V.sites[0])?.id;if(!location.hash.split('/')[3])history.replaceState(null,'','#/boss/'+key+'/'+site)
  const note=`<div class="trying seeing on"><p><b>${h(V.email||'고객')} 님의 관리페이지입니다.</b> ${DEMO?'지어낸 예시이고 실제 고객이 아닙니다.':'보기 전용이라 눌러도 바뀌지 않습니다.'}</p><a href="/maker-admin.html${Q}#/person/${h(key)}">닫기</a></div>`
  await openDesk(app,{site,view,sites:V.sites,base:'#/boss/'+key+'/',see:{no:NOSEE,note,back:'/maker-admin.html'+Q+'#/person/'+h(key),call:async(op,d={})=>{if(op==='desk')return ask1('own.desk',{id:site});if(op==='board')return ask1('own.board',{id:site,month:d.month});if(op==='order')return ask1('own.sale',{id:site,order:d.id});if(op==='leads')return ask1('own.leads',{id:site});if(op==='people')return ask1('own.people',{id:site});throw Error(NOSEE)}}})
 }catch(e){app.innerHTML=bar('고객 화면 보기','/maker-admin.html'+Q+'#/people')+`<main class="page box"><h1>${e.status===401?'관리자 로그인이 필요합니다':'열 수 없습니다'}</h1><p>${h(e.message)}</p><p><a class="btnlike" href="${e.status===401?'/#/login':'/maker-admin.html'+Q+'#/people'}">${e.status===401?'로그인':'고객 목록으로'}</a></p></main>`}
}
// ---- 견본 바로 고쳐 보기: 로그인 전에도 견본 그대로 열어 고친다. 고친 내용과 사진은 이 기기에만 두고, 저장하기를 누르면 내 홈페이지로 옮긴다.
const tryKey=id=>'gp-try-'+id,WANT='gp-try-want'
const held=id=>{try{const d=JSON.parse(localStorage.getItem(tryKey(id))||'null');return d&&Date.now()-d.at<604800000&&d.doc?.tpl?.id===id?d.doc:null}catch{return null}}
async function tryOut(id){
 let pkg,base;try{if(!templates.some(t=>t.id===id&&t.engine===2))throw Error('견본을 찾지 못했습니다. 다른 견본을 골라 주세요.');pkg=await pkgOf(id);base=tryDoc(pkg)}catch(e){toast(e.message);return location.replace('#/new/sample')}
 const O=pkg.kind==='orig'?{tpl:pkg}:{},was=held(id),first=was?{...was,tpl:base.tpl}:base;let done=false
 holdPhotos(true);if(was)await heldPhotos(was)
 const from=(()=>{try{const u=new URL(document.referrer);return u.origin===location.origin&&!/^\/(maker|menu-photo)/.test(u.pathname)?u.pathname+u.search:''}catch{return ''}})()
 const trial={tpl:id,back:h(from||'/order.html#samples'),
  note:`<div class="trying"><p><b>견본을 직접 고쳐보는 중이에요.</b> 글자나 사진을 눌러 바꿔 보세요.</p><a href="#/new/${h(id)}">내 업종 내용으로 채우기</a>${ic('x','안내 닫기','data-note')}</div>`,
  save:get=>keepTry(id,pkg,get,()=>{done=true}),
  async api(act,b={}){
   if(act==='site.open')return {...O,site:{way:'sample',price:WAYS.sample.price,order:null},rev:1,draft:structuredClone(first),schema:pkg.schema||null,live:null,history:[],leads:0,same:false}
   if(act==='site.save'){if(!done)try{localStorage.setItem(tryKey(id),JSON.stringify({at:Date.now(),doc:b.doc}))}catch{throw Object.assign(Error('이 기기에 보관할 공간이 모자랍니다. 저장하기를 눌러 주세요.'),{status:413})}return {rev:b.rev+1}}
   if(act==='site.version')return {...O,doc:structuredClone(base)}
   if(act==='site.reset')return {rev:b.rev+1,draft:structuredClone(base)}
   return api(act,b)
  }}
 editor=await openEditor(app,'try-'+id,{templates,thumb,trial});if(!editor)return location.replace('#/new/sample')
 $('[data-note]')?.addEventListener('click',()=>$('.trying').remove())
 let want='';try{want=sessionStorage.getItem(WANT);sessionStorage.removeItem(WANT)}catch{}
 if(want===id&&!guest())$('.bar .go').click()
 else if(was)toast('지난번에 고치던 내용을 이어서 엽니다.')
}
async function keepTry(id,pkg,get,close){
 if(guest()){try{sessionStorage.setItem(WANT,id)}catch{}return login('고친 견본을 내 홈페이지로 저장하려면 로그인이 필요합니다.',()=>keepTry(id,pkg,get,close))}
 const mine=ownInfo(get().info,pkg),d=dialog(`<form class="dlg"><h2>내 홈페이지로 저장할게요</h2><p>고친 내용을 그대로 옮깁니다. 저장은 무료이고, 공개하기 전에는 손님에게 보이지 않습니다.</p>${infoField('shop',mine.shop||me.shop)}${infoField('phone',mine.phone||'')}<div class="acts"><button type="button" data-close>취소</button><button class="go">저장하기</button></div></form>`)
 let made='';$('form',d).onsubmit=async e=>{
  e.preventDefault();const f=e.target,b=$('.go',f),shop=f.shop.value.trim(),phone=f.phone.value.trim()
  if(!shop||!cleanInfo({shop}).shop)return toast('업체 이름을 입력해 주세요.');if(!/^\d{8,12}$/.test(phone.replace(/\D/g,''))||!cleanInfo({phone}).phone)return toast('대표 연락처를 확인해 주세요.')
  b.disabled=true;b.textContent='저장하는 중'
  try{
   const info={...mine,shop,phone},doc=await sendPhotos({...get(),info},(n,all)=>b.textContent=`사진 올리는 중 ${n}/${all}`)
   made||=(await api('site.create',{way:'sample',asis:true,template:id,industry:homeOf(id),info})).id
   const o=await api('site.open',{id:made});await api('site.save',{id:made,rev:o.rev,doc:{...doc,tpl:o.draft.tpl}})
   close();try{localStorage.removeItem(tryKey(id))}catch{}dropPhotos();d.close();location.hash='#/edit/'+made;toast('내 홈페이지에 저장했습니다. 이어서 고치고, 준비되면 게시해 주세요.','',null,7000)
  }catch(x){if(x.status===401){me=null;d.close();await boot();return keepTry(id,pkg,get,close)}toast(x.message);b.disabled=false;b.textContent='저장하기'}
 }
}
async function home(sites){
 W=null;dropW();let given=[],partner=false
 if(!sites)({sites,given=[],partner=false}=await api('site.list').catch(e=>{toast(e.message);return {sites:[]}}))
 const state=s=>{const o=s.order;if(!o)return '작성 중 · 아직 공개 전';if(o.paid)return '정식 운영'+(o.domain?' · '+o.domain:'');if(o.open)return '무료 공개 중 · '+span(Date.parse(o.until)-Date.parse(o.now))+' 남음';return o.status==='입금 대기'?'결제를 기다리는 중':o.tried?'무료 공개 끝남 · 내용은 저장되어 있습니다':'결제 전 · 내용은 저장되어 있습니다'}
 const link=o=>o&&o.open&&(o.url||(o.publicKey||o.key)&&'/site/'+(o.publicKey||o.key))
 app.innerHTML=bar('홈페이지 만들기',sites.length?'#/':'')+`<main class="page"><h1>내 홈페이지</h1><p>업종만 적어도 홈페이지가 구성됩니다. 처음 공개하면 ${FREE} 동안 무료로 열립니다.</p>
 <p><a class="btnlike" href="#/new">새 홈페이지 만들기</a>${me.role==='owner'?' <a class="btnlike sub" href="/maker-admin.html">견본 관리</a> <a class="btnlike sub" href="/maker-admin.html#/people">고객별 홈페이지</a> <a class="btnlike sub" href="#/settle">판매 정산</a>':partner?' <a class="btnlike sub" href="/partner/my">내 적립과 정산</a>':''}</p>${sites.length?`<ul class="sites">${sites.map(s=>`<li><div><b>${h(s.shop||'이름 없는 홈페이지')}</b><br><small>${h(s.industry)} · ${h(s.tpl.title)} · ${state(s)}</small></div>${link(s.order)?`<a href="${h(link(s.order))}" target="_blank" rel="noopener">열어보기</a>`:''}${s.order?.paid?'<a href="/checkout.html?manageBooking='+h(s.order.receipt)+'">예약 관리</a>':`<small>${won(s.order?.price||s.price)}</small>`}<a class="btnlike sm sub" href="#/edit/${h(s.id)}">수정하기</a><a class="btnlike sm" href="#/desk/${h(s.id)}">관리하기</a>${partner&&giveable(s)?`<button type="button" class="link" data-give="${h(s.id)}">${s.give?'넘기는 중':'사장님에게 넘기기'}</button>`:''}${s.order?'':`<button type="button" class="link bad" data-del="${h(s.id)}">삭제</button>`}</li>`).join('')}</ul>`:''}${given.length?`<h2 class="gv-h">넘긴 홈페이지</h2><ul class="sites">${given.map(g=>`<li><div><b>${h(g.shop||'이름 없는 홈페이지')}</b><br><small>${h(g.industry)} · ${new Date(g.at).toLocaleDateString('ko-KR')}에 넘김</small></div><small>${g.paid?'사장님이 결제했어요':'아직 결제 전이에요'}</small></li>`).join('')}</ul>`:''}</main>`
 $$('[data-give]').forEach(b=>b.onclick=()=>giveBox(sites.find(s=>s.id===b.dataset.give),keep=>{if(!keep)return home();b.textContent='넘기는 중';sites.find(s=>s.id===b.dataset.give).give={until:new Date(Date.now()+6048e5)}}))
 $$('[data-del]').forEach(b=>b.onclick=async()=>{if(await ask('작성 중인 홈페이지를 삭제할까요?','입력한 내용과 사진 연결이 지워지고 되돌릴 수 없습니다.','삭제'))api('site.remove',{id:b.dataset.del}).then(()=>home()).catch(e=>toast(e.message))})
}
// 사장님 관리페이지. 홈페이지가 여러 개면 마지막에 보던 것을 연다.
const LAST='gp-desk'
async function desk(id,view){
 W=null;dropW();const my=turn
 let sites;try{({sites}=$('.dk-body')&&listed?.k==='me'?listed.V:await api('site.list'))}catch(e){if(my===turn){toast(e.message);home([])}return}
 if(my!==turn)return;listed={k:'me',V:{sites}}
 if(!id){let last='';try{last=localStorage.getItem(LAST)||''}catch{}const s=sites.find(s=>s.id===last)||sites.find(s=>s.order)||sites[0];if(!s)return home();id=s.id;history.replaceState(null,'','#/desk/'+id)}
 if(sites.some(s=>s.id===id)){try{localStorage.setItem(LAST,id)}catch{}return openDesk(app,{site:id,view,sites,owner:me.role==='owner'})}
 if(me.role!=='owner')return home()
 // 대표가 고객의 주문을 직접 처리할 때(정산 화면, 고객별 홈페이지에서 들어온다). 연 기록이 남는다.
 return openDesk(app,{site:id,view,sites:[{id}],owner:true,see:{no:NOSEE,back:'/maker-admin.html#/people',note:'<div class="trying seeing on"><p><b>고객의 주문을 직접 처리하는 화면입니다.</b> 누르면 손님과 고객에게 바로 반영됩니다.</p></div>',call:(op,d)=>op==='desk'?api('own.desk',{id}).then(x=>({...x,boss:true})):op==='sheet'?sheet('sheet',{site:id,...d}):op==='leads'?api('own.leads',{id}):op==='people'?api('own.people',{id}):['lead','person','memo','forget','peopleSheet'].includes(op)?Promise.reject(Error(NOSEE)):shopApi(op,{site:id,...d})}}).catch(e=>{app.innerHTML=bar('주문 관리','/maker-admin.html#/people')+`<main class="page box"><h1>열 수 없습니다</h1><p>${h(e.message)}</p></main>`})
}
// ---- 단계별 입력
let at=''
const plan=()=>WAYS[W.way==='url'?W.refer?.pkg?.ref?.shot?'shot':'url':'sample'],orig=()=>W?.pkg?.kind==='orig',usable=()=>templates.filter(t=>t.engine===2)
const page=body=>{app.innerHTML=`<div class="mk">${top(usable().length,guest())}${body}</div>`;$$('.mt [data-to]').forEach(b=>b.onclick=()=>{if(W.step==='name')readInfo();at=b.dataset.to;W.step='way';wizard()})}
// 다음 단추는 적는 칸 바로 아래, 같은 너비로 둔다. 넓은 화면에서 구석으로 밀려나지 않게 하고, 비어 있어도 흐리게 만들지 않고 누르면 무엇이 빠졌는지 알려 준다
function frame(title,lead,body,{next='다음',extra='',wide=false,no=2,label='디자인 고르기'}={}){
 page(`<main class="steps1${wide?' w':''}">${pill(no+'단계 · '+label)}<h1>${title}</h1><p>${lead}</p>${body}<div class="foot"><button type="button" class="ghost" data-prev>이전</button>${extra}<button type="button" class="go" data-next>${next}</button></div></main>`)
 $('[data-prev]').onclick=back;$('[data-next]').onclick=advance;scrollTo(0,0);keepW()
}
function back(){if(W.step==='name')readInfo();W.step=W.step==='photos'?'name':W.step==='name'?W.way==='url'?'url':'tpl':W.step==='url'&&W.industry.trim()&&pack()?'tpl':'way';if(W.step==='tpl')W.way='sample';wizard()}
// 휴대폰의 뒤로 가기도 한 단계씩 움직인다.
const mark=()=>{const s=history.state?.gp;if(s!==W.step)history[s?'pushState':'replaceState']({gp:W.step},'','#/new')}
addEventListener('popstate',e=>{const s=e.state?.gp;if(!s||!W||editor||!/^#\/new\/?$/.test(location.hash))return;if(W.step==='name')readInfo();if(s==='name'&&!(W.pkg&&pack())||s==='tpl'&&!pack())return wizard();W.step=s;if(s==='tpl')W.way='sample';wizard()})
// 적고 온 업종, 주소, 로그인 때문에 멈춘 일을 이어서 한다.
async function onward(){const go=W.go;W.go='';if(go==='trade')return seeDesigns();if(go==='pick'){await choose(W.tpl);return W.step==='way'?seeDesigns():undefined}wizard();if(go==='url'&&W.step==='url'&&!W.refer)study();if(go==='create'&&W.step==='name'&&!guest())create()}
async function seeDesigns(){try{W.way='sample';W.refer=null;if(!await known(true))return;W.step='tpl';wizard()}catch(e){toast(e.message)}}
// 디자인을 골랐다. 업종을 이미 알면 바로 가게 이름으로, 모르면 업종만 한 번 묻는다.
async function choose(id){try{Object.assign(W,{way:'sample',refer:null,fail:null,tpl:id,pkg:await pkgOf(id)});if(fitPaper(W.pkg,W.bg)!==W.bg)W.bg='';if(!W.industry.trim()){W.step='trade';return wizard()}if(!await known())return;W.step='name';wizard()}catch(e){toast(e.message)}}
const got=()=>understand(W.industry,W.choice),pack=()=>got().pack
// 미리보기와 서버가 같은 함수로 만들므로 여기서 본 모습이 그대로 만들어진다.
const SAMPLE={shop:'우리 가게',phone:'02-000-0000',address:'서울 중구 세종대로 110',hours:'매일 10:00–19:00'}
const make=(pkg,p,label,info)=>pkg.kind==='orig'?composeOrig(pkg,{label,info,pack:p}):compose(pkg,p,{label,info,...(W?.photos.logo&&pkg===W.pkg?{logo:W.photos.logo.value}:{})})
function wizard(){live();mark();const s=at;at='';({way:()=>{keepW();if(!s)scrollTo(0,0);return startPage({app,templates,me,W,login:LOGIN,keep:keepW,see:seeDesigns,make:choose,at:s})},trade:pickIndustry,tpl:pickTemplate,url:pickUrl,name:nameStep,photos:fillPhotos})[W.step]()}
// 업종이 정해지면 다음으로, 모르면 한 번만 되묻는다. 이미 적은 업종은 다시 묻지 않는다.
async function known(list=false){
 const g=got();if(!W.industry.trim()||!g.pack){if(W.step!=='trade'){W.step='trade';wizard()}if(W.industry.trim())askMore(g);return false}
 if(g.area&&!W.info.address)W.info.address=g.area
 if(list||W.refer||!W.tpl)return true
 if(!fits(g.pack,W.tpl)){Object.assign(W,{tpl:null,pkg:null,step:'tpl'});wizard();toast('이 업종은 안내 중심 견본만 쓸 수 있습니다. 다른 견본을 골라 주세요.');return false}
 W.pkg=await pkgOf(W.tpl);return true
}
async function advance(){
 try{
  if(W.step==='trade'){if(!W.industry.trim()){$('#ind')?.focus();throw Error('어떤 일을 하시는지 적어 주세요. 예: 카페')}if(!await known())return;W.step=W.refer||W.tpl?'name':'tpl';return wizard()}
  if(W.step==='url'){if(!W.refer)return study();if(!await known())return;W.step='name';return wizard()}
  if(W.step==='photos'){W.step='name';return wizard()}
  if(W.step==='name')return create()
 }catch(e){toast(e.message)}
}
// ---- 참고 사이트
function pickUrl(){
 const r=W.refer,f=W.fail
 frame('참고할 만한 사이트가 있나요?','주소만 적어도 됩니다. 배치, 색, 글자 크기, 움직임을 참고하고 사진과 글은 우리 업종에 맞게 새로 넣습니다.',`<div class="box one"><input id="ref" class="big" type="text" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" maxlength="300" placeholder="예: it49.kr" aria-label="참고 사이트 주소" value="${h(W.url)}"><div id="study" role="status">${r?done(r):f?failed(f):''}</div></div><p class="hint">상대 사이트의 로고, 사진, 문구, 코드는 가져오지 않습니다. 제작비는 기본 제작비를 포함해 총 ${won(WAYS.url.price)}입니다. 분석하지 못하면 이 금액을 받지 않습니다.</p>`,{next:r?'이 디자인으로 계속':'디자인 분석하기',label:'참고 사이트'})
 const el=$('#ref');el.oninput=()=>{W.url=el.value;if(W.refer||W.fail){W.refer=W.fail=null;W.pkg=null;$('#study').innerHTML=''}const b=$('[data-next]');b.disabled=false;b.textContent='디자인 분석하기'};el.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&el.value.trim()){e.preventDefault();advance()}}
 wireStudy();if(innerWidth>700&&!r)el.focus()
}
const table=F=>`<dl class="feat">${F.map(([k,v])=>`<div><dt>${h(k)}</dt><dd>${h(v)}</dd></div>`).join('')}</dl>`
const done=r=>`<div class="ok1"><b>${r.pkg.ref.shot?'화면 사진에서':h(r.host)+'에서'} 이런 특징을 참고합니다</b>${table(r.features)}</div>`
const failed=f=>`<div class="no1"><b>이 사이트는 분석하지 못했어요</b><p>${h(f.why)}</p><p class="hint">아무것도 만들지 않았고 참고 사이트 제작비도 받지 않습니다. 이렇게 이어갈 수 있어요.</p><div class="acts" style="justify-content:flex-start;flex-wrap:wrap"><label class="btnlike sm sub">화면 사진으로 참고하기 · ${won(WAYS.shot.price)}<input type="file" accept="image/jpeg,image/png,image/webp" hidden data-shot></label><button type="button" class="ghost" data-plain>일반 제작으로 만들기 · ${won(WAYS.trade.price)}</button></div></div>`
function wireStudy(){
 $('[data-plain]')?.addEventListener('click',()=>{Object.assign(W,{way:'sample',refer:null,fail:null,tpl:null,pkg:null});if(W.industry.trim())return seeDesigns();W.step='trade';wizard()})
 $('[data-shot]')?.addEventListener('change',async e=>{const file=e.target.files[0];if(!file)return;if(guest())return login('화면 사진을 올리려면 로그인이 필요합니다.',()=>wizard());const s=$('#study');s.innerHTML='<p>화면 사진에서 배치와 색을 읽고 있습니다.</p>';try{const v=await longPhoto(file);const r=await api('site.refer',{image:v});take(r)}catch(x){toast(x.message);wizard()}})
}
// 길게 찍은 화면도 배치를 읽을 수 있게 비율은 그대로 두고 너비만 줄여 올린다.
async function longPhoto(file){if(file.size>20000000)throw Error('20MB 이하 사진을 골라 주세요.');const b=await createImageBitmap(file).catch(()=>{throw Error('사진을 읽지 못했습니다. JPG나 PNG로 올려 주세요.')}),k=Math.min(1,900/b.width,12000/b.height),c=document.createElement('canvas');c.width=Math.round(b.width*k);c.height=Math.round(b.height*k);c.getContext('2d').drawImage(b,0,0,c.width,c.height);let s=c.toDataURL('image/jpeg',.82);if(s.length>3200000)s=c.toDataURL('image/jpeg',.6);const {putPhoto}=await import('./kit.mjs');return putPhoto(s)}
function take(r){if(r.ok){W.refer=r;W.pkg=r.pkg;W.fail=null}else{W.refer=null;W.pkg=null;W.fail=r}wizard()}
async function study(){
 if(!W.url.trim()){$('#ref')?.focus();return toast('참고할 사이트 주소를 적어 주세요. 예: it49.kr')}if(guest()){W.go='url';login('사이트를 분석하려면 로그인이 필요합니다.',()=>study());W.go='';return}
 W.go='';const b=$('[data-next]');b.disabled=true;b.textContent='분석하는 중';$('#study').innerHTML='<p>공개된 첫 화면과 스타일을 읽고 있습니다. 보통 몇 초, 길면 십여 초 걸립니다.</p>'
 try{take(await api('site.refer',{url:W.url}))}catch(e){toast(e.message);if(W?.step==='url')wizard()}
}
// 업종을 적으면 견본 그림 위에 그 업종으로 만든 실제 첫 화면을 그린다. 보이는 것만, 한 번에 둘씩 만들고 멀리 지나가면 지운다.
const LIVE={turn:0,io:null}
function live(p,label){
 LIVE.io?.disconnect();const turn=++LIVE.turn;if(!p||!('IntersectionObserver' in window)||navigator.connection?.saveData)return
 const wait=[],seen=new Set();let run=0
 const next=()=>{while(run<2&&wait.length&&turn===LIVE.turn){const f=wait.shift();if(seen.has(f)&&!$('iframe',f)){run++;draw(f).catch(()=>{}).finally(()=>{run--;next()})}}}
 const draw=async f=>{
  const pkg=await pkgOf(f.closest('[data-t]').dataset.t),html=await pageOf(make(pkg,p,label,SAMPLE),{tpl:pkg});if(turn!==LIVE.turn||!seen.has(f))return
  const v=document.createElement('iframe'),k=f.clientWidth/1280;v.setAttribute('sandbox','allow-scripts');v.scrolling='no';v.tabIndex=-1;v.setAttribute('aria-hidden','true');v.style.transform=`scale(${k})`
  await new Promise(ok=>{const t=setTimeout(ok,6000);v.onload=()=>{clearTimeout(t);setTimeout(ok,700)};v.srcdoc=html;f.append(v)});if(turn===LIVE.turn&&seen.has(f))f.classList.add('live')
 }
 LIVE.io=new IntersectionObserver(es=>{for(const e of es){const f=e.target;if(e.isIntersecting){seen.add(f);if(!wait.includes(f))wait.push(f)}else{seen.delete(f);$('iframe',f)?.remove();f.classList.remove('live')}}next()},{rootMargin:innerWidth<700?'80px':'240px'})
 $$('.tpl figure').forEach(f=>LIVE.io.observe(f))
}
// 무엇을 어디까지 알아들었는지, 고르기 전에 알아야 할 것만 알린다.
function saying(g){
 const n=`<b>${h((g.area?g.area+' ':'')+g.label)}</b>`
 if(g.miss)return `${n} 화면으로 보여드려요. ‘${h(g.miss)}’에 맞는 글과 사진은 시작한 뒤 바꿔 주세요.`
 if(g.pack.notice)return `${n} 화면으로 보여드려요. ${h(g.pack.notice)}`
 if(g.photo)return `${n} 화면으로 보여드려요. ‘${h(g.photo)}’ 사진은 아직 없어 다른 제품 사진 대신 배경 사진으로 채웠어요. 시작한 뒤 바꿔 주세요.`
 return ''
}
const FEW=6;let look='mine',every=false,lookFor=''
const kindName=(t,p)=>{let v=card(t).type;if(p?.kind!=='stay')v=v.replace(/^펜션 /,'');return p?.id==='bakery'?v:v.replace('대표빵','대표상품')}
const eul=w=>{const c=w.charCodeAt(w.length-1)-0xac00;return c>=0&&c<11172&&c%28?'이면':'면'},ro=w=>{const c=w.charCodeAt(w.length-1)-0xac00;return c>=0&&c<11172&&c%28&&c%28!==8?'으로':'로'}
function pickTemplate(){
 const g=got(),p=g.pack;if(!p){W.step=W.industry.trim()?'trade':'way';return wizard()}
 if(lookFor!==W.industry+W.choice){lookFor=W.industry+W.choice;every=false}
 const near=ranked(p),L=orderNow(usable()).map(id=>templates.find(t=>t.id===id)).filter(t=>fits(p,t.id)),rank=t=>t.id===W.tpl?-1:near.includes(t.id)?near.indexOf(t.id):99,list=[...L].sort((a,b)=>rank(a)-rank(b)),told=saying(g),name=h(g.label)
 page(`<main class="s2"><div class="s2-h"><div>${pill('2단계 · 디자인 고르기')}<h1>${name}${eul(g.label)}<br>이런 디자인이 어울려요</h1><p class="lead">어울리는 순서로 ${list.length}종을 보여드려요. 어떤 걸 골라도 <b>${won(WAYS.sample.price)}</b>으로 같습니다.</p></div><form class="s2-t"><label for="trade3">우리 업종</label><div class="ask1"><input id="trade3" name="q" maxlength="40" autocomplete="off" enterkeyhint="go" value="${h(W.industry)}"><button>바꾸기</button></div></form></div>${told?`<p class="told" role="status">${told}</p>`:''}
 <div class="s2-v"><div role="group" aria-label="보는 방법"><button type="button" data-look="mine">${g.label.length>6?'우리 업종으로':name+ro(g.label)} 보기</button><button type="button" data-look="orig">원본으로 보기</button></div><p role="status"></p></div><div class="two3"></div><button type="button" class="more"></button>
 <section class="s2-u"><div><h2>참고하고 싶은 사이트가 있나요?</h2><p>주소를 넣으면 배치와 색, 움직임을 참고해 ${name} 홈페이지로 새로 만듭니다. ${won(WAYS.url.price-WAYS.sample.price)} 추가 · 총 ${won(WAYS.url.price)}. 분석하지 못하면 받지 않습니다.</p></div><form class="ask1"><label class="sr" for="ref2">참고 사이트 주소</label><input id="ref2" name="u" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="300" placeholder="예: it49.kr" value="${h(W.url)}"><button>분석하기</button></form></section></main>`)
 const one=(t,i)=>{const c=card(t),on=i===0;return `<article class="tpl${on?' on':''}" data-t="${h(t.id)}"><figure data-use title="이 디자인으로 만들기">${thumb({...t,thumbs:{pc:t.thumbs?.pc}})}</figure><h2>${h(kindName(t,p))}${t.id===W.tpl?'<em>고른 디자인</em>':on?`<em>${name}에 추천</em>`:''}${t.price==='paid'?'<em>유료</em>':''}</h2><p><b>${h(c.name)}</b>${c.desc?' · '+h(c.desc):''}</p><div class="do"><button type="button" class="use" data-use>이 디자인으로 만들기</button>${look==='mine'?'<button type="button" data-big>크게 보기</button>':c.src?`<a href="${h(c.src)}" target="_blank" rel="noopener">원본 열기</a>`:'<button type="button" data-big>크게 보기</button>'}</div>${look==='orig'?`<button type="button" class="link" data-asis>원본 글과 사진 그대로 고쳐 보기</button>`:''}</article>`}
 const draw=()=>{
  const L1=every?list:list.slice(0,FEW);$('.two3').innerHTML=L1.map(one).join('');const m=$('.more');m.hidden=L1.length===list.length;m.textContent=`나머지 ${list.length-L1.length}종 더 보기`
  $$('[data-look]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.look===look));$('.s2-v p').textContent=look==='mine'?'사진과 글이 우리 업종으로 바뀐 모습입니다.':'구조픽이 처음 만든 모습입니다. 만들면 우리 업종으로 바뀝니다.'
  live(look==='mine'?p:null,g.label)
 }
 draw();scrollTo(0,0);keepW()
 $('.more').onclick=()=>{every=true;draw();$(`.tpl:nth-child(${FEW+1}) .use`)?.focus({preventScroll:true})}
 $('.s2-v').onclick=e=>{const b=e.target.closest('[data-look]');if(b&&look!==b.dataset.look){look=b.dataset.look;draw()}}
 $('.s2-t').onsubmit=e=>{e.preventDefault();const v=e.target.elements.q.value.trim();if(!v)return toast('업종을 적어 주세요.');if(v!==W.industry)Object.assign(W,{industry:v,choice:'',tpl:null,pkg:null});seeDesigns()}
 $('.s2-u form').onsubmit=e=>{e.preventDefault();const v=e.target.elements.u.value.trim();if(!v){e.target.elements.u.focus();return toast('주소를 적어 주세요.')}Object.assign(W,{way:'url',url:v,refer:null,fail:null,step:'url'});wizard();study()}
 $('.two3').onclick=e=>{const a=e.target.closest('[data-t]');if(!a)return;const id=a.dataset.t;if(e.target.closest('[data-big]'))return preview(id);if(e.target.closest('[data-asis]')){location.hash='#/try/'+id;return}if(e.target.closest('[data-use]'))choose(id)}
}
// 화면 크기에 맞춰 줄여 보여준다. PC는 1280, 모바일은 390 너비로 그린다.
const SEG='<div class="seg" role="group" aria-label="화면 크기"><button type="button" data-m="pc">PC</button><button type="button" data-m="m">모바일</button></div>'
function viewer(box,seg,mode=innerWidth<700?'m':'pc'){
 const f=$('iframe',box),fit=()=>{const m=mode==='m',W0=box.clientWidth,H=box.clientHeight,w=m?390:Math.max(1280,W0),k=m?Math.min(1,W0/w):W0/w;box.classList.toggle('m',m);f.style.cssText=`width:${w}px;height:${H/k}px;transform:scale(${k});transform-origin:0 0;margin-left:${m?Math.max(0,(W0-w*k)/2):0}px`;$$('button',seg).forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===mode))}
 seg.addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(b){mode=b.dataset.m;fit()}});const o=new ResizeObserver(fit);o.observe(box);fit();return f
}
const PV='<div class="pv fit"><iframe sandbox="allow-scripts allow-forms" title="홈페이지 미리보기"></iframe></div>'
async function bigger(title,pkg,doc){
 const d=dialog(`<header class="bar"><b>${h(title)}</b><span class="sp"></span>${SEG}${ic('full','전체화면','data-full')}${ic('x','닫기','data-close')}</header>${PV}`,'full'),f=viewer($('.pv',d),$('.seg',d))
 $('[data-full]',d).onclick=()=>fullscreen($('.pv',d));f.srcdoc=await pageOf(doc,{tpl:pkg})
}
async function preview(id){
 try{
  const pkg=await pkgOf(id),O=pkg.kind==='orig'
  await bigger(O?pkg.title:pkg.manifest.title,pkg,pack()&&W.industry?make(pkg,pack(),got().label,SAMPLE):O?composeOrig(pkg,{info:{...SAMPLE,shop:pkg.info?.shop?.[0]||pkg.title}}):make(pkg,understand(HOME[pkg.manifest.industries?.[0]]||'미용실').pack,'',SAMPLE))
 }catch(e){toast(e.message)}
}
const HOME={phone:'중고폰 매입',pet:'애견미용',hair:'미용실',cafe:'카페',company:'기업'},HOT=['미용실','카페','한식당','펜션','중고차','인테리어','마트','학원','네일샵','중고폰 매입','사무실 임대','부동산','헬스장','청소','애견미용','법률사무소']
// 적는 동안 비슷한 업종을 보여준다.
function hints(v){const q=norm(v);if(q.length<1)return [];const all=trades(),W1=tradeWords();return all.map(t=>{const l=norm(t.label),k=W1.get(t.id)||[];return [t.label,l===q?0:l.startsWith(q)?1:l.includes(q)?2:k.some(x=>x.startsWith(q))?3:9]}).filter(x=>x[1]&&x[1]<9).sort((a,b)=>a[1]-b[1]).slice(0,5).map(x=>x[0])}
function pickIndustry(){
 const t=W.tpl&&templates.find(t=>t.id===W.tpl);frame('어떤 일을 하시나요',(t?`고른 디자인 <b>${h(t.title)}</b>에 우리 업종을 넣습니다. `:'')+'말하듯 적어도 됩니다. 사진과 문구, 상품, 문의 양식까지 업종에 맞춰 만들어 드려요.',`<div class="box one"><input id="ind" class="big" maxlength="40" autocomplete="off" enterkeyhint="next" value="${h(W.industry)}" placeholder="예: 인천에서 중고노트북 매입해요" aria-label="업종"><div class="chips" id="hot"></div><div id="more"></div></div>`,{no:1,label:'업종 적기'})
 const el=$('#ind'),hot=()=>{const l=hints(el.value),list=l.length?l:el.value.trim()?[]:HOT;$('#hot').innerHTML=list.map(x=>`<button type="button" data-v="${h(x)}">${h(x)}</button>`).join('')}
 el.oninput=()=>{W.industry=el.value;W.choice='';$('#more').innerHTML='';hot()};el.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();advance()}}
 $('#hot').onclick=e=>{const b=e.target.closest('button');if(b){W.industry=b.dataset.v;W.choice='';advance()}}
 hot();if(innerWidth>700)el.focus()
}
// 업종을 알 수 없으면 한 가지만 되묻는다.
function askMore({ask:q}){
 if(q?.stop){$('#hot').innerHTML='';$('#more').innerHTML=`<h2 class="q">${h(q.q)}</h2><p><a class="btnlike sub" href="/contact">문의하기</a></p>`;return}
 if(!q?.options?.length)return toast('업종을 입력해 주세요.')
 $('#hot').innerHTML='';$('#more').innerHTML=`<h2 class="q">${h(q.q)}</h2><div class="opts">${q.options.map(o=>`<button type="button" data-c="${h(o.id)}"><b>${h(o.label)}</b>${o.desc?`<small>${h(o.desc)}</small>`:''}</button>`).join('')}</div>`
 $('#more').scrollIntoView({behavior:'smooth',block:'nearest'});$('#more').onclick=e=>{const b=e.target.closest('[data-c]');if(b){W.choice=b.dataset.c;advance()}}
}
const first=['shop','phone'],more=['address','hours','slogan','intro','closed','kakao','place','instagram','youtube','blog','booking','store','email','owner','registration']
// 먼저 넣은 사진을 시안에 옮긴다. 미리보기와 저장이 같은 방법을 쓴다.
function withPhotos(doc){
 const P=W.photos;if(!Object.keys(P).length)return doc
 for(const s of W.pkg.defaults?.sections||[])for(const [k,v] of Object.entries(s.d||{}))if(typeof v==='string'&&P[v]&&blocks[s.type].fields[k]?.type==='image'){const t=doc.sections.find(x=>x.id===s.id);if(t)t.d[k]=P[v].value}
 doc.data?.items?.forEach((x,i)=>{if(P['item'+i])x.image=P['item'+i].value})
 if(P.logo){doc.logo=P.logo.value;if(W.logoColor&&W.color)doc.theme.accent=W.color}
 const own=[...(P.more||[]),...Object.entries(P).filter(([k])=>/^item/.test(k)).map(([,v])=>v)].map(p=>({image:p.value}));if(own.length)doc.data.gallery=own.slice(0,12)
 return doc
}
const mine=()=>{const g=got();const d=withPhotos(make(W.pkg,g.pack,g.label,{...SAMPLE,...Object.fromEntries(Object.entries(W.info).filter(([k,v])=>v&&cleanInfo({[k]:v})[k]))})),bg=fitPaper(W.pkg,W.bg);if(bg)d.theme={...d.theme,bg};return d}
// 가게 이름을 적으면 옆의 PC와 휴대폰 화면에 바로 들어간다. 새 화면이 다 그려진 뒤에 바꿔 끼워 깜빡이지 않는다.
const SHOW={io:null,turn:0,html:'',bg:''}
function boxes(){return $$('.dv-p').filter(b=>b.clientWidth>0)}
function place(b){const w=+b.dataset.w,k=b.clientWidth/w;$$('iframe',b).forEach(f=>{f.style.cssText=`width:${w}px;height:${Math.max(w<500?800:0,Math.ceil(b.clientHeight/k))}px;transform:scale(${k})`})}
function put(b){
 const turn=SHOW.turn,f=document.createElement('iframe');f.setAttribute('sandbox','allow-scripts');f.title=b.dataset.w==='390'?'휴대폰 미리보기':'PC 미리보기';f.tabIndex=-1;f.scrolling='no';b.dataset.turn=turn
 f.onload=()=>setTimeout(()=>{if(b.dataset.turn!==String(turn))return f.remove();f.classList.add('on');if(SHOW.bg)f.contentWindow.postMessage({gp:'peek',c:SHOW.bg,v:Math.round(b.clientHeight/b.clientWidth*b.dataset.w)},'*');setTimeout(()=>$$('iframe',b).forEach(x=>x!==f&&x.remove()),280)},b.querySelector('iframe.on')?500:60)
 f.srcdoc=SHOW.html;b.append(f);place(b)
}
async function show(){const turn=++SHOW.turn;try{const html=await pageOf(mine(),{tpl:W.pkg});if(turn!==SHOW.turn||W?.step!=='name'||html===SHOW.html&&boxes().every(b=>$('iframe',b)))return;SHOW.html=html;boxes().forEach(put)}catch(e){toast(e.message)}}
function nameStep(){
 const g=got();if(!g.pack||!W.pkg){W.step=W.way==='url'?'url':W.industry.trim()?'tpl':'way';return wizard()}
 const P=plan(),r=W.refer,L=W.photos.logo,n=Object.values(W.photos).flat().length-(L?1:0),miss=g.miss?`‘${h(g.miss)}’에 맞는 글과 사진은 시작한 뒤 바꿔 주세요.`:g.photo?`‘${h(g.photo)}’ 사진은 아직 없어 배경 사진으로 채웠습니다. 실제 사진으로 바꿔 주세요.`:''
 page(`<main class="s3"><div>${pill('3단계 · 가게 이름')}<h1>가게 이름을<br>넣어 보세요</h1><p class="lead">적는 대로 ${h(g.label)} 화면에 바로 들어갑니다. 사진과 글, 가격은 다음 화면에서 고칩니다.</p>${g.pack.notice?`<p class="note1" style="margin-top:18px">${h(g.pack.notice)}</p>`:''}${miss?`<p class="hint">${miss}</p>`:''}
 <form>${first.map(k=>infoField(k,W.info[k])).join('')}${orig()?'':`<div class="logo1"><span>로고 <small>선택</small></span>${L?`<img src="${h(url(L.value.src))}" alt="올린 로고">`:''}<label class="btnlike sm sub">${L?'바꾸기':'로고 올리기'}<input type="file" accept="image/jpeg,image/png,image/webp" hidden data-logo></label></div>`}<details ${more.some(k=>k!=='address'&&W.info[k])?'open':''}><summary>주소, 영업시간 더 입력하기${W.info.address?` · ${h(W.info.address)}`:''}</summary>${more.map(k=>infoField(k,W.info[k])).join('')}</details><button class="send" data-next>${GO}</button></form>
 <p class="cost"><b>${h(P.label)} · ${W.way==='url'&&!r?.pkg?.ref?.shot?'총 ':''}${won(P.price)}</b><span>계속 운영할 때만 결제</span></p><p class="hint">${guest()?'저장할 때 로그인이 필요하고, 만든 화면은 그대로 이어집니다. ':''}공개하면 ${FREE}는 무료입니다. 사업자가 아니어도 만들 수 있습니다. 사업자등록번호는 있는 분만 넣어 주세요.</p>
 <div class="under"><button type="button" class="link" data-other>${W.way==='url'?'참고 사이트 바꾸기':'다른 디자인 고르기'}</button>${orig()||guest()?'':`<button type="button" class="link" data-photos>${n?`사진 ${n}장 넣음 · 바꾸기`:'사진 먼저 넣기'}</button>`}</div>${r?`<details class="feats"><summary>${r.pkg.ref.shot?'화면 사진에서':h(r.host)+'에서'} 참고한 디자인 특징 ${r.features.length}가지</summary>${table(r.features)}</details>`:''}</div>
 <div class="dv"><div class="dv-pc"><p aria-hidden="true"><i></i><i></i><i></i></p><div class="dv-p" data-w="1280"></div></div><div class="dv-m"><div class="dv-p" data-w="390"></div></div><div class="dv-b"><div class="bgp" data-bgp>${bgBox()}</div><button type="button" data-big>크게 보기</button></div></div></main>`)
 scrollTo(0,0);keepW();SHOW.html=SHOW.bg='';SHOW.io?.disconnect();SHOW.io=new ResizeObserver(()=>boxes().forEach(b=>$('iframe',b)?place(b):SHOW.html&&put(b)));$$('.dv-p').forEach(b=>SHOW.io.observe(b));show()
 let wait;const F=$('.s3 form');F.oninput=e=>{if(e.target.type==='file')return;readInfo();keepW();SHOW.bg='';clearTimeout(wait);wait=setTimeout(()=>{if(W?.step==='name')show()},500)};F.onsubmit=e=>{e.preventDefault();clearTimeout(wait);create()}
 $('[data-logo]')?.addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;readInfo();if(guest())return login('로고를 올리려면 로그인이 필요합니다.',()=>wizard());try{toast('로고를 정리하고 있습니다.');const r=await addPhoto(f,{logo:true});W.photos.logo=r;W.color=r.color;toast('로고를 넣었습니다.')}catch(x){toast(x.message)}if(W?.step==='name')nameStep()})
 $('[data-photos]')?.addEventListener('click',()=>{readInfo();const bad=badInfo();if(bad)return toast(bad);W.step='photos';wizard()})
 paperAsk($('[data-bgp]'),{pkg:()=>W.pkg,now:()=>W.bg,set:(c,done)=>{W.bg=SHOW.bg=c;if(done){keepW();$('[data-bgp]').innerHTML=bgBox()}show()}})
 $('[data-other]').onclick=back;$('.s3 [data-big]').onclick=()=>{readInfo();bigger(W.info.shop||g.label+' 홈페이지',W.pkg,mine()).catch(e=>toast(e.message))}
}
// 배경색 고르기: 고른 색은 옆 화면에 바로 들어가고, 저장하면 편집 화면으로 이어진다.
const bgBox=()=>paperPick(W.pkg,fitPaper(W.pkg,W.bg))
const GO='이 홈페이지 고치러 가기'
function readInfo(){for(const x of $$('form [name]'))W.info[x.name]=x.value.trim()}
function badInfo(){for(const [k,v] of Object.entries(W.info))if(v&&!cleanInfo({[k]:v})[k])return INFO[k].label+' 입력을 확인해 주세요.';if(W.info.phone&&!/^\d{8,12}$/.test(W.info.phone.replace(/\D/g,'')))return '대표 연락처를 확인해 주세요.';if(W.info.registration&&W.info.registration.replace(/\D/g,'').length!==10)return '사업자등록번호는 숫자 10자리입니다.'}
function slots(){
 const p=pack(),v={...p.vocab,...W.info,label:got().label},used=new Set(W.pkg.defaults.sections.flatMap(s=>Object.entries(s.d||{}).filter(([k,x])=>blocks[s.type].fields[k]?.type==='image'&&typeof x==='string').map(([,x])=>x)))
 return [['logo','로고','배경이 투명한 PNG가 좋습니다',{logo:true}],used.has('hero')&&['hero','대표 사진','가로 1600px 이상',{min:[1600,1000]}],used.has('product')&&['product','첫 배너 사진',p.id==='phone'?'제품이 잘 보이는 사진':'대표로 보여줄 사진',{min:[1000,800],cut:p.id==='phone'}],used.has('scene1')&&['scene1','넓은 배경 사진','가로 1600px 이상',{min:[1600,900]}],...p.items.map((x,i)=>['item'+i,fill(x.name,v),'상품·서비스',{min:[800,600],cut:p.id==='phone'}]),used.has('process')&&['process',fill('{steps}',v),'작업하는 모습',{min:[1000,1200]}],used.has('store')&&['store','매장 사진','입구나 내부',{min:[1200,900]}]].filter(Boolean)
}
function fillPhotos(){
 const list=slots(),n=Object.keys(W.photos).length
 frame('사진을 넣어 주세요','원본은 그대로 보관하고 밝기와 크기만 맞춥니다. 사진이 없으면 업종 기본 사진으로 먼저 만들어 드립니다.',`<p><label class="btnlike sub">여러 장 한 번에 고르기<input type="file" accept="image/jpeg,image/png,image/webp" multiple hidden id="many"></label></p><div class="drops">${list.map(([k,l,sub])=>{const p=W.photos[k];return `<label class="drop ${p?'has':''}" data-k="${k}">${p?`<img src="${h(url(p.value.src))}" alt="" style="object-position:${p.value.fx}% ${p.value.fy}%${p.value.cut||k==='logo'?';object-fit:contain':''}">`:''}<span>${h(l)}${p?'':`<small>${h(sub)}</small>`}</span><input type="file" accept="image/jpeg,image/png,image/webp" aria-label="${h(l)} 사진 고르기"></label>`}).join('')}</div>
 ${W.photos.more?.length?`<p class="hint" style="margin-top:12px">갤러리에 ${W.photos.more.length}장이 들어갑니다.</p>`:''}<ul class="notes">${list.flatMap(([k,l])=>(W.photos[k]?.notes||[]).map(t=>`<li>${h(l)} · ${h(t)}</li>`)).join('')}</ul>${W.color?`<label class="tog"><input type="checkbox" id="lc" ${W.logoColor?'checked':''}> 로고 색을 대표색으로 쓰기 <i class="dot" style="background:${W.color}"></i></label>`:''}`,{next:n?'넣은 모습 보기':'사진 없이 계속',wide:true,no:3,label:'가게 이름'})
 $('#lc')?.addEventListener('change',e=>W.logoColor=e.target.checked)
 const run=async(k,file,spec)=>{const el=$(`[data-k="${k}"]`);el?.querySelector('span')?.replaceChildren('처리하는 중');const r=await addPhoto(file,spec);W.photos[k]=r;if(k==='logo')W.color=r.color}
 $('.drops').onchange=async e=>{const el=e.target.closest('.drop'),f=e.target.files[0];if(!f)return;const s=list.find(x=>x[0]===el.dataset.k);try{await run(s[0],f,s[3])}catch(x){toast(x.message)}if(W?.step==='photos')fillPhotos()}
 $('#many').onchange=async e=>{
  const files=[...e.target.files].slice(0,20),free=list.filter(([k])=>k!=='logo'&&!W.photos[k]);let ok=0
  $('[data-next]').disabled=true
  for(const f of files){toast(`사진 ${ok+1} / ${files.length} 처리 중`);try{const s=free.shift();if(s)await run(s[0],f,s[3]);else (W.photos.more??=[]).push(await addPhoto(f,{}));ok++}catch(x){toast(f.name+' · '+x.message)}}
  if(W?.step==='photos')fillPhotos();toast(ok+'장을 넣었습니다. 자리가 다르면 칸을 눌러 바꿔 주세요.')
 }
}
async function create(){
 const b=$('[data-next]');readInfo();const bad=!W.info.shop?'업체 이름을 입력해 주세요.':badInfo();if(bad){if(!W.info.shop)$('[name=shop]')?.focus();return toast(bad)}
 if(guest()){W.go='create';login('만든 홈페이지를 저장하려면 로그인이 필요합니다.',()=>create());W.go='';return}
 b.disabled=true;b.textContent='만드는 중'
 try{
  const {id}=await api('site.create',{way:W.refer?.pkg?.ref?.shot?'shot':W.way,ref:W.refer?.key,template:W.tpl,industry:W.industry,choice:W.choice,info:W.info,bg:fitPaper(W.pkg,W.bg)})
  if(Object.keys(W.photos).length){const o=await api('site.open',{id});await api('site.save',{id,rev:o.rev,doc:withPhotos(o.draft)})}
  W=null;dropW();location.hash='#/edit/'+id
 }catch(e){if(e.status===401){me=null;await boot();login('로그인이 풀렸습니다.',()=>create())}else toast(e.message);b.disabled=false;b.textContent=GO}
}
addEventListener('hashchange',route);route()
