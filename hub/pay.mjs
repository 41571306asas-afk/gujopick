// 플랫폼 거래의 돈. 결제 화면(/buy.html), 카드 승인, 금요일 정산은 고객 홈페이지와 같은 것(shop/, pay/)을 쓴다.
// 입점사 하나가 판매자 하나다(HV-플랫폼-업체). 카드로 받은 돈은 구조픽 수수료, 플랫폼 수수료를 빼고 입점사에게, 플랫폼 수수료는 사장에게 금요일에 간다.
// 거래가 언제 끝나고 취소되는지는 app/core.js 가 정하고, 여기서는 그 결과대로 돈을 옮긴다.
import {change} from '../studio/database.mjs'
import {digest} from '../studio/workflow.mjs'
import * as orders from '../shop/orders.mjs'
import * as payout from '../shop/payout.mjs'
import {feeText} from '../shop/fees.mjs'
import {dueWays} from '../shop/desk.mjs'
import {mode} from '../pay/payple.mjs'
import * as engine from '../pay/engine.mjs'
import {No,dayOf} from './app/core.js'
import {act,hubById,stateOf,urlOf,BASE,editHub} from './server.mjs'
import {run} from './store.mjs'
import {legal} from './app/legal.js'
import {domainReady} from '../studio/domains.mjs'
const need=(ok,m,code=400)=>{if(!ok)throw Object.assign(new No(m,code),{status:code})}
const SYS={sys:true},siteV=(h,v)=>'HV-'+h+'-'+v,siteO=h=>'HO-'+h,keyOf=(h,v)=>'hub-'+digest('hubpay|'+h+'|'+v).slice(0,32)
const status=e=>{if(e.code>=400&&e.code<500&&!e.status)e.status=e.code;throw e}
const sysAct=(h,op,b)=>act(h,op,SYS,b).catch(status)

// ---- 결제 화면이 판매자를 찾는 자리(shop/orders.mjs 의 shopBy)
export async function shopOf(key){
 const {r}=await run('_',db=>db.get('pays',key));need(r,'지금은 결제할 수 없는 거래예요.',404)
 const h=await hubById(r.hub);need(h,'지금은 결제할 수 없는 거래예요.',404);const st=await stateOf(h);need(st.open,'지금은 문을 닫은 플랫폼이에요.',410)
 const {r:v}=await run(h.id,db=>db.get('vendors',r.vendor));need(v&&v.state==='ok','지금은 주문을 받지 않는 업체예요.',409)
 return {hub:h,vendor:v,key,home:urlOf(h),tpl:null,pack:null,mall:{},mem:false,o:{site:siteV(h.id,v.id),receipt:h.receipt,uid:'hub:'+h.id+':'+v.owner,paid:st.paid,test:st.test,trial:{key},custom:null},doc:{info:{shop:v.name,owner:v.ceo||'',registration:v.biz||'',mailorder:v.mail||'',phone:v.phone||'',address:v.address||'',email:v.email||''}},policy:{on:true,can:true,type:'hub',ship:true,pickup:false,fee:v.shipFee??3000,free:v.shipFree||0,far:0,rule:''}}
}
// 결제할 금액. 화면이 보낸 값은 쓰지 않고 거래에서 읽는다. 거래 번호와 함께 준 열쇠가 맞아야 보인다
export async function cost(S,b){
 const [id,token]=Array.isArray(b.g?.[0])?b.g[0]:[],d=await sysAct(S.hub,'payDeal',{id:String(id||'')});need(d.vendor===S.vendor.id&&d.pt&&d.pt===token,'결제할 거래를 찾을 수 없어요. 플랫폼에서 다시 눌러 주세요.',404);need(d.state==='wait',d.state==='off'?'취소된 거래예요.':'이미 결제한 거래예요.',409)
 const {r:c}=await run(S.hub.id,db=>db.get('conf','main')),lines=d.lines?.length?d.lines.map(l=>({n:l.n,o:l.opt||'',q:l.q,p:l.p,k:pic(l.k)})):[{n:d.title,o:d.pack?d.pack+' 구성':'',q:1,p:d.price,k:pic(d.photo?.src)}],ship=d.type==='goods'?d.ship||0:0
 const q={type:'hub',how:d.type==='goods'?'ship':'none',lines,deals:[],sum:d.price,ship,far:0,total:d.price+ship,stay:null,home:urlOf(S.hub)+'#deal-'+d.id,hub:{h:S.hub.id,o:S.hub.owner,n:S.hub.name,d:d.id,v:d.vendor,r:c?.fee??0,s:ship}};Object.defineProperty(q,'token',{value:token});return q
}
const pic=s=>typeof s==='string'?(s.startsWith('/api/hub?pic=')?s:/^img\//.test(s)?'/hub-app/'+s:''):''
// 주문을 저장하기 바로 전. 같은 거래에 입금을 기다리는 주문이 있으면 새로 만들지 않는다
export async function claim(o){const d=await sysAct(await hubById(o.hub.h),'payDeal',{id:o.hub.d});need(d.state==='wait','이미 결제했거나 취소된 거래예요.',409);if(d.pay?.order&&['bank','asked'].includes(d.pay.state)){const old=await orders.get(d.pay.order).catch(()=>null);need(!old||!['bank','asked'].includes(old.state),'이미 접수한 주문이 있어요. 플랫폼의 거래 화면에서 이어서 확인해 주세요.',409)}}
// 주문 쪽에서 일어난 일을 거래에 알린다
export async function said(o,what,x={}){
 const h=await hubById(o.hub.h);if(!h)return;const id=o.hub.d
 if(what==='open')return ['bank','asked'].includes(o.state)?sysAct(h,'paySeen',{id,order:o.id,state:o.state,to:o.to}):null
 if(what==='paid')return sysAct(h,'paid',{id,order:o.id,way:x.way||'card',to:o.to})
 if(what==='back')return sysAct(h,'refunded',{id,won:x.won,total:o.refunded,hand:x.hand===true}).catch(e=>console.warn('hub back',e.message))
 if(what==='gone')return sysAct(h,'payGone',{id,why:x.why}).catch(()=>{})
}
// 사장의 몫. 입점사 주문 한 건마다 사장 앞으로 같은 상태의 한 줄을 둔다. 확정되면 같은 금요일에 정산되고, 환불하면 함께 줄어든다
const shareId=id=>{const a='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',x=Buffer.from(digest('share|'+id),'hex');return id.slice(0,8)+[...x.subarray(0,7)].map(b=>a[b%a.length]).join('')}
export async function share(o,index,_,orderKey){
 if(!o.pay||o.fee?.direct)return;const id=shareId(o.id),site=siteO(o.hub.h),cut=o.fee?.cut||0
 const {value}=await change(v=>{const x=v?.id?v:{id,site,svc:'',uid:o.hub.o,test:o.test,at:o.at,type:'share',how:'none',of:o.id,buyer:{n:o.seller.name,p:''},seller:{name:o.hub.n},refunds:[],refunded:0,out:0,log:[]};Object.assign(x,{state:o.state,total:cut,lines:[{n:'플랫폼 수수료 · '+(o.lines[0]?.n||''),o:'',q:1,p:cut}],pay:{method:'card',at:o.pay.at},fee:{base:0,rate:0,fee:0,vat:0,pg:0,due:cut}});return {value:x}},orderKey(id))
 await index(value);await orders.addShop(site,{uid:o.hub.o,shop:o.hub.n+' 플랫폼 수수료',owner:'',reg:''})
}
// 거래가 끝나거나 취소됐을 때 돈을 맞춘다. 엔진이 줄을 쓴 뒤에 부른다
export async function after(h,d){
 if(d.paid?.order&&d.state==='done')await orders.hubClose(d.paid.order).catch(e=>console.warn('hub close',e.message))
}
export async function giveBack(h,d){
 if(!d?.paid)return d;const o=await orders.get(d.paid.order).catch(()=>null);if(!o)return d
 if(d.paid.app){if(d.back?.state!=='wait')return d;try{const left=Math.min(d.back.won,o.total-(o.refunded||0));if(left>0)await engine.giveBack(o.pay.oid,left)}catch(e){console.warn('hub refund',String(e.message).slice(0,80));return {...d,slow:true}}}
 else if(d.state==='off'&&o.pay&&o.state!=='cancelled')await orders.sellerAct(o,'refund',{amount:o.total-(o.refunded||0),reason:d.why},null)
 return act(h,'deal',d.side==='admin'?{admin:true}:d.side==='vendor'?{vid:d.vendor}:{uid:d.user},{id:d.id})
}

// ---- 화면이 부르는 일
const board=async(site,months)=>{const s=await orders.shopDoc(site),L=[];for(const m of (s.months||[]).slice(-14).reverse())L.push(...await orders.rows(site,m));return {account:orders.hide(s.account),deposit:orders.shown(s),deal:s.deal?.at||'',mode:mode(),bank:payout.ready(),dues:orders.duesShown(s),late:orders.late(s),money:orders.moneyOf(L.filter(r=>r.state!=='wait')),rows:L.filter(r=>r.state!=='wait').sort((a,b)=>b.at.localeCompare(a.at)).slice(0,months||60).map(r=>({id:r.id,at:r.at,n:r.n,state:r.state,total:r.total,refunded:r.refunded,way:r.w||'',fee:r.fee?{fee:r.fee.fee+r.fee.vat+r.fee.pg,cut:r.fee.cut||0,due:r.fee.due}:null,out:r.out||0})),rate:feeText()}}
const payOk=s=>!!s.deal?.at&&(!!(s.deposit?.on&&s.deposit.no)||mode()!=='off'&&!!s.account?.no)
async function save(h,site,p,who){
 await orders.setup(site,{...(p.account?{account:p.account}:{}),...(p.deposit?{deposit:p.deposit}:{}),deal:p.deal===true},who,payout.ready()&&p.account?.info?(a,x)=>payout.verify(site,a,x):null).catch(status)
}
export const money={
 async pay({h,c,p}){ // 손님이 결제 화면으로 간다
  const d=await act(h,'payToken',c,{id:p.id}),key=keyOf(h.id,d.vendor);await run('_',async db=>{if(!(await db.get('pays',key)))await db.put('pays',{id:key,hub:h.id,vendor:d.vendor})})
  if(d.pay?.order){const o=await orders.get(d.pay.order).catch(()=>null);if(o&&['bank','asked'].includes(o.state))return {url:BASE+'/buy.html?o='+o.id+'#'+await orders.reopen(o.id)}}
  const {r:m}=await run(h.id,db=>db.get('members',c.uid)),C={k:key,g:[[d.id,d.pt]],b:{n:m.name,p:m.phone,e:m.email||'',...(m.addr?{zip:m.addr.zip,a:m.addr.a,d:m.addr.d}:{})}};return {url:BASE+'/buy.html#'+Buffer.from(JSON.stringify(C)).toString('base64url')}
 },
 async deposit({h,c,p}){ // 업체가 통장에 들어온 돈을 확인했다
  need(c.vid,'업체만 할 수 있어요.',403);const d=await act(h,'deal',c,{id:p.id});need(d.state==='wait'&&d.pay?.order,'입금을 기다리는 거래가 아니에요.',409);const o=await orders.get(d.pay.order);need(o.site===siteV(h.id,c.vid),'볼 수 없는 거래예요.',403);await orders.sellerAct(o,'deposit',{},null).catch(status);return act(h,'deal',c,{id:p.id})
 },
 async money({h,c,owner}){need(c.vid||owner,'볼 수 없는 내용이에요.',403);const site=c.vid?siteV(h.id,c.vid):siteO(h.id),v=await board(site),pay=await dueWays(v.dues).catch(()=>null);return {...v,...(pay?{pay}:{}),ok:payOk(await orders.shopDoc(site))}},
 async moneySave({h,c,owner,p}){need(c.vid||owner,'할 수 없는 일이에요.',403);const site=c.vid?siteV(h.id,c.vid):siteO(h.id);await save(h,site,p,'hub:'+(c.uid||h.owner));if(c.vid)await sysAct(h,'payOk',{id:c.vid,on:payOk(await orders.shopDoc(site))});return money.money({h,c,owner})},
 // ---- 사장의 도메인. 확인과 연결은 고객 홈페이지와 같은 방식을 쓴다
 async domain({h,st,owner,p}){
  need(owner,'플랫폼 주인만 할 수 있어요.',403);need(st.paid,'구매한 뒤에 도메인을 연결할 수 있어요.',409);need(p.off||domainReady(),'도메인 연결은 아직 준비하고 있어요.',409)
  if(p.off){await run('_',async db=>{if(h.host)await db.del('hosts',h.host)});return editHub(h.id,x=>{delete x.host;delete x.hostWait}).then(()=>({ok:true}))}
  if(p.host){const host=String(p.host).trim().toLowerCase().replace(/^https?:\/\//,'').replace(/\/.*$/,'');need(host.length<250&&/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(host)&&!/(^|\.)(gujopick\.com|gujo\.me|vercel\.app|localhost|local|internal)$/.test(host),'가지고 있는 도메인을 적어 주세요. 예: mychak.kr');const x=await editHub(h.id,x=>{x.hostWait={host,token:x.hostWait?.host===host?x.hostWait.token:crypto.randomUUID()}});return x.hostWait}
  need(h.hostWait,'먼저 도메인을 적어 주세요.',409);const {connectDomain}=await import('../studio/domains.mjs'),{host}=h.hostWait
  await run('_',async db=>{const t=await db.get('hosts',host);need(!t||t.hub===h.id,'이미 다른 플랫폼이 쓰는 도메인이에요.',409)});await connectDomain({custom:{...h.hostWait,active:false},status:'정식 운영',paid:true,test:st.test}).catch(status)
  await run('_',db=>db.put('hosts',{id:host,hub:h.id,at:Date.now()}));await editHub(h.id,x=>{x.host=host;delete x.hostWait});return {host,on:true}
 },
 async legal({h,s}){return legal(h,s)},
 async legalSave({h,s,c,p}){need(c.admin,'운영자만 할 수 있어요.',403);const {saveLegal}=await import('./app/legal.js');const {r:n}=await run(h.id,async db=>{const n=(await db.list('members',{},{n:1})).length,x=(await db.get('conf','main'))||{};saveLegal(x,h,{...p,people:n>0});await db.put('conf',{...x,id:'main'});return n});const {r}=await run(h.id,db=>db.get('conf','main'));if(n&&p.t!==undefined)await tellLaw(h,p);return legal(h,r)}
}
// 약관을 바꾸면 회원마다 따로 알린다. 입점 약관은 업체에만 보낸다. 메일은 쓰지 않고 앱 안의 알림으로 남긴다
async function tellLaw(h,p){
 const {TITLES}=await import('./app/legal.js'),k=String(p.k),from=String(p.from||dayOf(Date.now())),vend=k==='vendor',t=`${TITLES[k]}이 ${from}부터 바뀌어요.${p.bad?` 불리해지는 내용이 있으니 꼭 읽어 주세요. ${from} 전까지 동의하지 않는다고 알리거나 탈퇴할 수 있고, 그때까지 뜻을 밝히지 않으면 동의한 것으로 봐요.`:' 바뀔 내용을 미리 볼 수 있어요.'}`
 let before;for(let i=0;i<60;i++){
  const {r:L}=await run(h.id,async db=>{const L=await db.list(vend?'vendors':'members',vend?{state:'ok'}:{},{n:200,...(before?{before}:{})});for(const x of L)if(!x.gone)await db.put('notices',{id:crypto.randomUUID(),to:(vend?'v:':'u:')+x.id,t,go:'legal-'+k,k:'law',at:Date.now(),seen:false});return L.map(x=>x.at||0)})
  if(L.length<200)break;before=Math.min(...L)
 }
}
// 결제 화면 아래의 약관 단추
export async function legalOf(key){const {r}=await run('_',db=>db.get('pays',String(key)));need(r,'찾을 수 없어요.',404);const h=await hubById(r.hub),{r:s}=await run(h.id,db=>db.get('conf','main')),L=legal(h,s||{});return {...L,docs:L.docs.filter(d=>['use','privacy','refund'].includes(d.k)),url:urlOf(h)}}
export async function sweep(h){ // 매일 한 번: 돌려주지 못한 돈을 다시 돌려주고, 끝난 거래의 정산을 맞춘다
 const {r}=await run(h.id,async db=>({off:await db.list('deals',{state:'off'},{n:200}),done:await db.list('deals',{state:'done'},{n:300})}));let n=0
 for(const d of [...r.off,...r.done])if(d.paid?.app&&d.back?.state==='wait'){await giveBack(h,{...d,side:'admin'});n++}
 for(const d of r.done)if(d.paid?.order){const o=await orders.get(d.paid.order).catch(()=>null);if(o&&['paid','ready'].includes(o.state))await after(h,d)}
 return n
}
