// 손님에게 공개하는 화면에는 고객이 정하지 않은 금액을 싣지 않는다.
// 업종 예시 금액이 그대로 남은 자리만 문의로 바꾸고, 고객이 고친 금액과 맞다고 확인한 금액은 그대로 둔다.
import {composeOrig,isOrig} from './orig-model.mjs'
import {turnPack} from './renew.mjs'
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),ASK='문의',NUM=/\d/
const free=p=>({...p,items:p.items.map(x=>({...x,won:0,price:ASK})),opts:(p.opts||[]).map(([a,b])=>[a,b,0])})
const kept=(x,i,pack)=>{const s=pack.items.find(y=>y.name===x.name)||pack.items[i];return !!s&&x.price===s.price&&NUM.test(x.price||'')}
const pair=(doc,base,tpl)=>{const o={label:doc.ind.label,info:doc.info},pack=turnPack(base,doc.turn);return [composeOrig(tpl,{...o,pack}),composeOrig(tpl,{...o,pack:free(pack)})]}
export function samplePrices(doc,pack,tpl){
 if(!pack)return 0
 if(!isOrig(doc))return doc.data.items.filter((x,i)=>kept(x,i,pack)).length
 if(!tpl||!doc.auto||doc.auto.free||!pack.items.some(x=>x.won))return 0
 const [a,b]=pair(doc,pack,tpl);let n=0
 for(const s of ['t','n'])for(const k in b[s])if(same(doc[s][k],a[s][k])&&!same(a[s][k],b[s][k]))n++
 for(const k in b.l)for(const r of doc.l[k]||[]){const i=(a.l[k]||[]).findIndex(x=>same(x,r));if(i>=0&&b.l[k][i]&&!same(a.l[k][i],b.l[k][i]))n++}
 return n
}
export function clearPrices(doc,pack,tpl){
 if(!pack||!samplePrices(doc,pack,tpl))return doc
 const d=structuredClone(doc)
 if(!isOrig(d)){d.data.items.forEach((x,i)=>{if(kept(x,i,pack)){x.price=ASK;delete x.grades}});return d}
 const [a,b]=pair(d,pack,tpl)
 for(const k in b.t)if(same(d.t[k],a.t[k]))d.t[k]=b.t[k]
 for(const k in b.n)if(same(d.n[k],a.n[k]))d.n[k]=b.n[k]
 let all=true
 for(const k in b.l){const A=a.l[k]||[],B=b.l[k]||[];if(!d.l[k])continue;d.l[k]=d.l[k].map(r=>{const i=A.findIndex(x=>same(x,r));if(i<0){if(!same(A,B))all=false;return r}return B[i]||r})}
 d.hide=[...new Set([...d.hide,...b.hide.filter(x=>!a.hide.includes(x))])]
 d.auto={...d.auto,...(all?{free:1}:{}),...(b.auto.x&&same(d.auto.x,a.auto.x)?{x:b.auto.x}:{}),l:Object.fromEntries(Object.keys(d.auto.l||{}).map(k=>[k,b.auto.l[k]??d.auto.l[k]]))}
 return d
}
