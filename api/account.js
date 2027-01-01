import {serviceCors,sameOrOfficial} from '../studio/service-domains.mjs'
import {project} from '../studio/projects.mjs'
import {randomUUID} from 'node:crypto'
import {account} from '../studio/auth-recovery.mjs'
import {qaAuth,identity} from '../studio/identity.mjs'
import {preview,change} from '../studio/database.mjs'
import {follow,followRequest} from '../sales/server.mjs'
import {getVercelOidcToken} from '@vercel/oidc'
import {inquiryMail,fixMail} from '../studio/office.mjs'
import {visitor,ipOf,LIMITED} from '../studio/visitor.mjs'
// 비밀번호 재설정은 우리 서버만 부를 수 있는 별도 기능으로 보낸다. 손님의 실제 주소로 시도 횟수를 센다
const recoverOps={recoverStart:'start',recoverCheck:'check',recoverFinish:'finish',recoverLook:'look',recoverLink:'link'}
async function recover(op,p,sid,req){
 const ip=ipOf(req)
 const r=await fetch('https://glwjgiqoozvvdztflwfp.supabase.co/functions/v1/gp-recover',{method:'POST',headers:{Authorization:'Bearer '+await getVercelOidcToken(),'Content-Type':'application/json'},body:JSON.stringify({op:recoverOps[op],p,sid,ip}),signal:AbortSignal.timeout(12000),redirect:'error'})
 return {status:r.status,d:await r.json()}
}
export default async function handler(req,res){
 if(serviceCors(req,res,'account'))return
 res.setHeader('Cache-Control','private, no-store');
 if(req.method==='GET'&&req.query?.mevia){
  res.setHeader('X-Robots-Tag','noindex, nofollow')
  res.setHeader('Referrer-Policy','no-referrer')
  const handle=String(req.query.mevia).normalize('NFC').toLowerCase(),channel=req.query.src
  const human=!/bot|crawler|spider|preview|facebookexternalhit|headless|slurp/i.test(req.headers['user-agent']||'')&&!/prefetch/i.test([req.headers.purpose,req.headers['sec-purpose']].join(' '))
  if(!preview&&human&&req.headers.dnt!=='1'&&req.headers['sec-gpc']!=='1'&&['dm','profile'].includes(channel)&&/^[a-z0-9가-힣][a-z0-9가-힣_-]{1,19}$/.test(handle)){
   try{
    const sid=(req.headers.cookie||'').match(/(?:^|; *)__Host-gp=([a-f0-9]{64})(?:;|$)/)?.[1]||''
    const {d}=await account({op:'meRefer',sid,p:{handle,channel}},(url,opts)=>fetch(url,{...opts,signal:AbortSignal.timeout(3000)}),await visitor(req))
    if(/^[a-f0-9]{64}$/.test(d?.ticket||''))res.setHeader('Set-Cookie','__Host-mevia='+d.ticket+'; Path=/; Max-Age=2592000; Secure; HttpOnly; SameSite=Lax')
   }catch{}
  }
  res.setHeader('Location',req.query.to==='pick'?'/':'/me/editor?start=1')
  return res.status(302).end()
 }
 const source=req.headers.origin;
 if(req.method!=='POST'||!req.headers['content-type']?.startsWith('application/json')||(source&&!sameOrOfficial(req,'account')))return res.status(403).json({error:'잘못된 접근입니다.'});
 const {op,p={}}=req.body||{};
 // 구조픽이 발급한 아이디는 골뱅이 없이 적어도 된다. baro 는 baro@gujo.me 로 확인한다
 const short=op==='login'&&typeof p?.email==='string'&&/^[a-z0-9가-힣._-]{2,40}$/i.test(p.email.normalize('NFC').trim())
 if(short)p.email=p.email.normalize('NFC').trim().toLowerCase()+'@gujo.me'
 const cookie='__Host-gp';
 const sid=(req.headers.cookie||'').match(/(?:^|; *)__Host-gp=([a-f0-9]{64})(?:;|$)/)?.[1]||'';
 const session=(s='')=>res.setHeader('Set-Cookie',cookie+'='+s+'; Path=/; Max-Age='+(s?604800:0)+'; Secure; HttpOnly; SameSite=Lax');
 if(op==='logout')session();
 try{
  if(preview){
   if(op==='submit'){
    const u=await identity(req)
    if(u?.role!=='customer')return res.status(401).json({error:'시험 고객 계정으로 먼저 로그인해 주세요. 실제 개인정보는 입력하지 마세요.'})
    const token=randomUUID()
    const job={action:'create',formIntake:true,token,shop:p.shop||p.name,service:'홈페이지',source:'홈페이지 신청 폼',note:[p.type,p.structure,p.message,p.estimate].filter(Boolean).join(' / '),consent:true}
    const {id}=await change(s=>project(s,u,job,true))
    return res.json({receipt:id,preview:true})
   }
   if(op==='getViewerAccess'){const user=await identity(req);return res.json({user,isOwner:user?.role==='owner'})}
   if(['register','login','logout','guest'].includes(op))return res.json(await qaAuth(req,res,{...p,op}))
   return res.status(403).json({error:'운영 계정과 분리된 시험 환경입니다.'})
  }
  if(Object.hasOwn(recoverOps,op)){
   const r=await recover(op,p,sid,req)
   if(op==='recoverFinish'&&r.d.ok)session()
   return res.status(r.status).json(r.d)
  }
  if(op==='register'){
   delete p.meTicket
   const ticket=(req.headers.cookie||'').match(/(?:^|; *)__Host-mevia=([a-f0-9]{64})(?:;|$)/)?.[1]
   if(ticket&&req.headers.dnt!=='1'&&req.headers['sec-gpc']!=='1')p.meTicket=ticket
  }
  const r=await account({op,p,sid},fetch,LIMITED.has(op)?await visitor(req):null)
  const {d}=r
  if(short&&typeof d.error==='string')d.error=d.error.replace(/^이메일과/,'아이디와')
  const sale=!!req.headers.cookie?.includes('__Host-gpsale=') // 영업 링크로 온 고객만
  if(sale&&op==='submit'&&r.ok&&d.receipt)await followRequest(req,d.receipt)
  // 접수한 서버가 바로 우리에게 메일을 보낸다. 손님 브라우저가 막거나 창을 닫아도 알림이 간다
  if(r.ok&&d.receipt)try{if(op==='submit')await inquiryMail(p,d.receipt);else if(op==='submitRevisionRequest')await fixMail((await account({op:'getViewerAccess',p:{},sid})).d?.user,p,d.receipt)}catch{console.warn('inquiry mail')}
  if(d.session){
   const linked=sale&&(op==='register'||op==='login')?await follow(req,d.session):''
   session(d.session);delete d.session
   if((op==='register'||op==='login')&&req.headers.cookie?.includes('__Host-mevia='))res.setHeader('Set-Cookie',[res.getHeader('Set-Cookie'),'__Host-mevia=; Path=/; Max-Age=0; Secure; HttpOnly; SameSite=Lax'])
   if(linked)res.setHeader('Set-Cookie',[res.getHeader('Set-Cookie')].flat().concat(linked))
  }
  if(op==='getViewerAccess'&&r.ok&&!d.user&&sid)session();
  return res.status(r.status).json(d);
 }catch(e){if(preview&&[400,403,409].includes(e.status))return res.status(e.status).json({error:e.message});return res.status(503).json({error:'서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.'})}
}
