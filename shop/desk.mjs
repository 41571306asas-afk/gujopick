// 사장님 관리페이지 한 화면에 필요한 자료를 한 번에 모은다. 읽기만 한다.
// 날짜별 매출은 주문한 날에 결제 금액에서 환불을 뺀 값으로 적는다. 결제 전 주문은 매출에 넣지 않는다.
import {read} from '../studio/database.mjs'
import {companyBank} from '../studio/company.mjs'
import {mode as payMode} from '../pay/payple.mjs'
import {expired} from '../studio/ops.mjs'
import {card,docId} from '../studio/site/store.mjs'
import {bells} from '../studio/site/alerts.mjs'
import {langOn} from '../studio/site/lang-store.mjs'
import {planOf} from '../studio/site/plans.mjs'
import {goods,moreOf} from '../studio/site/pay-offers.mjs'
import {board,rows,shopDoc,load,picture,stockOf,shown,hide,factsOf} from './orders.mjs'
import {legalOf} from './terms.mjs'
import {homeUrl} from '../studio/site/address.mjs'
import {month,kday,plus} from './fees.mjs'
// 낼 수수료가 있을 때 내는 방법: 카드가 열려 있는지, 구조픽 계좌
export async function dueWays(dues){
 if(!dues?.some(d=>['unpaid','paying'].includes(d.state)))return null
 const c=await companyBank();return {card:payMode()!=='off',bank:c?.account?{bank:c.bank,no:c.account,name:c.holder}:null}
}
const DAYS=90,LIVE=['asked','bank','paid','ready','sent','done']
export async function desk(s,site,now=Date.now()){
 const svc=site.order?s.orders.find(x=>x.kind==='service'&&x.receipt===site.order):null,base={id:site.receipt,shop:site.shop||'',industry:site.industry,card:card(s,site),bells:await bells(site.uid),...(langOn()?{langs:planOf(svc).langs||[]}:{})}
 const shop=await shopDoc(site.receipt);if(!svc||expired(svc,now))return {...base,none:true,account:hide(shop.account),deposit:shown(shop),deal:shop.deal?.at||''}
 const today=kday(now),first=plus(today,1-DAYS),B=await board(svc),S=await load(svc).catch(()=>null)
 const L=[];for(const m of (shop.months||[]).slice(-13))L.push(...(await rows(site.receipt,m)).filter(r=>r.state!=='wait'))
 L.sort((a,b)=>b.at.localeCompare(a.at))
 const hits=(await read(docId('hits',site.receipt))).value?.days||{},leads=((await read(docId('leads',site.receipt))).value?.rows||[]).filter(x=>Date.parse(x.at)>=now-DAYS*86400000).sort((a,b)=>b.at.localeCompare(a.at))
 const net=r=>r.paid?r.total-(r.refunded||0):0,days=new Map();for(let i=0;i<DAYS;i++){const d=plus(first,i),x=hits[d]||{};days.set(d,{d,won:0,n:0,v:(x.v||0)+(x.q||0),q:x.q||0,c:x.c||0,k:x.k||0,m:x.m||0,l:0})}
 for(const r of L){const x=days.get(kday(r.at));if(!x)continue;x.won+=net(r);if(r.state!=='cancelled')x.n++}
 for(const x of leads){const d=days.get(kday(x.at));if(d)d.l++}
 // 어디에서 들어왔는지. 최근 30일이고, 사이트 이름만 나눠 센 값이다.
 const came={};for(const [d,x] of Object.entries(hits))if(d>=plus(today,-29))for(const [k,n] of Object.entries(x.from||{}))came[k]=(came[k]||0)+n
 // 상품별 판매: 최근 30일. 상품 묶음이 적히기 전의 주문은 첫 상품으로 센다.
 const from=plus(today,-29),sold={};for(const r of L)if(r.paid&&net(r)>0&&kday(r.at)>=from)for(const [n,q,won] of r.g?.length?r.g:[[r.room||r.n,1,r.total]]){const x=sold[n]??={n,q:0,won:0};x.q+=q;x.won+=won}
 const P=B.policy||{},G=new Map();if(S&&P.can)for(const x of [...(P.own?[]:goods(S.tpl,S.doc)),...moreOf(S.mall)]){const g=G.get(x.n);if(g){g.p=Math.min(g.p,x.p);g.many=true;continue}G.set(x.n,{n:x.n,p:x.p,k:picture(S,x.k),q:P.type==='cart'?stockOf(shop,P,x.n):null,sold:sold[x.n]?.q||0})}
 const months={};for(const r of L)if(r.paid){const x=months[month(r.at)]??={m:month(r.at),n:0,gross:0,refunds:0,cut:0,due:0};x.n++;x.gross+=r.total;x.refunds+=r.refunded||0;x.cut+=r.fee.fee+r.fee.vat+r.fee.pg;x.due+=r.b?net(r)+r.fee.due:r.fee.due}
 const stage=Object.fromEntries([...LIVE,'closed','cancelled'].map(k=>[k,L.filter(r=>r.state===k&&!(r.claim&&LIVE.includes(k))&&(LIVE.includes(k)||kday(r.at)>=from)).length]));stage.claim=L.filter(r=>r.claim).length
 return {...base,url:homeUrl(svc)||'/site/'+(svc.publicKey||svc.trial?.key||''),today,days:[...days.values()],came,stage,months:Object.values(months).sort((a,b)=>b.m.localeCompare(a.m)),
  orders:L.filter(r=>kday(r.at)>=first||LIVE.includes(r.state)||r.claim).slice(0,600).map(({fee,out,closeAt,back,bill,p,u,...r})=>({...r,...(fee?{due:fee.due}:{})})),older:(shop.months||[]).filter(m=>m<first.slice(0,7)).reverse(),
  top:Object.values(sold).sort((a,b)=>b.won-a.won).slice(0,6).map(x=>({...x,k:G.get(x.n)?.k||''})),goods:[...G.values()],
  leads:{fresh:leads.filter(x=>x.status==='신규').length,called:leads.filter(x=>x.status==='연락함').length,done:leads.filter(x=>x.status==='완료').length,rows:leads.slice(0,6).map(({id,at,name,phone,item,message,status})=>({id,at,name,phone,item,message:String(message||'').slice(0,90),status}))},
  legal:S?legalOf(factsOf(S),shop).docs.map(({k,title,own,from,next})=>({k,title,own,from,...(next?{next:next.from}:{})})):[],
  policy:P,mode:B.mode,why:B.why,account:B.account,deposit:B.deposit,deal:B.deal,mem:B.mem,checked:B.checked,pays:B.pays,bankFee:B.bankFee,phoneOpen:B.phoneOpen,phone:B.phone,dues:B.dues,late:B.late,tel:B.tel,sheets:[...new Set([B.thisMonth,...B.months])],rooms:B.rooms,blocks:B.blocks,money:B.money,bills:B.bills}
}
