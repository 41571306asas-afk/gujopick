import {business,businessPage,styles as originals,enabled} from '../self.mjs'
import {samples} from '../links.mjs'
import {sectorLabels} from '../model.mjs'
// 고객 시작 화면: 내 홈페이지 목록 → 견본 → 업종 → 정보 → 사진 → 자동 구성
import {$,$$,h,ic,api,toast,dialog,ask,addPhoto,url,pageOf,thumb,infoField} from './kit.mjs'
import {INFO,compose,matchIndustry,cleanInfo,fill,words} from '../model.mjs'
import {blocks} from '../blocks.mjs'
import {industries,packages as builtins,latest} from '../../../templates/registry.mjs'
import {openEditor} from './edit.mjs'
const app=$('#app');let me,templates,W=null,editor=null
const blank=()=>({step:1,tpl:null,pkg:null,industry:'',info:{},photos:{},logoColor:true,color:null})
const packages=new Map()
async function pkgOf(id){if(!packages.has(id))packages.set(id,(await api('site.template',{template:id})).pkg);return packages.get(id)}
const bar=(title,back)=>`<header class="bar">${back?`<a class="ic" href="${back}" aria-label="뒤로">${ic('back','').match(/<svg.*svg>/)[0]}</a>`:''}<b>${h(title)}</b><span class="sp"></span><a href="/projects.html">내 프로젝트</a></header>`
const flags={new:'신규',popular:'인기',recommended:'추천'}
async function boot(){
 if(me)return true
 try{const r=await api('site.catalog');me=r.user;templates=r.templates;return true}catch(e){
  if(e.status===401){app.innerHTML=bar('홈페이지 만들기')+'<main class="page box"><h1>로그인하고 시작하세요</h1><p>로그인하면 만들던 홈페이지가 계정에 저장되고, 다른 기기에서도 이어서 수정할 수 있습니다.</p><p><a class="btnlike" href="/menu-photo?next=maker#/auth">로그인 · 회원가입</a></p><p class="hint">로그인을 마치면 이 화면으로 돌아옵니다.</p></main>';try{sessionStorage.setItem('gp-maker-next',location.hash)}catch{}return false}
  app.innerHTML=bar('홈페이지 만들기')+`<main class="page box"><h1>지금은 열 수 없습니다</h1><p>${h(e.message)}</p><button type="button" class="go" onclick="location.reload()">다시 시도</button></main>`;return false
 }
}
async function route(){
 $('.toast')?.remove()
 if(editor){const ok=await editor.close();editor=null;if(!ok)return}
 const [,page,id]=location.hash.split('/')
 if(page==='sample'){
  const original=originals.find(row=>row[0]===id&&enabled.includes(id))
  if(original){
   W={...blank(),native:true,step:2,sample:id,tpl:id,pkg:{manifest:{title:original[1]}}}
   return wizard()
  }
  const [kind,key]=String(id).split('-')
  const label=({phone:'중고 전자제품',pet:'애견미용실',hair:'헤어샵'})[kind]
  const pkg=builtins[key+'@'+latest[key]]
  if(!pkg||!label||!['phone','pet','hair'].includes(kind)||id!==kind+'-'+key||pkg.manifest.public===false){location.hash='#/new';return}
  W={...blank(),step:2,pkg,tpl:key,sample:id}
  return wizard()
 }
 if(!await boot())return
 if(page==='edit'&&id){editor=await openEditor(app,id,{templates,thumb});if(!editor)location.hash='#/';return}
 if(page==='new'){
  if(!W){W=blank();const t=templates.find(t=>t.id===id&&t.engine===2) // 견본 화면에서 바로 온 경우 그 견본을 골라 둔다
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
const steps=['견본','업종','업체 정보','사진']
function frame(title,lead,body,{next='다음',ready=true}={}){
 app.innerHTML=bar('새 홈페이지',W.step===1?'#/':'')+`<main class="page"><div class="steps" role="img" aria-label="${W.step}단계 / 4단계 ${steps[W.step-1]}">${steps.map((_,i)=>`<i class="${i<W.step?'on':''}"></i>`).join('')}</div><h1>${title}</h1><p>${lead}</p>${body}</main>
 <div class="foot">${W.step>1?'<button type="button" class="ghost" data-prev>이전</button>':'<span></span>'}<button type="button" class="go" data-next ${ready?'':'disabled'}>${next}</button></div>`
 $('[data-prev]')?.addEventListener('click',()=>{if(W.sample&&W.step===2){location.assign(samples[W.sample]||'/examples');return}if(W.step===3)readInfo();W.step--;wizard()});$('[data-next]').onclick=advance;scrollTo(0,0)
}
const pack=()=>matchIndustry(industries,W.industry)
function wizard(){[pickTemplate,pickIndustry,fillInfo,fillPhotos][W.step-1]()}
async function advance(){
 try{
  if(W.step===1){if(!W.tpl)throw Error('견본을 골라 주세요.');W.pkg=await pkgOf(W.tpl)}
  if(W.step===2)W.industry=W.industry.trim()
  if(W.step===2&&!W.industry)throw Error('업종을 고르거나 직접 입력해 주세요.')
  if(W.step===3){readInfo();if(!W.info.shop)throw Error('업체명을 입력해 주세요.');const bad=badInfo();if(bad)throw Error(bad)}
  if(W.native&&W.step===3){
   sessionStorage.setItem('gp-compose-'+W.sample,JSON.stringify(nativeProfile()))
   location.assign('/projects.html?sample='+encodeURIComponent(W.sample))
   return
  }
  if(W.step===3&&W.sample&&!me){
   const form=$('form')
   try{
    const r=await api('site.catalog')
    if(!form.isConnected)return
    if(!r.templates.some(t=>t.engine===2&&t.id===W.tpl))throw Error('현재 이용할 수 없는 견본입니다.')
    W.pkg=await pkgOf(W.tpl)
    if(!form.isConnected)return
    templates=r.templates;me=r.user
   }catch(e){
    if(e.status!==401)throw e
    const login=$('[data-login]',form)
    login.hidden=false;login.scrollIntoView({block:'center'});return
   }
  }
  if(W.step===4)return create()
  W.step++;wizard()
 }catch(e){toast(e.message)}
}
let cat='',find=''
function pickTemplate(){
 const cats=[...new Set(templates.map(t=>t.category))]
 frame('어떤 모습으로 만들까요','업종이 달라도 괜찮습니다. 고른 견본에 맞춰 문구와 구성을 업종에 맞게 바꿔 드립니다.',`<div class="tools"><input type="search" placeholder="견본 이름이나 업종으로 찾기" aria-label="견본 찾기" value="${h(find)}"><select aria-label="카테고리"><option value="">모든 카테고리</option>${cats.map(c=>`<option ${c===cat?'selected':''}>${h(c)}</option>`).join('')}</select></div><div class="tpls"></div>`,{ready:!!W.tpl})
 const draw=()=>{
  const q=find.trim().toLowerCase(),name=id=>industries.find(p=>p.id===id)?.label||''
  const list=templates.filter(t=>(!cat||t.category===cat)&&(!q||[t.title,t.category,t.summary,...(t.industries||[]).map(name)].join(' ').toLowerCase().includes(q)))
  $('.tpls').innerHTML=list.map(t=>`<div class="tcell"><button type="button" class="tpl ${t.engine===2?'':'old'}" data-t="${h(t.id)}" aria-pressed="${W.tpl===t.id}"><figure>${thumb(t)}</figure><b>${h(t.title)}</b>${(t.flags||[]).map(f=>`<em>${flags[f]||''}</em>`).join('')}${t.price==='paid'?'<em>유료</em>':''}<p>${h(t.engine===2?t.category:t.category+' · 기존 편집 화면')}</p></button>${t.engine===2?`<button type="button" class="link" data-p="${h(t.id)}">미리보기</button>`:''}</div>`).join('')||'<p>찾는 견본이 없습니다. 다른 낱말로 찾아보세요.</p>'
 }
 draw()
 $('.tools input').oninput=e=>{find=e.target.value;draw()};$('.tools select').onchange=e=>{cat=e.target.value;draw()}
 $('.tpls').onclick=async e=>{
  const p=e.target.closest('[data-p]'),b=e.target.closest('[data-t]')
  if(p)return preview(p.dataset.p)
  if(!b)return;const t=templates.find(x=>x.id===b.dataset.t)
  if(t.engine!==2){if(await ask('기존 편집 화면으로 이동합니다','이 견본은 아직 새 편집기로 옮기지 않았습니다. 내 프로젝트의 셀프 홈페이지 만들기에서 쓸 수 있습니다.','이동'))location.href='/projects.html';return}
  W.tpl=t.id;$$('.tpl').forEach(x=>x.setAttribute('aria-pressed',x===b));$('[data-next]').disabled=false
 }
}
async function preview(id){
 try{
  const pkg=await pkgOf(id),d=dialog(`<header class="bar"><b>${h(pkg.manifest.title)}</b><span class="sp"></span><select aria-label="업종 바꿔 보기" style="width:auto;margin:0">${industries.filter(p=>p.id!=='general').map(p=>`<option value="${p.id}">${h(p.label)}</option>`).join('')}</select><div class="seg"><button type="button" data-m="pc" aria-pressed="true">PC</button><button type="button" data-m="m" aria-pressed="false">모바일</button></div>${ic('x','닫기','data-close')}</header><div class="pv"><iframe sandbox="allow-scripts" title="견본 미리보기"></iframe></div>`,'full')
  const draw=async()=>{const p=industries.find(x=>x.id===$('select',d).value);$('iframe',d).srcdoc=await pageOf(compose(pkg,p,{info:{shop:'업체명',phone:'02-000-0000',address:'서울 중구 세종대로 1',hours:'평일 10:00–19:00'}}))}
  const first=pkg.manifest.industries?.[0];if(first)$('select',d).value=first
  $('select',d).onchange=draw;$('.seg',d).onclick=e=>{const b=e.target.closest('button');if(!b)return;$('.pv',d).classList.toggle('m',b.dataset.m==='m');$$('.seg button',d).forEach(x=>x.setAttribute('aria-pressed',x===b))}
  if(innerWidth<700)$('.seg',d).hidden=true
  draw()
 }catch(e){toast(e.message)}
}
function pickIndustry(){
 frame('어떤 업종인가요?','업종에 맞춰 사진과 문구, 문의 항목을 준비해요.',`<div class="box"><div class="chips">${sectorLabels.map(label=>({label})).map(p=>`<button type="button" data-v="${h(p.label)}" aria-pressed="${W.industry===p.label}">${h(p.label)}</button>`).join('')}</div><label>직접 입력<input id="ind" maxlength="30" value="${h(W.industry)}" placeholder="예: 중고노트북매입, 반려견 유치원"></label><p class="hint" id="as" style="margin-top:10px"></p></div>`)
 const say=()=>{const p=pack();$('#as').textContent=!W.industry.trim()?'':p.id==='general'?'입력한 업종명으로 기본 시안을 만들어요. 세부 품목은 직접 추가해 주세요.':`${p.label} 구성으로 시작합니다. 문의 버튼은 “${p.vocab.action}”로 준비됩니다.`}
 const box=$('#ind').closest('.box')
 box.closest('main').classList.add('industryPage')
 box.prepend($('#ind').closest('label'),$('#as'))
 $('#ind').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();advance()}}
 $('#ind').oninput=e=>{W.industry=e.target.value;$$('.chips button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===W.industry));say()}
 $('.chips').onclick=e=>{const b=e.target.closest('button');if(!b)return;$('#ind').value=b.dataset.v;$('#ind').oninput({target:$('#ind')})}
 say()
}
const first=['shop','phone','address','hours'],more=['slogan','intro','closed','kakao','place','instagram','youtube','blog','booking','store','email','owner','registration']
function nativeProfile(){
 const p=pack(),i=W.info
 const clean=v=>String(v||'').replace(/[|\r\n]/g,' ').trim()
 const neutral=p.id==='general'
 const items=neutral?[W.industry+' 상담',W.industry+' 안내',W.industry+' 문의'].map(name=>({name})):p.items
 return business({template:W.sample,industry:W.industry,sector:p.id,action:p.vocab.action,
  shop:i.shop,phone:i.phone,address:i.address,hours:i.hours,closed:i.closed,kakao:i.kakao,instagram:i.instagram,place:i.place,email:i.email,
  tagline:i.slogan||(neutral?W.industry:clean(p.copy.headline)),intro:i.intro||clean(p.copy.lead).replace(/\{shop[^}]*\}/g,'담당자가'),
  items:items.map(x=>[x.name,x.price||'문의',x.desc||W.industry].map(clean).join(' | ')).join('\n').slice(0,700),
  background:localBackground()
 },false)
}
function localBackground(){try{return localStorage.getItem('gp-bg')||''}catch{return ''}}
// srcdoc inherits the embedding document URL. Resolve anchors inside the preview only.
function previewLinks(){
 document.addEventListener('click',e=>{
  const a=e.target.closest?.('a[href]')
  if(!a)return
  const url=a.getAttribute('href')
  if(!url.startsWith('#'))return
  e.preventDefault()
  if(url.startsWith('#/')){location.hash=url;return}
  const dest=document.getElementById(url.slice(1))
  if(dest)dest.scrollIntoView({behavior:'smooth'})
  else if(url==='#'||url==='#top')window.scrollTo(0,0)
 },true)
}
function fillInfo(){
 const optional=W.native?['slogan','intro','closed','kakao','place','instagram','email']:more
 frame('우리 가게 미리보기','업체명을 입력하면 시안에 바로 반영돼요.',`<form class="composeGrid">
  <div class="canvasWrap"><div class="canvasBar"><strong>${h(W.pkg.manifest.title)}</strong><div role="group" aria-label="미리보기 크기"><button type="button" data-size="pc">PC</button><button type="button" data-size="mobile">모바일</button></div><button type="button" data-full>크게 보기</button></div>
  <div class="viewport"><iframe title="선택한 견본" sandbox="allow-scripts"></iframe></div></div>
  <div class="fields"><h2>업체 정보</h2><p>${h(W.industry)} · <button type="button" class="link" data-industry>업종 변경</button></p>
  ${infoField('shop',W.info.shop)}
  <details><summary>연락처와 소개 입력</summary>${[...first.slice(1),...optional].map(k=>infoField(k,W.info[k]).replace(' <small>필수</small>','')).join('')}</details>
  <p data-login hidden>사진을 추가하고 저장하려면 <a target="_blank" rel="noopener" href="/menu-photo#/auth">로그인 · 회원가입 ↗</a> 후 다시 진행해 주세요.</p>
  <small>기본 사진과 문구는 예시예요. 게시 전 실제 정보로 바꿔 주세요.</small></div></form>`,{next:W.native?'사진과 내용 편집':'사진 추가'})
 const form=$('.composeGrid'),view=$('iframe',form),wrap=$('.canvasWrap'),area=$('.viewport'),full=$('[data-full]')
 form.closest('main').classList.add('composePage')
 $('[data-industry]').onclick=()=>{$('[data-prev]').click()}
 let size=innerWidth<850?'mobile':'pc',timer,version=0
 function resize(){
  const w=size==='pc'?1366:390,scale=Math.min(1,area.clientWidth/w)
  if(!scale)return
  Object.assign(view.style,{width:w+'px',height:Math.max(size==='pc'?800:720,Math.ceil(area.clientHeight/scale))+'px',transform:'scale('+scale+')',left:Math.max(0,(area.clientWidth-w*scale)/2)+'px'})
  $$('[data-size]',wrap).forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.size===size)))
 }
 for(const btn of $$('[data-size]',wrap))btn.onclick=()=>{size=btn.dataset.size;resize()}
 const toggle=()=>{const big=wrap.classList.toggle('expanded');full.textContent=big?'닫기':'크게 보기';document.body.classList.toggle('viewOpen',big);resize()}
 full.onclick=toggle
 const esc=e=>{if(e.key==='Escape'&&wrap.classList.contains('expanded'))toggle()}
 window.addEventListener('keydown',esc)
 const ro=new ResizeObserver(resize);ro.observe(area);resize()
 const watch=new MutationObserver(()=>{if(!form.isConnected){watch.disconnect();ro.disconnect();window.removeEventListener('keydown',esc);document.body.classList.remove('viewOpen')}})
 watch.observe(app,{childList:true})
 async function draw(){
  if(!form.isConnected)return
  const n=++version
  readInfo()
  try{
   const html=W.native?businessPage({...nativeProfile(),shop:W.info.shop||'우리 가게'}):await pageOf(compose(W.pkg,pack(),{label:W.industry,info:cleanInfo(W.info,false)}))
   if(n===version&&form.isConnected)view.srcdoc=html.replace('</head>',()=>'<script>('+previewLinks.toString()+')()</script></head>')
  }catch(e){console.error(e);toast(e.message)}
 }
 form.addEventListener("input",()=>{clearTimeout(timer);timer=setTimeout(draw,280)})
 form.onsubmit=e=>{e.preventDefault();advance()};draw()
}
function readInfo(){for(const x of $$('form [name]'))W.info[x.name]=x.value.trim()}
function badInfo(){for(const [k,v] of Object.entries(W.info))if(v&&!cleanInfo({[k]:v})[k])return INFO[k].label+' 입력을 확인해 주세요.';if(W.info.phone&&!/^\d{8,12}$/.test(W.info.phone.replace(/\D/g,'')))return '대표 연락처를 확인해 주세요.';if(W.info.registration&&W.info.registration.replace(/\D/g,'').length!==10)return '사업자등록번호는 숫자 10자리입니다.'}
function slots(){
 const p=pack(),v={...p.vocab,...W.info,label:W.industry},used=new Set(W.pkg.defaults.sections.flatMap(s=>Object.entries(s.d||{}).filter(([k,x])=>blocks[s.type].fields[k]?.type==='image'&&typeof x==='string').map(([,x])=>x)))
 return [['logo','로고','배경이 투명한 PNG가 좋습니다',{logo:true}],used.has('hero')&&['hero','대표 사진','가로 1600px 이상',{min:[1600,1000]}],used.has('product')&&['product','첫 배너 사진',p.id==='phone'?'제품이 잘 보이는 사진':'대표로 보여줄 사진',{min:[1000,800],cut:p.id==='phone'}],used.has('scene1')&&['scene1','넓은 배경 사진','가로 1600px 이상',{min:[1600,900]}],...p.items.map((x,i)=>['item'+i,fill(x.name,v),'상품·서비스',{min:[800,600],cut:p.id==='phone'}]),used.has('process')&&['process',fill('{steps}',v),'작업하는 모습',{min:[1000,1200]}],used.has('store')&&['store','매장 사진','입구나 내부',{min:[1200,900]}]].filter(Boolean)
}
function fillPhotos(){
 const list=slots(),n=Object.keys(W.photos).length
 frame('사진을 넣어 주세요','원본은 그대로 보관하고 밝기와 크기만 맞춥니다. 사진이 없으면 업종 기본 사진으로 먼저 만들어 드립니다.',`<p><label class="btnlike sub">여러 장 한 번에 고르기<input type="file" accept="image/jpeg,image/png,image/webp" multiple hidden id="many"></label></p><div class="drops">${list.map(([k,l,sub])=>{const p=W.photos[k];return `<label class="drop ${p?'has':''}" data-k="${k}">${p?`<img src="${h(url(p.value.src))}" alt="" style="object-position:${p.value.fx}% ${p.value.fy}%${p.value.cut||k==='logo'?';object-fit:contain':''}">`:''}<span>${h(l)}${p?'':`<small>${h(sub)}</small>`}</span><input type="file" accept="image/jpeg,image/png,image/webp" aria-label="${h(l)} 사진 고르기"></label>`}).join('')}</div>
 ${W.photos.more?.length?`<p class="hint" style="margin-top:12px">갤러리에 ${W.photos.more.length}장이 들어갑니다.</p>`:''}<ul class="notes">${list.flatMap(([k,l])=>(W.photos[k]?.notes||[]).map(t=>`<li>${h(l)} · ${h(t)}</li>`)).join('')}</ul>${W.color?`<label class="tog"><input type="checkbox" id="lc" ${W.logoColor?'checked':''}> 로고 색을 대표색으로 쓰기 <i class="dot" style="background:${W.color}"></i></label>`:''}`,{next:n?'홈페이지 만들기':'사진 없이 만들기'})
 $('#lc')?.addEventListener('change',e=>W.logoColor=e.target.checked)
 const run=async(k,file,spec)=>{const el=$(`[data-k="${k}"]`);el?.querySelector('span')?.replaceChildren('처리하는 중');const r=await addPhoto(file,spec);W.photos[k]=r;if(k==='logo')W.color=r.color}
 $('.drops').onchange=async e=>{const el=e.target.closest('.drop'),f=e.target.files[0];if(!f)return;const s=list.find(x=>x[0]===el.dataset.k);try{await run(s[0],f,s[3])}catch(x){toast(x.message)}if(W?.step===4)fillPhotos()}
 $('#many').onchange=async e=>{
  const files=[...e.target.files].slice(0,20),free=list.filter(([k])=>k!=='logo'&&!W.photos[k]);let ok=0
  $('[data-next]').disabled=true
  for(const f of files){toast(`사진 ${ok+1} / ${files.length} 처리 중`);try{const s=free.shift();if(s)await run(s[0],f,s[3]);else (W.photos.more??=[]).push(await addPhoto(f,{}));ok++}catch(x){toast(f.name+' · '+x.message)}}
  if(W?.step===4)fillPhotos();toast(ok+'장을 넣었습니다. 자리가 다르면 칸을 눌러 바꿔 주세요.')
 }
}
async function create(){
 const b=$('[data-next]');b.disabled=true;b.textContent='만드는 중'
 try{
  const {id}=await api('site.create',{template:W.tpl,industry:W.industry,info:W.info}),P=W.photos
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
