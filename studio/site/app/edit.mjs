// 고객 편집기. 화면은 게시 화면과 같은 렌더러로 그리고, 고객이 바꾸는 것은 데이터뿐이다.
import {$,$$,h,ic,svg,api as call,toast,dialog,ask,url,inspect,addPhoto,rework,pageOf,fullscreen,styles,media,infoField,paperPick,paperAsk,uploadTo} from './kit.mjs'
import {INFO,LISTS,LIMITS,FONTS,ACTIONS,normalize,review,samples,cleanInfo,words,fill,palette,link} from '../model.mjs'
import {blocks,isEmpty,looks,nameOf} from '../blocks.mjs'
import {renderBody,themeCss,BASE_CSS,FONT_CSS} from '../render.mjs'
import {can} from '../package.mjs'
import {industries} from '../../../templates/registry.mjs'
import {tradeOf} from '../trade.mjs'
import {ranked,fits} from '../pick.mjs'
import {samplePrices} from '../honest.mjs'
import {renew,PARTS} from '../renew.mjs'
import {library} from './library.mjs'
import {originalEditor,ORIG_TABS} from './edit-original.mjs'
import {roomBar,planDialog} from './room.mjs'
import {autoLang} from './lang.mjs'
import {film,filmFrom,filmBox,sendFilm,stopFilm,filming,pickFilm,dropFilm} from './film.mjs'
import {FIXBACK,FREE,NOBACK,WAYS as PLANS,span,wayOf,won} from '../price.mjs'
import {pickMany,manyBox} from './many.mjs'
import {todoBar} from './todo.mjs'
import {sizeBar} from './size.mjs'
import {opsPanel} from './ops.mjs'
import {addrField,bindAddr} from './address.mjs'
import {memOf} from '../pay-offers.mjs'
import {salesPanel,memPanel,readSales,depositBox} from './shop.mjs'
import {policy} from '../pay-offers.mjs'
import {sizer,sizeCss,grow,dropSize} from '../size.mjs'
import {referTags,referPackage} from '../refer.mjs'
import {paperOf,fitPaper} from '../paper.mjs'
const CANVAS=`html{scroll-behavior:auto!important}*,*::before,*::after{animation:none!important;transition:none!important}[data-s],[data-s] *{cursor:pointer}[data-e]{cursor:text!important;min-width:1em;min-height:1em}[data-e].blank-t::before{content:attr(data-ph);opacity:.45}[data-e][contenteditable]{outline:3px solid #2563eb;outline-offset:4px;background:#2563eb14;border-radius:3px;-webkit-user-select:text;user-select:text}
[data-s].hid{opacity:.32}[data-s].hid::before{content:"숨긴 섹션";position:absolute;left:12px;top:12px;z-index:9;background:#191f28;color:#fff;font:600 14px sans-serif;padding:5px 10px;border-radius:8px}[data-s]{position:relative}[data-s].sel::after{content:"";position:absolute;inset:0;border:3px solid #2563eb;pointer-events:none;z-index:40}.pic[data-i]::after{content:"사진";position:absolute;left:10px;top:10px;background:#191f28d9;color:#fff;font:600 13px/1 sans-serif;padding:7px 10px;border-radius:8px;z-index:3;pointer-events:none}.is-empty{opacity:.5;border-style:dashed!important}.is-off{opacity:.55}.dock{pointer-events:none}.gp-sizing .pic[data-i]::after{display:none}.gp-sizing [data-e]{cursor:pointer!important;outline:0!important}.gp-sizing .sel::after{display:none}
@media(hover:hover){[data-e]:hover{outline:2px dashed #2563eb;outline-offset:4px}.pic[data-i]::after{opacity:0}.pic[data-i]:hover::after{opacity:1}[data-l]:hover,[data-i="logo"]:hover,[data-menu]:hover{outline:2px dashed #2563eb;outline-offset:3px}}`
const TABS=[['sections','list','구성'],['lists','box','내용'],['photos','pic','사진'],['design','paint','디자인'],['info','shop','업체 정보'],['menu','menu','메뉴'],['ops','bell','운영'],['leads','mail','문의함'],['history','hist','기록']]
const swatches=['#ff4a1c','#e11d48','#2563eb','#0f766e','#15803d','#7c3aed','#b45309','#14171a','#d6a243','#0ea5b7']
const clone=v=>structuredClone(v)
const wait=ms=>new Promise(r=>setTimeout(r,ms))

// trial: 로그인 전 견본 고쳐 보기(maker.mjs). 서버 대신 이 기기에 저장하고, 저장하기를 누르면 trial.save 가 내 홈페이지로 옮긴다.
export async function openEditor(app,id,{templates,thumb,trial,first}){
 const api=trial?trial.api:call,SAVED=trial?trial.saved||'이 기기에 보관 중':'저장됨',view=!!trial?.view // view: 총관리자가 고객 화면을 보기만 할 때
 let X=null;const norm=d=>X?X.fit(d):normalize(d) // X: 원본 견본을 편집할 때만 있다
 let got;try{got=await api('site.open',{id})}catch(e){toast(e.message);return null}
 const E={id,rev:got.rev,doc:normalize(got.draft),schema:got.schema,site:got.site,live:got.live,history:got.history,leads:got.leads,same:got.same,past:[],next:[],tab:got.tpl?'text':'sections',sel:null,mode:innerWidth<901?'m':'pc',list:'items',dirty:false,saving:null,last:'',timer:0,gone:false}
 // 용량: 사진을 올릴 때마다 다시 읽고, 가득 차면 용량 창을 연다
 uploadTo(trial?'':id);let R=trial?null:got.room||null;filmFrom(got.room?.film)
 const roomIn=()=>roomBar(R)+filmBox(E.doc,R),roomBox=()=>`<div data-roombox>${roomIn()}</div>`,roomDraw=()=>{const b=$('[data-roombox]');if(b)b.innerHTML=roomIn()},roomLoad=async()=>{if(trial||E.gone)return;try{const x=await api('site.room',{id});R=x.room;got.card=x.card;roomDraw();return R}catch{}}
 const plans=async()=>{await roomLoad();if(R&&!$('.plan-d'))planDialog(R,{api,card:got.card,settle:()=>settle(),reload:roomLoad})}
 let lately=0;const onRoom=()=>{clearTimeout(lately);lately=setTimeout(roomLoad,600)}
 if(!trial){document.addEventListener('gp-room',onRoom);document.addEventListener('gp-full',plans);app.addEventListener('click',e=>{if(e.target.closest('[data-room]'))plans();const f=e.target.closest('[data-film]')?.dataset.film;if(f==='stop')stopFilm();if(f==='pick')pickFilm(addFilm);if(f==='drop')dropFilm().then(y=>{if(y)commit(()=>delete E.doc.clip)})})
  app.addEventListener('change',e=>{const k=e.target.dataset?.clip,v=e.target.value?.trim();if(k&&E.doc.clip&&(E.doc.clip[k]||'')!==v)commit(()=>{if(v)E.doc.clip[k]=v;else delete E.doc.clip[k]},{quiet:true})})}
 // 올리는 동안에도 다른 곳을 고칠 수 있다. 제목과 설명은 바꾼 영상에 그대로 이어 쓴다
 async function addFilm(file){
  try{toast('영상을 확인하고 있습니다.','',null,20000);const c=await sendFilm(file,{api,id,redraw:()=>{$('.toast')?.remove();roomDraw()}});if(E.gone)return;const {t,b}=E.doc.clip||{};commit(()=>{E.doc.clip={...c,...(t?{t}:{}),...(b?{b}:{})}});toast('영상을 넣었습니다. 게시하면 홈페이지 맨 아래 업체 정보 위에 보입니다.')}
  catch(e){toast(e.message,'',null,9000);if(e.status===413)plans()}
  roomLoad()
 }
 const KEY='gp-maker-'+id,keep=()=>{if(!view)try{localStorage.setItem(KEY,JSON.stringify({rev:E.rev,doc:E.doc}))}catch{}},drop=()=>{try{localStorage.removeItem(KEY)}catch{}}
 const pack=()=>tradeOf(E.doc.ind)||industries.find(p=>p.id===E.doc.ind.id)||industries.find(p=>p.id==='general')
 app.innerHTML=`<div class="ed${trial?' try':''}"><header class="bar"><a class="ic" href="${trial?trial.back:'#/'}" aria-label="${trial?trial.backLabel||'견본 목록으로':'내 홈페이지 목록'}">${svg('back')}</a><b data-name></b><span class="st" role="status">${SAVED}</span><span class="sp"></span><button type="button" class="left" data-a="publish" hidden></button>${ic('undo','실행 취소','data-a="undo"')}${ic('redo','다시 실행','data-a="redo"')}<div class="seg wide" role="group" aria-label="화면 크기"><button type="button" data-mode="pc">PC</button><button type="button" data-mode="m">모바일</button></div><span class="only-m" data-modem></span><button type="button" class="wide ghost" data-a="compare">변경 전후</button><button type="button" class="wide ghost" data-a="preview">미리보기</button><button type="button" class="go" data-a="publish" ${view?'hidden':''}>${trial?'저장하기':'게시'}</button></header>${trial?trial.note:'<div class="todo" role="region" aria-label="공개 전 할 일" hidden></div>'}
 <div class="ed-main"><nav class="tabs" role="tablist" aria-label="편집 메뉴">${(got.tpl?ORIG_TABS:TABS).filter(([k])=>!trial||view||!['leads','history'].includes(k)).map(([k,i,l])=>`<button type="button" role="tab" data-tab="${k}">${svg(i)}${l}${k==='leads'?'<i class="n" hidden></i>':''}</button>`).join('')}</nav><section class="panel" aria-live="off"></section>
 <div class="stage"><div class="seg modes${got.tpl?'':' two'}" role="group" aria-label="화면 쓰임"><button type="button" data-xmode="edit" aria-pressed="true">고치기</button><button type="button" data-xmode="size" aria-pressed="false">크기·자리</button>${got.tpl?'<button type="button" data-xmode="browse" aria-pressed="false">둘러보기</button>':''}</div><div class="holder">${got.tpl?'':'<iframe class="frame" title="편집 화면"></iframe>'}</div><div class="selbar" hidden></div></div></div></div>`
 const frame=got.tpl?null:$('.frame'),stage=$('.stage'),holder=$('.holder'),panel=$('.panel'),st=$('.st')
 const status=(t,bad)=>{st.textContent=t;st.classList.toggle('err',!!bad)}
 // ---- 캔버스
 if(frame){const ready=new Promise(r=>frame.onload=r)
 frame.srcdoc=`<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self' data: blob: https://images.unsplash.com; style-src 'unsafe-inline' https://fonts.googleapis.com https://cdn.jsdelivr.net; font-src https://fonts.gstatic.com https://cdn.jsdelivr.net"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" id="font"><style id="vars"></style><style>${BASE_CSS}${(styles[E.doc.tpl.style]||'').replaceAll('</','<\\/')}${CANVAS}</style></head><body></body></html>`
 await ready}
 const fd=()=>frame.contentDocument
 let S=null;const Z=sizeBar(E,{stage,toast,commit:(f,o)=>commit(f,o),post:m=>X?X.post(m):S?.on(m),photo:p=>X?X.photo(p):p.i?photoForm(p.i,p.W+'/'+p.H):toast('바꿀 수 없는 사진입니다.')})
 let edit=null,stale=0
 const fit=(F=frame||$('.frame:last-of-type',holder))=>{
  if(F instanceof Event||Array.isArray(F))F=frame||$('.frame',holder);if(!F){F=document.createElement('i')}
  const m=E.mode==='m',phone=innerWidth<901,pad=phone?0:28,W=stage.clientWidth-(m&&!phone?0:pad),H=stage.clientHeight-(phone?0:28)-52,w=m?(phone?Math.min(430,stage.clientWidth):390):1360,k=m?Math.min(1,stage.clientWidth/w):Math.min(1,W/w)
  F.style.width=w+'px';F.style.height=H/k+'px';F.style.transform=k===1?'':`scale(${k})`;holder.style.width=w*k+'px';holder.style.height=H+'px'
  stage.classList.toggle('m',m);$$('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===E.mode));$('[data-modem]').innerHTML=ic(m?'pc':'ph',m?'PC 화면으로 보기':'모바일 화면으로 보기','data-a="mode"')
 }
 const heads=()=>{$('[data-name]').textContent=E.doc.info.shop||'이름 없는 홈페이지';$('[data-a=undo]').disabled=!E.past.length;$('[data-a=redo]').disabled=!E.next.length;todo?.later()}
 let todo=null
 function paint(){
  if(X){heads();return X.paint()}
  if(edit){stale=true;return}
  const d=fd(),y=frame.contentWindow.scrollY;clearTimeout(stale);stale=0
  $('#vars',d).textContent=themeCss(E.doc);const f=$('#font',d);if(f.getAttribute('href')!==FONT_CSS[E.doc.theme.font])f.href=FONT_CSS[E.doc.theme.font]
  d.body.dataset.tpl=E.doc.tpl.id;if(E.doc.ref)d.body.dataset.ref=referTags(E.doc.ref);d.body.innerHTML=renderBody(E.doc,{edit:true,media,film,image:url,pay:{policy:sales()},terms:location.origin+'/shop-terms.html'})
  $$('[data-slip]',d).forEach(x=>x.classList.add('out'));$$('[data-stamp],[data-r]',d).forEach(x=>x.classList.add('in'));$$('.steps li',d).forEach(x=>x.classList.add('on'))
  $$('[data-e]',d).forEach(x=>{if(!x.textContent)x.classList.add('blank-t')})
  for(const s of E.doc.sections)if(s.hide)$(`[data-s="${s.id}"]`,d)?.classList.add('hid')
  mark();frame.contentWindow.scrollTo(0,y)
  heads();setTimeout(()=>Z.data({fresh:1}))
 }
 const sec=sid=>E.doc.sections.find(s=>s.id===sid)
 function mark(scroll){
  if(X)return
  const d=fd();$$('.sel',d).forEach(x=>x.classList.remove('sel'));const el=E.sel&&$(`[data-s="${E.sel}"]`,d),bar=$('.selbar');if(el){el.classList.add('sel');if(scroll){const top=el.getBoundingClientRect().top+frame.contentWindow.scrollY-70;frame.contentWindow.scrollTo(0,Math.max(0,top))}}
  const s=E.sel&&sec(E.sel);bar.hidden=!s||Z.on
  if(s){const p=w=>can(E.schema,s.id,w);bar.innerHTML=`<b>${h(nameOf(s))}</b>${p('move')?ic('up','위로 옮기기','data-a="up"')+ic('down','아래로 옮기기','data-a="down"'):''}${p('hide')?ic(s.hide?'off':'eye',s.hide?'다시 보이기':'숨기기','data-a="hide"'):''}<button type="button" data-a="detail">수정</button>`}
 }
 // ---- 값 읽고 쓰기: s.<섹션>.<항목> · d.<목록>.<번호>.<항목> · i.<업체 정보> · logo
 const spot=(path,write)=>{if(X&&path[0]==='[')return X.spot(path,write);const [a,b,c,k]=path.split('.');if(path==='logo')return [E.doc,'logo'];if(a==='i')return [E.doc.info,b];if(a==='s')return [sec(b)?.d||{},c];return [E.doc.data[b]?.[+c]||{},k]}
 const get=path=>{const [o,k]=spot(path);return o[k]}
 const primary=k=>Object.keys(LISTS[k].fields)[0]
 function commit(fn,{key='',soft=false,quiet=false,drawn=false}={}){
  const before=clone(E.doc);fn(E.doc);let after;try{after=norm(E.doc)}catch(e){E.doc=before;toast(e.message);return false}
  if(JSON.stringify(before)===JSON.stringify(after)){E.doc=after;return true}
  const now=Date.now();if(!(key&&E.last===key&&now-E.lastAt<4000)){E.past.push(before);if(E.past.length>80)E.past.shift()}
  E.last=key;E.lastAt=now;E.next=[];E.doc=after;E.dirty=true;E.same=false;keep();status('저장 안 됨');later()
  if(drawn||X&&soft)heads() // drawn: 화면에는 이미 반영돼 있다
  else if(soft){clearTimeout(stale);stale=setTimeout(paint,350)}else paint()
  if(!quiet)show();return true
 }
 const set=(path,v,o)=>commit(()=>{const [t,k]=spot(path,true);if(v===undefined||v===null||v==='')delete t[k];else t[k]=v},o)
 const step=(from,to)=>{if(!from.length)return;endText();to.push(E.doc);E.doc=from.pop();E.last='';E.dirty=true;keep();status('저장 안 됨');later();if(E.sel&&!sec(E.sel))E.sel=null;X?.closePop();paint();show()}
 // ---- 저장
 const later=(ms=1100)=>{clearTimeout(E.timer);E.timer=setTimeout(flush,ms)}
 function flush(){
  clearTimeout(E.timer);if(E.saving||!E.dirty)return E.saving||Promise.resolve()
  E.dirty=false;status('저장 중');const doc=E.doc
  return E.saving=api('site.save',{id,rev:E.rev,doc}).then(r=>{E.rev=r.rev;if(!E.dirty){drop();status(SAVED)}},async e=>{
   E.dirty=true
   if(e.status===409&&/먼저 저장/.test(e.message)){status('저장 안 됨',1);await conflict()}
   else if(!e.status||e.status>=500){status('연결 끊김 · 이 기기에 보관 중',1);if(!E.gone)later(8000)}
   else{status('저장 안 됨',1);toast(e.message)}
  }).finally(()=>{E.saving=null;if(E.dirty&&st.textContent==='저장 중')later(200)})
 }
 async function conflict(){
  const mine=E.doc,o=await api('site.open',{id});E.rev=o.rev
  if(await ask('다른 기기에서 먼저 저장했습니다','이 화면의 내용으로 덮어쓰거나, 다른 기기에서 저장한 내용을 불러올 수 있습니다. 취소하면 저장된 내용을 불러옵니다.','이 화면 내용으로 저장')){E.doc=mine;later(10)}
  else{E.past.push(mine);E.doc=norm(o.draft);E.dirty=false;drop();status(SAVED);paint();show();toast('저장된 내용을 불러왔습니다.','내 화면으로 되돌리기',()=>step(E.past,E.next))}
 }
 const settle=async()=>{endText();for(let i=0;i<6&&(E.dirty||E.saving);i++){await flush();if(E.dirty)await wait(150)}if(E.dirty)throw Error('저장하지 못했습니다. 인터넷 연결을 확인한 뒤 다시 시도해 주세요.')}
 const adopt=(r,msg)=>{E.past.push(E.doc);E.next=[];E.rev=r.rev;if(X&&(r.draft.tpl.id!==E.doc.tpl.id||!r.draft.kind)||!X&&r.draft.kind)return location.reload();E.doc=norm(r.draft);E.dirty=false;drop();if(r.schema)E.schema=r.schema;E.sel=null;status(SAVED);paint();show();if(msg)toast(msg,'되돌리기',()=>step(E.past,E.next))}
 // ---- 글자 바로 고치기
 const type=path=>{const p=path.split('.');return p[0]==='s'?blocks[sec(p[1])?.type]?.fields[p[2]]:null}
 function startText(el){
  if(edit===el)return;endText();const path=el.dataset.e,p=path.split('.')
  if(p[0]==='s'&&!can(E.schema,p[1],'text'))return toast('이 견본에서는 고정된 문구입니다.')
  edit=el;el.classList.remove('blank-t');el.dataset.was=el.innerText
  try{el.contentEditable='plaintext-only'}catch{el.contentEditable='true'}
  el.focus();panel.classList.remove('open')
  el.oninput=()=>{const n=el.innerText.trim().length,max=+el.dataset.max;status(`${n} / ${max}자`,n>max)}
  el.onpaste=e=>{e.preventDefault();const t=e.clipboardData.getData('text/plain');fd().execCommand('insertText',false,t.slice(0,+el.dataset.max))}
  el.onkeydown=e=>{if(e.key==='Escape'){el.innerText=el.dataset.was;el.blur()}else if(e.key==='Enter'&&(!/^s\./.test(path)||(type(path)?.max||0)<=36)&&!/\.(body|desc)$/.test(path)&&!e.isComposing){e.preventDefault();el.blur()}}
  el.onkeyup=e=>{if(e.key===' '&&el.closest('summary'))e.preventDefault()}
  el.onblur=()=>endText()
 }
 function endText(){
  const el=edit;if(!el)return;edit=null
  const max=+el.dataset.max,path=el.dataset.e,p=path.split('.');let v=el.innerText.replace(/\u00a0/g,' ').replace(/\n{3,}/g,'\n\n').trim();const was=el.dataset.was.trim()
  el.onblur=el.oninput=el.onkeydown=null;el.removeAttribute('contenteditable');status(E.dirty?'저장 안 됨':E.saving?'저장 중':SAVED)
  if(v===was){if(!v)el.classList.add('blank-t');if(stale){clearTimeout(stale);stale=setTimeout(paint,350)}return}
  if(v.length>max){v=v.slice(0,max).trim();toast(`디자인이 깨지지 않도록 ${max}자까지만 넣었습니다.`)}
  if(p[0]==='d'&&p[3]===primary(p[1])&&!v){toast('이름은 비워 둘 수 없습니다. 지우려면 내용 메뉴에서 삭제하세요.');el.innerText=was;return}
  if(p[0]==='i'&&v&&!cleanInfo({[p[1]]:v})[p[1]]){toast(INFO[p[1]].label+' 입력을 확인해 주세요.');el.innerText=was;return}
  set(path,v,{soft:true})
 }
 function bind(){
  const d=fd();S=sizer(frame.contentWindow,(k,v)=>Z.hear({gp:k,...v}),{css:sizeCss,grow,stack:(x,y)=>d.elementsFromPoint(x,y),zone:e=>e.closest('[data-s],header,footer'),cls:1})
  d.addEventListener('click',e=>{
   const t=e.target.closest?.('*');if(!t)return;if(S.grab(e))return e.preventDefault()
   if(Z.on){e.preventDefault();endText();return S.pick(e.clientX,e.clientY)}Z.drop()
   const a=t.closest('a,button,summary,label,input,select');if(a&&!t.closest('[contenteditable]'))e.preventDefault()
   const s=t.closest('[data-s]');if(s&&E.sel!==s.dataset.s){E.sel=s.dataset.s;mark();if(E.tab==='sections')show()}
   const add=t.closest('[data-add]');if(add)return rowForm(add.dataset.add)
   const l=t.closest('[data-l]');if(l)return linkForm(l.dataset.l)
   const x=t.closest('[data-e]');if(x)return startText(x)
   const u=t.closest('[data-u]'),i=t.closest('[data-i]');if(i)return photoForm(i.dataset.i,i.dataset.ratio)
   if(u)return detail(u.closest('[data-s]').dataset.s)
   if(t.closest('[data-menu]'))return tab('menu')
   if(!s)return tab('info')
  })
  d.addEventListener('submit',e=>e.preventDefault())
  d.addEventListener('keydown',keys)
 }
 // ---- 사진: 교체, 자르기, PC·모바일 초점, 확대, 배경 분리, 원본 복구
 function specOf(path){if(X&&path[0]==='[')return X.spec(path);const p=path.split('.');if(path==='logo')return {label:'로고',logo:true};if(p[0]==='s')return blocks[sec(p[1]).type].fields[p[2]];return {label:LISTS[p[1]].fields[p[3]][0],ratio:LISTS[p[1]].fields[p[3]][1].replace(':','/'),min:[800,600],cut:p[1]==='items'&&E.doc.ind.id==='phone'}}
 let first0=null;const baseDoc=async()=>first0||(first0=(await api('site.version',{id,v:'base'})).doc)
 function photoForm(path,ratio){
  const p=path.split('.');if(p[0]==='s'&&!can(E.schema,p[1],'image'))return toast('이 견본에서는 고정된 사진입니다.')
  endText();const spec=specOf(path),R=(ratio||spec.ratio||'1/1').replace(':','/'),[rw,rh]=R.split('/').map(Number);let v=get(path)&&typeof get(path)==='object'?clone(get(path)):null,dev=E.mode==='m'&&v?.mx!==undefined?'m':'pc',notes=[]
  const d=dialog(`<div class="dlg"><h2>${h(spec.label)}</h2><p class="hint">${spec.min?`권장 크기 ${spec.min[0]}×${spec.min[1]}px 이상. `:''}사진을 끌어서 보일 위치를 맞추세요.</p><div class="seg" data-dev ${path==='logo'?'hidden':''}><button type="button" data-d="pc">PC 위치</button><button type="button" data-d="m">모바일 위치</button></div><div class="crop" style="aspect-ratio:${rw}/${rh};${rh>rw?'width:62%':''}"></div><label data-z ${path==='logo'?'hidden':''}>확대<input type="range" min="1" max="3" step="0.05"></label><ul class="notes"></ul><div class="acts" style="justify-content:flex-start"><label class="btnlike sm sub">${v?'사진 교체':'사진 고르기'}<input type="file" accept="image/jpeg,image/png,image/webp" hidden></label>${path==='logo'?'':'<button type="button" data-lib aria-expanded="false">예시 사진에서 고르기</button>'}<button type="button" data-w="auto">배경 지우기</button><button type="button" data-w="tone">밝기 보정</button><button type="button" data-w="original">원본으로</button>${path==='logo'?'':'<button type="button" data-first>처음 사진으로</button>'}<button type="button" class="bad" data-none>${X&&path!=='logo'?'견본 사진으로':'사진 빼기'}</button></div><div class="lib" hidden></div><div class="acts stick"><button type="button" data-close>취소</button><button type="button" class="go" data-ok>적용</button></div></div>`)
  const box=$('.crop',d),range=$('[data-z] input',d),mine=()=>v&&/^img-/.test(v.src)
  const draw=()=>{
   $$('[data-d]',d).forEach(b=>b.setAttribute('aria-pressed',b.dataset.d===dev))
   const m=dev==='m'&&v?.mx!==undefined,fx=m?v.mx:v?.fx,fy=m?v.my:v?.fy,z=m?1:v?.z||1
   box.innerHTML=v?`<img alt="" src="${h(url(v.src))}" style="object-fit:${v.cut||path==='logo'?'contain':'cover'};object-position:${fx}% ${fy}%;transform:scale(${z});transform-origin:${fx}% ${fy}%">`:'<p style="position:absolute;inset:0;display:grid;place-items:center;margin:0">사진이 없습니다</p>'
   range.value=v?.z||1;range.disabled=!v||dev==='m';$$('[data-w]',d).forEach(b=>b.disabled=!mine());$('[data-none]',d).disabled=!v;$('[data-ok]',d).disabled=false
   $('.notes',d).innerHTML=notes.map(t=>`<li>${h(t)}</li>`).join('')+(v&&/^media:/.test(v.src)?'<li>업종 기본 사진입니다. 실제 사진으로 바꾸면 손님에게 더 정확합니다.</li>':'')
  }
  $('[data-dev]',d).onclick=e=>{const b=e.target.closest('button');if(!b||!v)return;dev=b.dataset.d;if(dev==='m'&&v.mx===undefined){v.mx=v.fx;v.my=v.fy}draw()}
  range.oninput=()=>{if(v){v.z=+range.value;draw()}}
  let g=null;box.onpointerdown=e=>{if(!v)return;box.setPointerCapture(e.pointerId);g=[e.clientX,e.clientY]}
  box.onpointermove=e=>{
   if(!g||!v)return;const img=$('img',box),W=box.clientWidth,H=box.clientHeight,r=img.naturalWidth/img.naturalHeight||1,m=dev==='m',z=m?1:v.z||1,dw=Math.max(W,H*r)*z-W,dh=Math.max(H,W/r)*z-H,kx=m?'mx':'fx',ky=m?'my':'fy'
   if(dw>1)v[kx]=Math.min(100,Math.max(0,v[kx]-(e.clientX-g[0])/dw*100));if(dh>1)v[ky]=Math.min(100,Math.max(0,v[ky]-(e.clientY-g[1])/dh*100));g=[e.clientX,e.clientY]
   const x=v[kx]+'% '+v[ky]+'%';img.style.objectPosition=x;img.style.transformOrigin=x
  }
  box.onpointerup=box.onpointercancel=()=>g=null
  const busy=async fn=>{$$('button,input',d).forEach(b=>b.disabled=true);$('.notes',d).innerHTML='<li>처리하는 중입니다.</li>';try{await fn()}catch(e){toast(e.message)}$$('button,input',d).forEach(b=>b.disabled=false);draw()}
  $('input[type=file]',d).onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)busy(async()=>{const r=await addPhoto(f,spec);v=r.value;notes=r.notes;dev='pc'})}
  $$('[data-w]',d).forEach(b=>b.onclick=()=>busy(async()=>{const o=v.orig||v.src;if(b.dataset.w==='original'){v={...v,src:o,orig:o};delete v.cut;notes=[];return}const r=await rework(o,b.dataset.w);v={...v,src:r.key,orig:o};if(r.cut)v.cut=true;else delete v.cut;notes=b.dataset.w==='auto'&&!r.cut?['배경이 복잡해 깨끗하게 분리하지 못했습니다. 단색 배경에서 찍은 사진이면 잘 됩니다.']:[]}))
  $('[data-none]',d).onclick=()=>{v=null;notes=[];draw()}
  const lib=$('[data-lib]',d);if(lib)lib.onclick=()=>{const b=$('.lib',d),open=b.hidden;b.hidden=!open;lib.setAttribute('aria-expanded',open);if(open&&!b.firstChild)library(b,{pack:pack(),used:new Set((JSON.stringify(E.doc).match(/media:[\w-]+/g)||[]).map(x=>x.slice(6))),now:/^media:/.test(v?.src)?v.src.slice(6):'',onPick:k=>{v={src:'media:'+k,fx:50,fy:50,z:1};notes=[];dev='pc';draw();box.scrollIntoView({block:'nearest',behavior:'smooth'})}});if(open)setTimeout(()=>b.scrollIntoView({block:'nearest',behavior:'smooth'}))}
  const first=$('[data-first]',d);if(first)first.onclick=()=>busy(async()=>{const b=await baseDoc(),keep=E.doc;let x;E.doc=b;try{x=get(path)}catch{}finally{E.doc=keep}if(!x||typeof x!=='object')return toast('처음 만들 때는 사진이 없던 자리입니다.');v=clone(x);notes=[];dev='pc'})
  $('[data-ok]',d).onclick=()=>{d.close();if(!v&&p[1]==='gallery')return commit(()=>E.doc.data.gallery.splice(+p[2],1));const was=get(path);let hand='';commit(()=>{const [t,k]=spot(path,true);if(v)t[k]=v;else delete t[k];hand=X?.renail(path,was)});if(hand)X.nails(hand)}
  draw()
 }
 // ---- 버튼
 function linkForm(path){
  const v=get(path)||{label:'',to:'inquiry'},sid=path.split('.')[1];if(!can(E.schema,sid,'text'))return toast('이 견본에서는 고정된 버튼입니다.')
  const w=words(E.doc),own=/^https:/.test(v.to),list=[...Object.entries(ACTIONS),...E.doc.sections.filter(s=>s.type!=='hero'&&!s.hide).map(s=>['#'+s.id,'화면 이동 · '+nameOf(s)])]
  const d=dialog(`<form class="dlg"><h2>버튼</h2><label>버튼 문구<input name="label" maxlength="16" required value="${h(fill(v.label,w))}"></label><label>눌렀을 때<select name="to">${list.map(([k,l])=>`<option value="${k}" ${k===v.to?'selected':''}>${h(l)}</option>`).join('')}<option value="url" ${own?'selected':''}>다른 주소로 연결</option></select></label><label data-u ${own?'':'hidden'}>주소<input name="url" inputmode="url" placeholder="https://" value="${own?h(v.to):''}"></label><p class="hint" data-hint></p><div class="acts"><button type="button" class="bad" data-del ${get(path)?'':'hidden'}>버튼 빼기</button><button type="button" data-close>취소</button><button class="go">적용</button></div></form>`),f=$('form',d)
  const hint=()=>{const k=f.to.value;$('[data-u]',d).hidden=k!=='url';const need={kakao:'kakao',booking:'booking',store:'store',call:'phone',sms:'phone'}[k];$('[data-hint]',d).textContent=need&&!E.doc.info[need]?`업체 정보에 ${INFO[need].label}을(를) 입력해야 버튼이 보입니다.`:k==='sms'?'휴대전화 번호일 때만 문자 버튼이 보입니다.':''}
  f.to.onchange=hint;hint()
  f.onsubmit=e=>{e.preventDefault();const to=f.to.value==='url'?link(f.url.value):f.to.value;if(!to)return toast('https:// 로 시작하는 주소를 입력해 주세요.');const same=fill(v.label,w)===f.label.value.trim();d.close();set(path,{label:same?v.label:f.label.value,to})}
  $('[data-del]',d).onclick=()=>{d.close();set(path,null)}
 }
 // ---- 목록 항목
 const field=(key,i,k,row)=>{const [l,max]=LISTS[key].fields[k],path=`d.${key}.${i}.${k}`;if(typeof max==='string')return `<div class="acts"><button type="button" data-photo="${path}" data-ratio="${max}">${row[k]?'':'＋ '}${l}</button></div>`;const v=fill(row[k]||'',words(E.doc));return `<label>${l}${max>60||/\n/.test(v)?`<textarea data-f="${path}" maxlength="${max}">${h(v)}</textarea>`:`<input data-f="${path}" maxlength="${max}" value="${h(v)}" ${k==='price'?'placeholder="예: 35,000원, 상담 후 안내"':k==='date'?'type="date"':''}>`}</label>`}
 function rowForm(key){
  if(E.doc.data[key].length>=LISTS[key].max)return toast(`${LISTS[key].label} 항목은 ${LISTS[key].max}개까지 넣을 수 있습니다.`)
  if(key==='gallery'||key==='compare')return manyPhotos(key)
  const F=Object.entries(LISTS[key].fields).filter(([,x])=>typeof x[1]==='number')
  const d=dialog(`<form class="dlg"><h2>${LISTS[key].label} 추가</h2>${key==='reviews'?'<p class="hint">실제로 받은 후기만 넣어 주세요. 꾸며낸 후기는 표시광고법 위반이 될 수 있습니다.</p>':key==='stats'?'<p class="hint">확인할 수 있는 실제 숫자만 넣어 주세요.</p>':key==='deals'?'<p class="hint">실제로 거래한 내역만 넣어 주세요. 넣으면 시세판에 상품 목록 대신 거래 내역이 흐릅니다.</p>':''}${F.map(([k,[l,max,must]])=>`<label>${l}${must?' <small>필수</small>':''}${max>60?`<textarea name="${k}" maxlength="${max}" ${must?'required':''}></textarea>`:`<input name="${k}" maxlength="${max}" ${must?'required':''} ${k==='date'?'type="date"':''}>`}</label>`).join('')}<div class="acts"><button type="button" data-close>취소</button><button class="go">추가</button></div></form>`)
  $('form',d).onsubmit=e=>{e.preventDefault();const r=Object.fromEntries(new FormData(e.target));d.close();commit(()=>E.doc.data[key].push(r));E.list=key;const s=E.doc.sections.find(s=>blocks[s.type].list===key);if(s?.hide)toast('섹션이 숨겨져 있습니다.','보이기',()=>commit(()=>delete sec(s.id).hide))}
 }
 function manyPhotos(key){
  const i=document.createElement('input');i.type='file';i.accept='image/jpeg,image/png,image/webp';i.multiple=true
  i.onchange=async()=>{
   const files=[...i.files].slice(0,LISTS[key].max-E.doc.data[key].length),out=[]
   if(key==='compare'&&files.length%2)return toast('전후 비교는 전, 후 사진을 두 장씩 골라 주세요.')
   for(const f of files){toast(`사진 ${out.length+1} / ${files.length} 처리 중`,'',null,20000);try{out.push((await addPhoto(f,{})).value)}catch(e){toast(e.message);return}}
   commit(()=>{if(key==='gallery')E.doc.data.gallery.push(...out.map(image=>({image})));else for(let n=0;n<out.length;n+=2)E.doc.data.compare.push({before:out[n],after:out[n+1]})});toast(files.length+'장을 넣었습니다.')
  };i.click()
 }
 const rows=(key)=>{const L=E.doc.data[key],w=words(E.doc),[k1]=Object.keys(LISTS[key].fields);return `<ul class="rows" data-sort="${key}">${L.map((r,i)=>{const im=r.image||r.after||r.before,name=fill(typeof r[k1]==='string'?r[k1]:r.title||'',w)||'사진 '+(i+1);return `<li data-i="${i}"><button type="button" class="grip" aria-label="${h(name)} 순서 바꾸기">⋮⋮</button><details class="item"><summary>${im?`<i class="th" style="background-image:url('${h(url(im.src))}')"></i>`:''}<span>${h(name)}</span>${r.price?`<small>${h(fill(r.price,w))}</small>`:''}</summary><div class="in">${Object.keys(LISTS[key].fields).map(k=>field(key,i,k,r)).join('')}<div class="acts"><button type="button" data-dup="${key}.${i}">복제</button><button type="button" class="bad" data-rm="${key}.${i}">삭제</button></div></div></details></li>`}).join('')}</ul><button type="button" data-add="${key}" class="go">${LISTS[key].label} 추가</button>${L.length?'':`<p class="hint" style="margin-top:8px">${{banners:'비워 두면 첫 배너 한 장만 보입니다.',deals:'비워 두면 상품·서비스 목록이 흐릅니다.',branches:'지점이 없으면 업체 정보의 주소로 매장 한 곳을 보여줍니다.'}[key]||'비어 있으면 이 섹션은 손님에게 보이지 않습니다.'}</p>`}`}
 // ---- 섹션 상세
 const sf=(s,k,f)=>{
  const path=`s.${s.id}.${k}`,v=s.d[k]
  if(f.type==='image')return can(E.schema,s.id,'image')?`<div class="acts"><button type="button" data-photo="${path}" data-ratio="${f.ratio}">${v?f.label+' 바꾸기':'＋ '+f.label}</button></div>`:''
  if(f.type==='link')return `<div class="acts"><button type="button" data-link="${path}">${f.label} · ${v?h(fill(v.label,words(E.doc))):'없음'}</button></div>`
  if(f.type==='url')return `<label>${f.label}<input data-f="${path}" inputmode="url" value="${h(v||'')}" placeholder="https://www.youtube.com/watch?v="><small>영상 파일은 유튜브에 올린 뒤 주소를 넣어 주세요. 비공개가 아니라 ‘일부 공개’여야 재생됩니다.</small></label>`
  const t=fill(v||'',words(E.doc));return `<label>${f.label}${f.max>40||f.lines?`<textarea data-f="${path}" maxlength="${f.max}" rows="${f.lines||3}">${h(t)}</textarea>`:`<input data-f="${path}" maxlength="${f.max}" value="${h(t)}">`}</label>`
 }
 let inner=null
 function detail(sid){inner=sid;E.sel=sid;E.tab='sections';show();mark(true);panel.classList.add('open');panel.scrollTop=0}
 const sizeBox=()=>`<hr class="sep"><h3>크기와 자리</h3><p class="hint">글자와 사진을 화면에서 끌어서 옮기고, 키우고 줄입니다. PC와 모바일은 따로 저장됩니다.</p><button type="button" data-szopen>크기·자리 바꾸기</button>`
 const renewBox=()=>`<h3 style="margin-top:16px">한 번에 바꾸기</h3><p class="hint">누를 때마다 다른 조합으로 바뀝니다. 마음에 안 들면 실행 취소를 누르세요.</p><div class="renew">${Object.entries(PARTS).map(([k,l])=>`<button type="button" data-renew="${k}">${l}</button>`).join('')}<button type="button" data-switch>전체 디자인</button></div><label class="tog"><input type="checkbox" data-keep ${E.free?'':'checked'}> 직접 고친 곳은 그대로 두기</label>`
 // 배경색: 원본 견본은 견본 묶음에서, 나머지는 문서에서 바탕을 찾는다. 하나씩 고쳤던 배경 자리는 새로 고른 색에 맞춘다.
 const paperBy=()=>E.tpl||E.doc,paperBox=()=>`<div class="bgp">${paperPick(paperBy(),fitPaper(paperBy(),E.doc.theme.bg))}</div>`
 paperAsk(panel,{pkg:paperBy,now:()=>fitPaper(paperBy(),E.doc.theme.bg),set:(c,done)=>{if(done)commit(d=>{const t=d.theme;if(c)t.bg=c;else delete t.bg;if(t.c)for(const k of paperOf(paperBy())?.t||[])delete t.c[k]})}})
 const O=opsPanel(E,{api,id,commit,toast,trial:trial&&!view,view:view&&trial,panel,room:()=>R})
 // 사진 자리 [위치, 지금 값, 이름, 비율, 화면 순서]
 function slots(){
  const w=words(E.doc),out=[['logo',E.doc.logo,'로고','1/1',99]],at=k=>{const i=E.doc.sections.findIndex(s=>!s.hide&&blocks[s.type].list===k);return i<0?98:i}
  E.doc.sections.forEach((s,i)=>{for(const [k,f] of Object.entries(blocks[s.type].fields))if(f.type==='image')out.push([`s.${s.id}.${k}`,s.d[k],f.label,f.ratio,s.hide||!can(E.schema,s.id,'image')?99:i])})
  for(const [k,L] of Object.entries(E.doc.data))L.forEach((r,i)=>{for(const [n,[l,x]] of Object.entries(LISTS[k].fields))if(typeof x==='string')out.push([`d.${k}.${i}.${n}`,r[n],fill(r.name||r.title||LISTS[k].label+' '+(i+1),w)+(k==='compare'?' · '+l:''),x,at(k)])})
  return out
 }
 const blank=()=>X?X.blank():slots().filter(([,v,,,z])=>z<99&&/^media:/.test(v?.src||'')).sort((a,b)=>a[4]-b[4]).map(([path,,label])=>({path,label}))
 // 사진 여러 장을 빈 자리부터 차례로 넣는다. 자리가 모자라면 갤러리에 덧붙인다.
 function fillMany(){
  const list=blank(),room=X||!E.doc.sections.some(s=>s.type==='gallery'&&!s.hide)?0:LISTS.gallery.max-E.doc.data.gallery.length
  if(!list.length&&!room)return toast('바꿀 예시 사진이 남아 있지 않습니다. 바꾸고 싶은 사진을 하나씩 눌러 주세요.')
  endText();X?.closePop();pickMany({list,room,spec:specOf,done(put,more){let hand='';commit(()=>{for(const [path,v] of put){const [o,k]=spot(path,true),was=o[k];o[k]=v;hand=X?.renail(path,was)||hand}if(more.length)E.doc.data.gallery.push(...more.map(image=>({image})))});toast('사진 '+(put.length+more.length)+'곳을 바꿨습니다.','되돌리기',acts.undo,7000);if(hand)X.nails(hand)}})
 }
 const P={
  sections(){
   if(inner&&sec(inner)){
    const s=sec(inner),b=blocks[s.type],vs=looks(E.doc.tpl.style,s.type),p=w=>can(E.schema,s.id,w)
    return `<button type="button" class="link" data-out>전체 구성으로</button><h2>${h(nameOf(s))}</h2><p>화면에서 글자를 눌러도 바로 고칠 수 있습니다.</p>${vs.length>1&&p('variant')?`<div class="seg" style="margin-top:10px">${vs.map((k,i)=>`<button type="button" data-variant="${k}" aria-pressed="${s.variant===k}">${{flow:s.type==='hero'?'흐르는 상품':'위로 흐르기',roll:'위로 도는 판',words:'흐르는 이름 띠',twin:'두 갈래 안내',cut:'둥근 배너',open:'글 옆 넓은 사진',icons:'아이콘 판',ways:'문의 길 안내',poster:'사진 카드',tape:'흐르는 카드',chat:'묻고 답하기',slip:'전표형',cover:'사진형',look:'화보형',wall:'흐르는 벽',stage:'큰 사진 넘기기',grade:'옵션별 표',course:'카드형',round:'둥근 카드',half:'화면 반반',split:'글과 사진',full:'화면 가득',center:'가운데 글',right:'오른쪽 글',strip:'옆으로 넘기기',bento:'칸 나누기',line:'한 줄',zone:'사진 띠',tiles:'버튼과 아이콘',steps:'눌러서 고르기',form:'입력형',slides:'넘기는 배너',grid:'바둑판',list:'목록형',bench:'사진 함께',row:'가로 줄',mosaic:'바둑판',shelf:'한 줄 진열',cards:'카드형',fold:'접는 목록',card:'카드형',band:'꽉 찬 띠'}[k]||'모양 '+(i+1)}</button>`).join('')}</div>`:''}${p('text')?Object.entries(b.fields).filter(([k])=>!(s.type==='banner'&&k==='cta2'&&s.variant!=='twin')).map(([k,f])=>sf(s,k,f)).join(''):'<p>이 섹션의 문구는 견본에서 고정되어 있습니다.</p>'}${[b.list,...({hero:['shop','wide'].includes(s.variant)?['banners']:s.variant==='trade'?['deals']:s.variant==='flow'?['items']:[],board:s.variant==='words'?[]:['deals'],banner:s.variant==='slides'||E.doc.sections.find(x=>x.type==='banner'&&x.variant==='cut')===s?['banners']:[]}[s.type]||[])].filter(Boolean).map(k=>`<hr class="sep"><h2>${LISTS[k].label}</h2>${rows(k)}`).join('')}${p('remove')?`<hr class="sep"><button type="button" class="bad" data-drop>이 섹션 삭제</button>`:''}`
   }
   return `<h2>화면 구성</h2><p>왼쪽 손잡이를 끌어 순서를 바꾸고, 눈 모양으로 숨길 수 있습니다.</p><ul class="rows" data-sort="@">${E.doc.sections.map((s,i)=>{const p=w=>can(E.schema,s.id,w),n=nameOf(s);return `<li data-i="${i}" class="${s.hide?'hid':''} ${E.sel===s.id?'sel':''}">${p('move')?`<button type="button" class="grip" aria-label="${n} 순서 바꾸기">⋮⋮</button>`:'<span class="grip"></span>'}<button type="button" class="nm" data-sec="${s.id}">${h(n)}${isEmpty(E.doc,s)&&!s.hide?' <small>비어 있어 안 보임</small>':''}</button>${p('hide')?ic(s.hide?'off':'eye',n+(s.hide?' 보이기':' 숨기기'),`data-hide="${s.id}"`):''}</li>`}).join('')}</ul><button type="button" class="go" data-newsec>섹션 추가</button>`
  },
  lists(){const ks=Object.keys(LISTS);return `<h2>내용</h2><p>가격과 이름은 여기서 한 번만 고치면 모든 화면에 함께 반영됩니다.</p><label>고칠 내용<select data-list>${ks.map(k=>`<option value="${k}" ${k===E.list?'selected':''}>${LISTS[k].label} (${E.doc.data[k].length})</option>`).join('')}</select></label><div style="margin-top:14px">${rows(E.list)}</div>`},
  photos(){
   const out=slots()
   return `<h2>사진</h2><p>원본은 따로 보관하므로 언제든 되돌릴 수 있습니다.</p>${roomBox()}${manyBox()}<div class="pics">${out.map(([p,v,l,r])=>`<button type="button" data-photo="${p}" data-ratio="${r}"><i style="${v?`background-image:url('${h(url(v.src))}');background-position:${v.fx}% ${v.fy}%${v.cut||p==='logo'?';background-size:contain;background-repeat:no-repeat':''}`:''}"></i><span>${h(l)}<small class="${v&&/^media:/.test(v.src)?'warn':''}">${!v?'사진 없음':/^media:/.test(v.src)?'기본 사진':'내 사진'}</small></span></button>`).join('')}</div>`
  },
  design(){const t=E.doc.theme;return `<h2>디자인</h2>${paperBox()}<hr class="sep">${renewBox()}${sizeBox()}<hr class="sep"><h3>대표색</h3><p class="hint">글자색은 고른 색에 맞춰 읽기 쉽게 자동으로 바뀝니다.</p><div class="sw">${swatches.map(c=>`<button type="button" data-color="${c}" style="background:${c}" aria-label="대표색 ${c}" aria-pressed="${t.accent===c}"></button>`).join('')}<input type="color" value="${t.accent}" aria-label="다른 색 고르기"></div><button type="button" class="link" data-fromlogo ${E.doc.logo?'':'hidden'}>로고 색에 맞추기</button><h3 style="margin-top:16px">글꼴</h3><div class="opt">${Object.entries(FONTS).map(([k,f])=>`<button type="button" data-font="${k}" aria-pressed="${t.font===k}">${f.label}</button>`).join('')}</div><label class="tog"><input type="checkbox" data-motion ${t.motion?'checked':''}> 움직임 효과 쓰기</label><hr class="sep"><h3>처음 상태로</h3><div class="acts"><button type="button" data-reset="design">구성과 문구만</button><button type="button" class="bad" data-reset="all">내용까지 전부</button></div>`},
  info(){return `<h2>업체 정보</h2><p>전화, 지도, 하단 정보, 검색 결과에 함께 쓰입니다.</p><div data-info>${Object.keys(INFO).map(k=>infoField(k,E.doc.info[k])).join('')}</div><div class="acts"><button type="button" data-photo="logo" data-ratio="1/1">${E.doc.logo?'로고 바꾸기':'로고 넣기'}</button></div>`},
  menu(){const w=words(E.doc);return `<h2>상단 메뉴</h2><p>누르면 이동할 섹션을 고르세요.</p><ul class="rows" data-sort="menu">${E.doc.menu.map((m,i)=>`<li data-i="${i}"><button type="button" class="grip" aria-label="메뉴 순서 바꾸기">⋮⋮</button><input data-ml="${i}" maxlength="14" aria-label="메뉴 이름" value="${h(fill(m.label,w))}" style="margin:0;flex:1;min-width:0"><select data-mt="${i}" aria-label="이동할 섹션" style="margin:0;flex:1;min-width:0">${E.doc.sections.filter(s=>s.type!=='hero').map(s=>`<option value="${s.id}" ${s.id===m.to?'selected':''}>${blocks[s.type].label}</option>`).join('')}</select>${ic('x','메뉴 삭제',`data-mx="${i}"`)}</li>`).join('')}</ul>${E.doc.menu.length<LIMITS.menu?'<button type="button" class="go" data-madd>메뉴 추가</button>':''}`},
  ops(){setTimeout(()=>trial||depositBox($('[data-depbox]',panel),id));return O.html().replace(/<h3>/,()=>salesPanel(sales(),trial?'':id,!trial&&!!E.live)+memPanel(memOf(E.doc,sales()),trial?'':id,!trial&&!!E.live)+'<h3>')},
  leads(){setTimeout(loadLeads);return '<h2>문의함</h2><p>홈페이지 문의 양식으로 받은 내용입니다. 90일이 지나면 자동으로 지워집니다.</p>'+O.bell()+'<div data-leads>불러오는 중입니다.</div>'},
  history(){const f=t=>new Date(t).toLocaleString('ko-KR',{month:'long',day:'numeric',hour:'2-digit',minute:'2-digit'});return `<h2>게시 기록</h2><p>게시할 때마다 그때의 화면을 보관합니다. 최근 10개까지 남습니다.</p><ul class="rows">${E.live?`<li><span class="nm">지금 게시 중 · ${f(E.live.at)}</span><button type="button" data-ver="live">비교</button></li>`:'<li><span class="nm">아직 게시하지 않았습니다</span></li>'}${E.history.map(v=>`<li><span class="nm">${v.v}번째 게시 · ${f(v.at)}</span><button type="button" data-ver="${v.v}">비교</button></li>`).join('')}<li><span class="nm">처음 만든 상태</span><button type="button" data-ver="base">비교</button></li></ul>`}
 }
 const sales=()=>policy(E.tpl||null,clone(E.doc),pack()) // 온라인 결제 설정(shop.mjs). 문서를 복사해 넘겨야 방금 고친 금액으로 다시 센다
 function show(){
  $$('[data-tab]').forEach(b=>b.setAttribute('aria-selected',b.dataset.tab===E.tab));const n=$('.tabs .n');if(n){n.hidden=!E.leads;n.textContent=E.leads||''}
  const zones=$$('details[data-zone][open]',panel).map(d=>d.dataset.zone),open=$$('details[open]',panel).map(d=>d.closest('li')?.dataset.i),y=panel.scrollTop,at=document.activeElement?.dataset?.f
  panel.innerHTML=ic('x','닫기','data-shut').replace('class="ic"','class="ic x"')+(X?.P[E.tab]||P[E.tab])()
  zones.forEach(z=>{const d=$(`[data-zone="${z}"]`,panel);if(d)d.open=true})
  open.forEach(i=>{const d=$(`li[data-i="${i}"] details`,panel);if(d)d.open=true});panel.scrollTop=y;if(at)$(`[data-f="${at}"]`,panel)?.focus();if(trial&&!view){$('[data-reset=design]',panel)?.remove();const r=$('[data-reset=all]',panel);if(r)r.textContent='견본 처음 모습으로'}sortable()
 }
 function tab(k,toggle){if(toggle&&E.tab===k&&panel.classList.contains('open')){panel.classList.remove('open');return}E.tab=k;inner=null;show();panel.scrollTop=0;panel.classList.add('open');O.open(k)}
 async function loadLeads(){
  const box=$('[data-leads]',panel);if(!box)return
  try{const {rows}=await api('site.leads',{id});if(!box.isConnected)return;E.leads=rows.filter(r=>r.status==='신규').length;$('.tabs .n').hidden=!E.leads;$('.tabs .n').textContent=E.leads||''
   box.innerHTML=rows.map(r=>`<article class="lead" data-lead="${h(r.id)}"><b>${h(r.name)}</b> <small>${new Date(r.at).toLocaleString('ko-KR')} · ${h(r.status)}</small><p><a href="tel:${h(r.phone.replace(/[^\d+]/g,''))}">${h(r.phone)}</a></p><dl>${[['품목',r.item],...r.answers].filter(x=>x[1]).map(([k,v])=>`<dt>${h(k)}</dt><dd>${h(v)}</dd>`).join('')}</dl><p>${h(r.message)}</p>${r.photos?.length?`<div class="ph">${r.photos.map(k=>`<a href="/api/studio?id=${h(k)}" target="_blank" rel="noopener"><img src="/api/studio?id=${h(k)}" alt="문의 사진"></a>`).join('')}</div>`:''}${view?'':'<div class="acts"><button type="button" data-ls="연락함">연락함</button><button type="button" data-ls="완료">완료</button><button type="button" class="bad" data-ls="삭제">삭제</button></div>'}</article>`).join('')||'<p>아직 받은 문의가 없습니다.</p>'
  }catch(e){box.textContent=e.message}
 }
 // ---- 순서 바꾸기: 손가락과 마우스, 키보드 화살표를 모두 지원
 function sortable(){
  const ul=$('[data-sort]',panel);if(!ul)return
  const move=(a,b)=>{const k=ul.dataset.sort,L=X&&k.startsWith('x:')?{length:X.length(k.slice(2))}:k==='@'?E.doc.sections:k==='menu'?E.doc.menu:E.doc.data[k];if(b<0||b>=L.length||a===b)return show()
   if(X&&k.startsWith('x:')){X.move(k.slice(2),a,b);return $(`li[data-i="${b}"] button.grip`,$('[data-sort]',panel))?.focus()}
   if(k==='@'){const fixed=L.findIndex(s=>!can(E.schema,s.id,'move'));if(fixed===0&&b===0)b=1}
   commit(()=>{const X=k==='@'?E.doc.sections:k==='menu'?E.doc.menu:E.doc.data[k];X.splice(b,0,...X.splice(a,1))});$(`li[data-i="${b}"] button.grip`,$('[data-sort]',panel))?.focus()}
  $$('button.grip',ul).forEach(g=>{
   const li=g.closest('li'),from=+li.dataset.i
   g.onkeydown=e=>{if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();move(from,from+(e.key==='ArrowUp'?-1:1))}}
   g.onpointerdown=e=>{
    e.preventDefault();g.setPointerCapture(e.pointerId);const all=$$('li',ul),hs=all.map(x=>x.getBoundingClientRect()),y0=e.clientY,s0=panel.scrollTop;let to=from;li.classList.add('drag')
    g.onpointermove=m=>{const r=panel.getBoundingClientRect();if(m.clientY>r.bottom-46)panel.scrollTop+=9;if(m.clientY<r.top+46)panel.scrollTop-=9
     const dy=m.clientY-y0+panel.scrollTop-s0,c=hs[from].top+hs[from].height/2+dy;li.style.transform=`translateY(${dy}px)`;to=from
     hs.forEach((b,i)=>{const mid=b.top+b.height/2;if(i>from&&c>mid)to=i;if(i<from&&c<mid&&to>=from)to=i})
     all.forEach((x,i)=>{if(x!==li)x.style.transform=i>from&&i<=to?`translateY(${-hs[from].height-6}px)`:i<from&&i>=to?`translateY(${hs[from].height+6}px)`:''})}
    g.onpointerup=g.onpointercancel=()=>{g.onpointermove=g.onpointerup=null;move(from,to)}
   }
  })
 }
 // ---- 전후 비교와 미리보기
 const withFrame=async(el,doc,tpl,pop)=>{el.setAttribute('sandbox','allow-scripts allow-forms');el.srcdoc=await pageOf(doc,{tpl:tpl||X?.tpl,pop})}
 async function compareWith(v,label,restore){
  endText();try{const {doc,tpl}=await api('site.version',{id,v}),d=dialog(`<header class="bar"><b>변경 전후 비교</b><span class="sp"></span><div class="seg only-m"><button type="button" data-c="0" aria-pressed="true">전</button><button type="button" data-c="1" aria-pressed="false">후</button></div>${restore?'<button type="button" class="ghost" data-back>이 상태로 되돌리기</button>':''}${ic('x','닫기','data-close')}</header><div class="cmp"><div class="on"><p>${h(label)}</p><iframe sandbox="allow-scripts" title="변경 전"></iframe></div><div><p>지금 작성 중인 화면</p><iframe sandbox="allow-scripts" title="변경 후"></iframe></div></div>`,'full'),[a,b]=$$('iframe',d)
   withFrame(a,normalize(doc),tpl,false);withFrame(b,E.doc,null,false)
   $('.seg',d).onclick=e=>{const x=e.target.closest('button');if(!x)return;$$('.cmp>div',d).forEach((y,i)=>y.classList.toggle('on',i==x.dataset.c));$$('.seg button',d).forEach(y=>y.setAttribute('aria-pressed',y===x))}
   if(restore)$('[data-back]',d).onclick=async()=>{d.close();try{await settle();adopt(await api('site.restore',{id,v,rev:E.rev}),'그때의 화면으로 되돌렸습니다. 게시해야 손님에게 보입니다.')}catch(e){toast(e.message)}}
  }catch(e){toast(e.message)}
 }
 function preview(){
  endText();const d=dialog(`<header class="bar"><b>${trial?'미리보기':'게시 전 미리보기'}</b><span class="sp"></span><div class="seg wide"><button type="button" data-m="pc">PC</button><button type="button" data-m="m">모바일</button></div>${ic('full','전체화면','data-full')}${view?'':`<button type="button" class="go" data-p>${trial?'저장하기':'게시'}</button>`}${ic('x','닫기','data-close')}</header><div class="pv"><iframe sandbox="allow-scripts" title="미리보기"></iframe></div>`,'full'),m=v=>{$('.pv',d).classList.toggle('m',v==='m');$$('.seg button',d).forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===v))}
  withFrame($('iframe',d),E.doc);m(E.mode);$('.seg',d).onclick=e=>e.target.dataset.m&&m(e.target.dataset.m);$('[data-full]',d).onclick=()=>fullscreen($('.pv',d));if(!view)$('[data-p]',d).onclick=()=>{d.close();publish()}
 }
 // ---- 게시와 결제. 금액과 남은 시간은 서버가 돌려준 값만 보여준다.
 const orderLink=o=>o.url||location.origin+'/site/'+(o.publicKey||o.key),plan=()=>PLANS[wayOf(E.doc,E.site.way)]
 let skew=0;const seen=o=>{if(o?.now)skew=Date.parse(o.now)-Date.now();E.site.order=o;clock();todo?.later()}
 const leftMs=o=>o?.until?Date.parse(o.until)-(Date.now()+skew):0
 function clock(){const o=E.site.order,el=$('.left');if(!el)return;const ms=leftMs(o);el.hidden=!o||o.paid||!o.tried;if(el.hidden)return;el.classList.toggle('end',ms<=0);const left=span(ms).replace(/시간 (\d+분)$/,'시간<i> $1</i>');el.dataset.a='pay';el.innerHTML=ms>0?o.status==='입금 대기'?`입금 확인 중<i> · ${span(ms)} 남음</i>`:`무료<i> 공개</i> ${left} 남음 <b>결제하기</b>`:'공개 끝남 <b>결제하기</b>';o.open=ms>0;$('.go[data-a=publish]').textContent=ms>0?'게시':'결제'}
 E.tick=setInterval(clock,5000);if(E.site.order)seen(E.site.order)
 // 공개 전 할 일: 사진, 금액, 주소, 사업자 정보 순서. 정식 운영을 시작하면 보이지 않는다.
 const lacks=()=>Object.keys(INFO).filter(k=>INFO[k].must&&!E.doc.info[k])
 function todos(){
  if(E.site.order?.paid)return null
  const r=X?X.review():review(E.doc,pack()),n=X?X.blank().length:samples(E.doc),won=samplePrices(E.doc,pack(),E.tpl),need=lacks(),rows=[]
  if(n)rows.push(['photos',`예시 사진 ${n}장 바꾸기`]);if(won)rows.push(['price',`예시 금액 ${won}개 확인하기`]);if(!E.doc.info.address)rows.push(['address','주소 넣기'])
  if(need.length)rows.push(['info',need.map(k=>INFO[k].label).join(', ')+' 넣기',1]);else if(r.block.length)rows.push(['block',/후기/.test(r.block[0])?'예시 후기 정리하기':'꼭 고칠 곳 확인하기',1])
  return {rows,ready:!E.live}
 }
 function doTodo(k){
  const at=n=>{tab('info');setTimeout(()=>{const x=$(`[data-info] [name="${n}"]`,panel);x?.scrollIntoView({block:'center'});x?.focus()},60)}
  endText();X?.closePop()
  if(k==='photos')return tab('photos');if(k==='address')return at('address');if(k==='info')return at(lacks()[0])
  if(k==='price'){if(X){const L=Object.entries(E.tpl.l).find(([q,L])=>L.main!==undefined&&L.f.some(([,,s])=>s.t==='num'));if(L)X.list=L[0]}else E.list='items';return tab('lists')}
  needInfo(X?X.review():review(E.doc,pack()),()=>{})
 }
 let askedReg=false // 사업자등록번호 선택 칸은 공개할 때까지 한 번만 보인다
 function needInfo(r,next){
  const need=Object.keys(INFO).filter(k=>INFO[k].must&&!E.doc.info[k]),reg=need.length&&!E.doc.info.registration,ask=reg?[...need,'registration'].sort((a,b)=>Object.keys(INFO).indexOf(a)-Object.keys(INFO).indexOf(b)):need;askedReg||=reg;const d=dialog(`<form class="dlg"><h2>공개하려면 필요한 정보가 있습니다</h2><p>홈페이지 하단에 표시됩니다. 사업자등록번호는 비워 두어도 공개할 수 있습니다.</p>${need.length?ask.map(k=>infoField(k)).join(''):`<p class="bad">${h(r.block[0])}</p>`}<div class="acts"><button type="button" data-close>나중에</button><button class="go">${need.length?'저장하고 계속':X?'고치러 가기':'업체 정보 열기'}</button></div></form>`)
  $('form',d).onsubmit=e=>{e.preventDefault();if(!need.length){d.close();if(X&&/후기/.test(r.block[0])){const f=r.facts.find(f=>f.must);return X.jump(f)}return tab(X&&!/입력|확인/.test(r.block[0])?'text':'info')}const v=Object.fromEntries(new FormData(e.target));try{cleanInfo({...E.doc.info,...v},true)}catch(x){return toast(x.message)}d.close();commit(()=>Object.assign(E.doc.info,v));next()}
 }
 function publish(){
  endText();X?.closePop();if(trial)return trial.save(()=>clone(E.doc));clock();const r=X?X.review():review(E.doc,pack()),o=E.site.order
  if(o&&!o.paid&&o.tried&&!o.open)return pay()
  if(r.block.length)return needInfo(r,publish)
  const first=!o||!o.paid&&!o.tried,P=plan(),reg=first&&!E.doc.info.registration&&!askedReg
  const d=dialog(`<form class="dlg"><h2>${o?.paid?'바뀐 내용을 반영할까요?':first?'어떻게 공개할까요?':'바뀐 내용을 게시할까요?'}</h2>
  ${o?.paid?'<p>정식 운영 중인 홈페이지에 바로 반영됩니다.</p>':first?`<div class="plans" role="radiogroup" aria-label="공개 방법"><label><input type="radio" name="how" value="free" checked><span><b>${FREE} 무료로 공개</b><small>지금 누른 때부터 24시간 열립니다. 한 번만 쓸 수 있고, 다시 게시해도 시간은 늘지 않습니다.</small></span></label><label><input type="radio" name="how" value="pay"><span><b>결제하고 계속 운영</b><small>${won(P.price)} · ${got.card?'카드로 결제하면 바로 열립니다.':'입금을 확인하면 바로 열립니다.'}</small></span></label></div><p class="hint">24시간이 지나면 주소가 자동으로 닫힙니다. 만든 내용은 그대로 남고, 결제하면 같은 주소로 다시 열립니다. ${E.doc.info.registration?'상호와 사업자등록번호는':'상호는'} 공개한 뒤에는 관리자만 바꿀 수 있습니다.</p>`:`<p>공개 중인 주소에 바로 반영됩니다. 남은 시간은 ${span(leftMs(o))}이고 늘어나지 않습니다.</p>`}
  ${got.addr&&first&&!o?.addr?addrField('',''):''}${reg?infoField('registration'):''}${sales().on?'<p class="hint" style="margin-top:14px">온라인 결제를 켠 채로 공개합니다. 끄거나 배송비를 바꾸려면 운영 메뉴를 열어 주세요.</p>':''}${checks(r)}<div class="acts"><button type="button" data-close>취소</button><button class="go">${first?'무료로 공개하기':'게시'}</button></div></form>`)
  const addr=got.addr&&first&&!o?.addr&&bindAddr($('form',d),id,{fill:true,shop:E.doc.info.shop})
  fixes(d,r);$$('[name=how]',d).forEach(x=>x.onchange=()=>{$('.go',d).textContent=x.value==='free'?'무료로 공개하기':'결제로 넘어가기'})
  $('form',d).onsubmit=async e=>{
   e.preventDefault();const no=e.target.registration?.value.trim();if(no){try{cleanInfo({...E.doc.info,registration:no},true)}catch(x){return toast(x.message)}commit(()=>E.doc.info.registration=no)}
   r.keep=e.target.won?.value==='keep';const b=$('.go',d),was=b.textContent;if(addr){b.disabled=true;const a=await addr();b.disabled=false;if(!a)return;r.addr=a}if(e.target.how?.value==='pay'){d.close();return pay(r)}b.disabled=true;b.textContent='공개하는 중'
   try{
    const x=await send('site.publish',r);d.close();show();if(got.room?.langs?.length)autoLang(id).catch(()=>{})
    const u=orderLink(x.order);const q=dialog(`<div class="dlg"><h2>${x.order.paid?'반영했습니다':'공개했습니다'}</h2><p>${x.order.paid?'정식 홈페이지에 반영됐습니다.':`${new Date(x.order.until).toLocaleString('ko-KR',{month:'long',day:'numeric',hour:'numeric',minute:'2-digit'})}까지 열려 있습니다. 남은 시간은 화면 위에서 볼 수 있습니다.`}</p>${first?'<p class="bellask"><span>손님이 문의를 남기면 이 기기로 바로 알려 드릴까요?</span><button type="button" data-bellgo>문의 알림 켜기</button></p>':''}${sales().on?`<p class="bellask"><span>손님이 결제한 주문과 정산은 주문 관리에서 봅니다.</span><a class="btnlike sm sub" href="#/shop/${h(id)}">주문 관리</a></p>`:''}<label>홈페이지 주소<input readonly value="${h(u)}"></label><div class="acts" style="flex-wrap:wrap"><button type="button" data-copy>주소 복사</button><a class="btnlike sub" href="${h(u)}" target="_blank" rel="noopener">열어보기</a>${x.order.paid?'<button type="button" class="go" data-close>확인</button>':`<button type="button" class="go" data-pay>${won(x.order.price)} 결제하기</button>`}</div></div>`)
    copy(q,u);$('[data-bellgo]',q)?.addEventListener('click',()=>{q.close();tab('leads')});$('[data-pay]',q)?.addEventListener('click',()=>{q.close();pay()})
   }catch(x){toast(x.message);b.disabled=false;b.textContent=was}
  }
 }
 const copy=(q,u)=>{$('[data-copy]',q).onclick=()=>navigator.clipboard.writeText(u).then(()=>toast('주소를 복사했습니다.'),()=>{$('input',q).select();toast('주소를 길게 눌러 복사해 주세요.')})}
 const checks=r=>`${r.warn.length?`<p style="margin-top:12px;font-weight:600">확인해 주세요</p><ul class="ck">${r.warn.map(x=>`<li>${h(x)}</li>`).join('')}</ul>`:''}${r.facts?.length?`<p style="margin-top:14px;font-weight:600">예시 그대로인 곳 ${r.facts.length}군데</p><p class="hint">누르면 바로 고치는 곳으로 갑니다. 실제 내용으로 바꿔 주세요.</p><ul class="ck fx">${r.facts.slice(0,40).map((f,i)=>`<li><button type="button" class="link" data-fx="${i}">${h(f.text)}</button></li>`).join('')}</ul><label class="tog"><input type="checkbox" required> 위 내용이 우리 업체의 사실과 맞습니다</label>`:''}${(n=>n?`<fieldset class="won"><legend>예시 금액이 ${n}개 남아 있습니다</legend>${sales().on?'<label class="tog"><input type="radio" name="won" value="keep" required> 적힌 금액이 맞아 그대로 팔기</label><label class="tog"><input type="radio" name="won" value="ask"> 금액 대신 ‘문의’로 표시하기. 그 상품은 결제할 수 없습니다</label>':'<label class="tog"><input type="radio" name="won" value="ask" checked> 금액 대신 ‘문의’로 표시하고 공개</label><label class="tog"><input type="radio" name="won" value="keep"> 우리 가격이 맞아 그대로 공개</label>'}</fieldset>`:'')(samplePrices(E.doc,pack(),E.tpl))}${sales().on?'<p class="hint" style="margin-top:12px">온라인 결제를 켠 홈페이지입니다. 손님에게 받은 결제에는 구조픽 수수료가 3.5%(부가세 별도)부터 붙습니다. 계좌를 넣기 전에는 주문만 받고 수수료가 없습니다.</p>':''}<label class="tog"><input type="checkbox" required> 업체 정보와 사진을 공개하는 데 동의합니다</label>`
 const fixes=(d,r)=>$$('[data-fx]',d).forEach(b=>b.onclick=()=>{d.close();if(!X){E.list=r.facts[+b.dataset.fx].kind;return tab('lists')}X.jump(r.facts[+b.dataset.fx])})
 async function send(act,r){
  await settle();const x=await api(act,{id,rev:E.rev,consent:true,...(r.facts?.length?{facts:true}:{}),...(r.keep?{prices:true}:{}),...(r.addr?{addr:r.addr}:{})});E.rev=x.rev;seen(x.order);if(E.live)E.history.unshift(E.live);E.live={v:x.v,at:new Date().toISOString()};E.history=E.history.slice(0,10);E.same=true;return x
 }
 // 결제: 지금 시안을 저장해 두고, 서버가 그 시안으로 다시 구한 금액에 동의를 받는다. 입금 확인은 관리자가 한다.
 async function pay(agreed){
  endText();X?.closePop()
  const r=agreed||(X?X.review():review(E.doc,pack())),o=E.site.order;if(o?.status==='입금 대기')return bank(o) // agreed: 바로 앞 창에서 확인하고 동의한 내용. 같은 확인을 두 번 받지 않는다
  if(r.block.length)return needInfo(r,()=>pay())
  const ownAddr=got.addr&&!agreed?.addr&&!o?.addr,P=plan(),d=dialog(`<form class="dlg"><h2>${o?.tried&&!o.open?'무료 공개가 끝났습니다':'결제하고 운영하기'}</h2><p>${o?.tried&&!o.open?'만든 내용은 그대로 있습니다. 결제하면 같은 주소로 다시 열립니다.':got.card?'다음 화면에서 카드로 결제하면 바로 정식 운영을 시작합니다. 계좌이체도 고를 수 있습니다.':'입금을 확인하면 바로 정식 운영을 시작합니다.'}</p><dl class="bill"><div><dt>${h(P.label)}</dt><dd>${won(P.price)}</dd></div><div class="sum"><dt>결제할 금액</dt><dd>${won(P.price)}</dd></div></dl><p class="hint">월 이용료는 없고, 자동으로 다시 결제되지 않습니다. 도메인은 필요할 때만 따로 고르는 선택 항목이라 이 금액에 들어 있지 않습니다.</p><div class="back"><b>환불 안내</b><p>${NOBACK} 만들기, 고치기, 미리보기를 무료로 해 볼 수 있으니 완성된 화면을 확인한 뒤 결제해 주세요.</p><p>${FIXBACK}</p><a href="/terms" target="_blank" rel="noopener">환불 기준 전체 보기</a></div>${agreed?'':checks(r)}${ownAddr?addrField('',''):''}<label>신청하는 분 성함<input name="signer" maxlength="30" required autocomplete="name" value="${h(E.doc.info.owner||'')}"></label><label class="tog"><input type="checkbox" required> 제작 내용과 금액에 동의합니다</label><label class="tog"><input type="checkbox" name="noback" required> 완성된 화면을 확인했고, 결제 후 단순 변심은 환불되지 않는 것에 동의합니다</label><div class="acts"><button type="button" data-close>취소</button><button class="go">${won(P.price)} ${got.card?'결제하기':'입금 신청'}</button></div></form>`)
  fixes(d,r);const addr=ownAddr&&bindAddr($('form',d),id,{fill:true,shop:E.doc.info.shop})
  $('form',d).onsubmit=async e=>{
   e.preventDefault();if(!agreed)r.keep=e.target.won?.value==='keep';const b=$('.go',d),was=b.textContent;b.disabled=true;if(addr){const a=await addr();if(!a)return b.disabled=false;r.addr=a}b.textContent='신청하는 중'
   try{const x=await send('site.order',r);if(x.order.price!==P.price)throw Error('금액이 바뀌었습니다. 다시 확인해 주세요.');await api('accept',{token:crypto.randomUUID(),id:x.order.receipt,version:x.order.version,price:x.order.price,signer:e.target.signer.value,consent:true});seen({...x.order,status:'입금 대기'});d.close();bank(x.order)}
   catch(x){toast(x.message);b.disabled=false;b.textContent=was}
  }
 }
 async function bank(o){
  if(got.card){await settle().catch(()=>{});return location.assign('/checkout.html?main='+encodeURIComponent(o.receipt))}
  const L=await api('list').catch(()=>({})),to=L.test?'시험용 화면입니다. 실제로 송금하지 마세요.':L.depositInfo||'입금 계좌는 담당자가 안내해 드립니다.'
  dialog(`<div class="dlg"><h2>입금을 기다리고 있어요</h2><dl class="bill"><div><dt>입금할 금액</dt><dd>${won(o.price)}</dd></div><div><dt>입금할 곳</dt><dd>${h(to)}</dd></div></dl><p>입금을 확인하면 <b>${h(orderLink(o).replace(/^https?:\/\//,''))}</b> 주소가 바로 열립니다. 그동안에도 내용은 계속 고칠 수 있습니다.</p><div class="acts"><a class="btnlike sub" href="/projects.html">신청 내역 보기</a><button type="button" class="go" data-close>확인</button></div></div>`)
 }
 // ---- 섹션 추가와 견본 교체
 function newSection(){
  if(E.doc.sections.length>=LIMITS.sections)return toast('섹션은 '+LIMITS.sections+'개까지 넣을 수 있습니다.')
  const list=Object.entries(blocks).filter(([k,b])=>k!=='hero'&&looks(E.doc.tpl.style,k).length&&!(b.once&&E.doc.sections.some(s=>s.type===k))),d=dialog(`<div class="dlg"><h2>섹션 추가</h2><p>고른 섹션 아래에 들어갑니다.</p><div class="opt">${list.map(([k,b])=>`<button type="button" data-k="${k}">${b.label}</button>`).join('')}</div></div>`)
  $('.opt',d).onclick=e=>{const k=e.target.dataset.k;if(!k)return;d.close();let n=2,sid=k;while(sec(sid))sid=k+n++;const at=E.doc.sections.findIndex(s=>s.id===E.sel);const title=k==='story'?'{shop|을} 소개합니다':k==='banner'?'궁금한 점은 편하게 물어보세요':blocks[k].label;commit(()=>E.doc.sections.splice(at<0?E.doc.sections.length-1:at+1,0,{id:sid,type:k,variant:looks(E.doc.tpl.style,k)[0],d:{...(blocks[k].fields.title?{title}:{one:{label:'{action}',to:'inquiry'},two:{label:'길찾기',to:'map'}}),...(k==='banner'?{cta:{label:'{action}',to:'inquiry'}}:{})}}));detail(sid)}
 }
 // 사진만, 문구만, 색만, 섹션 모양만 다시 고른다. 직접 고친 곳은 견주어 보고 그대로 둔다.
 async function again(part){
  endText();try{E.pkg??=E.tpl||E.doc.ref?.v&&referPackage(E.doc.ref)||(await api('site.template',{template:E.doc.tpl.id})).pkg}catch(x){return toast(x.message)}
  const next=renew(E.doc,part,{pack:pack(),pkg:E.pkg,keep:!E.free})
  if(!next)return toast(part==='shape'&&X?'이 견본은 구역 모양이 고정돼 있습니다. 구역을 숨기거나 전체 디자인을 바꿔 보세요.':part==='photos'?'이 견본에는 업종 사진 가운데 바꿀 수 있는 자리가 없습니다. 사진을 눌러 직접 바꿔 주세요.':'더 바꿀 조합이 없습니다.')
  if(commit(()=>{E.doc=next}))toast(PARTS[part]+' 바꿨습니다.','되돌리기',acts.undo)
 }
 // 전체 디자인만 바꾸기: 다른 견본, 참고 사이트, 일반 시안. 금액은 서버가 바뀐 시안으로 다시 정한다.
 function switchTpl(){
  if(view)return toast('보기 전용이라 바꿀 수 없습니다.');if(trial)return location.assign(trial.back)
  const now=E.doc.tpl.id,refer=!!E.doc.ref,all=templates.filter(t=>fits(pack(),t.id)),order=ranked(pack()),list=[...all].sort((a,b)=>(order.indexOf(a.id)+1||99)-(order.indexOf(b.id)+1||99)),lock=E.site.order&&!E.site.order.paid&&E.site.order.status==='입금 대기'
  if(lock)return toast('입금을 기다리는 동안에는 금액이 달라질 수 있어 디자인을 바꿀 수 없습니다. 신청 내역에서 입금 요청을 취소한 뒤 바꿔 주세요.')
  const d=dialog(`<div class="dlg"><h2>전체 디자인 바꾸기</h2><p>업체 정보와 사진, 품목은 새 디자인에도 옮겨 드립니다.</p><label class="tog"><input type="checkbox" data-move checked> 직접 고친 제목과 색도 옮기기</label>
  <form class="ref-in"><label>참고 사이트로 바꾸기 <small>총 ${won(PLANS.url.price)}, 기본 제작비 포함</small><input name="url" inputmode="url" autocapitalize="off" spellcheck="false" maxlength="300" placeholder="예: it49.kr"></label><button class="go">분석하기</button></form><div data-ref-out role="status"></div>
  ${refer?`<div class="acts" style="justify-content:flex-start"><button type="button" data-plain>일반 시안으로 돌아가기 · ${won(PLANS.sample.price)}</button></div>`:''}
  <h3 style="margin-top:20px">디자인 견본 <small style="font-weight:500">${won(PLANS.sample.price)}</small></h3><div class="tpls" style="margin-top:12px;grid-template-columns:1fr 1fr">${list.map(t=>`<button type="button" class="tpl" data-t="${h(t.id)}" ${t.id===now?'disabled':''}><figure>${thumb(t)}</figure><b>${h(t.title)}</b>${t.id===now?'<em>사용 중</em>':''}</button>`).join('')}</div></div>`)
  const run=async(act,x)=>{try{const keep=$('[data-move]',d).checked;await settle();const r=await api(act,{id,rev:E.rev,keep,...x});d.close();adopt(r);location.reload()}catch(e){toast(e.message)}}
  $('.tpls',d).onclick=e=>{const b=e.target.closest('[data-t]');if(b&&!b.disabled)run('site.switch',{template:b.dataset.t})}
  const plain=$('[data-plain]',d);if(plain)plain.onclick=()=>run('site.plain',{})
  $('.ref-in',d).onsubmit=async e=>{e.preventDefault();const f=e.target,b=$('button',f),out=$('[data-ref-out]',d),url=f.elements.url.value.trim();if(!url)return f.elements.url.focus();b.disabled=true;out.innerHTML='<p>사이트의 배치와 색을 읽고 있습니다.</p>'
   try{const r=await api('site.refer',{url});out.innerHTML=r.ok?`<div class="ok1"><b>${h(r.host)}에서 이런 특징을 참고합니다</b><dl class="feat">${r.features.map(([k,v])=>`<div><dt>${h(k)}</dt><dd>${h(v)}</dd></div>`).join('')}</dl><button type="button" class="go" data-use>이 디자인으로 바꾸기 · 총 ${won(PLANS.url.price)}</button></div>`:`<p class="hint">${h(r.why)} 지금 디자인과 금액은 그대로입니다.</p>`;const use=$('[data-use]',out);if(use)use.onclick=()=>run('site.design',{ref:r.key})}catch(x){out.innerHTML='';toast(x.message)}
   b.disabled=false}
 }
 // ---- 이벤트
 const acts={
  undo:()=>step(E.past,E.next),redo:()=>step(E.next,E.past),mode:()=>{E.mode=E.mode==='m'?'pc':'m';fit()},preview,publish,pay:()=>trial?publish():pay(),compare:()=>compareWith(E.live?'live':'base',E.live?'지금 게시 중인 화면':'처음 만든 화면'),
  hide:()=>commit(()=>{const s=sec(E.sel);if(s.hide)delete s.hide;else s.hide=true}),detail:()=>detail(E.sel),
  up:()=>shift(-1),down:()=>shift(1)
 }
 const shift=n=>{const i=E.doc.sections.findIndex(s=>s.id===E.sel),j=i+n;if(j<0||j>=E.doc.sections.length||!can(E.schema,E.doc.sections[j].id,'move'))return;commit(()=>{const X=E.doc.sections;X.splice(j,0,...X.splice(i,1))});mark(true)}
 const setMode=m=>{endText();$$('[data-xmode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.xmode===m));X?.setMode(m);Z.mode(m);if(m==='size')panel.classList.remove('open');if(!X){fd().documentElement.classList.toggle('gp-sizing',m==='size');mark()}}
 const click=async e=>{
  const t=e.target.closest('button');if(!t||t.closest('dialog'))return;const D=t.dataset
  if(D.a)return acts[D.a]?.();if(D.mode){E.mode=D.mode;return fit()}if(D.tab)return tab(D.tab,true)
  if('many' in D)return fillMany()
  if(D.xmode)return setMode(D.xmode);if(Z.click(t)||await O.click(t))return;if('szopen' in D){panel.classList.remove('open');return setMode('size')}if(X&&X.click(D))return
  if('shut' in D)return panel.classList.remove('open');if('out' in D){inner=null;return show()}
  if(D.sec)return detail(D.sec);if(D.hide){return commit(()=>{const s=sec(D.hide);if(s.hide)delete s.hide;else s.hide=true})}
  if('newsec' in D)return newSection();if(D.photo)return photoForm(D.photo,D.ratio);if(D.link)return linkForm(D.link);if(D.add)return rowForm(D.add)
  if(D.variant)return commit(()=>{sec(inner).variant=D.variant;if(E.doc.sz)E.doc.sz=dropSize(E.doc.sz,inner)})
  if('drop' in D){const sid=inner;inner=null;E.sel=null;commit(()=>{E.doc.sections=E.doc.sections.filter(s=>s.id!==sid)});return toast('섹션을 삭제했습니다.','되돌리기',acts.undo)}
  if(D.rm){const [k,i]=D.rm.split('.');commit(()=>E.doc.data[k].splice(+i,1));return toast('삭제했습니다.','되돌리기',acts.undo)}
  if(D.dup){const [k,i]=D.dup.split('.');if(E.doc.data[k].length>=LISTS[k].max)return toast('더 넣을 수 없습니다.');return commit(()=>E.doc.data[k].splice(+i+1,0,clone(E.doc.data[k][+i])))}
  if(D.color)return commit(()=>E.doc.theme.accent=D.color);if(D.font)return commit(()=>E.doc.theme.font=D.font)
  if('fromlogo' in D){try{const r=await rework(E.doc.logo.orig||E.doc.logo.src,'logo');commit(()=>E.doc.theme.accent=r.color)}catch(x){toast(x.message)}return}
  if(D.renew)return again(D.renew)
  if('switch' in D)return switchTpl()
  if(D.reset){if(!await ask('처음 상태로 되돌릴까요?',D.reset==='all'?'상품, 사진, 문구가 모두 처음 만든 상태로 돌아갑니다. 업체 정보와 이미 게시한 화면은 그대로입니다.':'섹션 순서, 문구, 메뉴, 색이 처음 상태로 돌아갑니다. 상품과 사진 목록은 그대로입니다.','되돌리기'))return;try{await settle();adopt(await api('site.reset',{id,mode:D.reset,rev:E.rev}),'처음 상태로 되돌렸습니다.')}catch(x){toast(x.message)}return}
  if('madd' in D)return commit(()=>{const s=E.doc.sections.find(s=>s.type!=='hero'&&!s.hide&&!E.doc.menu.some(m=>m.to===s.id))||E.doc.sections[1];E.doc.menu.push({label:blocks[s.type].label.slice(0,14),to:s.id})})
  if(D.mx)return commit(()=>E.doc.menu.splice(+D.mx,1))
  if(D.ver)return compareWith(/^\d+$/.test(D.ver)?+D.ver:D.ver,D.ver==='live'?'지금 게시 중인 화면':D.ver==='base'?'처음 만든 화면':D.ver+'번째 게시 화면',D.ver!=='base')
  if(D.ls){const l=t.closest('[data-lead]').dataset.lead;if(D.ls==='삭제'&&!await ask('이 문의를 삭제할까요?','연락처와 사진이 함께 지워지고 되돌릴 수 없습니다.','삭제'))return;api('site.lead',{id,lead:l,status:D.ls}).then(loadLeads).catch(x=>toast(x.message))}
 }
 app.onclick=click
 const input=e=>{
  if(O.input(e.target))return
  if(X&&X.input(e))return
  const t=e.target,p=t.dataset.f;if(t.type==='color')return
  if(p){const q=p.split('.');if(q[0]==='d'&&q[3]===primary(q[1])&&!t.value.trim())return;if(e.type==='input'&&q[2]==='url')return
   if(q[2]==='url'&&t.value.trim()&&!link(t.value,['youtube.com','youtu.be'])){toast('유튜브 주소를 확인해 주세요.');return}
   const now=fill(get(p)||'',words(E.doc));if(now!==t.value.trim())set(p,t.value,{key:p,soft:true,quiet:true})}
 }
 panel.addEventListener('change',e=>{if('keep' in e.target.dataset)E.free=!e.target.checked})
 panel.addEventListener('input',input)
 panel.addEventListener('change',e=>{
  const t=e.target,D=t.dataset;if(t.closest('[data-mem]')){commit(()=>{E.doc.mem={on:t.checked}});show();return}if(t.closest('[data-sales]')){commit(()=>{E.doc.pay=readSales(t,E.doc.pay,sales())});if(t.type==='checkbox')show();return}
  if(D.pop||X&&(D.x||'xlist' in D))return input(e);input(e)
  if(D.f){const q=D.f.split('.');if(q[0]==='d'&&q[3]===primary(q[1])){if(!t.value.trim()){t.value=fill(get(D.f)||'',words(E.doc));toast('이름은 비워 둘 수 없습니다.')}else{const s=t.closest('details')?.querySelector('summary span');if(s)s.textContent=t.value}}}
  if('list' in D){E.list=t.value;return show()}
  if('motion' in D)return commit(()=>E.doc.theme.motion=t.checked)
  if(t.type==='color')return commit(()=>E.doc.theme.accent=t.value)
  if(D.ml){if(!t.value.trim())return show();return commit(()=>E.doc.menu[+D.ml].label=t.value)}
  if(D.mt)return commit(()=>E.doc.menu[+D.mt].to=t.value)
  if(t.closest('[data-info]')){const k=t.name,v=t.value.trim(),bad=$('[data-bad]',t.closest('label')),ok=!v||cleanInfo({[k]:v})[k]!==undefined&&!(k==='registration'&&v.replace(/\D/g,'').length!==10)&&!(k==='phone'&&!/^\d{8,12}$/.test(v.replace(/\D/g,'')));bad.textContent=ok?'':'입력한 내용을 확인해 주세요.';bad.className=ok?'':'bad';if(ok)commit(()=>{if(v)E.doc.info[k]=v;else delete E.doc.info[k]},{quiet:true})}
 })
 function keys(e){
  if(!(e.ctrlKey||e.metaKey)||edit||/^(INPUT|TEXTAREA)$/.test(e.target.tagName))return
  const k=e.key.toLowerCase();if(k==='z'){e.preventDefault();e.shiftKey?acts.redo():acts.undo()}else if(k==='y'){e.preventDefault();acts.redo()}else if(k==='s'){e.preventDefault();flush()}
 }
 document.addEventListener('keydown',keys);stage.addEventListener('change',e=>Z.change(e.target))
 const online=()=>{if(E.dirty)later(10)},leave=e=>{if(E.dirty||E.saving||filming()){keep();e.preventDefault();e.returnValue=''}}
 addEventListener('online',online);addEventListener('beforeunload',leave);const ro=new ResizeObserver(fit);ro.observe(stage)
 const hidden=()=>{if(document.hidden){endText();if(E.dirty)flush()}};document.addEventListener('visibilitychange',hidden)
 if(got.tpl){E.tpl=got.tpl;X=originalEditor(E,got.tpl,{again:renewBox,room:roomBox,paper:paperBox,size:Z,sizeBox,many:manyBox,commit,photoForm,tab,show,toast,holder,panel,stage,fit:f=>fit(f),undo:()=>acts.undo(),base:async()=>(await api('site.version',{id,v:'base'})).doc,key:m=>keys({ctrlKey:true,key:m.key,shiftKey:m.shift,target:document.body,preventDefault(){}})});E.doc=X.fit(E.doc);stage.addEventListener('input',e=>{if(e.target.closest('.pop'))X.input(e)});stage.addEventListener('change',e=>{if(e.target.closest('.pop'))X.input(e)})}else bind()
 if(!trial)todo=todoBar($('.todo'),{id,list:todos,go:doTodo})
 fit();paint();show();if(['leads','ops'].includes(first))tab(first);if(first==='pay'&&!trial&&E.site.order&&!E.site.order.paid)pay() // 운영 화면의 ‘결제하기’에서 바로 온다
 if(!view)try{const b=JSON.parse(localStorage.getItem(KEY)||'null');if(b&&JSON.stringify(b.doc)!==JSON.stringify(E.doc))toast('이 기기에 저장하지 못한 내용이 있습니다.','불러오기',()=>{const d=norm(b.doc);commit(()=>{E.doc=d});paint();show()},15000);else drop()}catch{}
 return {async close(){
  endText();try{if(E.dirty||E.saving)await settle()}catch(e){if(!await ask('저장하지 못한 내용이 있습니다','이 기기에는 보관했습니다. 이 화면을 나갈까요?','나가기')){history.replaceState(null,'',trial?trial.hash||'#/try/'+trial.tpl:'#/edit/'+id);return false}}
  E.gone=true;stopFilm();uploadTo('');document.removeEventListener('gp-room',onRoom);document.removeEventListener('gp-full',plans);clearInterval(E.tick);todo?.stop();X?.close();clearTimeout(E.timer);app.onclick=null;document.removeEventListener('keydown',keys);document.removeEventListener('visibilitychange',hidden);removeEventListener('online',online);removeEventListener('beforeunload',leave);ro.disconnect();$$('dialog').forEach(d=>d.close());return true
 }}
}
