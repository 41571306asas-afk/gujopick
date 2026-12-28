// 고객 시작 화면: 내 홈페이지 목록 → 견본 → 업종 → 완성된 모습 확인 → 업체명과 연락처 → 편집. 사진은 원하는 고객만 먼저 넣는다.
import {$,$$,h,ic,api,toast,dialog,ask,addPhoto,url,pageOf,fullscreen,thumb,infoField} from './kit.mjs'
import {INFO,compose,cleanInfo,fill,words} from '../model.mjs'
import {understand,trades,tradeWords,norm} from '../trade.mjs'
import {composeOrig} from '../orig-model.mjs'
import {blocks} from '../blocks.mjs'
import {openEditor} from './edit.mjs'
const app=$('#app');let me,templates,W=null,editor=null
const blank=()=>({step:1,tpl:null,pkg:null,industry:'',choice:'',info:{},photos:{},logoColor:true,color:null})
const packages=new Map()
async function pkgOf(id){if(!packages.has(id))packages.set(id,(await api('site.template',{template:id})).pkg);return packages.get(id)}
const bar=(title,back)=>`<header class="bar">${back?`<a class="ic" href="${back}" aria-label="뒤로">${ic('back','').match(/<svg.*svg>/)[0]}</a>`:''}<b>${h(title)}</b><span class="sp"></span><a href="/projects.html">내 프로젝트</a></header>`
const flags={new:'신규',popular:'인기',recommended:'추천'}
async function boot(){
 if(me)return true
 try{const r=await api('site.catalog');me=r.user;templates=r.templates;return true}catch(e){
  if(e.status===401){const trial=/\.vercel\.app$|^localhost$/.test(location.hostname);app.innerHTML=bar('홈페이지 만들기')+'<main class="page box"><h1>로그인하고 시작하세요</h1><p>로그인하면 만들던 홈페이지가 계정에 저장되고, 다른 기기에서도 이어서 수정할 수 있습니다.</p><p><a class="btnlike" href="/menu-photo?next=maker#/auth">로그인 · 회원가입</a></p><p class="hint">로그인을 마치면 이 화면으로 돌아옵니다.</p>'+(trial?'<hr class="sep"><h2>시험용 화면입니다</h2><p>아이디와 비밀번호 없이 바로 둘러볼 수 있습니다. 하루 뒤에 자동으로 로그아웃됩니다.</p><p><button type="button" class="go" data-guest>바로 시험해 보기</button></p>':'')+'</main>'
   if(trial)$('[data-guest]').onclick=async x=>{const b=x.target;b.disabled=true;b.textContent='들어가는 중입니다';const r=await fetch('/api/account',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'guest',p:{}})}).catch(()=>null);if(r?.ok){if(/^#\/(new|edit)/.test(location.hash))return route();location.hash='#/new';return}b.disabled=false;b.textContent='바로 시험해 보기';toast('들어가지 못했습니다. 잠시 뒤 다시 눌러 주세요.')}
   try{sessionStorage.setItem('gp-maker-next',location.hash)}catch{}return false}
  app.innerHTML=bar('홈페이지 만들기')+`<main class="page box"><h1>지금은 열 수 없습니다</h1><p>${h(e.message)}</p><button type="button" class="go" onclick="location.reload()">다시 시도</button></main>`;return false
 }
}
async function route(){
 $('.toast')?.remove()
 if(editor){const ok=await editor.close();editor=null;if(!ok)return}
 if(!await boot())return
 const [,page,id]=location.hash.split('/')
 if(page==='edit'&&id){editor=await openEditor(app,id,{templates,thumb});if(!editor)location.hash='#/';return}
 if(page==='new'){
  if(!W){W=blank();find=cat='';const t=templates.find(t=>t.id===id&&t.engine===2) // 견본 화면에서 바로 온 경우 그 견본을 골라 둔다
   if(t)try{W.pkg=await pkgOf(t.id);W.tpl=t.id;W.step=2}catch{}}
  return wizard()}
 return home()
}
async function home(){
 W=null
 const {sites}=await api('site.list').catch(e=>{toast(e.message);return {sites:[]}})
 const state=s=>{const o=s.order;if(!o)return '작성 중 · 아직 게시 전';if(o.paid)return '정식 운영'+(o.domain?' · '+o.domain:'');if(o.open){const m=Math.max(0,Math.ceil((Date.parse(o.until)-Date.now())/60000));return '무료 체험 · '+(m>=60?Math.floor(m/60)+'시간 ':'')+m%60+'분 남음'}return '체험 종료 · 내용은 저장되어 있습니다'}
 const link=o=>o&&o.open&&(o.publicKey?'/site/'+o.publicKey:'/api/projects?trial='+o.key)
 app.innerHTML=bar('홈페이지 만들기')+`<main class="page"><h1>내 홈페이지</h1><p>견본을 고르고 업체 정보를 넣으면 홈페이지가 자동으로 구성됩니다. 게시하면 1시간 동안 무료로 확인할 수 있습니다.</p>
 <p><a class="btnlike" href="#/new">새 홈페이지 만들기</a>${me.role==='owner'?' <a class="btnlike sub" href="/maker-admin.html">견본 관리</a>':''}</p>${sites.length?`<ul class="sites">${sites.map(s=>`<li><div><b>${h(s.shop||'이름 없는 홈페이지')}</b><br><small>${h(s.industry)} · ${h(s.tpl.title)} · ${state(s)}</small></div>${link(s.order)?`<a href="${h(link(s.order))}" target="_blank" rel="noopener">열어보기</a>`:''}${s.order&&!s.order.paid?'<a href="/projects.html">정식 운영 신청</a>':''}<a class="btnlike sm" href="#/edit/${h(s.id)}">수정하기</a>${s.order?'':`<button type="button" class="link bad" data-del="${h(s.id)}">삭제</button>`}</li>`).join('')}</ul>`:''}</main>`
 $$('[data-del]').forEach(b=>b.onclick=async()=>{if(await ask('작성 중인 홈페이지를 삭제할까요?','입력한 내용과 사진 연결이 지워지고 되돌릴 수 없습니다.','삭제'))api('site.remove',{id:b.dataset.del}).then(home).catch(e=>toast(e.message))})
}
// ---- 단계별 입력
const steps=['견본','업종','확인','업체 정보'],orig=()=>W?.pkg?.kind==='orig'
function frame(title,lead,body,{next='다음',ready=true,extra='',wide=false}={}){
 app.innerHTML=bar('새 홈페이지',W.step===1?'#/':'')+`<main class="page${wide?' see':''}"><div class="steps" role="img" aria-label="${steps.length}단계 중 ${Math.min(W.step,4)}단계 ${steps[W.step-1]||'사진'}">${steps.map((_,i)=>`<i class="${i<W.step?'on':''}"></i>`).join('')}</div><h1>${title}</h1><p>${lead}</p>${body}</main>
 <div class="foot">${W.step>1?'<button type="button" class="ghost" data-prev>이전</button>':'<span></span>'}${extra}<button type="button" class="go" data-next ${ready?'':'disabled'}>${next}</button></div>`
 $('[data-prev]')?.addEventListener('click',()=>{if(W.step===4)readInfo();W.step--;wizard()});$('[data-next]').onclick=advance;scrollTo(0,0)
}
const got=()=>understand(W.industry,W.choice),pack=()=>got().pack
// 미리보기와 서버가 같은 함수로 만들므로 여기서 본 모습이 그대로 만들어진다.
const SAMPLE={shop:'우리 가게',phone:'02-000-0000',address:'서울 중구 세종대로 110',hours:'매일 10:00–19:00'}
const make=(pkg,p,label,info)=>pkg.kind==='orig'?composeOrig(pkg,{label,info,pack:p}):compose(pkg,p,{label,info})
function wizard(){live();[pickTemplate,pickIndustry,seeResult,fillInfo,fillPhotos][W.step-1]()}
async function advance(){
 try{
  if(W.step===1){if(!W.tpl)throw Error('견본을 골라 주세요.');W.pkg=await pkgOf(W.tpl);if(W.industry.trim()&&pack()){W.step=3;return wizard()}} // 업종을 이미 적었으면 다시 묻지 않고 완성 화면으로 간다
  if(W.step===2){if(!W.industry.trim())throw Error('업종을 입력해 주세요.');if(!pack())return askMore(got())}
  if(W.step===4){readInfo();if(!W.info.shop)throw Error('업체명을 입력해 주세요.');const bad=badInfo();if(bad)throw Error(bad);return create()}
  if(W.step===5)return create()
  W.step++;wizard()
 }catch(e){toast(e.message)}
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
 const n=`<b>${h(g.label)}</b>`;if(!g.pack)return `<b>${h(typed)}</b>도 만들 수 있어요. 모습을 고르면 업종을 한 번만 더 여쭤볼게요.`
 if(g.miss)return `${n} 홈페이지로 만들어 드려요. ‘${h(g.miss)}’에 맞는 글과 사진은 시작한 뒤 바꿔 주세요.`
 if(g.photo)return `${n} 홈페이지로 만들어 드려요. ‘${h(g.photo)}’ 사진은 아직 없어 비슷한 사진으로 채웠어요. 시작한 뒤 바꿔 주세요.`
 return `${n} 홈페이지로 만들어 드려요. 마음에 드는 모습을 고르세요.`
}
// 업종의 성격에 어울리는 견본을 앞에 보여준다. 나머지도 모두 쓸 수 있다.
const NEAR={food:['restaurant','bakery','cafe','bar','cinematic','pension-04','panels'],stay:['stay','pension-07','pension-06','supercar','towns','class','gym'],shop:['mall','supercar-device','car','wear-knit','fashion','nail'],buy:['fork','gauge','mall','supercar-device'],book:['hair','nail','pilates','look','margin','wave'],class:['gym','class','pilates','pension-05'],quote:['detailing','company','wave','panels'],b2b:['company','margin','look']}
function pickTemplate(){
 const label=Object.fromEntries(trades().map(t=>[t.id,t.label])),cats=[...new Set(templates.map(t=>t.category))]
 frame('어떤 모습으로 만들까요','업종을 먼저 적으면 고른 모습 그대로, 사진과 문구가 그 업종으로 바뀝니다.',`<div class="tools"><input type="search" maxlength="30" placeholder="업종 적기  예: 횟집, 햄버거, 게임기 판매" aria-label="업종이나 견본 찾기" value="${h(find||W.industry)}"><select aria-label="카테고리"><option value="">모든 카테고리</option>${cats.map(c=>`<option ${c===cat?'selected':''}>${h(c)}</option>`).join('')}</select></div><p class="found" role="status" hidden></p><div class="tpls"></div>`,{ready:!!W.tpl})
 const draw=()=>{
  const q=find.trim().toLowerCase(),name=id=>label[id]||'',inCat=templates.filter(t=>!cat||t.category===cat),titled=q?inCat.filter(t=>t.title.toLowerCase().includes(q)):[]
  // 견본 이름을 찾은 것이 아니면 업종으로 알아듣는다. 어떤 업종을 적어도 견본은 모두 쓸 수 있다.
  const p=pack(),named=q&&titled.length&&!p,hit=t=>q&&[t.title,t.category,...(p?[]:[t.summary,...(t.industries||[]).map(name)])].join(' ').toLowerCase().includes(q),near=NEAR[p?.kind]||[],rank=t=>hit(t)?0:near.includes(t.id)?1+near.indexOf(t.id):99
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
 frame('어떤 업종인가요','업종만 적으면 사진과 문구, 상품, 문의 양식까지 맞춰서 만들어 드려요.',`<div class="box one"><input id="ind" class="big" maxlength="30" autocomplete="off" enterkeyhint="next" value="${h(W.industry)}" placeholder="예: 미용실, 중고노트북 매입, 펜션" aria-label="업종"><div class="chips" id="hot"></div><div id="more"></div></div>`,{ready:!!W.industry.trim()})
 const el=$('#ind'),hot=()=>{const l=hints(el.value),list=l.length?l:el.value.trim()?[]:HOT;$('#hot').innerHTML=list.map(x=>`<button type="button" data-v="${h(x)}">${h(x)}</button>`).join('')}
 el.oninput=()=>{W.industry=el.value;W.choice='';$('[data-next]').disabled=!el.value.trim();$('#more').innerHTML='';hot()};el.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();advance()}}
 $('#hot').onclick=e=>{const b=e.target.closest('button');if(b){W.industry=b.dataset.v;W.choice='';advance()}}
 hot();if(innerWidth>700)el.focus()
}
// 업종을 알 수 없으면 한 가지만 되묻는다.
function askMore({ask:q}){
 if(!q?.options?.length)return toast('업종을 입력해 주세요.')
 $('#hot').innerHTML='';$('#more').innerHTML=`<h2 class="q">${h(q.q)}</h2><div class="opts">${q.options.map(o=>`<button type="button" data-c="${h(o.id)}"><b>${h(o.label)}</b>${o.desc?`<small>${h(o.desc)}</small>`:''}</button>`).join('')}</div>`
 $('#more').scrollIntoView({behavior:'smooth',block:'nearest'});$('#more').onclick=e=>{const b=e.target.closest('[data-c]');if(b){W.choice=b.dataset.c;advance()}}
}
// 업종만으로 완성된 홈페이지를 먼저 보여준다.
async function seeResult(){
 const g=got();if(!g.pack){W.step=2;return wizard()}
 frame(`${h(g.label)} 홈페이지가 준비됐어요`,'마음에 들면 업체 이름만 넣고 시작하세요. 사진과 글은 나중에 모두 바꿀 수 있습니다.',`<div class="seebar">${SEG}<span class="sp"></span><button type="button" class="link" data-t>다른 견본</button><button type="button" class="ghost" data-full>전체화면</button></div>${PV}`,{next:'이대로 시작하기',wide:true})
 const f=viewer($('.pv'),$('.seg'));$('[data-full]').onclick=()=>fullscreen($('.pv'));$('[data-t]').onclick=()=>{W.step=1;wizard()}
 try{f.srcdoc=await pageOf(make(W.pkg,g.pack,g.label,{...SAMPLE,...Object.fromEntries(Object.entries(W.info).filter(([,v])=>v))}),{tpl:W.pkg})}catch(e){toast(e.message)}
}
const first=['shop','phone'],more=['address','hours','slogan','intro','closed','kakao','place','instagram','youtube','blog','booking','store','email','owner','registration']
function fillInfo(){
 frame('업체 이름을 알려주세요','이름과 연락처가 홈페이지 곳곳에 자동으로 들어갑니다.',`<form class="box">${first.map(k=>infoField(k,W.info[k])).join('')}<details style="margin-top:20px"><summary>주소, 영업시간 더 입력하기</summary>${more.map(k=>infoField(k,W.info[k])).join('')}</details></form>`,{next:'홈페이지 만들기',extra:orig()?'':'<button type="button" class="link" data-photos>사진 먼저 넣기</button>'})
 $('form').onsubmit=e=>{e.preventDefault();advance()};$('form').onchange=readInfo
 $('[data-photos]')?.addEventListener('click',()=>{readInfo();if(!W.info.shop)return toast('업체명을 입력해 주세요.');const bad=badInfo();if(bad)return toast(bad);W.step=5;wizard()})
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
 ${W.photos.more?.length?`<p class="hint" style="margin-top:12px">갤러리에 ${W.photos.more.length}장이 들어갑니다.</p>`:''}<ul class="notes">${list.flatMap(([k,l])=>(W.photos[k]?.notes||[]).map(t=>`<li>${h(l)} · ${h(t)}</li>`)).join('')}</ul>${W.color?`<label class="tog"><input type="checkbox" id="lc" ${W.logoColor?'checked':''}> 로고 색을 대표색으로 쓰기 <i class="dot" style="background:${W.color}"></i></label>`:''}`,{next:n?'홈페이지 만들기':'사진 없이 만들기'})
 $('#lc')?.addEventListener('change',e=>W.logoColor=e.target.checked)
 const run=async(k,file,spec)=>{const el=$(`[data-k="${k}"]`);el?.querySelector('span')?.replaceChildren('처리하는 중');const r=await addPhoto(file,spec);W.photos[k]=r;if(k==='logo')W.color=r.color}
 $('.drops').onchange=async e=>{const el=e.target.closest('.drop'),f=e.target.files[0];if(!f)return;const s=list.find(x=>x[0]===el.dataset.k);try{await run(s[0],f,s[3])}catch(x){toast(x.message)}if(W?.step===5)fillPhotos()}
 $('#many').onchange=async e=>{
  const files=[...e.target.files].slice(0,20),free=list.filter(([k])=>k!=='logo'&&!W.photos[k]);let ok=0
  $('[data-next]').disabled=true
  for(const f of files){toast(`사진 ${ok+1} / ${files.length} 처리 중`);try{const s=free.shift();if(s)await run(s[0],f,s[3]);else (W.photos.more??=[]).push(await addPhoto(f,{}));ok++}catch(x){toast(f.name+' · '+x.message)}}
  if(W?.step===5)fillPhotos();toast(ok+'장을 넣었습니다. 자리가 다르면 칸을 눌러 바꿔 주세요.')
 }
}
async function create(){
 const b=$('[data-next]');b.disabled=true;b.textContent='만드는 중'
 try{
  const {id}=await api('site.create',{template:W.tpl,industry:W.industry,choice:W.choice,info:W.info}),P=W.photos
  if(Object.keys(P).length){
   const o=await api('site.open',{id}),doc=o.draft
   for(const s of W.pkg.defaults.sections)for(const [k,v] of Object.entries(s.d||{}))if(typeof v==='string'&&P[v]&&blocks[s.type].fields[k]?.type==='image'){const t=doc.sections.find(x=>x.id===s.id);if(t)t.d[k]=P[v].value}
   doc.data.items.forEach((x,i)=>{if(P['item'+i])x.image=P['item'+i].value})
   if(P.logo){doc.logo=P.logo.value;if(W.logoColor&&W.color)doc.theme.accent=W.color}
   const own=[...(P.more||[]),...Object.entries(P).filter(([k])=>/^item/.test(k)).map(([,v])=>v)].map(p=>({image:p.value}));if(own.length)doc.data.gallery=own.slice(0,12)
   await api('site.save',{id,rev:o.rev,doc})
  }
  W=null;location.hash='#/edit/'+id
 }catch(e){toast(e.message);b.disabled=false;b.textContent='홈페이지 만들기'}
}
addEventListener('hashchange',route);route()
