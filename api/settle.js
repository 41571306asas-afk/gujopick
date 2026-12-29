// 구조픽 ME 카드 결제와 판매자 정산. 금액, 권한, 상태는 모두 서버 장부가 정한다.
import {serviceCors,sameOrOfficial} from '../studio/service-domains.mjs'
import {preview} from '../studio/database.mjs'
import {check} from '../studio/workflow.mjs'
import * as payple from '../pay/payple.mjs'
import * as hub from '../pay/hub.mjs'
import * as market from '../pay/market.mjs'
import {user,push} from '../pay/market-db.mjs'
const esc=x=>String(x??'').replace(/[<>&"']/g,c=>'&#'+c.charCodeAt(0)+';')
const home='https://gujo.me'
function onward(res,to){res.setHeader('Content-Type','text/html; charset=utf-8');res.status(200).send('<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>결제 확인 | 구조픽 ME</title><body style="margin:0;display:grid;place-items:center;min-height:100vh;font:600 17px system-ui,sans-serif;color:#161a20;background:#f3f4f7"><p>결제 결과를 확인하고 있어요. <a href="'+esc(to)+'">바로 이동</a></p><script>location.replace('+JSON.stringify(to).replaceAll('<','\\u003c')+')</script></body></html>')}
// 접수증 값은 주소에 싣지 않는다. 결제를 시작한 화면이 기억해 두었다가 돌아왔을 때 다시 연다
const backTo=p=>p?.kind==='topup'?'/me/dashboard?tab=growth&settle='+(p.state==='paid'?'paid':'no'):'/me-order.html?back=1'
async function mockWindow(req,res){
 check(preview&&payple.mode()==='mock','없는 화면입니다.',404);const p=await market.attempt(String(req.query.window));check(p?.state==='ready','이미 끝난 결제입니다.',409)
 if(req.method==='POST'){const {answer}=await import('../pay/mock.mjs');return onward(res,backTo(await market.back(p.oid,await answer(p,String(req.body?.choice),req.query.way),req.query.way==='number')))}
 const b=(v,t)=>'<button name="choice" value="'+v+'" style="display:block;width:100%;min-height:54px;margin:10px 0 0;border:0;border-radius:16px;font:700 17px inherit;background:'+(v==='ok'?'#1f62f2;color:#fff':'#f1f3f6')+'">'+t+'</button>'
 res.setHeader('Content-Type','text/html; charset=utf-8')
 return res.status(200).send('<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>모의 결제창</title><body style="margin:0;display:grid;place-items:center;min-height:100vh;background:#f3f4f7;font:500 16px/1.5 system-ui,sans-serif"><form method="post" style="background:#fff;border-radius:24px;padding:28px;width:min(400px,calc(100vw - 32px));box-sizing:border-box"><p style="margin:0;color:#8f5600">모의 결제창, 실제로 결제되지 않습니다</p><h1 style="font-size:22px">'+esc(p.goods)+'</h1><p style="font-size:28px;font-weight:750;margin:0 0 20px">'+Number(p.amount).toLocaleString('ko-KR')+'원</p>'+b('ok','결제하기')+b('deny','카드 거절로 시험')+b('close','창 닫기로 시험')+'</form></body></html>')
}
// 손님이 고르는 결제 방법. 페이플과 계약한 것만 ME_PAY_WAYS에 쉼표로 적는다(card,number,naver,kakao). 없으면 앱카드 하나다
const known=['card','number','naver','kakao'],ways=()=>{const a=payple.mode()==='mock'?known:known.filter(k=>String(process.env.ME_PAY_WAYS||'card').split(',').map(s=>s.trim()).includes(k));return a.length?a:['card']}
const form=(p,way='card')=>{
 const all=ways();check(all.includes(way),'지금은 쓸 수 없는 결제 방법이에요. 다른 방법을 골라 주세요.',409);const n=way==='number'
 if(payple.mode()==='mock')return {mock:'/api/settle?window='+p.oid+'&way='+way}
 return {script:payple.script(),form:{clientKey:payple.clientKey(),PCD_PAY_TYPE:'card',PCD_PAY_WORK:'CERT',PCD_CARD_VER:n?'01':'02',...(!n&&all.length>1?{PCD_PAY_METHOD:{card:'appCard',naver:'naverPay',kakao:'kakaoPay'}[way]}:{}),PCD_PAY_GOODS:p.goods,PCD_PAY_TOTAL:p.amount,PCD_PAY_OID:p.oid,PCD_PAY_ISTAX:'Y',PCD_RST_URL:home+'/api/settle?back='+p.oid+(n?'&number=1':'')}}
}
const uuid=v=>{check(/^[0-9a-f-]{36}$/.test(String(v||'')),'주문을 확인해 주세요.');return v}
const digits=(v,min,max,msg)=>{const n=String(v||'').replace(/[\s-]/g,'');check(/^\d+$/.test(n)&&n.length>=min&&n.length<=max,msg);return n}
const biz=v=>{const d=String(v||'').replace(/\D/g,'');if(!d)return '';const w=[1,3,7,1,3,7,1,3,5];check(d.length===10&&(10-(w.reduce((n,x,i)=>n+x*d[i],0)+Math.floor(5*d[8]/10))%10)%10===+d[9],'사업자등록번호 10자리를 확인해 주세요.');return d}
const signed=r=>{if(!r.login)check(!r.error,r.error,409);return r}
export default async function handler(req,res){
 if(serviceCors(req,res,'settle'))return
 res.setHeader('Cache-Control','private, no-store');res.setHeader('X-Robots-Tag','noindex');res.setHeader('X-Content-Type-Options','nosniff')
 const q=req.query||{}
 try{
  if(q.window)return await mockWindow(req,res)
  if(q.back){
   check(req.method==='POST'&&market.oidOk(q.back)&&req.body&&typeof req.body==='object','잘못된 요청이에요.')
   let p;try{p=await market.back(q.back,req.body,q.number==='1')}catch(e){console.error('settle back',String(e.message).slice(0,80));p=await market.attempt(q.back).catch(()=>null)}
   return onward(res,backTo(p))
  }
  if(q.hook==='transfer'){if(req.method==='POST')await market.transferHook(req.body?.distinct_key);return res.status(200).json({ok:true})}
  if(req.method==='GET'){ // 하루 세 번
   if(!process.env.CRON_SECRET||req.headers.authorization!=='Bearer '+process.env.CRON_SECRET)return res.status(403).end()
   const out=await market.daily();if(out.odd||out.payouts?.note)console.error('settle',JSON.stringify(out).slice(0,300));return res.json(out)
  }
  check(req.method==='POST'&&sameOrOfficial(req,'settle')&&req.headers['content-type']?.startsWith('application/json'),'요청 경로를 확인해 주세요.',403)
  const b=req.body||{},sid=(req.headers.cookie||'').match(/(?:^|; *)__Host-gp=([a-f0-9]{64})(?:;|$)/)?.[1]||''
  if(payple.mode()==='off'&&b.op!=='sheet')return res.json({off:true})
  const receipt=()=>{check(/^[a-f0-9]{64}$/.test(b.receipt||''),'주문 주소가 맞지 않아요.');return b.receipt}
  if(b.op==='can'){const h=String(b.handle||'').toLowerCase();check(/^[a-z0-9가-힣][a-z0-9가-힣_-]{1,19}$/.test(h),'페이지 주소를 확인해 주세요.');const c=signed(await user('can','',{handle:h}));return res.json(c.open?{...c,ways:ways()}:c)}
  if(b.op==='order'){
   let o=signed(await user('order','',{receipt:receipt()}))
   if(o.checking){await market.resolve(o.checking).catch(()=>{});o=signed(await user('order','',{receipt:b.receipt}))}
   return res.json({...o,mode:payple.mode(),ways:ways()})
  }
  if(b.op==='start'){check(b.agree===true,'결제 내용에 동의해 주세요.');const way=String(b.way||ways()[0]);check(ways().includes(way),'결제 방법을 골라 주세요.');return res.json(form(await market.begin(receipt()),way))}
  if(b.op==='ask'){const r=signed(await user('ask','',{receipt:receipt(),reason:String(b.reason||'').slice(0,200)}));await push(r.seller,{title:'환불 요청이 왔어요',body:'정산 화면에서 확인해 주세요.',tab:'growth'}).catch(()=>{});return res.json({ok:true})}
  if(!sid)return res.json({login:true})
  if(b.op==='desk')return res.json({...signed(await user('desk',sid,{})),mode:payple.mode()})
  if(b.op==='account'){
   check(b.agree===true,'판매와 정산 조건에 동의해 주세요.')
   const kind=b.kind==='6'?'6':'0',num=digits(b.num,6,16,'계좌번호를 확인해 주세요.'),bank=digits(b.bank,3,3,'은행을 골라 주세요.'),reg=biz(b.biz),word=(v,n)=>String(v||'').replace(/\s+/g,' ').trim().slice(0,n),company=word(b.company,40),boss=word(b.boss,30),tel=word(b.tel,20),addr=word(b.addr,120)
   check(company.length>1,'손님에게 보일 판매자 이름을 적어 주세요.')
   check(kind==='0'||reg,'법인은 사업자등록번호가 필요해요.')
   check(!reg||boss&&addr.length>5&&/^[0-9-]{8,15}$/.test(tel),'사업자는 대표자 이름, 연락처, 주소가 필요해요. 손님에게 보여 줘야 하는 정보예요.')
   const info=kind==='6'?reg:digits(b.info,6,6,'예금주 생년월일 6자리를 확인해 주세요.')
   const t=signed(await user('accountTry',sid,{}));if(t.login)return res.json(t)
   let r;try{r=await hub.account({bank,num,kind,info,sub:t.member})}catch{r={ok:false,msg:'은행 응답이 없어요. 잠시 후 다시 해 주세요.'}}
   check(r.ok&&r.key,'계좌를 확인하지 못했어요. '+(r.msg||''),409)
   return res.json(signed(await user('account',sid,{trust:true,kind,bank,bankName:r.bankName,tail:num.slice(-4),holder:r.holder,key:r.key,biz:reg,company,boss,tel,addr})))
  }
  if(b.op==='refund'){
   const r=signed(await user('refund',sid,{order:uuid(b.order),amount:Number(b.amount),reason:String(b.reason||'')}));if(r.login)return res.json(r)
   if(r.need>0)return res.json({need:r.need})
   return res.json(await market.refund(r.id))
  }
  if(b.op==='ship')return res.json(signed(await user('ship',sid,{order:uuid(b.order),carrier:String(b.carrier||'').trim(),tracking:String(b.tracking||'').replace(/\s/g,'')})))
  if(b.op==='deny')return res.json(signed(await user('deny',sid,{id:uuid(b.id)})))
  if(b.op==='topup'){check(b.agree===true,'결제 내용에 동의해 주세요.');const t=await market.topup(sid);return res.json(t.login?t:form(t))}
  // 아래는 총관리자만. 장부가 다시 확인한다
  if(b.op==='boss')return res.json({...signed(await user('boss',sid,{})),mode:payple.mode(),bank:b.bank===true?await hub.remain().catch(()=>null):undefined})
  if(b.op==='set'){const d={};for(const k of ['open','send','fee'])if(typeof b[k]==='boolean')d[k]=b[k];if(b.pg!==undefined){check(Number.isInteger(b.pg),'카드 수수료를 확인해 주세요.');d.pg=b.pg}return res.json(signed(await user('set',sid,d)))}
  if(b.op==='force'){const r=signed(await user('force',sid,{id:uuid(b.id)}));return res.json(r.login?r:await market.refund(b.id,true))}
  if(b.op==='got'){const r=signed(await user('got',sid,{member:uuid(b.member),amount:Number(b.amount),key:uuid(b.key)}));if(!r.login)await market.refunds();return res.json(r)}
  if(b.op==='again'){check(['sent','failed'].includes(b.as),'확인한 결과를 골라 주세요.');return res.json(signed(await user('again',sid,{id:uuid(b.id),as:b.as})))}
  if(b.op==='sheet'){check(/^\d{4}-\d\d-01$/.test(b.from)&&/^\d{4}-\d\d-01$/.test(b.to),'기간을 확인해 주세요.');return res.json(signed(await user('sheet',sid,{from:b.from,to:b.to})))}
  if(b.op==='run'){const r=signed(await user('boss',sid,{}));return res.json(r.login?r:await market.daily())}
  check(false,'지원하지 않는 요청이에요.')
 }catch(e){
  const ok=e.status>=400&&e.status<500
  if(!ok)console.error('settle',String(e.message).slice(0,100))
  return res.status(ok?e.status:503).json({error:ok?e.message:'처리 결과를 확인하지 못했어요. 다시 결제하지 말고 주문 상태를 먼저 확인해 주세요.'})
 }
}
