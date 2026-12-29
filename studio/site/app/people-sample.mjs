// 고객별 홈페이지와 사장님 관리페이지의 예시 자료. 시험 주소에서 ?sample=1 을 붙였을 때만 쓴다. 서버의 고객 자료를 읽지 않고, 모두 지어낸 예시라고 화면에 적는다.
// 주문과 방문을 정해진 차례의 난수로 만들고, 화면마다 보이는 합계는 전부 여기서 계산해 서로 맞는다.
import {api,TRYHOST} from './kit.mjs'
import {composeOrig} from '../orig-model.mjs'
import {today} from '../extra.mjs'
import {label} from './shop.mjs'
export const DEMO=TRYHOST&&new URLSearchParams(location.search).has('sample'),Q=DEMO?'?sample=1':''
const H=3600000,DAY=24*H,NOW=Date.now(),at=h=>new Date(NOW-h*H).toISOString(),day=n=>today(NOW+n*DAY),add=(l,f)=>l.reduce((n,x)=>n+f(x),0),month=t=>today(Date.parse(t)).slice(0,7)
const luck=seed=>()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
const S=[
 {id:'EX-1',p:1,shop:'예시 반찬가게',industry:'반찬가게',tpl:['table','오늘반상'],step:'paid',a:3400,t:.4,v:6,see:46},
 {id:'EX-2',p:1,shop:'예시 카페',industry:'카페',tpl:['cafe','로스팅하우스 연남'],step:'draft',a:5,t:2,v:0,see:0},
 {id:'EX-3',p:2,shop:'예시 미용실',industry:'미용실',tpl:['hair','헤어살롱 온'],step:'free',a:700,t:3,v:4,left:17,see:21},
 {id:'EX-4',p:3,shop:'예시 숙소',industry:'독채 숙소',tpl:['stay','물낯'],step:'paid',a:2600,t:70,v:3,see:33}],BELL={1:1,2:0,3:2},of=id=>S.find(s=>s.id===id)
const pic=x=>'https://images.unsplash.com/photo-'+x+'?auto=format&fit=crop&w=160&q=70',GOODS=[['오늘의 반찬 다섯',13900,'1560100927-c32f29063ade',9,24],['숯불 고기 한 판',18900,'1558030006-450675393462',7,3],['배추김치',9900,'1583224964978-2257b960c3d3',7,null],['두부 김치찌개',8900,'1760228865341-675704c22a5b',6,18],['석쇠 생선구이',12900,'1551014700-0ca41391f312',4,0],['나물 모둠',6900,'1633862033803-7abafaf9bcb9',4,12],['전 모둠',14900,'1735190093631-d66ecd1bc433',3,9],['맑은 곰탕',9800,'1795943638825-5f415a01dd2b',3,null],['비빔밥',8900,'1590301157890-4810ed352733',2,15],['물만두',7900,'1496116218417-1a781b1c416c',2,30]].map(([n,p,k,w,q])=>({n,p,k:pic(k),w,q}))
const NAMES=['김○연','이○준','박○영','최○희','정○우','강○민','조○서','윤○진','장○아','임○호','한○은','오○석','서○미','신○훈','권○정','황○주']
const PAY=o=>({fee:Math.round((o.total-o.refunded)*.035),get vat(){return Math.round(this.fee*.1)},pg:0,get due(){return o.total-o.refunded-this.fee-this.vat}})
const lastFri=(()=>{let d=0;while(new Date(day(d)+'T00:00:00Z').getUTCDay()!==5||d===0)d--;return day(d)})()
function make(o){const ok=o.state!=='cancelled'&&o.state!=='asked';o.refunded||=0;o.at=new Date(o.ts).toISOString();o.c=o.g.length;o.n=o.g[0][0];o.shop=of(o.site).shop;if(ok)o.paid=new Date(o.ts+6e4).toISOString();o.out=o.state==='closed'&&today(o.ts+10*DAY)<=lastFri?PAY(o).due:0;return o}
const ORDERS=(()=>{
 const r=luck(11),L=[],pick=()=>{let x=r()*add(GOODS,g=>g.w);for(const g of GOODS)if((x-=g.w)<0)return g;return GOODS[0]};let no=0
 for(let d=118;d>=0;d--){const w=new Date(day(-d)+'T00:00:00Z').getUTCDay(),n=Math.round((1.3+(118-d)/70)*(w===0?.5:w===5||w===6?1.5:1)*(.45+r()*1.1));for(let i=0;i<n;i++){
  const start=Date.parse(day(-d)+'T00:00:00+09:00'),ts=start+(7+r()*15)*H;if(ts>NOW-.3*H)continue;if(d===0)continue
  const g=[],k=1+Math.floor(r()*2.6);for(let j=0;j<k;j++){const x=pick(),q=r()<.24?2:1;if(!g.some(y=>y[0]===x.n))g.push([x.n,q,x.p*q])}
  const sum=add(g,x=>x[2]),old=(NOW-ts)/DAY,o={p:1,site:'EX-1',ts,id:'EO-'+String(1001+no++),type:'cart',how:'ship',g,sum,ship:sum>=30000?0:3000,total:sum+(sum>=30000?0:3000),who:NAMES[Math.floor(r()*NAMES.length)],state:old<1?'paid':old<2.2?'ready':old<4.5?'sent':old<9?'done':'closed'}
  if(old>12&&r()<.035)o.refunded=g[0][2];else if(old>3&&r()<.03)o.state='cancelled';L.push(o)}}
 // 오늘 주문 세 건은 지금 시각에 맞춰 만든다
  const open=Date.parse(day(0)+'T00:00:00+09:00'),span=NOW-open;[[.15,[['배추김치',1,9900],['전 모둠',1,14900]]],[.5,[['오늘의 반찬 다섯',2,27800],['맑은 곰탕',1,9800]]],[.85,[['숯불 고기 한 판',1,18900]]]].forEach(([f,g],i)=>{const sum=add(g,x=>x[2]);L.push({p:1,site:'EX-1',ts:open+span*f,type:'cart',how:'ship',g,sum,ship:sum>=30000?0:3000,total:sum+(sum>=30000?0:3000),who:NAMES[i*5+1],state:'paid'})})
 const S1=L.filter(o=>o.state==='sent');if(S1[0])Object.assign(S1[0],{claim:1,why:'하나가 국물이 새서 도착했어요. 그만큼 돌려받고 싶어요.'});if(!L.some(o=>o.state==='paid'))L.slice(-2).forEach(o=>o.state='paid')
 for(let i=0,d=-70;d<50;i++){const len=1+Math.floor(r()*2.4),gap=1+Math.floor(r()*4),lead=6+Math.floor(r()*14),ts=d-lead<0?Date.parse(day(d-lead)+'T00:00:00+09:00')+(9+r()*12)*H:NOW-(i%6?2+r()*20:.4)*DAY;L.push({p:3,site:'EX-4',ts,id:'EO-'+String(5001+i),type:'stay',how:'none',room:'독채',a:day(d),b:day(d+len),nights:len,g:[['독채',1,390000*len]],sum:390000*len,ship:0,total:390000*len,who:NAMES[Math.floor(r()*NAMES.length)],state:day(d+len)<day(0)?'closed':NOW-ts<DAY*1.2?'paid':'ready'});d+=len+gap}
 L.sort((a,b)=>a.ts-b.ts).forEach((o,i)=>o.id='EO-'+(1001+i));return L.map(make).reverse()
})()
const LEADS=(()=>{const X=[['EX-1',5,'예시 손님 가','오늘의 반찬 다섯','어제 받은 반찬 하나가 국물이 새서 왔어요.\n환불이 되는지 알려 주세요.','신규'],['EX-1',20,'예시 손님 나','대량 주문','설 선물로 30세트를 주문하면 언제 받을 수 있나요?','신규',[['수량','30세트']]],['EX-1',74,'예시 손님 다','','매장에서 직접 받아도 되나요?','연락함'],['EX-1',260,'예시 손님 라','전 모둠','제사 음식도 맞춤으로 되나요?','완료'],['EX-1',610,'예시 손님 마','','정기 배송이 있는지 궁금합니다.','완료'],['EX-3',2,'예시 손님 바','염색','뿌리 염색은 얼마나 걸리나요?','신규'],['EX-3',9,'예시 손님 사','커트','토요일 오전 11시에 자리가 있을까요?','신규',[['희망 날짜','토요일 오전']]],['EX-3',30,'예시 손님 아','펌','머리가 많이 상했는데 펌이 가능할까요?','연락함'],['EX-3',52,'예시 손님 자','커트','아이도 함께 자를 수 있나요?','완료'],['EX-3',130,'예시 손님 차','염색','새치 염색 가격이 궁금합니다.','완료'],['EX-3',301,'예시 손님 카','','주차할 곳이 있나요?','완료'],['EX-4',15,'예시 손님 타','','반려견과 함께 묵을 수 있나요?','신규']];return X.map(([site,h,name,item,message,status,answers=[]],i)=>({id:site+'-'+i,site,at:at(h),name,phone:'010-0000-00'+String(10+i),item,answers,message,photos:[],status}))})()
// 날짜마다 방문과 누른 횟수. 90일
const DAYS=Object.fromEntries(S.map((s,k)=>{const r=luck(40+k);return [s.id,Array.from({length:90},(_,i)=>{const d=day(i-89),old=(NOW-Date.parse(at(s.a)))/DAY<89-i,w=new Date(d+'T00:00:00Z').getUTCDay(),v=old||!s.see?0:Math.round(s.see*(.6+i/110)*(w===6||w===0?1.25:1)*(.7+r()*.6)*(i===89?.55:1)),f=x=>Math.round(v*x*(.5+r()));return {d,won:0,n:0,v,q:f(.06),c:f(.07),k:f(.05),m:f(.04),l:0}})]}))
for(const s of S){const by=new Map(DAYS[s.id].map(x=>[x.d,x]));for(const o of ORDERS)if(o.site===s.id){const x=by.get(today(o.ts));if(x){if(o.paid)x.won+=o.total-o.refunded;if(o.state!=='cancelled')x.n++}}for(const l of LEADS)if(l.site===s.id){const x=by.get(today(Date.parse(l.at)));if(x)x.l++}}
const BOOKS=[[2,'예시 커트',22000,'requested',1,'14:00',1],[2,'예시 염색',68000,'confirmed',2,'11:00',9]].map(([p,label,amount,status,d,time,h],i)=>({p,id:'EB-'+i,label,shop:'예시 미용실',amount,status,created:NOW-h*H,date:day(d),time,contact:'010-0000-002'+i}))
const FEE={1:[[at(3300),'홈페이지 제작','예시 반찬가게',99000,'카드'],...[3,2,1,0].map(i=>[at(200+i*720),'월 관리','예시 반찬가게',19000,'카드'])],2:[],3:[[at(2500),'홈페이지 제작','예시 숙소',99000,'계좌이체']]}
const mine=p=>S.filter(s=>s.p===p).sort((a,b)=>a.t-b.t),leads=id=>LEADS.filter(l=>l.site===id),paidOf=L=>L.filter(o=>o.paid),last=(id,k,n)=>add(DAYS[id].slice(-n),x=>x[k])
const person=p=>{const L=mine(p),count={};for(const s of L)count[s.step]=(count[s.step]||0)+1;return {key:String(p),email:p+'@example.com',me:false,shops:L.map(s=>s.shop),count,first:at(Math.max(...L.map(s=>s.a))),last:at(Math.min(...L.map(s=>s.t))),n:L.length}}
const fee=p=>{const rows=FEE[p].map(([at,what,shop,won,how])=>({at,what,shop,won,how})).sort((a,b)=>a.at<b.at?1:-1);return {rows,plans:p===1?[{shop:'예시 반찬가게',price:19000,end:day(21),stop:false,auto:true}]:[],wait:0,all:add(rows,x=>x.won),month:add(rows.filter(x=>month(x.at)===today().slice(0,7)),x=>x.won)}}
const cut=L=>({gross:add(L,o=>o.total),refunds:add(L,o=>o.refunded),fee:add(L,o=>PAY(o).fee),vat:add(L,o=>PAY(o).vat),pg:0,due:add(L,o=>PAY(o).due)}),byMonth=L=>[...new Set(L.map(o=>month(o.at)))].sort().reverse().map(m=>[m,L.filter(o=>month(o.at)===m)])
const shop=p=>{const L=ORDERS.filter(o=>o.p===p),paid=paidOf(L),n=f=>L.filter(f).length;return {total:{orders:n(o=>o.state!=='cancelled'),todo:n(o=>o.state==='paid'||o.claim),asked:0,claims:n(o=>o.claim),paid:paid.length,...cut(paid),out:add(paid,o=>o.out)},months:byMonth(paid).map(([m,x])=>({month:m,...cut(x)}))}}
const sold=p=>{const d=shop(p),m=d.months.find(m=>m.month===today().slice(0,7));return {all:d.total.gross-d.total.refunds,month:m?m.gross-m.refunds:0}}
const SELL={'EX-1':{can:true,on:true,type:'cart',ship:true,pickup:false,fee:3000,free:30000,far:3000,rule:'',keys:{}},'EX-4':{can:true,on:true,type:'stay',rule:'',keys:{}}}
const row=({ts,sum,ship,why,p,shop,site,nights,...o})=>({...o,site,shop}),lines=o=>o.type==='stay'?[{n:'독채',q:1,p:o.total,k:''}]:o.g.map(([n,q,won])=>({n,q,p:won/q,k:GOODS.find(g=>g.n===n)?.k||''}))
const sale=o=>({id:o.id,at:o.at,state:o.state,label:label(o),type:o.type,how:o.how,lines:lines(o),deals:[],sum:o.sum,ship:o.ship,far:0,total:o.total,refunded:o.refunded,stay:o.a?{a:o.a,b:o.b,nights:o.nights,guests:2}:null,when:'',ask:'',buyer:{n:o.who,p:'01000000000'},to:o.how==='ship'?{n:o.who,p:'01000000000',zip:'00000',a:'예시 주소',d:'101동 101호',memo:'문 앞에 놓아 주세요'}:null,receiver:'',refunds:o.refunded?[{amount:o.refunded,at:new Date(o.ts+3*DAY).toISOString()}]:[],claim:o.why?{at:at(5),reason:o.why}:null,paying:false,pay:o.paid?{method:'신용카드',name:'예시카드',at:o.paid}:null,track:o.how==='ship'&&['sent','done','closed'].includes(o.state)?{co:'예시 택배',no:'000000000000'}:null,fee:o.paid?{...PAY(o),vat:PAY(o).vat,due:PAY(o).due}:null,out:o.out,warn:'',shippers:['예시 택배'],closeAt:'',url:'',
 log:[{at:o.at,by:'손님',t:'주문서 작성'},...(o.paid?[{at:o.paid,by:'자동',t:'결제 완료 '+o.total.toLocaleString('ko-KR')+'원'}]:[]),...(['ready','sent','done','closed'].includes(o.state)?[{at:new Date(o.ts+9*H).toISOString(),by:'판매자',t:o.type==='stay'?'예약 확정':'주문 확인'}]:[]),...(o.why?[{at:at(5),by:'손님',t:'반품 요청. '+o.why}]:[]),...(o.state==='cancelled'?[{at:new Date(o.ts+2*H).toISOString(),by:'손님',t:'주문 취소'}]:[])]})
const order=s=>s.step==='draft'?null:{receipt:'',status:'',paid:s.step==='paid',open:true,tried:true,until:at(-(s.left||0)),now:new Date().toISOString(),price:99000,version:0,domain:s.step==='paid'?'example.com':null}
const card=s=>({id:s.id,shop:s.shop,industry:s.industry,tpl:{id:s.tpl[0],title:s.tpl[1]},date:at(s.a),touched:at(s.t),published:s.v,way:'sample',price:99000,order:order(s),step:s.step,shut:false,n:{v7:last(s.id,'v',7),v30:last(s.id,'v',30),c30:last(s.id,'c',30),l30:last(s.id,'l',30),fresh:leads(s.id).filter(l=>l.status==='신규').length}})
function desk(s){
 const base={id:s.id,shop:s.shop,industry:s.industry,card:card(s),bells:BELL[s.p],who:String(s.p),email:s.p+'@example.com'};if(s.step==='draft')return {...base,none:true}
 const L=ORDERS.filter(o=>o.site===s.id),paid=paidOf(L),from=day(-29),P=SELL[s.id]||{can:false,on:false,type:'',why:'design'},sum={},near=o=>today(o.ts)>=from;for(const o of paid)if(near(o)&&o.total>o.refunded)for(const [n,q,won] of o.g){const x=sum[n]??={n,q:0,won:0};x.q+=q;x.won+=won}
 const LIVE=['asked','paid','ready','sent','done'],stage=Object.fromEntries([...LIVE,'closed','cancelled'].map(k=>[k,L.filter(o=>o.state===k&&!o.claim&&(LIVE.includes(k)||near(o))).length])),R=leads(s.id),c=k=>R.filter(l=>l.status===k).length;stage.claim=L.filter(o=>o.claim).length
 const closed=paid.filter(o=>o.state==='closed'),bills=new Map();for(const o of closed)if(o.out){let d=today(o.ts+10*DAY);while(new Date(d+'T00:00:00Z').getUTCDay()!==5)d=today(Date.parse(d+'T00:00:00+09:00')+DAY);const x=bills.get(d)||[];x.push(o);bills.set(d,x)}
 return {...base,url:'/samples/'+s.tpl[0]+'/',today:today(),days:DAYS[s.id],stage,months:byMonth(paid).map(([m,x])=>{const z=cut(x);return {m,n:x.length,gross:z.gross,refunds:z.refunds,cut:z.fee+z.vat,due:z.due}}),orders:L.filter(o=>today(o.ts)>=day(-89)).map(o=>({...row(o),due:o.paid?PAY(o).due:0})),older:[...new Set(L.filter(o=>today(o.ts)<day(-89)).map(o=>month(o.at)))].sort().reverse(),top:Object.values(sum).sort((a,b)=>b.won-a.won).slice(0,6).map(x=>({...x,k:GOODS.find(g=>g.n===x.n)?.k||''})),goods:P.type==='cart'?GOODS.map(g=>({n:g.n,p:g.p,k:g.k,q:g.q,sold:sum[g.n]?.q||0})):[],
  leads:{fresh:c('신규'),called:c('연락함'),done:c('완료'),rows:R.slice(0,6)},policy:P,mode:'live',why:'',account:P.on?{bank:'예시은행',no:'********0000',name:'예시 대표'}:null,rooms:P.type==='stay'?['독채']:[],blocks:P.type==='stay'?[...L.map(o=>({room:'독채',a:o.a,b:o.b,id:'S'+o.id})),{room:'독채',a:day(3),b:day(4),id:'B1'}].map(b=>({...b,id:b.id.replace('SEO','EO')})):[],
  money:{gross:add(paid,o=>o.total-o.refunded),hold:add(paid.filter(o=>o.state!=='closed'),o=>PAY(o).due),ready:add(closed.filter(o=>!o.out),o=>PAY(o).due),paid:add(paid,o=>o.out)},bills:[...bills].sort((a,b)=>a[0]<b[0]?1:-1).slice(0,20).map(([d,x])=>{const z=cut(x);return {date:d,state:'지급 완료',orders:x.map(o=>o.id),gross:z.gross-z.refunds,fee:z.fee,vat:z.vat,pg:0,net:add(x,o=>o.out)}})}
}
export async function sample(action,b={}){
 const key=+b.key,known=k=>{if(!mine(k).length)throw Error('예시 고객을 찾을 수 없습니다.')},find=id=>{const o=ORDERS.find(o=>o.id===id);if(!o)throw Error('예시 주문을 찾을 수 없습니다.');return o}
 if(action==='own.list')return {people:[1,2,3].map(p=>({...person(p),fee:{all:fee(p).all,month:fee(p).month,wait:0},sold:sold(p)})).sort((a,b)=>a.last<b.last?1:-1)}
 if(action==='own.person'){known(key);const k=st=>{const r=BOOKS.filter(r=>r.p===key&&r.status===st);return {n:r.length,won:add(r,r=>r.amount)}};return {person:{...person(key),bells:BELL[key]},sites:mine(key).map(card),fee:fee(key),shop:shop(key),book:{wait:k('requested'),on:k('confirmed'),done:k('completed'),off:k('cancelled')},logs:key===1?[{at:at(1),what:'leads',shop:'예시 반찬가게'},{at:at(26),what:'home',shop:''}]:[]}}
 if(action==='own.leads')return {rows:LEADS.filter(l=>b.id?l.site===b.id:of(l.site).p===key).map(l=>({...l,shop:of(l.site).shop})).sort((a,b)=>a.at<b.at?1:-1)}
 if(action==='own.order')return sale(find(b.id))
 if(action==='own.trade')return {orders:ORDERS.filter(o=>o.p===key).slice(0,300).map(row),books:BOOKS.filter(r=>r.p===key).sort((a,b)=>b.created-a.created)}
 if(action==='own.home'){known(key);return {who:b.key,email:b.key+'@example.com',sites:mine(key).map(card)}}
 const s=of(b.id);if(!s)throw Error('예시 홈페이지를 찾을 수 없습니다.')
 if(action==='own.desk')return desk(s)
 if(action==='own.board')return {rows:ORDERS.filter(o=>o.site===s.id&&month(o.at)===b.month).map(row)}
 if(action==='own.sale')return sale(find(b.order))
 const {pkg}=await api('site.template',{template:s.tpl[0]}),doc=composeOrig(pkg,{label:s.industry,info:{shop:s.shop,phone:'02-000-0000',address:'서울 중구 세종대로 1',hours:'평일 10:00–19:00'}})
 if(b.do==='open')return {tpl:pkg,site:card(s),rev:1,draft:doc,schema:pkg.schema||null,live:s.v?{v:s.v,at:at(s.t)}:null,history:Array.from({length:Math.max(0,s.v-1)},(_,i)=>({v:s.v-1-i,at:at(s.t+(i+1)*(s.a-s.t)/s.v)})),leads:leads(s.id).filter(l=>l.status==='신규').length,same:!!s.v,who:String(s.p),email:s.p+'@example.com',bells:BELL[s.p]}
 if(b.do==='version')return {doc,tpl:pkg}
 if(b.do==='stats')return {days:DAYS[s.id].slice(-30)}
 throw Error('예시라 QR코드는 만들지 않습니다.')
}
