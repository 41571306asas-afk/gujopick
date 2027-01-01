import {poweredBy} from './powered.mjs'
import {nativeHooks} from './native-hooks.mjs'
// 편집 묶음 + 고객 문서 → 완성된 HTML. 서버와 편집기가 같은 함수를 쓴다.
import {boot} from './orig-runtime.mjs'
import {bridge} from './orig-bridge.mjs'
import {sizeCss,grow,sizer,hemRun} from './size.mjs'
import {extraCss,tail,ordCss} from './extra.mjs'
import {botTail} from './bot.mjs'
import {fill} from './model.mjs'
import {clipHtml} from './film.mjs'
import {policyLinks,policyNote} from './policy-bar.mjs'
import {stockUrl,stockAlt,creditHtml,CREDIT_CSS,HOST} from './photos.mjs'
import {paperTokens,paperCss} from './paper.mjs'
const esc=v=>String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
// 스크립트가 그리는 자리에는 HTML로 읽힐 수 있는 글자를 모양이 같은 다른 글자로 바꿔 넣는다.
export const flat=v=>String(v??'').replace(/[\u0000-\u0009\u000b-\u001f]/g,'').replace(/</g,'‹').replace(/>/g,'›').replace(/"/g,'”').replace(/'/g,'’').replace(/`/g,'’').replace(/&(?=#|[a-z]+;)/gi,'＆')
const halves=v=>{const w=v.trim().split(/\s+/);if(w.length>1)return [w[0],w.slice(1).join(' ')];const c=[...v],n=Math.ceil(c.length/2);return [c.slice(0,n).join(''),c.slice(n).join('')]}
// alias: 외국어 화면에서 쓰는 업체명. 한 글자씩 나눠 꾸미는 자리는 나눈 뒤에는 번역할 수 없어 여기서 바꾼다(lang.mjs)
export const words=i=>{const n=i.alias||i.shop||'업체명';return {...i,shop:i.shop||'업체명',shopHead:[...n].slice(0,-1).join(''),shopInitial:[...n][0],shopSecond:[...n.replace(/\s/g,'')][1]||'',shopTail:[...n].at(-1),shopA:halves(n)[0],shopB:halves(n)[1],tel:(i.phone||'').replace(/[^\d+]/g,'')}}
// 비어 있는 업체 정보 자리에 남는 가운뎃점을 정리한다.
export const say=(v,w)=>{const t=fill(v,w);return t===v?t:t.replace(/(?:\s*[·|]\s*){2,}/g,' · ').replace(/^[ \t]*[·|][ \t]*|[ \t]*[·|][ \t]*$/gm,'').replace(/^(문의|전화|주소|이메일)[ \t]*$/gm,'')}
// 업체명과 연락처만 넣은 상태에서도 빈칸이 보이지 않게, 아직 없는 정보를 가리키는 말을 바꾼다. 정보를 넣으면 원래 말로 돌아온다. 새로 만든 문서(gap)에만 쓴다.
const GAP=[['address',{'오시는 길':'문의하기','오시는길':'문의하기','찾아오는 길':'문의하기','방문 안내':'연락 안내','지도 보기':'업체 정보 보기'}],['kakao',{'카카오톡으로 문의하기':'문의 남기기','카카오톡 상담':'문의 남기기','카카오톡 채널 @{shop}':'문의는 아래 문의 남기기로 받습니다'}],['email',{'이메일로 문의하기':'문의 남기기'}]]
const gaps=doc=>{const m=new Map();if(doc.gap)for(const [k,v] of GAP)if(!doc.info[k])for(const a in v)m.set(a,v[a]);return v=>typeof v==='string'&&m.get(v.trim())||v}
const blank=(v,info)=>typeof v==='string'&&/^(?:\{(?:address|hours|closed)\}\s*)+$/.test(v)&&!v.match(/\w+/g).some(k=>info[k])
const LATER='전화나 문의 양식으로 편한 시간을 남겨 주시면 맞춰 안내합니다.',HOW=[['문의 방법','전화 또는 문의 남기기'],['연락처','{phone}']]
function filled(tpl,doc,k,rows){
 if(!doc.gap||!JSON.stringify(rows).match(/\{(address|hours|closed)\}/))return rows;const src=tpl.auto?.l?.[k]?.[0];let n=JSON.stringify(rows).includes('{phone}')?-1:0
 const out=rows.map(r=>{if(!Object.values(r).some(v=>blank(v,doc.info)))return r;const o={...r},E=Object.keys(r).filter(c=>c[0]!=='$');if(src==='faq'){for(const c of E)if(blank(r[c],doc.info))o[c]=LATER;return o}
  const at=E.find(c=>/^(위치|주소|영업시간|휴무)$/.test(r[c]));if(!at)return r;const h=HOW[n<0?0:Math.min(n++,1)];let used=0;o[at]=h[0];for(const c of E)if(blank(r[c],doc.info)){o[c]=used?'':h[1];used=1}return o});return out.some((r,i)=>r!==rows[i])?out:rows
}
const json=v=>JSON.stringify(v).replace(/</g,'\\u003c').replace(/\u2028|\u2029/g,'')
export const textOf=(tpl,doc,k)=>slotText(tpl,doc,k)
export const rowsOf=(tpl,doc,k)=>doc.l?.[k]||tpl.l[k].rows
// 카드에 든 글자는 그 줄의 값에서 가져온다. {{price#}} 는 쉼표를 넣은 금액이다.
const won=v=>typeof v==='number'?v.toLocaleString('en-US'):v??''
export const template=(t,row)=>t.replace(/\{\{([^}#₩]+)([#₩]?)\}\}/g,(_,k,f)=>f==='₩'?Number(row[k])?won(row[k])+'원':'상담 후 안내':f?won(row[k]):String(row[k]??''))
// 업종 자동 구성에서는 숙박 단위(1박, 기준 인원)가 붙은 틀을 업종에 맞는 틀로 바꿔 쓴다.
const shape=(tpl,doc,d)=>doc?.auto&&(tpl.auto?.d?.[d]??(doc.auto.one?tpl.auto?.d1?.[d]:undefined))||d
export function cardText(tpl,k,row,doc){const s=tpl.t[k];if(s.g[2]==='#')return s.v;if(s.d)return template(shape(tpl,doc,s.d),row);const [,,c,j]=s.g,v=row[c];return j===undefined?v??'':v?.[j]??''}
export function slotText(tpl,doc,k){const s=tpl.t[k];if(!s.g||!doc.l?.[s.g[0]])return doc.t?.[k]??s.v;const row=doc.l[s.g[0]].find(r=>r.$===s.g[1]&&!r.$c);return row?cardText(tpl,k,row,doc):doc.auto?'':s.v}
// 업종 자동 구성에서 빠진 줄은 화면에서 지워지기 전에도 견본 글과 사진을 싣지 않는다.
const dropped=(M,doc,k)=>{const g=M[k].g;return !!(doc.auto&&g&&doc.l?.[g[0]]&&!doc.l[g[0]].some(r=>r.$===g[1]&&!r.$c))}
const slotCell=(M,doc,k)=>{const g=M[k].g,row=g&&doc.l?.[g[0]]?.find(r=>r.$===g[1]&&!r.$c);return row?row[g[2]]:undefined}
const PIC=v=>v&&typeof v==='object'&&typeof v.src==='string'
export function law(info){const i=info;return [i.shop&&'상호 '+i.shop,i.owner&&'대표 '+i.owner,i.registration&&'사업자등록번호 '+i.registration,i.mailorder&&'통신판매업신고 '+i.mailorder,i.address,i.phone&&'전화 '+i.phone,i.email,i.hours&&'영업시간 '+i.hours].filter(Boolean)}
// 고객이 하나씩 고른 색이 먼저, 그다음이 배경색 고르기로 정한 색
export const colors=(tpl,doc)=>({...paperTokens(tpl,doc.theme?.bg),...doc.theme?.c})
// 업체가 채우라고 적어 둔 안내는 편집할 때만 보이고 공개 화면에는 나오지 않는다.
const TODO='통신판매업신고 번호를 적어 주세요'
// 스크립트에 넘기는 값
export function data(tpl,doc,o){
 const w=words(doc.info),gap=gaps(doc),put=v=>flat(say(gap(v),w)),url=v=>o.image?.(v.src)||'',D={t:{},l:{},n:{},i:{},ask:Object.fromEntries((tpl.ask||[]).map(k=>[k,1])),law:law(doc.info),info:{shop:flat(doc.info.shop||''),tel:w.tel,phone:flat(doc.info.phone||''),address:flat(doc.info.address||''),kakao:/^https:\/\//.test(doc.info.kakao||'')?doc.info.kakao:''},lead:o.lead||'',...(doc.gap&&['address','hours','closed','registration','owner','email'].some(k=>!doc.info[k])?{gap:1}:{}),...(doc.auto?{auto:1,...(doc.auto.free?{free:1}:{}),...(doc.auto.one?{solo:1}:{}),...(tpl.auto?.at?{at:tpl.auto.at}:{}),...(doc.auto.x?{x:Object.fromEntries(Object.entries(doc.auto.x).map(([k,v])=>[k,put(v)]))}:{}),...(Object.keys(doc.m||{}).length?{m:Object.fromEntries(Object.entries(doc.m).map(([k,v])=>[k.slice(1),url(v)]))}:{})}:{}),...(doc.auto?.one&&tpl.auto?{...(tpl.auto.one?{one:tpl.auto.one}:{}),...(tpl.auto.gone?{gone:tpl.auto.gone}:{}),...(tpl.auto.cal?{cal:1}:{})}:{}),...(o.edit?{edit:1,z:tpl.s.map(s=>s.path||'')}:{}),...(o.calm?{calm:1}:{}),...(o.test?{test:1}:{})}
 for(const [k,s] of Object.entries(tpl.t))if(s.j){if(s.v===TODO&&!doc.t?.[k]&&!o.edit){D.t[k]='';continue}const x=put(doc.t?.[k]??s.v),v=x&&(s.l||'')+x+(s.r||'');if(v!==s.o||s.v!==s.o.trim())D.t[k]=v}
 for(const k of Object.keys(tpl.n))if(tpl.n[k].j&&doc.n?.[k]!==undefined)D.n[k]=doc.n[k]
 const C=colors(tpl,doc);for(const [k,s] of Object.entries(tpl.c))if(s.j&&C[k])(D.c??={})[k]=C[k]
 for(const [k,s] of Object.entries(tpl.i))if(s.j&&doc.i?.[k])D.i[k]=url(doc.i[k])
 const cell=v=>PIC(v)?url(v):typeof v==='string'?put(v):Array.isArray(v)?v.map(cell):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,k==='$'||k==='$c'||k==='$key'?x:cell(x)])):v
 for(const [k,s] of Object.entries(tpl.l)){
  if(s.kind==='g')continue;const own=rowsOf(tpl,doc,k),rows=filled(tpl,doc,k,own);if(!doc.l?.[k]&&!s.changed&&rows===own)continue
  D.l[k]=rows.map(r=>{return cell(r)})
 }
 Object.assign(D,cards(tpl,doc,put,url));return D
}
// 화면에 보이는 그대로의 글, 숫자, 목록. 결제 금액을 서버가 다시 구할 때 쓴다(pay-offers.mjs).
export function values(tpl,doc){
 const w=words(doc.info),gap=gaps(doc),put=v=>flat(say(gap(v),w)),cell=v=>PIC(v)?v:typeof v==='string'?put(v):Array.isArray(v)?v.map(cell):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,cell(x)])):v
 return {t:k=>tpl.t[k]?put(slotText(tpl,doc,k)):'',n:k=>{const s=tpl.n[k];if(!s)return undefined;return Number((s.g?slotCell(tpl.n,doc,k):doc.n?.[k])??s.v)},rows:k=>tpl.l[k]?filled(tpl,doc,k,rowsOf(tpl,doc,k)).map(cell):[]}
}
// 줄을 더하거나 빼거나 옮긴 목록만 화면 카드를 다시 맞춘다.
function cards(tpl,doc,put,url){
 const g=[],u={}
 for(const [id,G] of Object.entries(tpl.g||{})){
  const rows=doc.l?.[G.l];if(!rows)continue;const n=tpl.l[G.l].rows.length,pic=v=>PIC(v)?url(v):v
  for(const [c,r,t,k] of G.cells)if(t==='u'){const row=rows.find(x=>x.$===r&&!x.$c);if(row&&JSON.stringify(row[c])!==JSON.stringify(tpl.l[G.l].rows[r][c]))u[k]=(row[c]||[]).map(put)}
  if(rows.length===n&&rows.every((r,i)=>r.$===i&&!r.$c))continue
  const q=G.cells.filter(x=>x[2]==='q');g.push({id,attrs:G.attrs,...(q.length?{q:q.map(x=>[x[1],x[3],x[4]])}:{}),rows:rows.map(r=>({$:r.$,o:tpl.l[G.l].rows[r.$].$key,k:r.$key,...(r.$c?{c:1,v:G.cells.filter(x=>x[1]===r.$&&x[2]!=='q').map(([c,,t,k])=>[t,k,t==='t'?(tpl.t[k].g?put(cardText(tpl,k,r,doc)):put(doc.t?.[k]??tpl.t[k].v)):t==='i'?pic(r[c]):t==='n'?r[c]:(r[c]||[]).map(put)])}:{})}))})
 }
 return {...(g.length?{g}:{}),...(Object.keys(u).length?{u}:{})}
}

const pos=(u,v)=>{const a=`img[src="${u.replace(/["\\]/g,'\\$&')}"]`,z=v.z>1?`;transform:scale(${v.z});transform-origin:${v.fx}% ${v.fy}%`:'';return `${a}{object-position:${v.fx}% ${v.fy}%!important${z}}`+(v.mx!==undefined?`@media(max-width:900px){${a}{object-position:${v.mx}% ${v.my}%!important}}`:'')}
function spots(doc,o){const out=[],seen=new Set();(function go(v){if(PIC(v)){const u=o.image?.(v.src);if(u&&!seen.has(u)&&(v.fx!==50||v.fy!==50||v.z>1||v.mx!==undefined)){seen.add(u);out.push(pos(u,v))}}else if(v&&typeof v==='object')Object.values(v).forEach(go)})([doc.i,doc.l]);return out.join('')}
export function hideCss(tpl,doc){return [...new Set([...(doc.hide||[]),...(doc.gap&&!doc.info?.address&&tpl.auto?.map||[])])].map(n=>{const s=tpl.s[n];if(!s)return '';return `${s.path||`[data-gps="${n}"]`}{display:none!important}`+(s.id?`a[href="#${s.id}"]{display:none!important}`:'')}).join('')}
export function meta(tpl,doc,o={}){
 const i=doc.info,w=words(i),region=(i.address||'').split(' ').slice(0,2).map(x=>x.replace(/(특별자치시|특별자치도|특별시|광역시)$/,'')).join(' ').trim(),label=doc.ind?.label||tpl.category
 const lead=Object.entries(tpl.t).filter(([k,s])=>!s.j&&!s.a&&!s.off&&!(s.s>=0&&doc.hide?.includes(s.s))).map(([k])=>textOf(tpl,doc,k)).filter(v=>!/\{(registration|owner)\}/.test(v)).map(v=>fill(v,w).replace(/\s+/g,' ').trim()).filter(x=>x.length>18&&/[가-힣]/.test(x))
 const title=[i.shop,[region,label].filter(Boolean).join(' ')].filter(Boolean).join(' | ').slice(0,60),desc=[i.intro||lead[0]||[i.shop,label].filter(Boolean).join(' ')+' 안내',i.address,i.hours].filter(Boolean).join(' · ').slice(0,155)
 const pic=Object.keys(tpl.i).map(k=>doc.i?.[k]).find(Boolean),image=pic&&o.image?.(pic.src)?.split('#')[0],origin=o.canonical?new URL(o.canonical).origin:'https://gujo.me',abs=u=>/^https?:/.test(u)?u:/^data:/.test(u)?'':origin+u
 const main=Object.entries(tpl.l).find(([,s])=>s.main),names=main?rowsOf(tpl,doc,main[0]).map(r=>fill(r[main[1].main]||'',w)).filter(Boolean).slice(0,20):[]
 const prune=x=>Object.fromEntries(Object.entries(x).filter(([,v])=>v&&!(Array.isArray(v)&&!v.length)))
 return {title,desc,image:image?abs(image):'',graph:{'@context':'https://schema.org',...prune({'@type':tpl.schema||'LocalBusiness',name:i.shop,description:desc,telephone:i.phone,email:i.email,url:o.canonical,image:image?abs(image):'',address:i.address?{'@type':'PostalAddress',streetAddress:i.address,addressCountry:'KR'}:'',sameAs:[i.place,i.kakao,i.instagram,i.youtube,i.blog].filter(Boolean),hasOfferCatalog:names.length?{'@type':'OfferCatalog',name:tpl.l[main[0]].label,itemListElement:names.map(name=>({'@type':'Offer',itemOffered:{'@type':'Service',name}}))}:''})}}
}
const FOOT='#gp-law{all:revert;position:relative;z-index:1;box-sizing:border-box;margin:0;padding:26px 20px 34px;background:#15171a;color:#c9ced6;font:14px/1.7 "Pretendard Variable",Pretendard,system-ui,"Apple SD Gothic Neo","Noto Sans CJK KR",sans-serif;text-align:center;word-break:keep-all}#gp-law p{margin:0 auto;max-width:980px;color:inherit;font:inherit}#gp-law nav{all:revert;display:flex;flex-wrap:wrap;justify-content:center;gap:4px 18px;margin:0 0 10px;background:none;position:static}#gp-law nav a,#gp-law nav button{all:unset;cursor:pointer;color:#fff;font:600 15px/1.5 inherit;font-family:inherit;padding:8px 2px;text-decoration:underline;text-underline-offset:4px}#gp-law :focus-visible{outline:3px solid #8db4ff}'
// 바닥글이 따로 있는 견본에는 약관 줄만 붙인다
const polRow=(doc,o)=>{const l=policyLinks(doc,o,'all:unset;cursor:pointer;color:#fff;font-weight:600;text-decoration:underline;text-underline-offset:4px;padding:8px 2px'),n=policyNote(o);return l?`<div data-gp-policy style="all:revert;position:relative;z-index:1;padding:18px 20px;background:#15171a;color:#c9ced6;font:14px/1.7 system-ui,sans-serif;text-align:center;word-break:keep-all"><nav aria-label="약관과 정책" style="all:revert;display:flex;flex-wrap:wrap;justify-content:center;gap:4px 18px">${l}</nav>${n?`<div>${n}</div>`:''}</div>`:''}
function foot(tpl,doc,o){
 const i=doc.info,links=[i.phone&&['tel:'+words(i).tel,'전화하기'],i.kakao&&[i.kakao,'카카오톡'],i.place&&[i.place,'네이버 플레이스'],i.booking&&[i.booking,'예약 페이지'],i.instagram&&[i.instagram,'인스타그램'],i.youtube&&[i.youtube,'유튜브'],i.blog&&[i.blog,'블로그'],i.store&&[i.store,'구매 페이지']].filter(Boolean)
 const shop=o.sample?' · 일부 사진은 예시 이미지입니다':'',pol=policyLinks(doc,o),note=policyNote(o)
 return `<div id="gp-law"${tpl.foot?` data-to="${esc(tpl.foot)}"`:''}${tpl.pad?` style="padding-bottom:${tpl.pad}px"`:''}>${clipHtml(doc,o)}<nav aria-label="문의와 바로가기"><button type="button" data-gp-ask>문의 남기기</button>${links.map(([u,l])=>`<a href="${esc(u)}"${/^https/.test(u)?' target="_blank" rel="noopener noreferrer"':''}>${l}</a>`).join('')}</nav>${pol?`<nav aria-label="약관과 정책">${pol}</nav>`:''}<p>${law(i).map(esc).join(' · ')}${shop}</p>${note?`<p>${note}</p>`:''}<!--gp-credit-->${o.powered?poweredBy():''}</div>`
}
// 업종 사진(media:)은 어디에서 열든 같은 주소로 바꾼다.
const withMedia=o=>o.media?o:{...o,media:1,image:src=>/^media:/.test(src||'')?stockUrl(src.slice(6),1600,o.base||'')||(o.base||'')+'/tpl/media/'+src.slice(6)+'.webp':o.image?.(src)||''}
// 편집 자리가 아닌 곳에 박힌 견본 사진까지 업종 사진으로 바꾼다.
function swap(html,doc,o){
 const M=Object.entries(doc.m||{}).map(([k,v])=>[k,o.image(v.src)]).filter(x=>x[1]).sort((a,b)=>b[0].length-a[0].length);if(!M.length)return html
 const at=new Map(M),re=new RegExp('('+M.map(([k])=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')(\\?[\\w=&.%;,-]*)?','g')
 // 한 번에 훑어 바꾼 주소가 다시 바뀌지 않게 한다. 크기를 정하는 뒷부분은 같은 사진 서버일 때만 남긴다.
 return html.replace(re,(_,k,q='')=>{const u=at.get(k);return k.startsWith(HOST)&&u.startsWith(HOST)&&q?u.split('?')[0]+q:u})
}
export function render(tpl,doc,o={}){const html=page(tpl,doc,o),c=creditHtml(html,doc);return html.replace('<!--gp-credit-->',()=>c&&`<style>${CREDIT_CSS}</style>`+c)}
// 포지의 신규 세차 시안에만 적용한다. 편집 가능한 작업 목록 하나로
// 상단 선택, 견적, 작업 예시와 예약 요약을 모두 연결한다.
function washScript(p){
 if(!p.includes('const jobs=$gp.l("jobs"'))return p
 const start=p.indexOf('function update(){',p.indexOf("let booking=''")),end=p.indexOf('jobs.forEach((j,i)=>',start)
 if(start<0||end<0)return p
 const before=p.slice(0,start).replace('service.selectedIndex=1;color.innerHTML=opts(colors)',"service.selectedIndex=0;color.disabled=true;$('#colorLabel').hidden=true")
 const after=p.slice(end)
  .replace("const modal=$('#caseView')",`// 순서를 바꿔도 같은 작업을 가리킨다. 삭제된 작업은 첫 항목으로 대체한다.
cases.forEach(c=>{c[4]=Math.max(0,jobs.findIndex(j=>j.$===[1,2,0][c.$]))})
const modal=$('#caseView')`)
  .replace("if(k===1)color.selectedIndex=i===1?3:6;","")
  .replace(/^colors[.]push[(].*$/m,"")
  .replace(`material+' · '+j[3]+$gp.t("j12",'')+j[2][m]+$gp.t("j7",'만원')`,"j[0]+' · '+washPrice(j,m)")
 return before+`const washPrice=(j,m)=>Math.round(j[2][m]*10000).toLocaleString('ko-KR')+'원'
function update(){
 const k=service.selectedIndex,j=jobs[k],amount=washPrice(j,model.selectedIndex)
 const desc=model.value+' · '+j[0],car=$('#car')
 mark('#palette',k);$('#shade').textContent=j[0];car.setAttribute('aria-label',j[0])
 car.style.backgroundImage=typeof j[4]==='string'&&j[4]?'url('+JSON.stringify(j[4])+')':''
 car.style.backgroundSize='cover';car.style.backgroundPosition='center'
 $('#summary').textContent=desc;$('#total').textContent=amount
 $('#duration').textContent=$gp.t("j6",'예상 작업 시간')+' '+j[3]
 booking=desc+' · '+amount;$('#bookingSummary').textContent=booking;out.textContent=''
}
function quote(i){service.selectedIndex=i;update();location.hash='quote'}
buttons('#palette',jobs,j=>j[0],i=>{service.selectedIndex=i;update()})
$('#paintQuote').onclick=()=>quote(service.selectedIndex)
model.onchange=service.onchange=update
`+after
}
function page(tpl,doc,o={}){
 o=withMedia(o);if(o.pay)doc=o.pay.doc // 결제를 켠 홈페이지(pay-hooks.mjs)
 const gap=gaps(doc),view=doc.gap?{...doc,l:{...doc.l,...Object.fromEntries(Object.keys(tpl.l).flatMap(k=>{const own=rowsOf(tpl,doc,k),v=filled(tpl,doc,k,own);return v===own?[]:[[k,v]]}))}}:doc
 const w=words(doc.info),C=colors(tpl,doc),D=data(tpl,doc,o),nonce=o.nonce?` nonce="${o.nonce}"`:'',out=[],m=meta(tpl,doc,o),A=o.base||'',root=u=>A&&/^\/(?!\/)/.test(u)?A+u:u
 // 업종 자동 구성에서 숨긴 구역(후기 등)은 편집 화면이 아니면 견본 글과 사진을 아예 싣지 않는다.
 const mute=s=>doc.auto&&!o.edit&&(s.s>=0&&doc.hide?.includes(s.s)||s.off&&!s.a&&doc.auto.one&&/\d박|\d[인명]|\d원/.test(s.v))
 const wash=tpl.id==='detailing'&&doc.ind?.id==='carcare'&&doc.auto?.x?.wash==='1'
 for(const part of tpl.parts){
  const p=wash&&typeof part==='string'?washScript(part):part
  if(typeof p==='string'){out.push(!o.edit&&!o.pay&&o.tail&&/^(fashion|wear-)/.test(tpl.id)?p.replaceAll("nav('#/order')","(window.$gpCommerce?.cart(cart)||nav('#/order'))"):p);continue}
  if(p.t&&mute(tpl.t[p.t]))continue
  if(p.i&&!p.full&&mute(tpl.i[p.i])){out.push('data:,');continue}
  if(p.t){const near=tpl.t[p.t].g&&doc.l?.[tpl.t[p.t].g[0]]
   const v=say(gap(textOf(tpl,view,p.t)),w)
   if(!p.c){out.push(esc(v.replace(/\n/g,' ')));continue}
   const x=p.svg?esc(v.replace(/\n/g,' ')):esc(v).replace(/\n/g,'<br>');out.push((o.edit||near)&&!p.svg?`<!--gp:${p.t}-->${x||'\u200b'}<!--/gp-->`:x)
  }else if(p.i){const q=tpl.i[p.i].g?slotCell(tpl.i,doc,p.i):doc.i?.[p.i],own=q!==undefined&&q!==tpl.i[p.i].v,u=own?PIC(q)?o.image?.(q.src):q:'';if(p.full)out.push(u?'':`${p.full}="${p.d}"`);else out.push(u?esc(u):dropped(tpl.i,doc,p.i)?'data:,':p.d)}
  else if(p.mark)out.push(o.edit||tpl.i[p.mark].g&&doc.l?.[tpl.i[p.mark].g[0]]?`data-gpi="${p.mark}" `:'')
  else if(p.nmark)out.push(doc.l?.[tpl.n[p.nmark].g?.[0]]?`data-gpn="${p.nmark}" `:'')
  else if(p.sync)out.push(tpl.g&&Object.keys(tpl.g).length||doc.auto&&tpl.auto?.at?`<script${nonce}>$gp.sync()</script>`:'')
  else if(p.c)out.push(C[p.c]||tpl.c[p.c].v)
  else if(p.n)out.push(String((tpl.n[p.n].g?slotCell(tpl.n,doc,p.n):doc.n?.[p.n])??tpl.n[p.n].v))
  else if(p.tel)out.push(w.tel?'tel:'+esc(w.tel):'#')
  else if(p.nonce)out.push(nonce)
  else if(p.head)out.push(`<meta charset="utf-8">${o.head||''}<title>${esc(m.title)}</title><meta name="description" content="${esc(m.desc)}">${o.canonical?`<link rel="canonical" href="${esc(o.canonical)}"><meta name="robots" content="index,follow,max-image-preview:large"><meta property="og:url" content="${esc(o.canonical)}">`:'<meta name="robots" content="noindex,nofollow">'}<meta property="og:type" content="website"><meta property="og:locale" content="ko_KR"><meta property="og:title" content="${esc(m.title)}"><meta property="og:description" content="${esc(m.desc)}">${m.image?`<meta property="og:image" content="${esc(m.image)}">`:''}<script type="application/ld+json"${nonce}>${json(m.graph)}</script><style>[data-gp-gone]{display:none!important}${tpl.css||''}${FOOT}</style><script${nonce}>(${boot.toString().replace(/<\//g,'<\\/')})(${json(D)})</script>${o.pay?o.pay.head(o.nonce):''}`)
  else if(p.foot)out.push(`${tpl.law===false&&!o.edit?clipHtml(doc,o)+polRow(doc,o)+(o.powered?poweredBy():''):foot(tpl,doc,o)}<style id="gp-hide">${hideCss(tpl,doc)}</style><style id="gp-spot">${paperCss(tpl,doc.theme?.bg)}:root{--gp-n:${Math.max(2,[...(doc.info.shop||'업체명')].reduce((n,c)=>n+(/[가-힣]/.test(c)?1:.62),0)).toFixed(2)}}${spots(doc,o)}${doc.auto&&tpl.auto?(tpl.auto.css||'')+(doc.auto.one&&tpl.auto.css1||'')+(doc.auto.free&&tpl.auto.free||''):''}</style>${extraCss(doc)}${tail(doc,o)}${botTail(tpl,doc,o)}${doc.sz&&!o.edit?`<style id="gp-size">${sizeCss(doc.sz)}</style>`+(doc.sz.g?`<script${nonce}>(${grow.toString().replace(/<\//g,'<\\/')})(document)</script>`:'')+hemRun(doc.sz,nonce):''}${o.free||(o.trial?'<p style="all:revert;position:relative;z-index:1;margin:0;padding:10px;text-align:center;background:#eaf1ff;color:#1746b8;font:600 14px sans-serif">무료 공개 중인 홈페이지입니다</p>':'')}${o.edit?`<script>(${bridge.toString().replace(/<\//g,'<\\/')})(${[sizer,sizeCss,grow].map(f=>f.toString().replace(/<\//g,'<\\/')).join(',')},${json(doc.sz||null)},${ordCss.toString()})</script>`:''}${o.tail||''}`)
 }
 const made=!o.edit&&!o.pay&&o.tail?nativeHooks(out.join(''),tpl.id):out.join('')
 const paid=o.pay?o.pay.tie(made):made
 if(!doc.auto)return paid
 let html=swap(paid,doc,o);for(const u of tpl.auto?.mute||[])html=html.split(u).join('data:,') // 업종과 맞지 않는 견본 영상은 내려받지 않는다
 for(const [,a] of tpl.auto?.at||[])html=html.replace(new RegExp(a==='value'?'(<option value=")[^"]*[가-힣][^"]*(?=")':'(\\s'+a+'=")[^"]*[가-힣][^"]*(?=")','g'),'$1') // 이름표는 화면이 열릴 때 보이는 글자로 다시 채운다
 if(tpl.auto?.app)html=html.replace(new RegExp('src="'+tpl.auto.app[0]+'[^"]*"'),()=>'src="'+root(tpl.auto.app[1])+'"').replace(/<script[^>]*src="[^"]*three-kit[^"]*"><\/script>/,'')
 return html
}
// 고객 홈페이지는 별도 출처로 격리하고, 견본이 실제로 쓰는 주소만 연다.
// 고객 도메인에서는 견본에 딸린 정적 파일을 구조픽 주소로 넘기므로(from) 그 주소도 함께 연다.
export function csp(tpl,nonce,from=''){
 const h=tpl.hosts||{},j=(...a)=>[...new Set(a.flat().concat(from?[from]:[]))].join(' '),F=from?' '+from:''
 return `sandbox allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation allow-top-navigation-to-custom-protocols; default-src 'none'; img-src ${j("'self'",'data:','blob:',HOST,h.img||[])}; style-src ${j("'self'","'unsafe-inline'",'https://fonts.googleapis.com','https://cdn.jsdelivr.net',h.style||[])}; font-src 'self' data: https://fonts.gstatic.com https://cdn.jsdelivr.net${F}; script-src 'nonce-${nonce}'${F}${tpl.d3?" 'self' 'wasm-unsafe-eval' blob:":''}; media-src 'self' blob:${F}; connect-src 'self'${F}${tpl.d3?' blob: data:':''};${tpl.d3?' worker-src blob:;':''} form-action 'none'; frame-ancestors 'none'; base-uri 'none'`
}
