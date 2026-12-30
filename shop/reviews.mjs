// 구매 후기. 산 손님만 주문한 상품마다 하나씩 쓴다. 상품마다 문서 하나, 홈페이지마다 요약 하나.
// 전자상거래법 제21조의4(2026-07-21 시행)에 따라 누가 쓰는지, 얼마나 보이는지, 별점을 어떻게 세는지, 언제 가리는지, 이의는 어떻게 하는지를 후기 첫 화면에서 볼 수 있게 한다(POLICY).
// 사장님은 정한 까닭이 있을 때만 가릴 수 있고, 가려도 별점은 평균에 그대로 들어간다. 가리면 쓴 손님에게 메일로 알리고 기록을 남긴다.
import {randomBytes} from 'node:crypto'
import {read,change} from '../studio/database.mjs'
import {check,digest} from '../studio/workflow.mjs'
import {mail} from './mail.mjs'
const doc=(k,v)=>'doc-'+digest(k+'|'+v),now=()=>new Date().toISOString(),revKey=(site,n)=>doc('rev',site+'|'+n),sumKey=site=>doc('revs',site),MAX=400
const text=(v,n)=>String(v??'').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g,'').trim().slice(0,n)
export const WHY={abuse:'욕설이나 다른 사람을 헐뜯는 말',private:'전화번호, 주소 같은 개인정보',ad:'광고나 도배',other:'이 상품과 상관없는 내용',false:'허위 사실로 확인된 내용'}
export const POLICY=[['누가 쓰나요','이 쇼핑몰에서 결제하고 상품을 받은 손님만 상품마다 하나씩 쓸 수 있습니다.'],['얼마나 보이나요','상품을 파는 동안 계속 보입니다. 쓴 손님은 언제든 고치거나 지울 수 있습니다.'],['별점은 어떻게 세나요','손님이 준 별 1개부터 5개까지를 그대로 평균 냅니다. 가린 후기의 별점도 들어갑니다. 순서는 최근에 쓴 것이 먼저이고 별점순으로 바꿀 수 있습니다.'],['언제 가리나요',Object.values(WHY).join(', ')+'일 때만 가립니다. 별점이 낮다는 이유로 가리지 않습니다. 가리면 쓴 손님에게 이유를 알립니다.'],['가린 것이 억울하면','판매자에게 주문 번호와 함께 연락해 주세요. 풀리지 않으면 구조픽(gujo.me/contact)에 알려 주시면 다시 확인합니다.']]
const mask=n=>{const a=[...String(n||'손님')];return a.length<2?a[0]+'*':a.length===2?a[0]+'*':a[0]+'*'.repeat(a.length-2)+a.at(-1)}
const pics=L=>(Array.isArray(L)?L:[]).filter(x=>/^[a-f0-9]{32}$/.test(x)).slice(0,5)
export const statsOf=async site=>(await read(sumKey(site))).value?.goods||{}
const shown=r=>({id:r.id,who:r.who,star:r.star,at:r.at,opt:r.opt||'',...(r.off?{off:WHY[r.off.why]||''}:{text:r.text,pics:r.pics||[]}),...(r.paid?{paid:r.paid}:{}),...(r.ed?{ed:1}:{}),...(r.reply?{reply:r.reply}:{})})
const SORT={new:(a,b)=>b.at.localeCompare(a.at),high:(a,b)=>b.star-a.star||b.at.localeCompare(a.at),low:(a,b)=>a.star-b.star||b.at.localeCompare(a.at)}
export async function page(site,n,{sort='new',pic=false,from=0}={}){
 const v=(await read(revKey(site,n))).value,all=v?.rows||[],s=(await statsOf(site))[n]||{c:0,s:0,b:[0,0,0,0,0]},L=all.filter(r=>!pic||r.pics?.length&&!r.off).sort(SORT[sort]||SORT.new),i=Math.max(0,from|0)
 return {c:s.c,s:s.s,b:s.b,photos:all.filter(r=>r.pics?.length&&!r.off).sort(SORT.new).flatMap(r=>r.pics.map(k=>({k,id:r.id}))).slice(0,20),rows:L.slice(i,i+10).map(shown),more:L.length>i+10,policy:POLICY}
}
const summary=(site,fn)=>change(v=>{v=v?.goods?v:{goods:{},list:[]};fn(v);return {value:v}},sumKey(site))
const count=(v,n,star,d)=>{const g=v.goods[n]??={c:0,s:0,b:[0,0,0,0,0]};g.c+=d;g.s+=star*d;g.b[star-1]+=d;if(g.c<=0)delete v.goods[n]}
const lineOf=(n,r)=>({id:r.id,n,at:r.at,star:r.star,who:r.who,o:r.o,t:r.text.slice(0,120),p:r.pics?.length||0,...(r.reply?{re:1}:{}),...(r.off?{off:1}:{})})
// 후기를 쓸 수 있는 주문인지. 상품을 받은 뒤(이용권은 확정된 뒤)부터 석 달까지
export const writable=o=>!!o.pay&&!o.claim&&(o.type==='cart'?['sent','done','closed']:['ready','closed']).includes(o.state)&&o.type!=='stay'&&Date.now()-Date.parse(o.pay.at)<120*86400000&&!(o.refunded>=o.total)
// o 는 손님이 열 수 있다고 확인한 주문. 돌려주는 fresh 는 처음 쓴 후기인지
export async function write(o,b){
 check(writable(o),'상품을 받은 뒤에 후기를 쓸 수 있습니다.',409);const l=o.lines[b.i|0];check(l,'후기를 쓸 상품을 골라 주세요.',400);const star=b.star|0,t=text(b.text,1000);check(star>=1&&star<=5,'별점을 골라 주세요.',400);check(t.length>=5,'후기를 다섯 글자 이상 적어 주세요.',400)
 const id=o.reviews?.[b.i|0]?.id,P=pics(b.pics);let was,r
 await change(v=>{v=v?.rows?v:{rows:[]};was=id?v.rows.find(x=>x.id===id):null;if(was){was={...was};r=v.rows.find(x=>x.id===id);check(!r.off,'가려진 후기는 고칠 수 없습니다.',409);Object.assign(r,{star,text:t,pics:P,ed:now()})}else{r={id:'R'+randomBytes(8).toString('hex'),o:o.id,i:b.i|0,...(o.mid?{mid:o.mid}:{}),who:mask(o.buyer.n),opt:l.o||'',star,text:t,pics:P,at:now()};v.rows.push(r);if(v.rows.length>MAX)v.rows=v.rows.sort(SORT.new).slice(0,MAX)}return {value:v}},revKey(o.site,l.n))
 await summary(o.site,v=>{if(was)count(v,l.n,was.star,-1);count(v,l.n,star,1);v.list=[lineOf(l.n,r),...v.list.filter(x=>x.id!==r.id)].slice(0,400)});return {id:r.id,star,text:t,pics:P,n:l.n,fresh:!was}
}
export async function erase(o,i){
 const l=o.lines[i|0],id=o.reviews?.[i|0]?.id;check(l&&id,'후기를 찾을 수 없습니다.',404);let was=null
 await change(v=>{v=v?.rows?v:{rows:[]};was=v.rows.find(x=>x.id===id)||null;v.rows=v.rows.filter(x=>x.id!==id);return {value:v}},revKey(o.site,l.n));if(was)await summary(o.site,v=>{count(v,l.n,was.star,-1);v.list=v.list.filter(x=>x.id!==id)})
}
// 적립금을 받고 쓴 후기에는 그 사실을 적는다
export const markPaid=(site,n,id,won)=>change(v=>{const r=v?.rows?.find(x=>x.id===id);if(r)r.paid=won;return {value:v||{rows:[]}}},revKey(site,n))
export const mineOf=async o=>Object.fromEntries((await Promise.all(Object.entries(o.reviews||{}).map(async([i,x])=>{const l=o.lines[i],r=l&&(await read(revKey(o.site,l.n))).value?.rows?.find(r=>r.id===x.id);return r?[i,{id:r.id,star:r.star,text:r.text,pics:r.pics||[],...(r.off?{off:WHY[r.off.why]}:{})}]:null}))).filter(Boolean))
// ---- 사장님
export async function sellerList(site){const v=(await read(sumKey(site))).value||{goods:{},list:[]};const all=Object.values(v.goods).reduce((a,g)=>({c:a.c+g.c,s:a.s+g.s,b:a.b.map((x,i)=>x+g.b[i])}),{c:0,s:0,b:[0,0,0,0,0]});return {...all,list:v.list}}
export async function sellerDo(site,b,shop,emailOf){
 const n=String(b.n||''),id=String(b.id||'');check(/^R[a-f0-9]{16}$/.test(id),'후기를 확인해 주세요.',400)
 if(b.act==='open'){const r=(await read(revKey(site,n))).value?.rows?.find(x=>x.id===id);check(r,'지워진 후기입니다.',404);return {...shown(r),text:r.text,pics:r.pics||[],o:r.o,...(r.off?{off:r.off,offWhy:WHY[r.off.why]}:{})}}
 let r;const upd=fn=>change(v=>{r=v?.rows?.find(x=>x.id===id);check(r,'지워진 후기입니다.',404);fn(r);return {value:v}},revKey(site,n))
 if(b.act==='reply'){const t=text(b.text,600);await upd(r=>{if(t)r.reply={t,at:now()};else delete r.reply})}
 else if(b.act==='hide'){check(WHY[b.why],'가리는 까닭을 골라 주세요.',400);await upd(r=>{r.off={why:b.why,at:now()};(r.log??=[]).push({at:now(),t:'가림 · '+WHY[b.why]})});const to=await emailOf(r).catch(()=>'');if(to)await mail({to,shop,subject:shop+' 후기를 가렸습니다',lines:['‘'+n+'’에 남긴 후기를 다른 손님에게 보이지 않게 했습니다.','까닭: '+WHY[b.why],'별점은 평균에 그대로 들어갑니다. 받아들이기 어려우면 '+shop+'에 주문 번호 '+r.o+'와 함께 연락해 주세요. 풀리지 않으면 구조픽(gujo.me/contact)에 알려 주세요.']}).catch(()=>{})}
 else if(b.act==='unhide')await upd(r=>{delete r.off;(r.log??=[]).push({at:now(),t:'다시 보임'})})
 else check(false,'지원하지 않는 작업입니다.',400)
 await summary(site,v=>{const i=v.list.findIndex(x=>x.id===id);if(i>=0)v.list[i]=lineOf(n,r)});return sellerDo(site,{...b,act:'open'},shop,emailOf)
}
export async function rename(site,from,to){
 const v=(await read(revKey(site,from))).value;if(!v?.rows?.length)return;await change(x=>({value:{rows:[...(x?.rows||[]),...v.rows].sort(SORT.new).slice(0,MAX)}}),revKey(site,to));await change(()=>({value:{rows:[]}}),revKey(site,from))
 await summary(site,s=>{const g=s.goods[from];if(g){const t=s.goods[to]??={c:0,s:0,b:[0,0,0,0,0]};t.c+=g.c;t.s+=g.s;t.b=t.b.map((x,i)=>x+g.b[i]);delete s.goods[from]}for(const x of s.list)if(x.n===from)x.n=to})
}
