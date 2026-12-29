// 원본 견본 편집. 화면은 견본 원본을 격리된 창에서 그대로 실행하고, 고객은 글자·사진·목록·금액·색만 바꾼다.
// 저장, 게시, 문의함, 기록, 사진 자르기는 edit.mjs 것을 함께 쓴다.
import {$,$$,h,ic,url,photoData,putPhoto} from './kit.mjs'
import {fill,INFO} from '../model.mjs'
import {fit,reviewOrig} from '../orig-model.mjs'
import {laptopMaker} from './laptop.mjs'
import {nailMaker} from './nails.mjs'
import {naming} from '../orig-names.mjs'
import {stockUrl} from '../photos.mjs'
import {tradeOf} from '../trade.mjs'
import {payFor} from '../pay-hooks.mjs'
import {FACES,faceCss,ordCss} from '../extra.mjs'
import {film} from './film.mjs'
import {render,textOf,rowsOf,say,words,hideCss,colors} from '../orig-render.mjs'
const clone=v=>structuredClone(v),PIC=v=>v&&typeof v==='object'&&typeof v.src==='string',J=a=>h(JSON.stringify(a)),flatText=v=>String(v||'').replace(/\s+/g,' ').trim()
const INFO_ONLY=/^\s*\{(shop|phone|address|hours|closed|registration|owner|email)\}\s*$/
export const ORIG_TABS=[['text','list','문구'],['lists','box','목록'],['photos','pic','사진'],['design','paint','디자인'],['info','shop','업체 정보'],['ops','bell','운영'],['leads','mail','문의함'],['history','hist','기록']]
export function originalEditor(E,tpl,T){
 // T: edit.mjs 가 넘기는 도구 {commit,photoForm,tab,show,toast,holder,panel,swap,stage}
 // 상품, 객실, 매물처럼 이름이 있는 큰 목록을 먼저 보여 준다
 const lists=Object.keys(tpl.l).filter(k=>!tpl.l[k].nails).sort((a,b)=>(tpl.l[a].main===undefined)-(tpl.l[b].main===undefined)),X={tpl,list:lists[0]||'#n',zone:null,y:0,mode:'edit',busy:0}
 let N=null
 const names=()=>{if(!N){N=naming(tpl,E.doc);setTimeout(()=>{N=null},0)}return N} // 한 번 그리는 동안만 기억한다
 let win=null,seq=0,pop=null,late=0
 const post=m=>win?.contentWindow?.postMessage(m,'*'),W=()=>words(E.doc.info)
 X.fit=d=>fit(d,tpl);X.post=post
 // ---- 화면 그리기: 새 창을 뒤에서 다 그린 뒤 바꿔 끼워 깜빡임을 줄인다.
 const pics=doc=>[...new Set(JSON.stringify([doc.i,doc.l,doc.clip]).match(/img-[a-f0-9]{64}/g)||[])]
 X.data={}
 const load=async doc=>{await Promise.all(pics(doc).map(async k=>{X.data[k]??=await photoData(k).catch(()=>'')}));return k=>X.data[k]||''}
 X.page=async(doc,o={})=>render(o.tpl||tpl,doc,{film,image:await load(doc),pay:payFor(o.tpl||tpl,doc,tradeOf(doc.ind),{edit:1,base:location.origin}),terms:location.origin+'/shop-terms.html',...o})
 X.paint=async()=>{
  clearTimeout(late);const me=++seq,keep=T.size.keep(),html=await X.page(E.doc,{edit:1,calm:1});if(me!==seq)return
  const f=document.createElement('iframe');f.className='frame';f.title='편집 화면';f.setAttribute('sandbox','allow-scripts allow-forms');f.style.cssText=win?win.style.cssText+';position:absolute;left:0;top:0;opacity:0;pointer-events:none':'';f.srcdoc=html;T.holder.append(f);T.fit(f)
  await new Promise(r=>{const on=e=>{if(e.source===f.contentWindow&&e.data?.gp==='ready'){removeEventListener('message',on);r()}};addEventListener('message',on);setTimeout(()=>{removeEventListener('message',on);r()},6000)})
  if(me!==seq){f.remove();return}
  const old=win;win=f;post({gp:'mode',mode:X.mode});post({gp:'scroll',y:X.y});post({gp:'size-mode',mode:X.mode});post({gp:'order'});if(keep||X.mode==='size')T.size.data({keep});f.style.position='';f.style.opacity='';f.style.pointerEvents='';old?.remove();$$('.frame',T.holder).forEach(x=>{if(x!==f)x.remove()});T.fit(f)
 }
 const later=(ms=700)=>{clearTimeout(late);late=setTimeout(X.paint,ms)}
 X.later=later
 // ---- 값의 위치: ["t",자리] ["i",자리] ["n",자리] ["c",색] ["l",목록,줄,칸,…]
 X.spot=(path,write)=>{
  const [k,a,...r]=JSON.parse(path);if(k==='t'||k==='i'||k==='n')return [E.doc[k],a];if(k==='c')return [E.doc.theme.c,a]
  let o=write?(E.doc.l[a]??=clone(tpl.l[a].rows)):(E.doc.l[a]||tpl.l[a].rows);for(const x of r.slice(0,-1)){if(write&&o[x]===undefined)o[x]=typeof x==='number'?{}:{};o=o?.[x]??{}}return [o,r.at(-1)]
 }
 const shapeOf=path=>{const [k,a,...r]=JSON.parse(path);if(k==='i')return {t:'img',...tpl.i[a],label:names().pic(a)};if(k!=='l')return {};if(r.at(-1)==='$pic')return {t:'img',label:tpl.l[a].pic};let s=tpl.l[a],c;for(const x of r.slice(1)){if(s.t==='rows'&&typeof x==='number')continue;c=s.f?.find(f=>String(f[0])===String(x));if(!c)break;s=c[2]}return {...s,label:(names().auto?s.t==='img'?'사진':'':c?.[1])||names().list(a)}}
 X.spec=path=>{const s=shapeOf(path);return {label:s.label||'사진',ratio:X.ratio?.[path]||'4/3',min:[1200,900]}}
 // 견본에 {상호} 자리가 있던 문구는 고객이 고쳐도 상호가 따라 바뀌게 되돌려 넣는다.
 const token=(def,v)=>{let out=v;for(const m of String(def).match(/\{[a-zA-Z]+(?:\|[가-힣]{1,2})?\}/g)||[]){const x=fill(m,W());if(x&&out.includes(x))out=out.replace(x,()=>m)}return out}
 const shown=v=>say(String(v??''),W())
 // ---- 입력 칸
 const label=(l,s)=>h(l||'내용')+(s.unit&&(!names().auto||/^(만?원|%|초|분|시간)$/.test(s.unit))?` <small>${h(s.unit)}</small>`:'')
 const mine=v=>PIC(v)&&!/^media:/.test(v.src)
 const picBox=(path,v,s,l)=>{const u=PIC(v)?X.data[v.src]||url(v.src):typeof v==='string'?(s.base&&!/^[/h]/.test(v)?s.base+v+(s.ext||''):v):'';return `<div class="px"><button type="button" class="pb" data-photo="${J(path)}"><i style="${u?`background-image:url('${h(u)}')`:''}"></i><span>${h(l||'사진')}<small class="${mine(v)?'':'warn'}">${mine(v)?'내 사진':PIC(v)?'예시 사진':'견본 사진'}</small></span></button></div>`}
 const input=(path,v,s,l)=>{
  const x=`data-x="${J(path)}"`
  if(s.made||s.t==='fig'||s.t==='figs')return ''
  if(s.t==='img')return picBox(path,v,s,l)
  if(s.t==='num')return `<label>${label(l,s)}<input ${x} data-k="num" inputmode="decimal" value="${v===undefined?'':h(typeof v==='number'&&s.unit!=='년'?v.toLocaleString('en-US'):v)}"></label>`
  if(s.t==='bool')return `<label class="tog"><input type="checkbox" ${x} data-k="bool" ${v?'checked':''}> ${h(l||'사용')}</label>`
  if(s.t==='color')return `<label>${label(l,s)}<input type="color" ${x} data-k="color" value="${h(v||'#000000')}"></label>`
  if(s.t==='date')return `<label>${label(l,s)}<input type="date" ${x} data-k="text" value="${h(v||'')}"></label>`
  if(s.t==='nums')return `<label>${label(l,s)}<input ${x} data-k="nums" value="${h((v||[]).join(', '))}"><small>${h(s.hint||'쉼표로 나눠 적습니다')}</small></label>`
  if(s.opts)return `<label>${label(l,s)}<select ${x} data-k="text">${s.opts.map(([a,b])=>`<option value="${h(a)}" ${a===v?'selected':''}>${h(b)}</option>`).join('')}</select></label>`
  if(s.t==='strs')return `<label>${label(l,s)}<textarea ${x} data-k="strs" rows="${Math.min(8,Math.max(2,(v||[]).length+1))}">${h((v||[]).map(shown).join('\n'))}</textarea></label>`
  if(s.t==='tuple'||s.t==='obj')return s.f.map(([k,n,q])=>q.t==='id'||names().auto&&v?.[k]===undefined?'':input([...path,k],v?.[k],q,names().inner(n,q)||l)).join('')
  if(s.t==='rows')return `<fieldset class="sub"><legend>${h(l||'항목')}</legend>${(v||[]).map((r,i)=>`<div class="sr">${s.f.map(([k,n,q])=>q.t==='id'||names().auto&&r[k]===undefined?'':input([...path,i,k],r[k],q,names().inner(n,q)||(s.kind==='s'?l:''))).join('')}${(v||[]).length>1?`<button type="button" class="link bad" data-srm="${J([...path,i])}">빼기</button>`:''}</div>`).join('')}<button type="button" class="link" data-sadd="${J(path)}">더하기</button></fieldset>`
  if(s.ref&&tpl.l[s.ref])return `<label>${label(l,s)}<select ${x} data-k="text">${[...new Set([...rowsOf(tpl,E.doc,s.ref).map(r=>shown(r[0])),shown(v)])].filter(Boolean).map(o=>`<option ${o===shown(v)?'selected':''}>${h(o)}</option>`).join('')}</select></label>`
  const t=shown(v),m=s.max||s.m||200;return `<label>${label(l,s)}${m>54||/\n/.test(t)||s.lines?`<textarea ${x} data-k="text" maxlength="${m}" rows="${Math.min(7,Math.max(2,Math.ceil(t.length/28)))}">${h(t)}</textarea>`:`<input ${x} data-k="text" maxlength="${m}" value="${h(t)}">`}</label>`
 }
 // ---- 목록 한 줄
 const lapBox=(k,i,r)=>{const u=PIC(r.thumb)?X.data[r.thumb.src]||url(r.thumb.src):r.thumb;return `<div class="px"><button type="button" class="pb" data-lap="${J([k,i])}"><i style="background-image:url('${h(u)}')"></i><span>노트북 사진으로 3D 만들기<small class="${PIC(r.deck)?'':'warn'}">${PIC(r.deck)?'내 사진':'견본 사진'}</small></span></button></div>`}
 // 손 사진을 바꾼 네일 견본에서만 손톱 자리를 맞춘다. 견본 사진은 자리가 이미 맞아 있다.
 const handOf=k=>!E.doc.auto&&PIC(E.doc.i[tpl.l[k].nails])?E.doc.i[tpl.l[k].nails]:null,seated=k=>(E.doc.l[k]||[]).some(r=>r.q)
 const nailBox=k=>{const v=handOf(k);return v?`<div class="px"><button type="button" class="pb" data-nails="${h(k)}"><i style="background-image:url('${h(X.data[v.src]||url(v.src))}')"></i><span>손톱 자리 맞추기<small class="${seated(k)?'':'warn'}">${seated(k)?'맞춤':'맞춰야 이 손 사진이 나옵니다'}</small></span></button></div>`:''}
 const nameOf=(k,r,i)=>{const L=tpl.l[k],c=L.main??L.f.find(([,,s])=>s.t==='text')?.[0];return shown(typeof r[c]==='string'?r[c]:'').replace(/\n/g,' ').slice(0,40)||(L.f.find(([,,s])=>s.t==='date')?r[0]:'')||(i+1)+'번째'}
 const thumbOf=(k,r)=>{const L=tpl.l[k];if(L.pic)return PIC(r.$pic)?X.data[r.$pic.src]||url(r.$pic.src):'';const find=(f,o)=>{for(const [c,,s] of f){if(s.t==='img'){const v=o?.[c];if(PIC(v))return X.data[v.src]||url(v.src);if(typeof v==='string')return s.base&&!/^[/h]/.test(v)?s.base+v+(s.ext||''):v}if(s.t==='rows'&&o?.[c]?.[0]){const u=find(s.f,o[c][0]);if(u)return u}}return ''};return find(L.f,r)}
 // 자동으로 채운 문서는 쓰지 않는 칸을 빼고, 같은 값이 들어가는 칸은 하나만 보여 준다.
 const fieldsOf=(k,r)=>{const L=tpl.l[k],Q=names(),j=r.$||0,m=Q.rule(k,j)||{},twin=new Set(Object.values(Q.twins(k,j,r)).flat().map(String)),used={};return L.f.filter(([c,,s])=>s.t!=='id'&&!twin.has(String(c))).map(([c,n,s])=>[c,Q.field(k,m[c],n,s,r[c]),s]).filter(([,n])=>n!==null).map(([c,n,s])=>{const x=Q.auto?(used[n]=(used[n]||0)+1):1;return [c,x>1?n+' '+x:n,s]})}
 const rowBody=(k,i,r)=>{const L=tpl.l[k],R=E.doc.l[k]||L.rows;return `${L.laptop?lapBox(k,i,r):''}${L.pic?picBox(['l',k,i,'$pic'],r.$pic,{},L.pic):''}${fieldsOf(k,r).map(([c,n,s])=>input(['l',k,i,c],r[c]??(names().auto?undefined:L.rows[r.$]?.[c]),s,n)).join('')}${L.fix?'':`<div class="acts"><button type="button" data-xdup="${J([k,i])}">복제</button>${R.length>Math.max(1,L.min||0)||!L.rows.length?`<button type="button" class="bad" data-xrm="${J([k,i])}">삭제</button>`:''}</div>`}`}
 const nums=()=>Object.entries(tpl.n).filter(([,s])=>!s.g).map(([q,s])=>[q,s,names().num(q)]).filter(x=>x[2]!==null)
 const listBody=k=>{
  if(k==='#n')return nums().map(([q,s,n])=>input(['n',q],E.doc.n[q]??s.v,{t:'num'},n)).join('')||'<p>이 견본에는 따로 계산하는 금액이 없습니다.</p>'
  const L=tpl.l[k],R=E.doc.l[k]||L.rows
  return `${L.hint?`<p class="hint">${h(L.hint)}</p>`:''}${L.fix?'<p class="hint">화면 모양과 묶여 있어 개수와 순서는 고정입니다. 내용은 바꿀 수 있습니다.</p>':''}<ul class="rows" ${L.fix||R.length<2?'':`data-sort="x:${h(k)}"`}>${R.map((r,i)=>{const u=thumbOf(k,r);return `<li data-i="${i}">${L.fix||R.length<2?'':`<button type="button" class="grip" aria-label="${h(nameOf(k,r,i))} 순서 바꾸기">⋮⋮</button>`}<details class="item"><summary>${u?`<i class="th" style="background-image:url('${h(u)}')"></i>`:''}<span>${h(nameOf(k,r,i))}</span></summary><div class="in">${rowBody(k,i,r)}</div></details></li>`}).join('')}</ul>${L.fix||R.length>=L.max?'':`<button type="button" class="go" data-xadd="${h(k)}">${h(names().auto?'항목':L.label)} 추가</button>`}`
 }
 const listsOf=z=>Object.entries(tpl.l).filter(([k,L])=>L.s===z&&!L.nails&&names().listOn(k))
 const texts=z=>Object.entries(tpl.t).filter(([,s])=>!s.a&&!s.off&&!s.blank&&!s.g&&(s.s??-1)===z&&!INFO_ONLY.test(s.v)&&!(s.j&&z<0&&[...s.v].length<4)&&!(s.tiny))
 const textField=([k,s])=>input(['t',k],textOf(tpl,E.doc,k),{t:'text',max:s.m+20,lines:s.lines},s.n||(s.h?'제목':[...s.v].length>40?'본문':'문구'))
 const zoneBody=i=>{const T=texts(i),L=listsOf(i);return `${L.map(([k,l])=>`<button type="button" class="link" data-golist="${h(k)}">${h(names().auto?names().kind(k):l.label)} 고치기</button>`).join('')}${T.map(textField).join('')}`||'<p class="hint">이 구역의 글자는 업체 정보에서 자동으로 들어갑니다.</p>'}
 // 구역에 딸리지 않은 묶음(영상 위 문구, 작업과 가격 등)
 const loose=()=>{const K=Object.entries(tpl.l).filter(([k,L])=>!(L.s>=0)&&!L.nails&&L.rows.length&&L.f.some(([,,s])=>s.t!=='id')&&names().listOn(k));return K.length?`<div class="loose">${K.map(([k,L])=>`<button type="button" data-golist="${h(k)}">${h(names().list(k))} <small>${(E.doc.l[k]||L.rows).length}</small></button>`).join('')}</div>`:''}
 // 바꿀 수 있는 사진 자리 [위치, 지금 값, 모양, 이름, 구역]. 화면에 나오는 순서대로 준다.
 const where=L=>L.s>=0?L.s:L.main===undefined?99:2 // 구역이 적혀 있지 않은 큰 상품 목록은 첫 화면 바로 다음으로 본다
 X.slots=()=>{
  const out=[];for(const [k,s] of Object.entries(tpl.i).sort((a,b)=>(a[1].s??99)-(b[1].s??99)))if(!s.g&&!(s.off===1||s.off&&!E.doc.auto)&&!(s.s>=0&&E.doc.hide.includes(s.s)))out.push([['i',k],E.doc.i[k]??s.v,s,names().pic(k),/^첫 화면/.test(names().pic(k))?-1:s.s??99])
  const go=(k,L,r,i,f,path,o,name)=>{for(const [c,n,s] of f)if(s.made||names().auto&&o?.[c]===undefined)continue;else if(s.t==='img')out.push([[...path,c],o?.[c],s,name+(n&&n!=='사진'&&!names().auto?' · '+n:''),where(L)]);else if(s.t==='rows')(o?.[c]||[]).forEach((x,j)=>go(k,L,r,i,s.f,[...path,c,j],x,name+' '+(j+1)))}
  for(const [k,L] of Object.entries(tpl.l))if(names().listOn(k)&&names().zoneOn(L.s))(E.doc.l[k]||L.rows).forEach((r,i)=>{const n=nameOf(k,r,i);if(L.pic)out.push([['l',k,i,'$pic'],r.$pic,{},n,where(L)]);go(k,L,r,i,L.f,['l',k,i],r,n)})
  return out
 }
 // 아직 내 사진이 아닌 자리. 화면 위쪽 구역부터, 같은 구역에서는 큰 사진 다음에 목록 사진 순서로 채운다.
 X.blank=()=>X.slots().map((x,i)=>[x,i]).filter(([[,v]])=>!mine(v)).sort(([a,i],[b,j])=>a[4]-b[4]||i-j).map(([[p,,,l]])=>({path:JSON.stringify(p),label:l}))
 // ---- 구역 순서: 화면이 알려 준 묶음(X.turn) 안에서 보이는 순서만 바꾼다.
 const seen=i=>{const s=tpl.s[i];return (texts(i).length+listsOf(i).length||!s.lock)&&names().zoneOn(i)}
 const turnable=()=>new Set(X.turn?.ok?X.turn.list.filter(x=>x.m&&(x.z<0||tpl.s[x.z]&&seen(x.z)&&(!x.h||E.doc.hide.includes(x.z)))).map(x=>x.z):[])
 const nowOrder=()=>E.doc.ord?.q===X.turn?.q&&E.doc.ord?.o.length===X.turn?.n?E.doc.ord.o:Array.from({length:X.turn?.n||0},(_,i)=>i+1)
 const zones=()=>{const all=tpl.s.map((_,i)=>i).filter(seen),R=turnable();if(R.size<2)return all;const kOf=new Map(X.turn.list.map(x=>[x.z,x.k]));for(const x of X.turn.list)if(x.z<0){let i=-1;all.forEach((z,j)=>{if(kOf.has(z)&&kOf.get(z)<x.k)i=j});if(i<0)i=all.findIndex(z=>kOf.has(z))-1;all.splice(i+1,0,x.z)}const at=new Map(X.turn.list.map(x=>[x.k,x.z])),V=nowOrder().map(k=>at.get(k)).filter(z=>R.has(z));return all.map(z=>R.has(z)?V.shift():z)}
 function moveZone(a,b){
  const D=zones(),R=turnable(),z=D[a];if(!R.has(z))return T.show();const V=D.filter(x=>R.has(x)),from=V.indexOf(z);let to=D.slice(0,b+(b>a?1:0)).filter(x=>R.has(x)&&x!==z).length;V.splice(from,1);V.splice(to,0,z)
  const k=new Map(X.turn.list.map(x=>[x.z,x.k])),M=new Set([...R].map(x=>k.get(x))),o=nowOrder().map(n=>M.has(n)?k.get(V.shift()):n)
  T.commit(d=>{d.ord={q:X.turn.q,o}},{drawn:true});post({gp:'css',id:'gp-ord',css:ordCss(E.doc.ord)});post(z<0?{gp:'child',q:X.turn.q,k:-z}:{gp:'zone',i:z})
 }
 X.P={
  text(){
   const R=turnable(),can=R.size>1;return `<h2>문구</h2><p>화면에서 글자를 눌러도 바로 고칠 수 있습니다. ${can?'왼쪽 손잡이를 끌어 구역 순서를 바꾸고, ':''}눈 모양으로 구역을 숨깁니다.</p>${!can&&X.turn!==undefined?'<p class="hint">이 견본은 옆으로 넘기는 화면이라 구역 순서가 고정돼 있습니다.</p>':''}${loose()}<ul class="rows zs" ${can?'data-sort="x:#z"':''}>${zones().map((i,at)=>{if(i<0)return `<li data-i="${at}"><button type="button" class="grip" aria-label="순서 바꾸기">⋮⋮</button><span class="nm">${h(String(X.turn.list.find(x=>x.z===i)?.n||'사진과 글').slice(0,24))}</span></li>`;const s=tpl.s[i],off=E.doc.hide.includes(i),n=texts(i).length+listsOf(i).length;return `<li class="${off?'hid':''}" data-i="${at}">${R.has(i)?`<button type="button" class="grip" aria-label="${h(names().zone(i))} 순서 바꾸기">⋮⋮</button>`:can?'<span class="grip"></span>':''}<details class="item" data-zone="${i}" ${X.zone===i?'open':''}><summary><span>${h(names().zone(i))}</span><small>${off?'숨김':''}</small></summary><div class="in">${zoneBody(i)}</div></details>${s.lock?'':ic(off?'off':'eye',names().zone(i)+(off?' 보이기':' 숨기기'),`data-zhide="${i}"`)}</li>`}).join('')}${texts(-1).length?`<li><details class="item" data-zone="-1" ${X.zone===-1?'open':''}><summary><span>버튼과 안내 문구</span></summary><div class="in">${texts(-1).map(textField).join('')}</div></details></li>`:''}</ul>`
  },
  lists(){
   const money=nums().length>0,K=lists.filter(k=>tpl.l[k].f.some(([,,s])=>s.t!=='id')&&names().listOn(k)&&names().zoneOn(tpl.l[k].s));if(X.list!=='#n'&&!K.includes(X.list))X.list=K[0]||'#n'
   if(!K.length&&!money)return '<h2>목록</h2><p>이 견본에는 목록이 없습니다. 문구 메뉴에서 고쳐 주세요.</p>'
   return `<h2>목록</h2><p>이름과 가격을 여기서 고치면 화면 곳곳에 함께 반영됩니다.</p><label>고칠 내용<select data-xlist>${K.map(k=>`<option value="${h(k)}" ${k===X.list?'selected':''}>${h(names().list(k))} (${(E.doc.l[k]||tpl.l[k].rows).length})</option>`).join('')}${money?`<option value="#n" ${X.list==='#n'?'selected':''}>금액과 할인 규칙</option>`:''}</select></label><div style="margin-top:14px">${listBody(X.list)}</div>`
  },
  photos(){
   const out=X.slots()
   return `<h2>사진</h2><p>누르면 바꿀 수 있습니다. 원본은 따로 보관하므로 언제든 되돌립니다.</p>${T.room()}${out.length>1?T.many():''}<div class="pics">${Object.entries(tpl.l).filter(([,L])=>L.laptop).map(([k,L])=>(E.doc.l[k]||L.rows).map((r,i)=>lapBox(k,i,r).replace('노트북 사진으로 3D 만들기','3D · '+h(nameOf(k,r,i)))).join('')).join('')}${Object.keys(tpl.l).filter(k=>tpl.l[k].nails).map(nailBox).join('')}${out.map(([p,v,s,l])=>picBox(p,v,s,l)).join('')||'<p>바꿀 수 있는 사진이 없습니다.</p>'}</div>`
  },
  design(){
   const C=Object.entries(tpl.c),now=colors(tpl,E.doc);return `<h2>디자인</h2>${T.paper()}<hr class="sep">${T.again()}${T.sizeBox()}<hr class="sep"><h3>글꼴</h3><div class="opt">${[['','원래 글꼴'],...Object.entries(FACES).map(([k,f])=>[k,f.label])].map(([k,l])=>`<button type="button" data-face="${k}" aria-pressed="${(E.doc.theme.f||'')===k}">${l}</button>`).join('')}</div><hr class="sep"><h3>색 하나씩 고르기</h3><p class="hint">견본의 배치와 움직임은 그대로 두고 색만 바꿉니다.</p>${C.length?`<div class="cs">${C.map(([k,s])=>`<label class="cr"><input type="color" data-x="${J(['c',k])}" data-k="color" value="${h(now[k]||s.v)}"><span>${h(s.label)}</span>${E.doc.theme.c[k]?`<button type="button" class="link" data-cback="${h(k)}">원래대로</button>`:''}</label>`).join('')}</div>`:'<p class="hint">이 견본은 색이 사진과 묶여 있어 따로 바꾸지 않습니다.</p>'}${X.film?.()||''}<hr class="sep"><h3>처음 상태로</h3><div class="acts"><button type="button" data-reset="design">문구와 색만</button><button type="button" class="bad" data-reset="all">내용까지 전부</button></div>`
  }
 }
 // ---- 화면에서 누른 자리 찾기
 const same=(a,b)=>flatText(a)===flatText(b)
 function findText(m){
  if(m.key&&tpl.t[m.key]){const s=tpl.t[m.key];if(s.g&&tpl.l[s.g[0]])return row(m,s.g[0],s.g[1],s.g[2]);if(INFO_ONLY.test(s.v)&&E.doc.t[m.key]===undefined)return {info:INFO_ONLY.exec(s.v)[1]};return {t:m.key}}
  const T=m.text,F=m.full,hits=[],add=(w,o)=>hits.push([w,o]),near=s=>s===m.zone?3:0
  for(const [k,L] of Object.entries(tpl.l)){if(L.nails)continue;const R=E.doc.l[k]||L.rows;R.forEach((r,i)=>{const go=(f,o,top)=>{for(const [c,,s] of f){const v=o?.[c];if(v===undefined)continue;const q=top??c;if(s.t==='text'){const x=flatText(shown(v));if(!x)continue;if(x===T||x===flatText(F))add(20+near(L.s),{l:k,i,c:q});else if(x.length>1&&T.includes(x))add((x.length>2?6:2)+x.length/40+near(L.s),{l:k,i,c:q})}else if(s.t==='num'&&v>=100&&T.includes(v.toLocaleString('en-US')))add(8+near(L.s),{l:k,i,c:q});else if(s.t==='num'&&T===String(v))add(5+near(L.s),{l:k,i,c:q});else if(s.t==='nums'&&Array.isArray(v)&&v.some(x=>x>=100&&T.includes(x.toLocaleString('en-US'))))add(8+near(L.s),{l:k,i,c:q});else if(s.t==='strs'&&v.some(x=>same(shown(x).replace(/^!/,''),T)))add(18+near(L.s),{l:k,i,c:q});else if(s.f&&Array.isArray(v))v.forEach(x=>go(s.f,x,q));else if(s.f)go(s.f,v,q)}};go(L.f,r);for(const [a,,A] of L.f)if(A.t==='num'&&typeof r[a]==='number')for(const [b,,B] of L.f)if(B.t==='text'&&typeof r[b]==='string'&&r[b]&&T===flatText(r[a].toLocaleString('en-US')+shown(r[b])))add(12+near(L.s),{l:k,i,c:a})})}
  for(const [k,s] of Object.entries(tpl.t)){if(s.a||s.off||s.blank)continue;const x=flatText(shown(textOf(tpl,E.doc,k)));if(!x)continue;if(x===T||x===flatText(F))add((s.j?19:17)+near(s.s),{t:k});else if(s.j&&x.length>1&&T.includes(x))add(4+x.length/30+near(s.s),{t:k})}
  // 따로 두는 금액과 숫자. 작은 숫자는 같은 구역에 있을 때만 맞는 것으로 본다.
  for(const [k,s] of Object.entries(tpl.n)){if(s.g||names().num(k)===null)continue;const v=E.doc.n[k]??s.v,w=v.toLocaleString('en-US');if(v>=1000&&T.includes(w)||v>=10000&&T===v/10000+'만')add(7+near(s.s),{n:k});else if((T===w||T===String(v))&&s.s===m.zone)add(6,{n:k})}
  hits.sort((a,b)=>b[0]-a[0]);if(hits.length)return found(hits[0][1])
  for(const k of ['shop','phone','address','hours','registration','owner','email'])if(E.doc.info[k]&&T.includes(E.doc.info[k]))return {info:k}
  // 누른 낱말만으로 모르면 감싼 글 전체로 찾는다. 낱말마다 쪼개 움직이는 문장이 여기서 잡힌다.
  const sq=v=>String(v||'').replace(/\s+/g,'')
  for(const U of (m.up||[]).slice(1)){const u=sq(U);if(u.length<4)continue
   for(const [k,s] of Object.entries(tpl.t))if(!s.a&&!s.off&&!s.blank&&sq(shown(textOf(tpl,E.doc,k)))===u)return found({t:k})
   for(const [k,L] of Object.entries(tpl.l)){const R=E.doc.l[k]||L.rows;for(let i=0;i<R.length;i++)for(const [c,,s] of L.f)if(s.t==='text'&&typeof R[i][c]==='string'&&sq(shown(R[i][c]))===u)return {l:k,i,c}}
  }
  // 할인가, 총비용처럼 계산된 값은 그 상품의 칸을 연다.
  if(T.length>2&&/[\da-zA-Z가-힣]/.test(T))for(const U of m.up||[]){
   let best=null;for(const [k,L] of Object.entries(tpl.l)){if(L.main===undefined||!names().listOn(k))continue;const R=E.doc.l[k]||L.rows,at=R.map((r,i)=>[flatText(shown(r[L.main])),i]).filter(([x])=>x.length>1&&U.includes(x)).sort((a,b)=>b[0].length-a[0].length);if(at.length&&!at.slice(1).some(([x])=>!at[0][0].includes(x))&&(!best||at[0][0].length>best[0]))best=[at[0][0].length,{l:k,i:at[0][1],c:(L.f.find(([,,s])=>s.t==='num'||s.t==='nums')||[])[0]}]}
   if(best)return best[1]
  }
  const g=m.card&&tpl.g?.[m.card.g]?.l;if(g)return row(m,g,-1)
  const say={주소:'address','지도 보기':'address','오시는 길':'address',영업시간:'hours',운영시간:'hours',전화:'phone',전화하기:'phone',고객센터:'phone'}[T];return say?{info:say}:null
 }
 // 목록에 속한 글이면 그 줄을 연다.
 const found=f=>{const g=f.t&&tpl.t[f.t].g;if(g&&tpl.l[g[0]]){const R=E.doc.l[g[0]]||tpl.l[g[0]].rows,i=R.findIndex(x=>x.$===g[1]&&!x.$c);return {l:g[0],i:Math.max(0,i),c:g[2]}}return f}
 const row=(m,k,r,c)=>{const R=E.doc.l[k]||tpl.l[k].rows,g=m.card&&tpl.g?.[m.card.g]?.l===k?m.card.i:-1,i=g>=0&&g<R.length?g:Math.max(0,R.findIndex(x=>x.$===r&&!x.$c));return {l:k,i,c}}
 function findPic(p,m){
  if(p.key&&tpl.i[p.key]){const s=tpl.i[p.key];if(s.g){const o=row(m,s.g[0],s.g[1],s.g[2]);return ['l',o.l,o.i,o.c]}return ['i',p.key]}
  const u=p.src||'',is=(v,s)=>PIC(v)?X.data[v.src]===u:typeof v==='string'&&(v===u||(s.base||'')+v+(s.ext||'')===u);if(!u)return null
  for(const [k,s] of Object.entries(tpl.i))if(is(E.doc.i[k]??s.v,s))return ['i',k]
  let out=null;for(const [k,L] of Object.entries(tpl.l))(E.doc.l[k]||L.rows).forEach((r,i)=>{if(out)return;if(L.pic&&PIC(r.$pic)&&is(r.$pic,{}))out=['l',k,i,'$pic'];const go=(f,o,path)=>{for(const [c,,s] of f){if(out)return;if(s.t==='img'&&is(o?.[c],s))out=[...path,c];else if(s.t==='rows')(o?.[c]||[]).forEach((x,j)=>go(s.f,x,[...path,c,j]))}};go(L.f,r,['l',k,i])})
  if(!out){const m2=/-(\d+)\.webp$|\/[tb](\d+)\.webp$/.exec(u);if(m2)for(const [k,L] of Object.entries(tpl.l))if(L.pic){const n=+(m2[1]??m2[2]),i=(E.doc.l[k]||L.rows).findIndex(r=>r.$===n);if(i>=0&&(L.f.some(x=>x)&&(!/\/[tb]\d/.test(u)||k===(/\/t\d/.test(u)?'T':'B')))){out=['l',k,i,'$pic'];break}}}
  return out
 }
 function pick(m){
  closePop();T.size.drop()
  if(m.law)return T.tab('info')
  if(m.text){const f=findText(m);if(f&&!(f.l&&!tpl.l[f.l].f.some(([,,x])=>x.t!=='id'))){if(f.info){T.tab('info');setTimeout(()=>{const x=$(`[data-info] [name="${f.info}"]`,T.panel);x?.scrollIntoView({block:'center'});x?.focus()},60);return}return openPop(f,m)}}
  const p=m.img||m.under;if(p){const path=findPic(p,m);if(path){const s=m.rect;X.ratio={[JSON.stringify(path)]:s.w>20&&s.h>20?Math.round(s.w)+'/'+Math.round(s.h):'4/3'};return T.photoForm(JSON.stringify(path))}if(m.img)return T.toast(m.img.tag==='VIDEO'?'견본에 들어 있는 영상입니다. 영상은 바꿀 수 없습니다.':'견본에 딸린 장식 사진이라 바꿀 수 없습니다.')}
  if(m.text)return T.toast(/^[\d\s.,/:·‹›+−★✓-]+$/.test(m.text)?'순서나 날짜, 계산으로 자동으로 나오는 숫자예요.':'자동으로 들어가는 글자예요. 왼쪽 목록이나 업체 정보에서 바꿀 수 있어요.')
  if(m.zone>=0){X.zone=m.zone;T.tab('text');setTimeout(()=>$(`[data-zone="${m.zone}"]`,T.panel)?.scrollIntoView({block:'start'}),60)}
 }
 // 누른 자리 옆에 뜨는 작은 편집 칸
 function openPop(f,m){
  pop=document.createElement('div');pop.className='pop';pop.setAttribute('role','dialog');pop.setAttribute('aria-label','바로 고치기')
  const L=f.l&&tpl.l[f.l],body=f.n?input(['n',f.n],E.doc.n[f.n]??tpl.n[f.n].v,{t:'num'},names().num(f.n)):f.t?input(['t',f.t],textOf(tpl,E.doc,f.t),{t:'text',max:tpl.t[f.t].m+20,lines:tpl.t[f.t].lines},tpl.t[f.t].n||'문구'):rowBody(f.l,f.i,(E.doc.l[f.l]||L.rows)[f.i])
  pop.innerHTML=`<div class="ph"><b>${h(f.n?'숫자 고치기':f.t?'문구 고치기':names().list(f.l)+' · '+nameOf(f.l,(E.doc.l[f.l]||L.rows)[f.i],f.i))}</b>${ic('x','닫기','data-popx')}</div><div class="pb2">${body}<div class="sz-row" hidden></div></div><div class="pf">${f.t?`<button type="button" class="link" data-tback="${h(f.t)}" ${E.doc.t[f.t]===undefined?'disabled':''}>처음 문구로</button>`:'<span></span>'}<button type="button" class="go" data-popx>완료</button></div>`
  T.stage.append(pop);T.size.row($('.sz-row',pop),m.x,m.y);const k=win.getBoundingClientRect(),q=T.stage.getBoundingClientRect(),z=k.width/m.W
  if(innerWidth>900){const x=k.left-q.left+m.rect.l*z,y=k.top-q.top+(m.rect.t+m.rect.h)*z+26,H=pop.offsetHeight;pop.style.left=Math.max(12,Math.min(q.width-pop.offsetWidth-12,x))+'px';pop.style.top=(y+H>q.height-12?Math.max(12,Math.min(q.height-H-12,k.top-q.top+m.rect.t*z-H-10)):y)+'px'}
  else{const H=pop.getBoundingClientRect().top-k.top,b=(m.rect.t+m.rect.h)*z+30;if(b>H)post({gp:'by',y:(b-H)/z})} // 휴대폰에서 고치는 글이 창에 가리지 않게 올린다
  const c=f.c!==undefined&&$(`[data-x="${CSS.escape(JSON.stringify(['l',f.l,f.i,f.c]))}"]`,pop)||$('textarea,input:not([type=checkbox]):not([type=color])',pop);if(c){c.scrollIntoView({block:'nearest'});if(innerWidth>900||f.t){c.focus();c.select?.()}}
 }
 function closePop(){if(pop){pop.remove();pop=null;if(X.mode==='edit')T.size.drop()}}
 X.closePop=closePop
 X.photo=p=>{const path=findPic(p,{});if(!path)return T.toast('견본에 딸린 장식 사진이라 바꿀 수 없습니다.');X.ratio={[JSON.stringify(path)]:p.W>20&&p.H>20?p.W+'/'+p.H:'4/3'};T.photoForm(JSON.stringify(path))}
 // ---- 값 바꾸기
 const read=t=>{const k=t.dataset.k,v=t.value;return k==='bool'?t.checked:k==='num'?(v.replace(/[^\d.-]/g,'')===''?undefined:+v.replace(/[^\d.-]/g,'')):k==='nums'?v.split(/[,\s]+/).filter(Boolean).map(Number):k==='strs'?v.split('\n').map(x=>x.trim()).filter(Boolean):v}
 function write(t){
  const path=JSON.stringify(JSON.parse(t.dataset.x)),a=JSON.parse(path),old=X.spot(path)[0][X.spot(path)[1]];let v=read(t)
  if(a[0]==='t'){const s=tpl.t[a[1]];v=token(s.v,v);const before=textOf(tpl,E.doc,a[1]);T.commit(d=>{if(v===s.v)delete d.t[a[1]];else d.t[a[1]]=v},{key:path,soft:true,quiet:true});if(s.j)post({gp:'swap',a:shown(before),b:shown(v)});else post({gp:'text',key:a[1],old:shown(before),value:shown(v)});return}
  if(a[0]==='c'){T.commit(d=>{d.theme.c[a[1]]=v},{key:path,soft:true,quiet:true});if(a[1][0]==='-')return post({gp:'css',id:'gp-color',css:':root{'+Object.entries(E.doc.theme.c).filter(([k])=>k[0]==='-').map(([k,x])=>k+':'+x).join(';')+'}'});return later(500)}
  if(v===undefined&&t.dataset.k==='num'){if(!t.value.trim())return}
  if(typeof old==='string'&&typeof v==='string')v=token(old,v)
  if(a[0]==='l'){ // 이름이 다른 목록의 고르기 칸과 이어져 있으면 함께 바꾼다
   const L=a[1];T.commit(()=>{const [o,k]=X.spot(path,true),twin=a.length===4?naming(tpl,E.doc).twins(L,o.$||0,o)[a[3]]||[]:[];for(const c of [k,...twin])if(v===undefined)delete o[c];else o[c]=v;if(typeof old==='string'&&a.length===4&&a[3]===0)for(const [q,M] of Object.entries(tpl.l))for(const [c,,s] of M.f)if(s.ref===L&&(E.doc.l[q]||M.rows).some(r=>r[c]===old)){E.doc.l[q]??=clone(M.rows);E.doc.l[q].forEach(r=>{if(r[c]===old)r[c]=v})}},{key:path,soft:true,quiet:true})
   if(typeof old==='string'&&typeof v==='string')post({gp:'swap',a:shown(old),b:shown(v)})
   return later(typeof v==='string'?1800:600)
  }
  T.commit(()=>{const [o,k]=X.spot(path,true);if(v===undefined)delete o[k];else o[k]=v},{key:path,soft:true,quiet:true});later(600)
 }
 X.input=e=>{const t=e.target;if(t.dataset?.x&&!(e.type==='input'&&(t.type==='checkbox'||t.tagName==='SELECT'||t.type==='date'))){write(t);return true}if('xlist' in (t.dataset||{})&&e.type==='change'){X.list=t.value;T.show();return true}return false}
 async function makeLaptop(k,i){
  const r=(E.doc.l[k]||tpl.l[k].rows)[i];closePop();let src='';if(PIC(r.deck)&&r.deck.orig)src=await photoData(r.deck.orig).catch(()=>'')
  const out=await laptopMaker({src,quad:r.quad});if(!out)return
  try{T.toast('3D 제품을 올리고 있습니다.');const orig=await putPhoto(out.orig),val=async(s,o)=>({src:await putPhoto(s),fx:50,fy:50,z:1,...(o?{orig:o}:{})}),deck=await val(out.sheets.deck,orig),lid=await val(out.sheets.lid),thumb=await val(out.sheets.thumb);list(k,R=>Object.assign(R[i],out.values,{deck,lid,thumb}));T.toast('3D 제품을 바꿨습니다. 화면에서 돌려 보세요.')}catch(e){T.toast(e.message)}
 }
 // 손 사진이 바뀌면 예전 손톱 자리는 버린다. 새 자리를 맞춰야 하면 그 목록 이름을 돌려준다.
 X.renail=(path,was)=>{const [t,key]=JSON.parse(path),k=t==='i'&&!E.doc.auto&&Object.keys(tpl.l).find(k=>tpl.l[k].nails===key);if(!k)return '';const now=E.doc.i[key];if(PIC(now)&&PIC(was)&&!now.cut&&!was.cut&&(now.src===was.src||now.orig&&now.orig===was.orig)&&seated(k))return '';delete E.doc.l[k];return PIC(now)?k:''}
 X.nails=async k=>{
  const v=handOf(k);if(!v)return;closePop();const m=/^media:(.+)/.exec(v.src)?.[1],src=m?stockUrl(m,1600)||'/tpl/media/'+m+'.webp':X.data[v.src]||await photoData(v.src).catch(()=>'')||url(v.src),q=await nailMaker({src,seats:(E.doc.l[k]||[]).map(r=>r.q)})
  if(!q){if(!seated(k)&&handOf(k))T.toast('손톱 자리를 맞추기 전까지는 견본 손 사진이 나옵니다. 사진 메뉴에서 다시 열 수 있습니다.');return}
  list(k,R=>R.forEach((r,i)=>{if(q[i])r.q=q[i];else delete r.q}));T.toast('손톱 자리를 맞췄습니다. 화면에서 디자인과 색을 눌러 보세요.')
 }
 const list=(k,fn)=>T.commit(()=>{E.doc.l[k]??=clone(tpl.l[k].rows);fn(E.doc.l[k])})
 X.click=D=>{
  if('popx' in D){closePop();return true}
  if(D.tback){const k=D.tback;closePop();if(!E.doc.auto)T.commit(d=>{delete d.t[k]});else T.base().then(b=>T.commit(d=>{if(b.t?.[k]===undefined)delete d.t[k];else d.t[k]=b.t[k]})).catch(e=>T.toast(e.message));return true}
  if('face' in D){T.commit(d=>{if(D.face)d.theme.f=D.face;else delete d.theme.f},{drawn:true});post({gp:'css',id:'gp-font',css:faceCss(E.doc.theme.f)});return true}
  if(D.cback){T.commit(d=>{delete d.theme.c[D.cback]});return true}
  if(D.golist){X.list=D.golist;T.tab('lists');return true}
  if(D.lap){makeLaptop(...JSON.parse(D.lap));return true}
  if(D.nails){X.nails(D.nails);return true}
  if(D.zhide){const i=+D.zhide;T.commit(d=>{d.hide=d.hide.includes(i)?d.hide.filter(x=>x!==i):[...d.hide,i]},{soft:true});post({gp:'css',id:'gp-hide',css:hideCss(tpl,E.doc)});post({gp:'order'});T.show();return true}
  if(D.xadd){const k=D.xadd,L=tpl.l[k],R=E.doc.l[k]||L.rows;if(!L.rows.length){list(k,r=>r.push({$:0,0:new Date(Date.now()+864e5).toLocaleDateString('sv-SE')}));return true}const n=R.length;list(k,r=>r.push({...clone(r.at(-1)),$c:99}));T.toast('마지막 항목을 복사해 넣었습니다. 내용을 바꿔 주세요.');setTimeout(()=>{const d=$(`li[data-i="${n}"] details`,T.panel);if(d){d.open=true;d.scrollIntoView({block:'center'})}},40);return true}
  if(D.xdup){const [k,i]=JSON.parse(D.xdup);if((E.doc.l[k]||tpl.l[k].rows).length>=tpl.l[k].max){T.toast('더 넣을 수 없습니다.');return true}closePop();list(k,r=>r.splice(i+1,0,{...clone(r[i]),$c:99}));return true}
  if(D.xrm){const [k,i]=JSON.parse(D.xrm);closePop();list(k,r=>r.splice(i,1));T.toast('삭제했습니다.','되돌리기',T.undo);return true}
  if(D.sadd||D.srm){const p=JSON.parse(D.sadd||D.srm),k=p[1],i=p[2];T.commit(()=>{const up=D.srm?JSON.stringify(p):JSON.stringify([...p,'x']),[o]=X.spot(up,true),A=o;if(D.srm)A.splice(p.at(-1),1);else A.push({...clone(A.at(-1)||{})})});if(pop){const P=pop,sc=$('.pb2',P).scrollTop;$('.pb2',P).innerHTML=rowBody(k,i,(E.doc.l[k]||tpl.l[k].rows)[i]);$('.pb2',P).scrollTop=sc}return true}
  return false
 }
 X.move=(k,a,b)=>k==='#z'?moveZone(a,b):list(k,r=>r.splice(b,0,...r.splice(a,1)))
 X.length=k=>k==='#z'?zones().length:(E.doc.l[k]||tpl.l[k].rows).length
 X.setMode=m=>{X.mode=m;closePop();post({gp:'mode',mode:m})}
 X.goto=i=>post({gp:'zone',i})
 X.review=()=>reviewOrig(E.doc,tpl,{paid:!!E.site.order?.paid})
 const onmsg=e=>{if(!win||e.source!==win.contentWindow||!e.data?.gp)return;const m=e.data;if(/^size/.test(m.gp)&&T.size.hear(m))return;if(m.gp==='pick')pick(m);if(m.gp==='order'){const o=m.o&&Array.isArray(m.o.list)&&typeof m.o.q==='string'?m.o:null,same=X.turn!==undefined&&JSON.stringify([o?.q,o?.ok,o?.n])===JSON.stringify([X.turn?.q,X.turn?.ok,X.turn?.n]);X.turn=o;if(!same&&E.tab==='text'&&!pop)T.show()}if(m.gp==='at')X.y=m.y;if(m.gp==='key')T.key(m)}
 addEventListener('message',onmsg)
 X.close=()=>{removeEventListener('message',onmsg);clearTimeout(late);closePop();seq++}
 X.jump=f=>{if(f.kind==='l'){X.list=f.key;T.tab('lists')}else{X.zone=tpl.t[f.key]?.s??-1;T.tab('text');setTimeout(()=>{const x=$(`[data-x="${CSS.escape(JSON.stringify(['t',f.key]))}"]`,T.panel);x?.scrollIntoView({block:'center'});x?.focus()},80)}}
 return X
}
