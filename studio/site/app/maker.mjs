// 고객 시작 화면: 내 홈페이지 목록 → 견본 → 업종 → 완성된 모습 확인 → 업체명과 연락처 → 편집. 사진은 원하는 고객만 먼저 넣는다.
import {$,$$,h,ic,api,toast,dialog,ask,addPhoto,url,pageOf,fullscreen,thumb,infoField,holdPhotos,heldPhotos,sendPhotos,dropPhotos} from './kit.mjs'
import {INFO,compose,cleanInfo,fill,words} from '../model.mjs'
import {understand,trades,tradeWords,norm} from '../trade.mjs'
import {composeOrig} from '../orig-model.mjs'
import {blocks} from '../blocks.mjs'
import {openEditor} from './edit.mjs'
import {WAYS,won} from '../price.mjs'
import {NEAR,ranked,fits} from '../pick.mjs'
import {tryDoc,homeOf,ownInfo} from '../try.mjs'
const app=$('#app');let me,templates,W=null,editor=null
// step: way 방법, trade 업종, tpl 견본, url 참고 주소, name 업체, photos 사진, see 확인
const blank=()=>({step:'way',way:'',tpl:null,pkg:null,industry:'',choice:'',url:'',refer:null,fail:null,turn:0,info:{},photos:{},logoColor:true,color:null})
// 로그인하러 다녀오거나 새로고침해도 고르던 내용이 남는다. 하루가 지나면 지운다.
const DRAFT='gp-maker-new',keepW=()=>{if(!W)return;try{localStorage.setItem(DRAFT,JSON.stringify({at:Date.now(),W:{step:W.step,way:W.way,tpl:W.tpl,industry:W.industry,choice:W.choice,url:W.url,turn:W.turn,info:W.info,refer:W.refer}}))}catch{}},dropW=()=>{try{localStorage.removeItem(DRAFT)}catch{}}
async function backW(){try{const d=JSON.parse(localStorage.getItem(DRAFT)||'null');if(!d||Date.now()-d.at>86400000)return null;const w={...blank(),...d.W};if(w.refer)w.pkg=w.refer.pkg;else if(w.tpl)w.pkg=await pkgOf(w.tpl);return w}catch{return null}}
const packages=new Map()
async function pkgOf(id){if(!packages.has(id))packages.set(id,(await api('site.template',{template:id})).pkg);return packages.get(id)}
const bar=(title,back)=>`<header class="bar">${back?`<a class="ic" href="${back}" aria-label="뒤로">${ic('back','').match(/<svg.*svg>/)[0]}</a>`:''}<b>${h(title)}</b><span class="sp"></span><a href="/projects.html">내 프로젝트</a></header>`
const flags={new:'신규',popular:'인기',recommended:'추천'}
const guest=()=>me?.role==='guest',TRY=/\.vercel\.app$|^localhost$|^127\./.test(location.hostname)
async function boot(){
 if(me)return true
 try{const r=await api('site.catalog');me=r.user;templates=r.templates;return true}catch(e){
  app.innerHTML=bar('홈페이지 만들기')+`<main class="page box"><h1>지금은 열 수 없습니다</h1><p>${h(e.message)}</p><button type="button" class="go" onclick="location.reload()">다시 시도</button></main>`;return false
 }
}
// 저장이 필요한 순간에만 로그인을 부탁한다. 고르던 내용은 그대로 남는다.
async function enter(btn){btn.disabled=true;btn.textContent='들어가는 중입니다';const r=await fetch('/api/account',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'guest',p:{}})}).catch(()=>null);if(r?.ok){me=null;return boot()}btn.disabled=false;btn.textContent='바로 시험해 보기';toast('들어가지 못했습니다. 잠시 뒤 다시 눌러 주세요.');return false}
const LOGIN='/menu-photo?next=maker#/auth',saveNext=()=>{keepW();try{sessionStorage.setItem('gp-maker-next',location.hash||'#/new')}catch{}}
function login(why,then){
 saveNext();const d=dialog(`<div class="dlg"><h2>로그인하고 이어서 할게요</h2><p>${h(why)} 지금까지 고른 내용은 그대로 남아 있습니다.</p><div class="acts" style="justify-content:flex-start"><a class="btnlike" href="${LOGIN}">로그인 · 회원가입</a><button type="button" data-close>나중에</button></div>${TRY?'<hr class="sep"><p class="hint">시험용 화면이라 아이디 없이 바로 둘러볼 수 있습니다. 하루 뒤에 자동으로 로그아웃됩니다.</p><button type="button" class="ghost" data-guest>바로 시험해 보기</button>':''}</div>`)
 $('[data-guest]',d)?.addEventListener('click',async e=>{if(await enter(e.target)){d.close();then()}})
}
function loginPage(){
 saveNext();app.innerHTML=bar('홈페이지 만들기')+'<main class="page box"><h1>로그인하고 시작하세요</h1><p>로그인하면 만들던 홈페이지가 계정에 저장되고, 다른 기기에서도 이어서 수정할 수 있습니다.</p><p><a class="btnlike" href="'+LOGIN+'">로그인 · 회원가입</a> <a class="btnlike sub" href="#/new">로그인 없이 먼저 만들어 보기</a></p>'+(TRY?'<hr class="sep"><h2>시험용 화면입니다</h2><p>아이디와 비밀번호 없이 바로 둘러볼 수 있습니다. 하루 뒤에 자동으로 로그아웃됩니다.</p><p><button type="button" class="go" data-guest>바로 시험해 보기</button></p>':'')+'</main>'
 $('[data-guest]')?.addEventListener('click',async e=>{if(await enter(e.target))route()})
}
async function route(){
 $('.toast')?.remove()
 if(editor){const ok=await editor.close();editor=null;if(!ok)return}
 holdPhotos(false)
 if(!await boot())return
 const [,page,id,...more]=location.hash.split('/')
 if(page==='try'&&id)return tryOut(id)
 if(guest()&&page!=='new')return loginPage()
 if(page==='edit'&&id){editor=await openEditor(app,id,{templates,thumb});if(!editor)location.hash='#/';return}
 if(page==='new'){
  // 메인 화면에서 업종이나 주소를 적고 온 경우: #/new/trade/미용실, #/new/sample/카페, #/new/url/it49.kr, #/new/<견본 번호>
  const said=(()=>{try{return decodeURIComponent(more.join('/'))}catch{return ''}})().trim().slice(0,id==='url'?300:40)
  if(id){W=blank();find=cat=''
   if(['trade','sample','url'].includes(id)){W.way=id;if(id==='url'){W.url=said;W.step='url'}else{W.industry=said;W.step=id==='sample'?'tpl':'trade';if(id==='trade'&&said){history.replaceState(null,'','#/new');return advance()}}}
   else{const t=templates.find(t=>t.id===id&&t.engine===2);if(t)try{W.pkg=await pkgOf(t.id);W.tpl=t.id;W.way='sample';W.step='trade'}catch{}}
   history.replaceState(null,'','#/new')
  }else if(!W){find=cat='';W=await backW()||blank()}
  return wizard()}
 return home()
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
async function home(){
 W=null;dropW()
 const {sites}=await api('site.list').catch(e=>{toast(e.message);return {sites:[]}})
 const state=s=>{const o=s.order;if(!o)return '작성 중 · 아직 공개 전';if(o.paid)return '정식 운영'+(o.domain?' · '+o.domain:'');if(o.open){const m=Math.max(1,Math.ceil((Date.parse(o.until)-Date.parse(o.now))/60000));return '무료 공개 중 · '+m+'분 남음'}return o.status==='입금 대기'?'입금 확인을 기다리는 중':o.tried?'무료 공개 끝남 · 내용은 저장되어 있습니다':'결제 전 · 내용은 저장되어 있습니다'}
 const link=o=>o&&o.open&&'/site/'+(o.publicKey||o.key)
 app.innerHTML=bar('홈페이지 만들기')+`<main class="page"><h1>내 홈페이지</h1><p>업종만 적어도 홈페이지가 구성됩니다. 처음 공개하면 1시간 동안 무료로 열립니다.</p>
 <p><a class="btnlike" href="#/new">새 홈페이지 만들기</a>${me.role==='owner'?' <a class="btnlike sub" href="/maker-admin.html">견본 관리</a>':''}</p>${sites.length?`<ul class="sites">${sites.map(s=>`<li><div><b>${h(s.shop||'이름 없는 홈페이지')}</b><br><small>${h(s.industry)} · ${h(s.tpl.title)} · ${state(s)}</small></div>${link(s.order)?`<a href="${h(link(s.order))}" target="_blank" rel="noopener">열어보기</a>`:''}${s.order?.paid?'<a href="/checkout.html?manageBooking='+h(s.order.receipt)+'">예약 관리</a>':`<small>${won(s.order?.price||s.price)}</small>`}<a class="btnlike sm" href="#/edit/${h(s.id)}">수정하기</a>${s.order?'':`<button type="button" class="link bad" data-del="${h(s.id)}">삭제</button>`}</li>`).join('')}</ul>`:''}</main>`
 $$('[data-del]').forEach(b=>b.onclick=async()=>{if(await ask('작성 중인 홈페이지를 삭제할까요?','입력한 내용과 사진 연결이 지워지고 되돌릴 수 없습니다.','삭제'))api('site.remove',{id:b.dataset.del}).then(home).catch(e=>toast(e.message))})
}
// ---- 단계별 입력
const path=()=>W.way==='url'?['way','url','name','see']:W.way==='sample'?['way','tpl','name','see']:['way','trade','name','see'],NAMES={way:'방법',trade:'업종',tpl:'견본',url:'참고 사이트',name:'업체 이름',see:'확인'}
const at=()=>{const P=path(),k=W.step==='photos'?'name':W.step==='trade'&&W.way!=='trade'?P[1]:W.step;return Math.max(0,P.indexOf(k))},plan=()=>WAYS[W.way==='url'?W.refer?.pkg?.ref?.shot?'shot':'url':W.way||'trade'],orig=()=>W?.pkg?.kind==='orig'
function frame(title,lead,body,{next='다음',ready=true,extra='',wide=false,bare=false}={}){
 const P=path(),n=at();app.innerHTML=bar('새 홈페이지',W.step==='way'?guest()?'/':'#/':'')+`<main class="page${wide?' see':''}">${W.way&&W.step!=='way'?`<div class="steps" role="img" aria-label="${P.length}단계 중 ${n+1}단계 ${NAMES[P[n]]}">${P.map((_,i)=>`<i class="${i<=n?'on':''}"></i>`).join('')}</div>`:''}<h1>${title}</h1><p>${lead}</p>${body}</main>
 ${bare?'':`<div class="foot">${W.step==='way'?'<span></span>':'<button type="button" class="ghost" data-prev>이전</button>'}${extra}<button type="button" class="go" data-next ${ready?'':'disabled'}>${next}</button></div>`}`
 $('[data-prev]')?.addEventListener('click',back);if(!bare)$('[data-next]').onclick=advance;scrollTo(0,0);keepW()
}
function back(){
 if(W.step==='name')readInfo();const P=path()
 if(W.step==='photos')W.step='name';else if(W.step==='trade'&&W.way!=='trade')W.step=P[1];else if(W.step==='name'&&W.way!=='trade'&&W.asked)W.step='trade';else W.step=P[Math.max(0,P.indexOf(W.step)-1)];wizard()
}
const got=()=>understand(W.industry,W.choice),pack=()=>got().pack
// 미리보기와 서버가 같은 함수로 만들므로 여기서 본 모습이 그대로 만들어진다.
const SAMPLE={shop:'우리 가게',phone:'02-000-0000',address:'서울 중구 세종대로 110',hours:'매일 10:00–19:00'}
const make=(pkg,p,label,info)=>pkg.kind==='orig'?composeOrig(pkg,{label,info,pack:p}):compose(pkg,p,{label,info,...(W?.photos.logo&&pkg===W.pkg?{logo:W.photos.logo.value}:{})})
function wizard(){live();({way:pickWay,trade:pickIndustry,tpl:pickTemplate,url:pickUrl,name:fillInfo,photos:fillPhotos,see:seeResult})[W.step]()}
// 업종이 정해지면 다음으로, 모르면 한 번만 되묻는다. 이미 적은 업종은 다시 묻지 않는다.
async function known(){
 const g=got();if(!W.industry.trim()||!g.pack){if(W.step!=='trade'){W.step='trade';W.asked=true;wizard()}if(W.industry.trim())askMore(g);return false}
 if(W.way==='trade'){const L=ranked(g.pack).filter(id=>templates.some(t=>t.id===id&&t.engine===2));W.tpl=L[W.turn%L.length]||templates.find(t=>t.engine===2&&fits(g.pack,t.id)).id;W.pkg=await pkgOf(W.tpl)}
 else if(W.way==='sample'&&!fits(g.pack,W.tpl)){W.step='tpl';wizard();toast('이 업종은 안내 중심 견본만 쓸 수 있습니다. 다른 견본을 골라 주세요.');return false}
 if(g.area&&!W.info.address)W.info.address=g.area
 return true
}
async function advance(){
 try{
  if(W.step==='trade'){if(!W.industry.trim())throw Error('업종을 입력해 주세요.');if(!await known())return;W.step='name';return wizard()}
  if(W.step==='tpl'){if(!W.tpl)throw Error('견본을 골라 주세요.');W.pkg=await pkgOf(W.tpl);W.asked=false;if(!await known())return;W.step='name';return wizard()}
  if(W.step==='url'){if(!W.refer)return study();W.asked=false;if(!await known())return;W.step='name';return wizard()}
  if(W.step==='name'){readInfo();if(!W.info.shop)throw Error('업체 이름을 입력해 주세요.');const bad=badInfo();if(bad)throw Error(bad);W.step='see';return wizard()}
  if(W.step==='photos'){W.step='see';return wizard()}
  if(W.step==='see')return create()
 }catch(e){toast(e.message)}
}
// ---- 제작 방법
function pickWay(){
 const M=[['trade','업종만 적으면 바로 완성','예: 인천에서 중고노트북 매입해요'],['sample','마음에 드는 디자인을 먼저 고르기','고른 디자인 그대로 사진과 글이 업종에 맞게 바뀝니다'],['url','참고할 사이트 주소로 만들기','그 사이트의 배치와 색, 크기를 참고해 새로 구성합니다']]
 frame('어떻게 만들까요','어떤 방법이든 만들고 고치는 것은 무료입니다. 처음 공개하면 1시간 동안 무료로 열립니다.',`<div class="ways3">${M.map(([k,t,d])=>`<button type="button" data-way="${k}"><b>${t}</b><small>${d}</small><strong>${k==='url'?'총 ':''}${won(WAYS[k].price)}</strong></button>`).join('')}</div><p class="hint">계속 운영할 때만 결제합니다. 참고 사이트 제작비에는 기본 제작비가 들어 있습니다. 도메인과 호스팅은 필요할 때 따로 고릅니다.</p>`,{bare:true})
 $('.ways3').onclick=e=>{const b=e.target.closest('[data-way]');if(!b)return;if(W.way!==b.dataset.way)Object.assign(W,{tpl:null,pkg:null,refer:null,fail:null,turn:0});W.way=b.dataset.way;W.step=path()[1];wizard()}
}
// ---- 참고 사이트
function pickUrl(){
 const r=W.refer,f=W.fail
 frame('참고할 만한 사이트가 있나요?','주소만 적어도 됩니다. 배치, 색, 글자 크기, 움직임을 참고하고 사진과 글은 우리 업종에 맞게 새로 넣습니다.',`<div class="box one"><input id="ref" class="big" type="text" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" maxlength="300" placeholder="예: it49.kr" aria-label="참고 사이트 주소" value="${h(W.url)}"><div id="study" role="status">${r?done(r):f?failed(f):''}</div></div><p class="hint">상대 사이트의 로고, 사진, 문구, 코드는 가져오지 않습니다. 제작비는 기본 제작비를 포함해 총 ${won(WAYS.url.price)}입니다. 분석하지 못하면 이 금액을 받지 않습니다.</p>`,{next:r?'이 디자인으로 계속':'디자인 분석하기',ready:!!W.url.trim()||!!r})
 const el=$('#ref');el.oninput=()=>{W.url=el.value;if(W.refer||W.fail){W.refer=W.fail=null;W.pkg=null;$('#study').innerHTML=''}const b=$('[data-next]');b.disabled=!el.value.trim();b.textContent='디자인 분석하기'};el.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&el.value.trim()){e.preventDefault();advance()}}
 wireStudy();if(innerWidth>700&&!r)el.focus()
}
const table=F=>`<dl class="feat">${F.map(([k,v])=>`<div><dt>${h(k)}</dt><dd>${h(v)}</dd></div>`).join('')}</dl>`
const done=r=>`<div class="ok1"><b>${r.pkg.ref.shot?'화면 사진에서':h(r.host)+'에서'} 이런 특징을 참고합니다</b>${table(r.features)}</div>`
const failed=f=>`<div class="no1"><b>이 사이트는 분석하지 못했어요</b><p>${h(f.why)}</p><p class="hint">아무것도 만들지 않았고 참고 사이트 제작비도 받지 않습니다. 이렇게 이어갈 수 있어요.</p><div class="acts" style="justify-content:flex-start;flex-wrap:wrap"><label class="btnlike sm sub">화면 사진으로 참고하기 · ${won(WAYS.shot.price)}<input type="file" accept="image/jpeg,image/png,image/webp" hidden data-shot></label><button type="button" class="ghost" data-plain>일반 제작으로 만들기 · ${won(WAYS.trade.price)}</button></div></div>`
function wireStudy(){
 $('[data-plain]')?.addEventListener('click',()=>{Object.assign(W,{way:'trade',refer:null,fail:null,pkg:null,turn:0});if(W.industry.trim()&&pack()){W.step='trade';return advance()}W.step='trade';wizard()})
 $('[data-shot]')?.addEventListener('change',async e=>{const file=e.target.files[0];if(!file)return;if(guest())return login('화면 사진을 올리려면 로그인이 필요합니다.',()=>wizard());const s=$('#study');s.innerHTML='<p>화면 사진에서 배치와 색을 읽고 있습니다.</p>';try{const v=await longPhoto(file);const r=await api('site.refer',{image:v});take(r)}catch(x){toast(x.message);wizard()}})
}
// 길게 찍은 화면도 배치를 읽을 수 있게 비율은 그대로 두고 너비만 줄여 올린다.
async function longPhoto(file){if(file.size>20000000)throw Error('20MB 이하 사진을 골라 주세요.');const b=await createImageBitmap(file).catch(()=>{throw Error('사진을 읽지 못했습니다. JPG나 PNG로 올려 주세요.')}),k=Math.min(1,900/b.width,12000/b.height),c=document.createElement('canvas');c.width=Math.round(b.width*k);c.height=Math.round(b.height*k);c.getContext('2d').drawImage(b,0,0,c.width,c.height);let s=c.toDataURL('image/jpeg',.82);if(s.length>3200000)s=c.toDataURL('image/jpeg',.6);const {putPhoto}=await import('./kit.mjs');return putPhoto(s)}
function take(r){if(r.ok){W.refer=r;W.pkg=r.pkg;W.fail=null}else{W.refer=null;W.pkg=null;W.fail=r}wizard()}
async function study(){
 if(!W.url.trim())return toast('주소를 적어 주세요.');if(guest())return login('사이트를 분석하려면 로그인이 필요합니다.',()=>study())
 const b=$('[data-next]');b.disabled=true;b.textContent='분석하는 중';$('#study').innerHTML='<p>공개된 첫 화면과 스타일을 읽고 있습니다. 보통 몇 초, 길면 십여 초 걸립니다.</p>'
 try{take(await api('site.refer',{url:W.url}))}catch(e){toast(e.message);if(W?.step==='url')wizard()}
}
let cat='',find=''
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
 $$('.tpl:not(.old) figure').forEach(f=>LIVE.io.observe(f))
}
// 무엇을 어디까지 알아들었는지 그대로 알린다.
function saying(g,typed){
 const n=`<b>${h((g.area?g.area+' ':'')+g.label)}</b>`;if(!g.pack&&!g.ask?.stop)return `<b>${h(typed)}</b>도 만들 수 있어요. 모습을 고르면 업종을 한 번만 더 여쭤볼게요.`
 if(g.miss)return `${n} 홈페이지로 만들어 드려요. ‘${h(g.miss)}’에 맞는 글과 사진은 시작한 뒤 바꿔 주세요.`
 if(g.ask?.stop)return h(g.ask.q)
 if(g.pack.notice)return `${n} 화면으로 만들어 드려요. ${h(g.pack.notice)}`
 if(g.photo)return `${n} 홈페이지로 만들어 드려요. ‘${h(g.photo)}’ 사진은 아직 없어 다른 제품 사진 대신 배경 사진으로 채웠어요. 시작한 뒤 바꿔 주세요.`
 return `${n} 홈페이지로 만들어 드려요. 마음에 드는 모습을 고르세요.`
}
function pickTemplate(){
 const label=Object.fromEntries(trades().map(t=>[t.id,t.label])),cats=[...new Set(templates.map(t=>t.category))]
 frame('어떤 모습으로 만들까요','업종을 먼저 적으면 고른 모습 그대로, 사진과 문구가 그 업종으로 바뀝니다. 제작비는 '+won(WAYS.sample.price)+'입니다.',`<div class="tools"><input type="search" maxlength="40" placeholder="업종 적기  예: 횟집, 햄버거, 게임기 판매" aria-label="업종이나 견본 찾기" value="${h(find||W.industry)}"><select aria-label="카테고리"><option value="">모든 카테고리</option>${cats.map(c=>`<option ${c===cat?'selected':''}>${h(c)}</option>`).join('')}</select></div><p class="found" role="status" hidden></p><div class="tpls"></div>`,{ready:!!W.tpl})
 const draw=()=>{
  const q=find.trim().toLowerCase(),name=id=>label[id]||'',can=pack(),inCat=templates.filter(t=>(!cat||t.category===cat)&&(!can||fits(can,t.id))),titled=q?inCat.filter(t=>t.title.toLowerCase().includes(q)):[]
  // 견본 이름을 찾은 것이 아니면 업종으로 알아듣는다. 어떤 업종을 적어도 견본은 모두 쓸 수 있다.
  const p=pack(),named=q&&titled.length&&!p,hit=t=>q&&[t.title,t.category,...(p?[]:[t.summary,...(t.industries||[]).map(name)])].join(' ').toLowerCase().includes(q),near=p?ranked(p):[],rank=t=>hit(t)?0:near.includes(t.id)?1+near.indexOf(t.id):99
  const half=!p&&(q.length<2||/[ㄱ-ㅣ]/.test(q)),list=named?titled:q||p?[...inCat].sort((a,b)=>rank(a)-rank(b)):inCat,say=$('.found')
  say.hidden=named||half;say.innerHTML=say.hidden?'':saying(got(),find.trim())
  $('.tpls').innerHTML=list.map(t=>`<div class="tcell"><button type="button" class="tpl ${t.engine===2?'':'old'}" data-t="${h(t.id)}" aria-pressed="${W.tpl===t.id}"><figure>${thumb(t)}</figure><b>${h(t.title)}</b>${(t.flags||[]).map(f=>`<em>${flags[f]||''}</em>`).join('')}${t.price==='paid'?'<em>유료</em>':''}<p>${h(t.engine===2?t.category:t.category+' · 기존 편집 화면')}</p></button>${t.engine===2?`<button type="button" class="link" data-p="${h(t.id)}">미리보기</button>`:''}</div>`).join('')||'<p>이 카테고리에는 견본이 없습니다.</p>'
  live(half||named?null:p,got().label)
 }
 draw()
 let wait;$('.tools input').oninput=e=>{find=e.target.value;W.choice='';const v=find.trim();W.industry=v&&(understand(v).how==='exact'||!templates.some(t=>t.title.toLowerCase().includes(v.toLowerCase())))?v:'';clearTimeout(wait);wait=setTimeout(draw,350)};$('.tools select').onchange=e=>{cat=e.target.value;draw()}
 $('.tpls').onclick=async e=>{
  const p=e.target.closest('[data-p]'),b=e.target.closest('[data-t]')
  if(p)return preview(p.dataset.p)
  if(!b)return;const t=templates.find(x=>x.id===b.dataset.t)
  if(t.engine!==2){if(await ask('기존 편집 화면으로 이동합니다','이 견본은 아직 새 편집기로 옮기지 않았습니다. 내 프로젝트의 셀프 홈페이지 만들기에서 쓸 수 있습니다.','이동'))location.href='/projects.html';return}
  W.tpl=t.id;$$('.tpl').forEach(x=>x.setAttribute('aria-pressed',x===b));$('[data-next]').disabled=false;advance()
 }
}
// 화면 크기에 맞춰 줄여 보여준다. PC는 1280, 모바일은 390 너비로 그린다.
const SEG='<div class="seg" role="group" aria-label="화면 크기"><button type="button" data-m="pc">PC</button><button type="button" data-m="m">모바일</button></div>'
function viewer(box,seg,mode=innerWidth<700?'m':'pc'){
 const f=$('iframe',box),fit=()=>{const m=mode==='m',W0=box.clientWidth,H=box.clientHeight,w=m?390:Math.max(1280,W0),k=m?Math.min(1,W0/w):W0/w;box.classList.toggle('m',m);f.style.cssText=`width:${w}px;height:${H/k}px;transform:scale(${k});transform-origin:0 0;margin-left:${m?Math.max(0,(W0-w*k)/2):0}px`;$$('button',seg).forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===mode))}
 seg.addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(b){mode=b.dataset.m;fit()}});const o=new ResizeObserver(fit);o.observe(box);fit();return f
}
const PV='<div class="pv fit"><iframe sandbox="allow-scripts allow-forms" title="홈페이지 미리보기"></iframe></div>'
async function preview(id){
 try{
  const pkg=await pkgOf(id),O=pkg.kind==='orig',d=dialog(`<header class="bar"><b>${h(O?pkg.title:pkg.manifest.title)}</b><span class="sp"></span>${SEG}${ic('full','전체화면','data-full')}${ic('x','닫기','data-close')}</header>${PV}`,'full'),f=viewer($('.pv',d),$('.seg',d))
  $('[data-full]',d).onclick=()=>fullscreen($('.pv',d))
  const shown=pack()&&W.industry?make(pkg,pack(),got().label,SAMPLE):O?composeOrig(pkg,{info:{...SAMPLE,shop:pkg.info?.shop?.[0]||pkg.title}}):make(pkg,understand(HOME[pkg.manifest.industries?.[0]]||'미용실').pack,'',SAMPLE)
  f.srcdoc=await pageOf(shown,{tpl:pkg})
 }catch(e){toast(e.message)}
}
const HOME={phone:'중고폰 매입',pet:'애견미용',hair:'미용실',cafe:'카페',company:'기업'},HOT=['미용실','카페','한식당','펜션','중고차','인테리어','마트','학원','네일샵','중고폰 매입','사무실 임대','부동산','헬스장','청소','애견미용','법률사무소']
// 적는 동안 비슷한 업종을 보여준다.
function hints(v){const q=norm(v);if(q.length<1)return [];const all=trades(),W1=tradeWords();return all.map(t=>{const l=norm(t.label),k=W1.get(t.id)||[];return [t.label,l===q?0:l.startsWith(q)?1:l.includes(q)?2:k.some(x=>x.startsWith(q))?3:9]}).filter(x=>x[1]&&x[1]<9).sort((a,b)=>a[1]-b[1]).slice(0,5).map(x=>x[0])}
function pickIndustry(){
 frame('어떤 일을 하시나요','말하듯 적어도 됩니다. 사진과 문구, 상품, 문의 양식까지 업종에 맞춰 만들어 드려요.',`<div class="box one"><input id="ind" class="big" maxlength="40" autocomplete="off" enterkeyhint="next" value="${h(W.industry)}" placeholder="예: 인천에서 중고노트북 매입해요" aria-label="업종"><div class="chips" id="hot"></div><div id="more"></div></div>`,{ready:!!W.industry.trim()})
 const el=$('#ind'),hot=()=>{const l=hints(el.value),list=l.length?l:el.value.trim()?[]:HOT;$('#hot').innerHTML=list.map(x=>`<button type="button" data-v="${h(x)}">${h(x)}</button>`).join('')}
 el.oninput=()=>{W.industry=el.value;W.choice='';$('[data-next]').disabled=!el.value.trim();$('#more').innerHTML='';hot()};el.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();advance()}}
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
// 완성된 화면을 PC와 모바일로 확인하고 시작한다.
async function seeResult(){
 const g=got();if(!g.pack||!W.pkg){W.step=path()[1];return wizard()}
 const P=plan(),r=W.refer,miss=g.miss?`‘${h(g.miss)}’에 맞는 글과 사진은 시작한 뒤 바꿔 주세요.`:g.photo?`‘${h(g.photo)}’ 사진은 아직 없어 배경 사진으로 채웠습니다. 실제 사진으로 바꿔 주세요.`:'',more=W.way==='trade'&&ranked(g.pack).filter(id=>templates.some(t=>t.id===id&&t.engine===2)).length>1
 frame(`${h(W.info.shop||g.label)} 홈페이지가 준비됐어요`,`사진과 글은 모두 예시이고 시작한 뒤에 바꿀 수 있습니다. ${miss}`,`${g.pack.notice?`<p class="note1">${h(g.pack.notice)}</p>`:''}<div class="seebar">${SEG}<span class="sp"></span>${more?'<button type="button" class="ghost" data-turn>다른 디자인</button>':''}${W.way==='sample'?'<button type="button" class="link" data-t>다른 견본</button>':''}<button type="button" class="ghost" data-full>전체화면</button></div>${PV}<p class="cost"><b>${h(P.label)} · ${W.way==='url'&&!r?.pkg?.ref?.shot?'총 ':''}${won(P.price)}</b><span>공개하면 1시간 무료 · 계속 운영할 때만 결제</span></p>${r?`<details class="feats"><summary>${r.pkg.ref.shot?'화면 사진에서':h(r.host)+'에서'} 참고한 디자인 특징 ${r.features.length}가지</summary>${table(r.features)}</details>`:''}`,{next:'이대로 시작하기',wide:true})
 const f=viewer($('.pv'),$('.seg'));$('[data-full]').onclick=()=>fullscreen($('.pv'));$('[data-t]')?.addEventListener('click',()=>{W.step='tpl';wizard()})
 $('[data-turn]')?.addEventListener('click',async e=>{e.target.disabled=true;W.turn++;try{await known();wizard()}catch(x){toast(x.message)}})
 try{f.srcdoc=await pageOf(make(W.pkg,g.pack,g.label,{...SAMPLE,...Object.fromEntries(Object.entries(W.info).filter(([,v])=>v))}),{tpl:W.pkg})}catch(e){toast(e.message)}
}
const first=['shop','phone'],more=['address','hours','slogan','intro','closed','kakao','place','instagram','youtube','blog','booking','store','email','owner','registration']
function fillInfo(){
 const L=W.photos.logo
 frame('업체 이름을 알려주세요','이름과 연락처가 홈페이지 곳곳에 자동으로 들어갑니다.',`<form class="box">${first.map(k=>infoField(k,W.info[k])).join('')}${orig()?'':`<div class="logo1"><span>로고 <small>선택</small></span>${L?`<img src="${h(url(L.value.src))}" alt="올린 로고">`:''}<label class="btnlike sm sub">${L?'바꾸기':'로고 올리기'}<input type="file" accept="image/jpeg,image/png,image/webp" hidden data-logo></label></div>`}<details style="margin-top:20px" ${W.info.address?'open':''}><summary>주소, 영업시간 더 입력하기</summary>${more.map(k=>infoField(k,W.info[k])).join('')}</details></form>`,{next:'완성 화면 보기',extra:orig()||guest()?'':'<button type="button" class="link" data-photos>사진 먼저 넣기</button>'})
 $('form').onsubmit=e=>{e.preventDefault();advance()};$('form').onchange=e=>{if(!e.target.matches('[data-logo]')){readInfo();keepW()}}
 $('[data-logo]')?.addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;readInfo();if(guest())return login('로고를 올리려면 로그인이 필요합니다.',()=>wizard());try{toast('로고를 정리하고 있습니다.');const r=await addPhoto(f,{logo:true});W.photos.logo=r;W.color=r.color;toast('로고를 넣었습니다.')}catch(x){toast(x.message)}if(W?.step==='name')fillInfo()})
 $('[data-photos]')?.addEventListener('click',()=>{readInfo();if(!W.info.shop)return toast('업체명을 입력해 주세요.');const bad=badInfo();if(bad)return toast(bad);W.step='photos';wizard()})
}
function readInfo(){for(const x of $$('form [name]'))W.info[x.name]=x.value.trim()}
function badInfo(){for(const [k,v] of Object.entries(W.info))if(v&&!cleanInfo({[k]:v})[k])return INFO[k].label+' 입력을 확인해 주세요.';if(W.info.phone&&!/^\d{8,12}$/.test(W.info.phone.replace(/\D/g,'')))return '대표 연락처를 확인해 주세요.';if(W.info.registration&&W.info.registration.replace(/\D/g,'').length!==10)return '사업자등록번호는 숫자 10자리입니다.'}
function slots(){
 const p=pack(),v={...p.vocab,...W.info,label:got().label},used=new Set(W.pkg.defaults.sections.flatMap(s=>Object.entries(s.d||{}).filter(([k,x])=>blocks[s.type].fields[k]?.type==='image'&&typeof x==='string').map(([,x])=>x)))
 return [['logo','로고','배경이 투명한 PNG가 좋습니다',{logo:true}],used.has('hero')&&['hero','대표 사진','가로 1600px 이상',{min:[1600,1000]}],used.has('product')&&['product','첫 배너 사진',p.id==='phone'?'제품이 잘 보이는 사진':'대표로 보여줄 사진',{min:[1000,800],cut:p.id==='phone'}],used.has('scene1')&&['scene1','넓은 배경 사진','가로 1600px 이상',{min:[1600,900]}],...p.items.map((x,i)=>['item'+i,fill(x.name,v),'상품·서비스',{min:[800,600],cut:p.id==='phone'}]),used.has('process')&&['process',fill('{steps}',v),'작업하는 모습',{min:[1000,1200]}],used.has('store')&&['store','매장 사진','입구나 내부',{min:[1200,900]}]].filter(Boolean)
}
function fillPhotos(){
 const list=slots(),n=Object.keys(W.photos).length
 frame('사진을 넣어 주세요','원본은 그대로 보관하고 밝기와 크기만 맞춥니다. 사진이 없으면 업종 기본 사진으로 먼저 만들어 드립니다.',`<p><label class="btnlike sub">여러 장 한 번에 고르기<input type="file" accept="image/jpeg,image/png,image/webp" multiple hidden id="many"></label></p><div class="drops">${list.map(([k,l,sub])=>{const p=W.photos[k];return `<label class="drop ${p?'has':''}" data-k="${k}">${p?`<img src="${h(url(p.value.src))}" alt="" style="object-position:${p.value.fx}% ${p.value.fy}%${p.value.cut||k==='logo'?';object-fit:contain':''}">`:''}<span>${h(l)}${p?'':`<small>${h(sub)}</small>`}</span><input type="file" accept="image/jpeg,image/png,image/webp" aria-label="${h(l)} 사진 고르기"></label>`}).join('')}</div>
 ${W.photos.more?.length?`<p class="hint" style="margin-top:12px">갤러리에 ${W.photos.more.length}장이 들어갑니다.</p>`:''}<ul class="notes">${list.flatMap(([k,l])=>(W.photos[k]?.notes||[]).map(t=>`<li>${h(l)} · ${h(t)}</li>`)).join('')}</ul>${W.color?`<label class="tog"><input type="checkbox" id="lc" ${W.logoColor?'checked':''}> 로고 색을 대표색으로 쓰기 <i class="dot" style="background:${W.color}"></i></label>`:''}`,{next:n?'완성 화면 보기':'사진 없이 계속'})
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
 if(guest())return login('만든 홈페이지를 저장하려면 로그인이 필요합니다.',()=>create())
 const b=$('[data-next]');b.disabled=true;b.textContent='만드는 중'
 try{
  const {id}=await api('site.create',{way:W.refer?.pkg?.ref?.shot?'shot':W.way,ref:W.refer?.key,template:W.tpl,industry:W.industry,choice:W.choice,info:W.info}),P=W.photos
  if(Object.keys(P).length){
   const o=await api('site.open',{id}),doc=o.draft
   for(const s of W.pkg.defaults.sections)for(const [k,v] of Object.entries(s.d||{}))if(typeof v==='string'&&P[v]&&blocks[s.type].fields[k]?.type==='image'){const t=doc.sections.find(x=>x.id===s.id);if(t)t.d[k]=P[v].value}
   doc.data.items.forEach((x,i)=>{if(P['item'+i])x.image=P['item'+i].value})
   if(P.logo){doc.logo=P.logo.value;if(W.logoColor&&W.color)doc.theme.accent=W.color}
   const own=[...(P.more||[]),...Object.entries(P).filter(([k])=>/^item/.test(k)).map(([,v])=>v)].map(p=>({image:p.value}));if(own.length)doc.data.gallery=own.slice(0,12)
   await api('site.save',{id,rev:o.rev,doc})
  }
  W=null;dropW();location.hash='#/edit/'+id
 }catch(e){if(e.status===401){me=null;await boot();login('로그인이 풀렸습니다.',()=>create())}else toast(e.message);b.disabled=false;b.textContent='이대로 시작하기'}
}
addEventListener('hashchange',route);route()
