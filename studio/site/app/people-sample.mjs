// 고객별 홈페이지의 예시 자료. 시험 주소에서 ?sample=1 을 붙였을 때만 쓴다. 서버의 고객 자료를 읽지 않고, 모두 지어낸 예시라고 화면에 적는다.
import {api,TRYHOST} from './kit.mjs'
import {composeOrig} from '../orig-model.mjs'
import {today} from '../extra.mjs'
export const DEMO=TRYHOST&&new URLSearchParams(location.search).has('sample'),Q=DEMO?'?sample=1':''
const H=3600000,at=h=>new Date(Date.now()-h*H).toISOString(),S=[
 {id:'EX-1',p:1,shop:'예시 한식당',industry:'식당',tpl:['restaurant','온밥상'],step:'paid',a:1500,t:.4,v:2,n:[34,61,9]},
 {id:'EX-2',p:1,shop:'예시 카페',industry:'카페',tpl:['cafe','로스팅하우스 연남'],step:'draft',a:5,t:2,v:0,n:[0,0,0]},
 {id:'EX-3',p:2,shop:'예시 미용실',industry:'미용실',tpl:['hair','헤어살롱 온'],step:'free',a:30,t:3,v:4,n:[28,28,6],left:17},
 {id:'EX-4',p:3,shop:'예시 숙소',industry:'독채 숙소',tpl:['stay','물낯'],step:'end',a:90,t:70,v:1,n:[12,12,1]}],BELL={1:1,2:2,3:0}
const L=(site,i,h,name,item,message,status,answers=[])=>({id:site+'-'+i,site,at:at(h),name,phone:'010-0000-000'+i,item,answers,message,photos:[],status})
const LEADS=[L('EX-1',1,5,'예시 손님 가','반찬 세트','어제 받은 반찬 세트 하나가 국물이 새서 왔어요.\n환불이 되는지 알려 주세요.','신규'),L('EX-1',2,20,'예시 손님 나','단체 예약','토요일 저녁 12명 자리가 있을까요?','신규',[['인원','12명']]),L('EX-1',3,260,'예시 손님 다','','주차가 되는지 궁금합니다.','완료'),L('EX-3',4,2,'예시 손님 라','염색','뿌리 염색은 얼마나 걸리나요?','신규')]
// 주문: 몇 시간 전, 상품, 수량, 금액, 상태, 결제했는지, 돌려준 금액, 취소 요청
const O=(p,i,h,site,n,q,total,state,paid,refunded=0,why='',stay)=>({p,q,why,id:'EO-'+i,at:at(h),state,type:stay?'stay':'cart',how:stay?'none':'ship',total,refunded,n,c:1,who:'예시 구매자 '+i,site,shop:S.find(s=>s.id===site).shop,...(why?{claim:1}:{}),...(paid?{paid:at(h-.1),out:state==='closed'?Math.round((total-refunded)*.9615):0}:{}),...(stay?{a:today(Date.now()+stay[0]*24*H),b:today(Date.now()+stay[1]*24*H)}:{})})
const ORDERS=[O(1,1,3,'EX-1','예시 반찬 세트',1,19000,'paid',true),O(1,2,28,'EX-1','예시 반찬 세트',2,38000,'sent',true,0,'하나가 국물이 새서 도착했어요. 그만큼 돌려받고 싶어요.'),O(1,3,75,'EX-1','예시 갈비찜 2인분',1,42000,'done',true),O(1,4,800,'EX-1','예시 갈비찜 2인분',3,126000,'closed',true,42000),O(1,5,900,'EX-1','예시 반찬 세트',1,19000,'cancelled',false),O(3,6,700,'EX-4','예시 독채',1,180000,'closed',true,0,'',[-20,-19]),O(3,7,80,'EX-4','예시 독채',1,180000,'asked',false,0,'',[9,10])]
const B=(p,i,h,label,shop,amount,status,d,time)=>({p,id:'EB-'+i,label,shop,amount,status,created:Date.now()-h*H,date:today(Date.now()+d*24*H),time,contact:'010-0000-000'+i})
const BOOKS=[B(2,1,1,'예시 커트','예시 미용실',22000,'requested',1,'14:00'),B(2,2,9,'예시 염색','예시 미용실',68000,'confirmed',2,'11:00')]
const FEE={1:[[at(1400),'홈페이지 제작','예시 한식당',99000,'카드'],[at(680),'월 관리','예시 한식당',19000,'카드']],2:[],3:[]}
const month=t=>today(Date.parse(t)).slice(0,7),add=(l,f)=>l.reduce((n,x)=>n+f(x),0)
const mine=p=>S.filter(s=>s.p===p).sort((a,b)=>a.t-b.t),leads=id=>LEADS.filter(l=>l.site===id)
const person=p=>{const L=mine(p),count={};for(const s of L)count[s.step]=(count[s.step]||0)+1;return {key:String(p),email:p+'@example.com',me:false,shops:L.map(s=>s.shop),count,first:at(Math.max(...L.map(s=>s.a))),last:at(Math.min(...L.map(s=>s.t))),n:L.length}}
const fee=p=>{const rows=FEE[p].map(([at,what,shop,won,how])=>({at,what,shop,won,how})).sort((a,b)=>a.at<b.at?1:-1);return {rows,plans:p===1?[{shop:'예시 한식당',price:19000,end:today(Date.now()+3*24*H),stop:false,auto:true}]:[],wait:0,all:add(rows,x=>x.won),month:add(rows.filter(x=>month(x.at)===today().slice(0,7)),x=>x.won)}}
const cut=L=>{const x={gross:add(L,o=>o.total),refunds:add(L,o=>o.refunded),fee:add(L,o=>Math.round((o.total-o.refunded)*.035)),vat:0,pg:0};x.vat=Math.round(x.fee*.1);x.due=x.gross-x.refunds-x.fee-x.vat;return x}
const shop=p=>{const L=ORDERS.filter(o=>o.p===p),paid=L.filter(o=>o.paid),M=[...new Set(paid.map(o=>month(o.at)))].sort().reverse(),n=f=>L.filter(f).length
 return {total:{orders:n(o=>o.state!=='cancelled'),todo:n(o=>o.state==='paid'||o.state==='asked'||o.claim),asked:n(o=>o.state==='asked'),claims:n(o=>o.claim),paid:paid.length,...cut(paid),out:add(paid,o=>o.out)},months:M.map(m=>({month:m,...cut(paid.filter(o=>month(o.at)===m))}))}}
const sold=p=>{const d=shop(p),m=d.months.find(m=>m.month===today().slice(0,7));return {all:d.total.gross-d.total.refunds,month:m?m.gross-m.refunds:0}}
const detail=o=>({id:o.id,state:o.state,lines:[{n:o.n,q:o.q,p:o.total/o.q}],buyer:{n:o.who,p:'0100000000'+o.id.slice(-1)},receiver:'',refunds:o.refunded?[{amount:o.refunded,at:o.at}]:[],claim:o.why?{at:at(5),reason:o.why}:null,ask:'',pay:o.paid?{method:'신용카드',name:'예시카드',at:o.paid}:null,track:['sent','done','closed'].includes(o.state)&&o.how==='ship'?{co:'예시 택배',no:'000000000000'}:null,log:[{at:o.at,by:'손님',t:'주문'},...(o.paid?[{at:o.paid,by:'자동',t:'결제 완료'}]:[]),...(o.why?[{at:at(5),by:'손님',t:'반품 요청 · '+o.why}]:[])]})
const order=s=>s.step==='draft'?null:{receipt:'',status:'',paid:s.step==='paid',open:s.step!=='end',tried:true,until:at(-(s.left||0)),now:new Date().toISOString(),price:99000,version:0}
const card=s=>({id:s.id,shop:s.shop,industry:s.industry,tpl:{id:s.tpl[0],title:s.tpl[1]},date:at(s.a),touched:at(s.t),published:s.v,way:'sample',price:99000,order:order(s),step:s.step,shut:false,n:{v7:s.n[0],v30:s.n[1],c30:s.n[2],l30:leads(s.id).length,fresh:leads(s.id).filter(l=>l.status==='신규').length}})
// 30일치 예시 횟수. 합계가 위 숫자와 맞게 나눈다.
const spread=(week,month)=>{const D=Array(30).fill(0);for(let i=0;i<week;i++)D[29-(i*3)%7]++;for(let i=0;i<month-week;i++)D[22-(i*5)%23]++;return D}
export async function sample(action,b={}){
 if(action==='own.list')return {people:[1,2,3].map(p=>({...person(p),fee:{all:fee(p).all,month:fee(p).month,wait:0},sold:sold(p)})).sort((a,b)=>a.last<b.last?1:-1)}
 if(action==='own.person'){const p=+b.key,k=st=>{const r=BOOKS.filter(r=>r.p===p&&r.status===st);return {n:r.length,won:add(r,r=>r.amount)}};if(!mine(p).length)throw Error('예시 고객을 찾을 수 없습니다.')
  return {person:{...person(p),bells:BELL[p]},sites:mine(p).map(card),fee:fee(p),shop:shop(p),book:{wait:k('requested'),on:k('confirmed'),done:k('completed'),off:k('cancelled')},logs:p===1?[{at:at(1),what:'leads',shop:'예시 한식당'},{at:at(26),what:'site',shop:'예시 한식당'}]:[]}}
 if(action==='own.leads')return {rows:LEADS.filter(l=>b.id?l.site===b.id:S.find(s=>s.id===l.site).p===+b.key).map(l=>({...l,shop:S.find(s=>s.id===l.site).shop})).sort((a,b)=>a.at<b.at?1:-1)}
 if(action==='own.order'){const o=ORDERS.find(o=>o.id===b.id);if(!o)throw Error('예시 주문을 찾을 수 없습니다.');return detail(o)}
 if(action==='own.trade')return {orders:ORDERS.filter(o=>o.p===+b.key).sort((a,b)=>a.at<b.at?1:-1),books:BOOKS.filter(r=>r.p===+b.key).sort((a,b)=>b.created-a.created)}
 const s=S.find(s=>s.id===b.id);if(!s)throw Error('예시 홈페이지를 찾을 수 없습니다.')
 const {pkg}=await api('site.template',{template:s.tpl[0]}),doc=composeOrig(pkg,{label:s.industry,info:{shop:s.shop,phone:'02-000-0000',address:'서울 중구 세종대로 1',hours:'평일 10:00–19:00'}})
 if(b.do==='open')return {tpl:pkg,site:card(s),rev:1,draft:doc,schema:pkg.schema||null,live:s.v?{v:s.v,at:at(s.t)}:null,history:Array.from({length:Math.max(0,s.v-1)},(_,i)=>({v:s.v-1-i,at:at(s.t+(i+1)*(s.a-s.t)/s.v)})),leads:leads(s.id).filter(l=>l.status==='신규').length,same:!!s.v,who:String(s.p),email:s.p+'@example.com',bells:BELL[s.p]}
 if(b.do==='version')return {doc,tpl:pkg}
 if(b.do==='stats'){const v=spread(s.n[0],s.n[1]),c=spread(Math.ceil(s.n[2]/2),s.n[2]),R=leads(s.id);return {days:v.map((x,i)=>({d:today(Date.now()-(29-i)*86400000),v:x,q:0,c:c[i],k:0,m:0,l:R.filter(x=>today(Date.parse(x.at))===today(Date.now()-(29-i)*86400000)).length}))}}
 throw Error('예시라 QR코드는 만들지 않습니다.')
}
