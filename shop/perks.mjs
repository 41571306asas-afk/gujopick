// 쿠폰과 적립금. 회원만 쓴다. 할인은 모두 판매자가 부담하고, 구조픽 수수료는 실제로 결제한 금액에만 붙는다.
// 규칙은 홈페이지마다 문서 하나(perks), 손님이 가진 것은 회원 문서 안(cps 쿠폰, pt 적립금, hold 주문에 묶어 둔 것)에 둔다.
// 결제를 시작할 때 묶고(take), 결제가 안 되거나 전액 환불하면 되돌린다(back). 주문 번호로 한 번씩만 하므로 같은 알림이 두 번 와도 어긋나지 않는다.
import {randomBytes} from 'node:crypto'
import {read,change} from '../studio/database.mjs'
import {check,digest} from '../studio/workflow.mjs'
const doc=(k,v)=>'doc-'+digest(k+'|'+v),now=()=>new Date().toISOString(),key=site=>doc('perks',site),rowKey=(site,email)=>doc('member',site+'|'+email),MIN=100
const won=n=>Number(n).toLocaleString('ko-KR')+'원',int=(v,a,b)=>Number.isSafeInteger(v)&&v>=a&&v<=b,line=(v,n)=>String(v??'').replace(/[\u0000-\u001f\u007f<>]/g,' ').replace(/\s+/g,' ').trim().slice(0,n),kday=(t=Date.now())=>new Date(t+9*3600000).toISOString().slice(0,10),plus=(d,n)=>new Date(Date.parse(d+'T00:00:00Z')+n*86400000).toISOString().slice(0,10)
export const ruleOf=async site=>(await read(key(site))).value||{}
export const amountText=c=>c.kind==='pct'?c.v+'%'+(c.max?' (최대 '+won(c.max)+')':''):won(c.v)
// 상품 화면에 보일 혜택
export const shown=R=>({join:R?.join?.on?{t:amountText(R.join),min:R.join.min||0,days:R.join.days||0}:null,point:R?.point?.on?{pct:R.point.pct||0,min:R.point.min||0,rv:R.point.rv||0}:null})
export const SAMPLE={join:{on:true,kind:'won',v:3000,min:30000,days:30},point:{on:true,pct:1,min:1000,rv:500}}
const couponOf=(c,src,at=Date.now())=>({id:'C'+randomBytes(6).toString('hex'),name:c.name||'첫 가입 쿠폰',kind:c.kind,v:c.v,max:c.max||0,min:c.min||0,until:c.until||(c.days?plus(kday(at),c.days):''),src,at:now()})
// 새 회원에게 줄 쿠폰
export async function welcome(site){const R=await ruleOf(site);return R.join?.on?[couponOf({...R.join,name:'첫 가입 쿠폰'},'join')]:[]}
const cutOf=(c,sum)=>sum<(c.min||0)?0:Math.min(sum,c.kind==='pct'?Math.min(Math.floor(sum*c.v/100),c.max||Infinity):c.v)
const alive=(c,d=kday())=>!c.used&&(!c.until||c.until>=d)
// 주문서에서 고를 수 있는 것
export async function choices(site,m,q){
 if(!m)return null;const R=await ruleOf(site),d=kday()
 return {pt:m.pt||0,min:R.point?.min||0,pts:!!R.point?.on||(m.pt||0)>0,cps:(m.cps||[]).filter(c=>alive(c,d)).map(c=>({id:c.id,name:c.name,t:amountText(c),min:c.min,until:c.until,cut:cutOf(c,q.sum)})).sort((a,b)=>b.cut-a.cut),earn:R.point?.on?R.point.pct:0}
}
// 쿠폰과 적립금을 뺀 금액. 결제할 금액이 100원보다 적어지지 않게 맞춘다
export async function apply(site,m,q,b){
 const cid=String(b.cp||''),want=Number(b.pt)||0;if(!m||!cid&&!want)return q
 const R=await ruleOf(site),deals=[...q.deals],room=q.total-MIN;let left=room,perk={}
 if(cid){const c=(m.cps||[]).find(x=>x.id===cid);check(c&&alive(c),'이미 썼거나 기간이 지난 쿠폰입니다.',409);const v=Math.min(cutOf(c,q.sum),left);check(v>0,won(c.min)+'부터 쓸 수 있는 쿠폰입니다.',409);deals.push({label:'쿠폰 · '+c.name,won:-v});left-=v;perk={cp:c.id,cw:v}}
 if(want){check(int(want,1,100000000)&&want<=(m.pt||0),'가진 적립금보다 많이 쓸 수 없습니다.',409);check((m.pt||0)>=(R.point?.min||0),won(R.point.min)+'부터 쓸 수 있는 적립금입니다.',409);const v=Math.min(want,left);if(v>0){deals.push({label:'적립금',won:-v});left-=v;perk.pt=v}}
 const off=room-left;return {...q,deals,sum:q.sum-off,total:q.total-off,perk}
}
const log=(v,won_,why,o)=>{v.ptl=[{at:now(),won:won_,why,...(o?{o}:{})},...(v.ptl||[])].slice(0,120)}
const emailOf=async(site,id)=>id?(await read(doc('members',site+'|'+id[1]))).value?.rows?.[id]?.e||'':''
const member=async(site,id,fn)=>{const e=await emailOf(site,id);if(!e)return null;return change(v=>{if(v?.id!==id)return {value:v};return {value:v,out:fn(v)}},rowKey(site,e)).then(r=>r.out)}
export const plan=async(site,m)=>{if(!m)return {};const R=await ruleOf(site);return R.point?.on&&R.point.pct?{earn:R.point.pct}:{}}
export async function take(o){
 if(!o.mid||!o.perk?.cp&&!o.perk?.pt)return
 const e=await emailOf(o.site,o.mid);check(e,'탈퇴한 회원의 쿠폰이나 적립금은 쓸 수 없습니다. 다시 주문해 주세요.',409)
 await change(v=>{check(v?.id===o.mid,'회원 정보를 찾을 수 없습니다.',409);if(v.hold?.[o.id])return {value:v}
  const p=o.perk;if(p.cp){const c=(v.cps||[]).find(x=>x.id===p.cp);check(c&&!c.used,'이미 쓴 쿠폰입니다. 다시 주문해 주세요.',409);c.used={o:o.id,at:now()}}
  if(p.pt){check((v.pt||0)>=p.pt,'적립금이 모자랍니다. 다시 주문해 주세요.',409);v.pt-=p.pt;log(v,-p.pt,'주문에 사용',o.id)}
  (v.hold??={})[o.id]={cp:p.cp||'',pt:p.pt||0};return {value:v}},rowKey(o.site,e))
}
export const back=async o=>{if(o.mid&&(o.perk?.cp||o.perk?.pt))await member(o.site,o.mid,v=>{const h=v.hold?.[o.id];if(!h)return;if(h.cp){const c=(v.cps||[]).find(x=>x.id===h.cp);if(c?.used?.o===o.id)delete c.used}if(h.pt){v.pt=(v.pt||0)+h.pt;log(v,h.pt,'주문 취소로 돌려받음',o.id)}delete v.hold[o.id]})}
// 구매가 확정되면 실제로 낸 상품 금액에서 적립한다. 배송비에는 붙지 않는다
export async function earn(o){
 if(!o.mid||o.state!=='closed')return 0;const n=Math.floor(Math.max(0,o.total-(o.refunded||0)-(o.ship||0)-(o.far||0))*(o.perk?.earn||0)/100)
 return await member(o.site,o.mid,v=>{if(v.hold)delete v.hold[o.id];if(n<1||(v.ptl||[]).some(x=>x.o===o.id&&x.why==='구매 확정 적립'))return 0;v.pt=(v.pt||0)+n;log(v,n,'구매 확정 적립',o.id);return n})||0
}
export async function earnReview(o,id){const R=await ruleOf(o.site),n=R.point?.on?R.point.rv||0:0;if(!n||!o.mid)return 0;return await member(o.site,o.mid,v=>{if((v.ptl||[]).some(x=>x.o===id))return 0;v.pt=(v.pt||0)+n;log(v,n,'후기 적립',id);return n})||0}
// ---- 손님 화면
export async function mine(site,m){const R=await ruleOf(site),d=kday();return {pt:m.pt||0,log:(m.ptl||[]).slice(0,40).map(({at,won,why})=>({at,won,why})),cps:(m.cps||[]).map(c=>({id:c.id,name:c.name,t:amountText(c),min:c.min,until:c.until,st:c.used?'used':c.until&&c.until<d?'over':'ok'})).sort((a,b)=>(a.st!=='ok')-(b.st!=='ok')).slice(0,60),codes:Object.values(R.codes||{}).some(c=>c.on),...shown(R)}}
export async function redeem(site,m,code){
 code=String(code||'').trim().toUpperCase();check(/^[A-Z0-9가-힣]{2,20}$/.test(code),'쿠폰 번호를 확인해 주세요.',400);let c
 check(!(m.cps||[]).some(x=>x.src==='code:'+code),'이미 받은 쿠폰입니다.',409)
 await change(v=>{c=v?.codes?.[code];check(c?.on&&(!c.until||c.until>=kday()),'쓸 수 없는 쿠폰 번호입니다.',404);check(!c.cap||(c.n||0)<c.cap,'준비한 쿠폰이 모두 나갔습니다.',409);c.n=(c.n||0)+1;return {value:v}},key(site))
 await change(v=>{check(v?.id===m.id,'다시 로그인해 주세요.',401);check(!(v.cps||[]).some(x=>x.src==='code:'+code),'이미 받은 쿠폰입니다.',409);v.cps=[...(v.cps||[]),couponOf(c,'code:'+code)].slice(-80);return {value:v}},rowKey(site,m.email));return {ok:true}
}
// ---- 사장님 화면
const worth=c=>{const kind=c.kind==='pct'?'pct':'won',v=Number(c.v),min=Number(c.min)||0,max=Number(c.max)||0;check(kind==='pct'?int(v,1,90):int(v,100,1000000),kind==='pct'?'할인율을 1%부터 90% 사이로 적어 주세요.':'할인 금액을 100원부터 적어 주세요.',400);check(int(min,0,100000000)&&int(max,0,10000000),'금액을 확인해 주세요.',400);if(kind==='won')check(!min||min>=v,'최소 주문 금액은 할인 금액보다 커야 합니다.',400);return {kind,v,min,...(kind==='pct'&&max?{max}:{})}}
export async function save(site,b){
 if(b.join){const on=b.join.on===true,w=on?worth(b.join):null,days=Number(b.join.days)||0;if(on)check(int(days,0,365),'쓸 수 있는 기간을 확인해 주세요.',400);await change(v=>({value:{...(v||{}),join:on?{on,...w,days}:{...(v?.join||{}),on}}}),key(site))}
 if(b.point){const p=b.point,on=p.on===true,pct=Number(p.pct)||0,min=Number(p.min)||0,rv=Number(p.rv)||0;if(on)check(pct>=0&&pct<=20&&int(Math.round(pct*10),0,200)&&int(min,0,1000000)&&int(rv,0,100000)&&(pct||rv),'적립률은 20%까지, 후기 적립은 10만 원까지 정할 수 있습니다.',400);await change(v=>({value:{...(v||{}),point:on?{on,pct,min,rv}:{...(v?.point||{}),on}}}),key(site))}
 if(b.code){const code=String(b.code.code||'').trim().toUpperCase();check(/^[A-Z0-9가-힣]{2,20}$/.test(code),'쿠폰 번호는 한글, 영문, 숫자 2~20자로 정해 주세요.',400)
  if(b.code.act==='remove')await change(v=>{if(v?.codes)delete v.codes[code];return {value:v||{}}},key(site))
  else if(b.code.act==='on'||b.code.act==='off')await change(v=>{check(v?.codes?.[code],'쿠폰을 찾을 수 없습니다.',404);v.codes[code].on=b.code.act==='on';return {value:v}},key(site))
  else{const w=worth(b.code),until=String(b.code.until||''),cap=Number(b.code.cap)||0;check(!until||/^\d{4}-\d\d-\d\d$/.test(until)&&until>=kday(),'끝나는 날을 확인해 주세요.',400);check(int(cap,0,1000000),'수량을 확인해 주세요.',400);await change(v=>{v=v||{};const L=v.codes??={};check(!L[code],'이미 있는 쿠폰 번호입니다.',409);check(Object.keys(L).length<50,'쿠폰은 50개까지 만들 수 있습니다.',409);L[code]={code,name:line(b.code.name,30)||code,...w,until,cap,n:0,on:true,at:now()};return {value:v}},key(site))}}
 return view(site)
}
export async function view(site){const R=await ruleOf(site);return {join:R.join||{on:false},point:R.point||{on:false},codes:Object.values(R.codes||{}).sort((a,b)=>b.at.localeCompare(a.at)).map(c=>({...c,t:amountText(c)}))}}
// 사장님이 손님에게 직접 주거나 거두는 적립금
export async function gift(site,id,n,why){check(int(Math.abs(n),1,1000000),'적립금을 확인해 주세요.',400);const r=await member(site,id,v=>{check((v.pt||0)+n>=0,'가진 적립금보다 많이 뺄 수 없습니다.',409);v.pt=(v.pt||0)+n;log(v,n,line(why,30)||(n>0?'사장님이 드림':'사장님이 뺌'));return {pt:v.pt}});check(r,'회원에게만 드릴 수 있습니다.',404);return r}
