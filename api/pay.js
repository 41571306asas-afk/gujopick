import {companyBank} from '../studio/company.mjs'
import {identity} from '../studio/identity.mjs'
import {read,preview} from '../studio/database.mjs'
import {check} from '../studio/workflow.mjs'
import {cycle} from '../studio/cycles.mjs'
import {broadcast} from '../studio/notices.mjs'
import * as payple from '../pay/payple.mjs'
import * as ledger from '../pay/ledger.mjs'
import * as engine from '../pay/engine.mjs'
import {daily as shopDaily} from '../shop/orders.mjs'
import * as phone from '../shop/phone.mjs'
import {auto as shopPayout} from '../shop/payout.mjs'
import {sweep as loginSweep} from '../shop/social.mjs'
import {cronOk} from '../studio/cron.mjs'
import {addrReady,homeUrl} from '../studio/site/address.mjs'
import {nightly as leaveRest} from '../studio/leave.mjs'
const host=req=>'https://'+req.headers.host
const esc=x=>String(x??'').replace(/[<>&"']/g,c=>'&#'+c.charCodeAt(0)+';')
// 페이플에서 돌아오는 요청은 다른 사이트에서 온 것이라 로그인 쿠키가 없다. 주문 확인은 같은 사이트로 옮긴 뒤에 한다.
function onward(res,to){res.setHeader('Content-Type','text/html; charset=utf-8');res.status(200).send('<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>결제 확인 | 구조픽</title><body style="margin:0;display:grid;place-items:center;min-height:100vh;font:600 17px system-ui,sans-serif;color:#161a20;background:#f3f4f7"><p>결제 결과를 확인하고 있어요. <a href="'+esc(to)+'">바로 이동</a></p><script>location.replace('+JSON.stringify(to).replaceAll('<','\\u003c')+')</script></body></html>')}
const page=(p,extra='')=>p?.type==='shop'?'/buy.html?o='+p.order+'&pay='+p.oid+'#'+p.token:p?.type==='due'?'/maker.html#/desk/'+p.site+'/money':'/checkout.html?'+(p?.type==='card'?'plan':'main')+'='+encodeURIComponent(p?.order||'')+(p?'&pay='+p.oid:'')+extra
async function tell(p){if(['shop','due'].includes(p?.type))return;if(!preview&&p?.state==='paid'&&p.applied)try{const s=(await read()).value;await broadcast(s,null,true);await broadcast(s,p.uid,false)}catch{console.warn('pay notice')}}
async function view(u,id){
 const s=(await read()).value,t=ledger.locate(s,id);check(t&&(u.role==='owner'||t.o.uid===u.id),'주문을 찾을 수 없습니다.',404)
 const o=t.o,z=t.type==='order'&&o.plan?cycle(o):null,cfg=t.type==='credit'||o.profile?await companyBank():null
 return {mode:payple.mode(),owner:u.role==='owner',id,type:t.type,label:t.label,shop:o.shop||'',price:t.price,status:o.status,payable:ledger.payable(t)&&!o.paying,paying:!!o.paying,
  site:o.site||'',hub:!!o.hub,url:(o.site||o.hub)&&o.paid&&o.publicKey?homeUrl(o)||'/site/'+o.publicKey:'',
  card:o.card?{name:o.card.name,num:o.card.num,at:o.card.at,receipt:o.card.receipt}:null,terms:o.quote?.terms||'',
  bank:ledger.payable(t)&&cfg?.account?{bank:cfg.bank,account:cfg.account,holder:cfg.holder,code:o.bankCode||''}:null,
  plan:z?{...z,...(o.plan.tier?{host:true,site:o.site||'',price:ledger.charge(o),up:!!o.plan.next?.now}:{}),name:ledger.monthly(o),paid:o.plan.bills.slice(-6).reverse().map(b=>({date:b.date,price:b.price,end:b.end,receipt:b.card?.receipt||'',back:(b.refunds||[]).reduce((n,r)=>n+r.amount,0)})),stopped:!!o.plan.stop,auto:o.plan.auto?{on:o.plan.auto.on,name:o.plan.auto.name,num:o.plan.auto.num,why:o.plan.auto.why||'',fail:o.plan.auto.fail||null}:null}:null}
}
async function start(req,u,b){
 check(b.agree===true,'결제 내용에 동의해 주세요.')
 const p=await engine.begin(u,String(b.id||''),b.what==='card'?'card':'pay'),url=host(req)+'/api/pay?back='+p.oid
 if(payple.mode()==='mock')return {mock:'/api/pay?window='+p.oid}
 return {script:payple.script(),form:{clientKey:payple.clientKey(),PCD_PAY_TYPE:'card',PCD_PAY_WORK:p.type==='card'?'AUTH':'CERT',PCD_CARD_VER:p.type==='card'?'01':'02',PCD_PAY_GOODS:p.goods,PCD_PAY_TOTAL:p.amount,PCD_PAY_OID:p.oid,PCD_PAYER_NO:engine.memberNo(p.uid),PCD_PAYER_EMAIL:p.email,PCD_PAY_ISTAX:'Y',PCD_RST_URL:url}}
}
// 프리뷰의 모의 결제창
const sham=(p,L)=>{const st='display:block;width:100%;min-height:54px;margin:10px 0 0;border:0;border-radius:16px;font:inherit;font-size:17px;font-weight:700;cursor:pointer;';return '<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>모의 결제창</title><body style="margin:0;display:grid;place-items:center;min-height:100vh;background:#f3f4f7;color:#161a20;font:500 16px/1.5 \'Pretendard Variable\',Pretendard,system-ui,\'Noto Sans KR\',sans-serif"><form method="post" style="background:#fff;border-radius:24px;padding:28px;width:min(400px,calc(100vw - 32px));box-sizing:border-box"><p style="margin:0;color:#8f5600;font-weight:650">모의 '+(p.method==='phone'?'휴대폰결제':'결제')+'창 · 실제로 결제되지 않습니다</p><h1 style="font-size:24px;letter-spacing:-.03em;margin:14px 0 2px">'+esc(p.goods)+'</h1><p style="margin:0 0 20px;font-size:28px;font-weight:750;letter-spacing:-.04em">'+Number(p.amount).toLocaleString('ko-KR')+'원</p>'+L.map(([v,t],i)=>'<button name="choice" value="'+v+'" style="'+st+(i?'background:#f1f3f6;color:#38414f':'background:#1f62f2;color:#fff')+'">'+t+'</button>').join('')+'</form></body></html>'}
async function mockWindow(req,res){
 check(preview&&payple.mode()==='mock','없는 화면입니다.',404);const p=await engine.attempt(String(req.query.window));check(p?.state==='ready','이미 끝난 결제입니다.',409)
 if(req.method==='POST'){const {answer}=await import('../pay/mock.mjs');const f=await answer(p,String(req.body?.choice));await engine.back(p.oid,f).catch(e=>{if(!e.status)throw e});return onward(res,page(p))}
 res.setHeader('Content-Type','text/html; charset=utf-8')
 return res.status(200).send(sham(p,[['ok',p.type==='card'?'카드 등록하기':'결제하기'],['deny','카드 거절로 시험'],['close','창 닫기로 시험']]))
}
// 프리뷰의 모의 휴대폰결제 창. 실제로는 페이앱 화면으로 간다
async function mockPhone(req,res){
 check(phone.isMock(),'없는 화면입니다.',404);const p=await phone.attempt(String(req.query.phonewin));check(p?.type==='shop'&&p.state==='ready','이미 끝난 결제입니다.',409)
 if(req.method==='POST'){if(req.body?.choice==='ok'){const {pay}=await import('../pay/payapp-mock.mjs');await pay(p.mul);await phone.returned(p.oid)}return onward(res,page(p))}
 res.setHeader('Content-Type','text/html; charset=utf-8');return res.status(200).send(sham(p,[['ok','결제하기'],['close','창 닫기로 시험']]))
}
export default async function handler(req,res){
 await addrReady()
 res.setHeader('Cache-Control','private, no-store');res.setHeader('X-Robots-Tag','noindex');res.setHeader('X-Content-Type-Options','nosniff')
 const q=req.query||{}
 try{
  if(q.window)return await mockWindow(req,res)
  if(q.phonewin)return await mockPhone(req,res)
  if(q.phoned)return onward(res,page(await phone.returned(String(q.phoned)))) // 휴대폰결제를 마치고 돌아온 손님. 결과는 아래 알림으로만 적는다
  if(q.phone){ // 페이앱 알림. 200 과 SUCCESS 로 답하지 않으면 5분마다 다시 보낸다
   check(req.method==='POST'&&phone.phoneOid(q.phone)&&req.body&&typeof req.body==='object','잘못된 요청입니다.');await phone.notice(q.phone,req.body)
   res.setHeader('Content-Type','text/plain; charset=utf-8');return res.status(200).send('SUCCESS')
  }
  if(q.back){ // 결제창 결과
   check(req.method==='POST'&&engine.oidOk(q.back)&&req.body&&typeof req.body==='object','잘못된 요청입니다.')
   let p
   try{p=await engine.back(q.back,req.body);await tell(p)}catch(e){if(!e.status)console.error('pay back',String(e.message).slice(0,80));p=await engine.attempt(q.back).catch(()=>null)}
   return onward(res,page(p))
  }
  if(q.hook!==undefined){ // 페이플 알림. 내용은 믿지 않고 주문번호만 꺼내 페이플 거래내역으로 다시 확인한다
   const oid=req.method==='POST'&&req.body?.PCD_PAY_OID
   if(oid&&engine.oidOk(oid)&&await engine.attempt(oid)){const was=await engine.attempt(oid),p=await engine.resolve(oid);if(!was.applied)await tell(p)}
   return res.status(200).json({ok:true})
  }
  if(req.method==='GET'){ // 매일 아침
   if(!await cronOk(req,'pay'))return res.status(403).end()
   const out=await engine.daily();out.shop=await shopDaily().catch(e=>{console.error('shop daily',String(e.message).slice(0,80));return null});out.payout=await shopPayout().catch(e=>{console.error('shop payout',String(e.message).slice(0,80));return null});await loginSweep().catch(e=>console.error('login sweep',String(e.message).slice(0,80)));if(!preview)await leaveRest()
   if(out.odd.length)console.error('pay unknown orders',out.odd.length)
   return res.json(out)
  }
  check(req.method==='POST'&&req.headers.origin===host(req)&&req.headers['content-type']?.startsWith('application/json'),'요청 경로를 확인하세요.',403)
  const b=req.body||{},id=String(b.id||'')
  if(b.op==='ready')return res.json({mode:payple.mode()})
  const u=await identity(req);if(!u)return res.json({login:true})
  if(b.op==='view'){
   let out=await view(u,id);const oid=engine.oidOk(b.pay)?b.pay:''
   if(out.paying){const s=(await read()).value,x=ledger.locate(s,id).o.paying;if(x&&Date.now()-Date.parse(x.at)>4000){await engine.resolve(x.oid).catch(()=>{});out=await view(u,id)}}
   if(oid){const p=await engine.attempt(oid);if(p&&p.order===id&&(p.uid===u.id||u.role==='owner'))out.last={state:p.state,closed:!!p.closed,msg:p.msg||'',amount:p.amount,type:p.type,returned:!!p.orphan}}
   return res.json(out)
  }
  if(b.op==='start')return res.json(await start(req,u,b))
  if(b.op==='stopCard'){check(u.role==='customer','고객만 해지할 수 있습니다.',403);await engine.quit(id,u.id);return res.json(await view(u,id))}
  if(b.op==='refund'){
   check(u.role==='owner','대표 전용입니다.',403)
   const t=ledger.locate((await read()).value,id);check(t,'주문을 확인하세요.',404)
   const bill=b.bill&&t.type==='order'&&t.o.plan?.bills.find(x=>x.reference===b.bill),oid=bill?bill.reference:t.o.card?.oid;check(oid&&engine.oidOk(oid),'카드로 결제한 주문이 아닙니다.',409)
   const want=bill?bill.price:t.type==='credit'?t.o.hold?.won:t.o.status==='환불 검토'?t.o.claim?.price:0
   check(want>0,'고객이 요청한 환불 금액을 확인하세요.',409);check(b.amount===want,'환불 금액이 바뀌었습니다. 새로고침 후 확인하세요.',409)
   const p=await engine.giveBack(oid,want);return res.json({refunded:p.refunded})
  }
  check(false,'지원하지 않는 요청입니다.')
 }catch(e){
  const ok=e.status>=400&&e.status<500
  if(!ok)console.error('pay',String(e.message).slice(0,80))
  return res.status(ok?e.status:503).json({error:ok?e.message:'처리 결과를 확인하지 못했습니다. 다시 결제하지 말고 주문 상태를 먼저 확인해 주세요.'})
 }
}
