// 한 번에 바꾸기: 사진만, 문구만, 색상만, 섹션 모양만. 그리고 전체 디자인을 바꿀 때 고객이 직접 고친 것을 옮긴다.
// 자동으로 채운 값과 지금 값을 견주어, 다른 곳은 고객이 고친 곳으로 보고 그대로 둔다. 외부 생성 기능은 쓰지 않는다.
import {compose} from './model.mjs'
import {composeOrig,isOrig} from './orig-model.mjs'
import {mark} from './orig-auto.mjs'
import {looks,blocks} from './blocks.mjs'
import {can} from './package.mjs'
import {dropSize} from './size.mjs'
import {fitPaper,paperTokens} from './paper.mjs'
export const PARTS={photos:'사진만',words:'문구만',color:'색상만',shape:'섹션 모양만'}
export const COLORS=['#2563eb','#0f766e','#b45309','#be123c','#6d28d9','#15803d','#0e7490','#9a3412','#334155','#a16207']
const J=JSON.stringify,same=(a,b)=>J(a)===J(b),spin=(L,n)=>L.length<2?L:L.map((_,i)=>L[(i+n)%L.length]),pic=v=>!!v&&typeof v==='object'&&typeof v.src==='string'
// 차례 번호에 따라 업종 묶음의 사진과 문구 순서를 돌린다. 품목 사진은 이름과 맞아야 하므로 건드리지 않는다.
export function turnPack(pack,{p=0,w=0}={}){
 if(!pack||!p&&!w)return pack
 const o={...pack}
 if(p&&pack.shots){const S=pack.shots,used=new Set(S.i||[]),clean=L=>(L||[]).filter(x=>!used.has(x)),big=[...new Set([...clean(S.h),...clean(S.x).slice(0,2)])],R=pack.reserve||{}
  o.shots={...S,h:spin(big.length>1?big:[...big,...clean(S.g).slice(0,2)],p),x:spin(clean(S.x),p),w:spin(clean(S.w),p),g:spin(clean(S.g),p)}
  o.reserve=Object.fromEntries(Object.entries(R).map(([k,v])=>[k,spin(v,p)]))}
 if(w){const c=pack.copy||{},H=[c.headline,...(pack.heads||[]).map(x=>[].concat(x).join('\n'))].filter(Boolean),n={...c},ring=(keys,L)=>{const t=spin(L,w);keys.forEach((k,i)=>{if(t[i])n[k]=t[i]})},has=ks=>ks.filter(k=>c[k])
  n.headline=H[w%H.length]||c.headline;for(const G of [['bannerOne','bannerTwo','sceneOne'],['band','quickAsk','quickSee'],['lead','trust']]){const ks=has(G);ring(ks,ks.map(k=>c[k]))}
  o.copy=n;if(pack.heads)o.heads=spin(pack.heads,w);if(pack.feats)o.feats=spin(pack.feats,w)}
 return o
}
const build=(pkg,pack,doc)=>pkg.kind==='orig'?composeOrig(pkg,{label:doc.ind.label,info:doc.info,pack}):compose(pkg,pack,{label:doc.ind.label,info:doc.info,logo:doc.logo})
// 옛 자동값 a 와 같은 자리만 새 자동값 b 로 바꾼다. keep 이 false 면 고객이 고친 자리도 바꾼다.
const swap=(now,a,b,keep)=>b===undefined?now:!keep||same(now,a)?b:now
export function renew(doc,part,{pack,pkg,keep=true}){
 const d=structuredClone(doc),old={p:0,w:0,...doc.turn}
 if(part==='color')return color(d,pkg)
 if(part==='shape')return shape(d,pkg)
 if(!pack||!['photos','words'].includes(part))return null
 const kept=isOrig(d)?Object.keys(d.auto?.l||{}).filter(k=>d.l[k]&&mark(d.l[k])===d.auto.l[k]):[]
 const key=part==='photos'?'p':'w',a=build(pkg,turnPack(pack,old),doc);let turn,b
 for(let i=1;i<6;i++){turn={...old,[key]:old[key]+i};b=build(pkg,turnPack(pack,turn),doc);const n=merge(d,a,b,part,keep);if(n)break}
 if(same(d,doc))return null
 for(const k of kept)d.auto.l[k]=mark(d.l[k]) // 아직 고객이 확인하지 않은 목록이라는 표시를 유지한다
 d.turn=turn;return d
}
function merge(d,a,b,part,keep){
 const was=J(d)
 if(isOrig(d)){
  if(part==='words'){for(const k in b.t)if(typeof b.t[k]==='string')d.t[k]=swap(d.t[k],a.t[k],b.t[k],keep);if(d.auto?.x&&b.auto?.x)d.auto.x=b.auto.x}
  else for(const k in b.i)d.i[k]=swap(d.i[k],a.i[k],b.i[k],keep)
  for(const k in b.l){if(!d.l[k])continue;d.l[k]=d.l[k].map(r=>{const i=(a.l[k]||[]).findIndex(x=>x.$===r.$&&x.$c===r.$c),A=a.l[k]?.[i],B=b.l[k]?.[i];if(!A||!B)return r;const o={...r};for(const c in B)if((part==='photos')===pic(B[c])&&(part==='photos'||typeof B[c]==='string'))o[c]=swap(r[c],A[c],B[c],keep);return o})}
  return was!==J(d)
 }
 if(part==='words')for(const k in b.vocab)if(k[0]==='c')d.vocab[k]=swap(d.vocab[k],a.vocab[k],b.vocab[k],keep)
 for(const s of d.sections){const A=a.sections.find(x=>x.id===s.id),B=b.sections.find(x=>x.id===s.id);if(!A||!B)continue;for(const [k,f] of Object.entries(blocks[s.type].fields))if((f.type==='image')===(part==='photos')&&B.d[k]!==undefined)s.d[k]=swap(s.d[k],A.d[k],B.d[k],keep)}
 if(part==='photos'){for(const k of ['banners','gallery'])d.data[k]=d.data[k].map(r=>{const i=a.data[k].findIndex(x=>same(x.image,r.image)),B=b.data[k][i];return i>=0&&B?.image?{...r,image:B.image}:r})}
 return was!==J(d)
}
const HUE=(hex,turn)=>{const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255),M=Math.max(r,g,b),m=Math.min(r,g,b),l=(M+m)/2,D=M-m;if(D<.12)return hex;const s=D/(1-Math.abs(2*l-1)),h=((M===r?(g-b)/D:M===g?(b-r)/D+2:(r-g)/D+4)*60+turn+720)%360,c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs(h/60%2-1)),o=l-c/2,[R,G,B]=h<60?[c,x,0]:h<120?[x,c,0]:h<180?[0,c,x]:h<240?[0,x,c]:h<300?[x,0,c]:[c,0,x];return '#'+[R,G,B].map(v=>Math.round((v+o)*255).toString(16).padStart(2,'0')).join('')}
function color(d,pkg){
 if(isOrig(d)){const own=paperTokens(pkg,d.theme?.bg),C=Object.entries(pkg.c||{}).filter(([k,s])=>/^#[0-9a-f]{6}$/i.test(s.v)&&!own[k]);if(!C.length)return null;const n=((d.turn?.c||0)+1)%8;d.theme={...d.theme,c:{...d.theme?.c}};for(const [k,s] of C){const v=HUE(s.v,n*45);if(v===s.v||!n)delete d.theme.c[k];else d.theme.c[k]=v}d.turn={...d.turn,c:n};return d}
 const i=COLORS.indexOf(d.theme.accent);d.theme.accent=COLORS[(i+1)%COLORS.length];return d
}
function shape(d,pkg){
 if(isOrig(d))return null
 let n=0;for(const s of d.sections){const L=looks(d.tpl.style,s.type);if(s.hide||L.length<2||!can(pkg?.schema,s.id,'variant'))continue;s.variant=L[(L.indexOf(s.variant)+1)%L.length];if(d.sz)d.sz=dropSize(d.sz,s.id);n++}
 return n?d:null
}
// ---- 전체 디자인을 바꿀 때: 고객이 고친 품목, 사진, 제목, 색을 새 디자인으로 옮긴다.
const nameKey=(row,x)=>Object.keys(row).find(c=>row[c]===x)
// 원본 화면 견본에서 품목 목록을 찾아 공통 모양으로 읽는다.
function rowsOf(doc,pack,tpl){
 const a=composeOrig(tpl,{label:doc.ind.label,info:doc.info,pack}),P=pack.items||[];let best=null
 for(const k in a.l){const A=a.l[k];if(!doc.l[k]||A.length<2)continue;const c=nameKey(A[0],P[0]?.name);if(!c||A[1][c]!==P[1]?.name)continue;const score=Object.keys(A[0]).length+(Object.values(A[0]).some(pic)?9:0);if(!best||score>best.score)best={k,c,score,A,d:nameKey(A[0],P[0].desc),p:nameKey(A[0],P[0].price),i:Object.keys(A[0]).find(x=>pic(A[0][x]))}}
 return best&&{...best,rows:doc.l[best.k].map(r=>({name:r[best.c],desc:best.d?r[best.d]:'',price:best.p?r[best.p]:'',...(best.i&&pic(r[best.i])?{image:r[best.i]}:{})})),edited:!same(doc.l[best.k],best.A)}
}
export function itemsOf(doc,pack,tpl){
 if(!pack)return null
 if(isOrig(doc)){const r=rowsOf(doc,pack,tpl);return r?.edited?r.rows.filter(x=>typeof x.name==='string'&&x.name.trim()):null}
 const key=L=>J(L.map(x=>[x.name,x.desc,x.price])),mine=doc.data.items.some(x=>x.image&&!/^media:/.test(x.image.src));return mine||key(doc.data.items)!==key(pack.items)?doc.data.items:null
}
// 옮긴 품목 이름과 설명, 금액, 사진을 새 화면에 채운다. 새 목록이 더 길면 남는 줄은 뺀다.
function pour(next,items,pack,tpl){
 if(!isOrig(next))return
 const r=rowsOf(next,pack,tpl);if(!r)return
 const min=Math.max(1,tpl.l[r.k].min||0),L=next.l[r.k],out=items.slice(0,Math.max(L.length,1)).map((x,i)=>{const o={...(L[i]||L.at(-1))};o[r.c]=x.name;if(r.d)o[r.d]=x.desc||'';if(r.p&&typeof o[r.p]==='string')o[r.p]=x.price||'문의';if(r.i&&x.image)o[r.i]=x.image;return o});while(out.length<min&&L[out.length])out.push(L[out.length]);next.l[r.k]=out
}
export function carry(old,next,{pack,from,to}){
 if(!from||!pack)return next
 if(old.theme?.bg&&to){const c=fitPaper(to,old.theme.bg);if(c)next={...next,theme:{...next.theme,bg:c}}}
 const items=itemsOf(old,pack,from),d=structuredClone(next)
 if(items&&(isOrig(old)||isOrig(d))){if(isOrig(d))pour(d,items,pack,to);else d.data.items=items.map((x,i)=>({group:pack.items.find(y=>y.name===x.name)?.group||'',...x,image:x.image||d.data.items[i]?.image}))}
 if(!isOrig(old)&&!isOrig(d)){
  const a=build(from,turnPack(pack,old.turn),old),left=[...d.sections]
  if(old.theme.accent!==a.theme.accent&&!COLORS.includes(old.theme.accent))d.theme.accent=old.theme.accent
  for(const s of old.sections){const A=a.sections.find(x=>x.id===s.id),i=left.findIndex(x=>x.type===s.type);if(i<0)continue;const t=left.splice(i,1)[0];if(!A)continue;for(const [k,v] of Object.entries(s.d))if(v&&!same(v,A.d[k])&&blocks[t.type].fields[k]&&(blocks[t.type].fields[k].type==='image'?/^img-/.test(v.src||''):true))t.d[k]=v}
 }
 return d
}
