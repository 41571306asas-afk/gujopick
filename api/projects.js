import {companyBank} from '../studio/company.mjs'
import {demoBookingAction} from '../studio/public-demo.mjs'
import {bookingAction} from '../studio/booking.mjs'
import {serviceCors,sameOrOfficial} from '../studio/service-domains.mjs'
import {serveTrial} from '../studio/trial.mjs'
import {previous,attach,blockers} from '../studio/membership.mjs'
import {broadcast,settings,subscribe} from '../studio/notices.mjs'
import {identity} from '../studio/identity.mjs'
import {preview,read,readSite,change} from '../studio/database.mjs'
import {check} from '../studio/workflow.mjs'
import {dashboard,project} from '../studio/projects.mjs'
import {hotList,hotAction,startList,frontList,footList,footTool} from '../studio/hot.mjs'
import {siteAction,receiveLead,siteOn} from '../studio/site/store.mjs'
import {templateAction} from '../studio/site/catalog.mjs'
import {peopleAction} from '../studio/site/people.mjs'
import {mode as payMode} from '../pay/payple.mjs'
import {projectMail} from '../studio/office.mjs'
import {addrReady} from '../studio/site/address.mjs'
export default async function handler(req,res){
 await addrReady()
 if(serviceCors(req,res,'projects'))return
 res.setHeader('Cache-Control','private,no-store')
 try{
  if(req.query?.lead&&['POST','OPTIONS'].includes(req.method))return await receiveLead(req,res)
  if(req.method==='GET'&&(req.query?.trial||req.query?.website))return await serveTrial(req,res,read,readSite)
  // 지금 뜨는 HOT 다섯 개. 누구나 보는 목록이라 1분 동안 서버 앞단에 담아 두고 나눠 준다.
  if(req.method==='GET'&&req.query?.hot==='1'){const ids=await hotList();res.setHeader('Cache-Control','public, max-age=0, s-maxage=60, stale-while-revalidate=600');return res.json({ids})}
  // 관리자에게만 '노출 교체' 단추를 보이려고 묻는다. 로그인하지 않은 손님은 바로 아니라고 답하고, 저장 권한은 hot.save 에서 다시 확인한다.
  if(req.method==='GET'&&req.query?.hot==='me'){const u=await identity(req);return res.json(u?.role==='owner'?{admin:true,ids:await hotList()}:{admin:false,user:!!u})}
  // 홈페이지 만들기 첫 화면: 휴대폰 네 자리, HOT 다섯 자리, 디자인 순서. 손님 것은 1분 담아 두고, 대표가 고칠 때는 방금 저장한 값을 준다.
  if(req.method==='GET'&&req.query?.hot==='start'){const v=await startList();res.setHeader('Cache-Control','public, max-age=0, s-maxage=60, stale-while-revalidate=600');return res.json(v)}
  // 메인 첫 화면의 업종별 대표 견본. 손님 것은 1분 담아 두고, 대표에게는 방금 저장한 값을 준다.
  if(req.method==='GET'&&req.query?.hot==='front'){const v=await frontList();res.setHeader('Cache-Control','public, max-age=0, s-maxage=60, stale-while-revalidate=600');return res.json(v)}
  if(req.method==='GET'&&req.query?.hot==='front-edit'){const u=await identity(req);check(u?.role==='owner','대표 전용입니다.',403);return res.json(await frontList())}
  // 메인 맨 아래(푸터)에서 대표가 고친 글자. 모든 쪽의 푸터(public/foot.js)가 읽는다
  if(req.method==='GET'&&req.query?.hot==='foot'){const v=await footList();res.setHeader('Cache-Control','public, max-age=0, s-maxage=60, stale-while-revalidate=600');return res.json(v)}
  if(req.method==='GET'&&req.query?.hot==='foot-edit'){const u=await identity(req);check(u?.role==='owner','대표 전용입니다.',403);return res.json(await footTool())}
  if(req.method==='GET'&&req.query?.hot==='edit'){const u=await identity(req);check(u?.role==='owner','대표 전용입니다.',403);return res.json(await startList())}
  check(req.method==='POST'&&sameOrOfficial(req,'projects')&&req.headers['content-type']?.startsWith('application/json'),'잘못된 요청입니다.',403)
  if(req.body?.project==="gp-demo-stay"&&typeof req.body.action==="string"&&req.body.action.startsWith("booking."))return res.json(await demoBookingAction(req.body))
  const u=await identity(req)
  // 견본 목록과 견본은 로그인 전에도 볼 수 있다. 만들기, 저장, 분석은 로그인이 필요하다.
  if(!u&&['site.catalog','site.template','site.look'].includes(req.body?.action))return res.json(await siteAction({id:'',role:'guest',email:''},req.body))
  if(typeof req.body?.action==='string'&&req.body.action.startsWith('booking.'))return res.json(await bookingAction(u,req.body))
  check(u&&['customer','owner'].includes(u.role),'로그인 후 이용하세요.',401)
  const b=req.body
  if(typeof b.action==='string'&&b.action.startsWith('hot.'))return res.json(await hotAction(u,b))
  if(typeof b.action==='string'&&b.action.startsWith('site.'))return res.json(await siteAction(u,b))
  if(typeof b.action==='string'&&b.action.startsWith('tpl.')){check(siteOn(),'견본 관리는 준비 중입니다.',404);return res.json(await templateAction(u,b))}
  if(typeof b.action==='string'&&b.action.startsWith('own.')){check(siteOn(),'홈페이지 편집기는 준비 중입니다.',404);const sync=b.action==='own.partner'?async(uid,on)=>{const {partnerSync}=await import('../sales/server.mjs');await partnerSync(req,uid,on)}:undefined;return res.json(await peopleAction(u,{...b,sync}))}
  if(b.action==='attach'){
   check(!preview,'운영 신청 가져오기는 프리뷰에서 차단됩니다.',403)
   const old=await previous(req,u,b.receipt)
   return res.json(await change(s=>attach(s,u,b,old)))
  }
  if(b.action==='push'){
   check(!preview&&!!settings(),'알림 서비스 준비 중입니다.',403)
   return res.json(await change(s=>subscribe(s,u,b.address,b.remove===true)))
  }
  if(b.action==='pdf'){
   const o=(await read()).value.orders.find(x=>x.kind==='service'&&x.receipt===b.id)
   check(o?.quote&&(u.role==='owner'||o.uid===u.id),'문서를 확인하세요.',403)
   const {pdf}=await import('../studio/contract.mjs')
   res.setHeader('Content-Type','application/pdf')
   res.setHeader('Content-Disposition','attachment; filename="gujopick-'+o.receipt+'.pdf"')
   return res.send(pdf(o.contract||o))
  }
  if(b.action==='list'){
   const s=(await read()).value,data=dashboard(s,u,!!preview,u.role==='owner'?b.month:undefined)
   if(!preview&&!data.admin&&data.rows.some(o=>o.profile&&o.status==='입금 대기')){
    const cfg=await companyBank()
    if(cfg?.account)data.depositInfo=[cfg.bank,cfg.account,cfg.holder].join(' ')
   }
   if(data.admin)for(const row of data.rows)if(row.privacy)row.blockers=blockers(s,row.uid)
   return res.json({...data,pay:payMode()!=='off',maker:siteOn(),pushKey:preview?null:settings()?.pub})
  }
  if(b.action==='verifyDomain'){
   check(!preview,'프리뷰에서는 실제 DNS를 연결하지 않습니다.',409)
   const owned=s=>s.orders.find(x=>x.kind==='service'&&x.receipt===b.id&&x.uid===u.id&&u.role==='customer')
   const state=(await read()).value,o=owned(state)
   check(o?.custom&&!state.orders.some(x=>x.custom?.active&&x.custom.host===o.custom.host),'도메인 신청을 확인하세요.',409)
   const {connectDomain}=await import('../studio/domains.mjs')
   const result=await connectDomain(o)
   return res.json(await change(s=>{
    const row=owned(s)
    check(row?.custom?.token===result.token&&row.status==='정식 운영'&&!s.orders.some(x=>x.custom?.active&&x.custom.host===result.host),'신청 내역을 확인하세요.',409)
    row.custom.active=true;row.custom.connected=new Date().toISOString()
    row.log.push({actor:u.id,label:'도메인 연결',note:result.host,by:'고객',date:row.custom.connected})
    return {id:row.receipt}
   }))
  }
  if(b.action==='hostPlan')check(payMode()!=='off','카드 자동결제를 준비하고 있습니다. 준비가 끝나면 신청할 수 있습니다.',409)
  const result=await change(s=>project(s,u,b,!!preview))
  // 용량 플랜: 카드가 없으면 카드 등록 화면으로 보내고, 더 큰 플랜으로 올리는 것은 등록한 카드로 바로 결제한다
  if(b.action==='hostPlan'){
   const find=async()=>(await read()).value.orders.find(x=>x.receipt===result.id);const o=await find()
   if(!o.plan.auto?.on)return res.json({id:result.id,card:true})
   if(o.plan.next?.now){const {bill}=await import('../pay/engine.mjs'),p=await bill(result.id).catch(e=>{if(!e.status)throw e;return {state:'failed',msg:e.message}});check(p?.state!=='failed','카드 결제가 되지 않아 쓰던 플랜을 그대로 둡니다. '+(p?.msg||''),409);check(p?.state==='paid','결제를 확인하고 있습니다. 잠시 뒤 새로고침해 주세요.',409);return res.json({id:result.id,done:'결제하고 플랜을 바꿨습니다.'})}
   return res.json({id:result.id,done:o.plan.next?'다음 결제부터 바뀝니다.':'지금 플랜을 그대로 씁니다.'})
  }
  if(!preview&&process.env.GP_PUSH==='enabled'&&!['expense','production','saveDraft','manage','restore','opened'].includes(b.action)){
   try{
    const s=(await read()).value
    const row=s.orders.find(x=>x.receipt===result.id)
    if(row)await broadcast(s,row.uid,u.role!=='owner')
   }catch{console.warn('Project notification unavailable')}
  }
  // 신청과 입금은 이메일로도 알린다(studio/office.mjs). 메일이 가지 않아도 처리는 끝난 것이다
  if(result?.id&&typeof b.action==='string')try{await projectMail((await read()).value.orders.find(x=>x.kind==='service'&&x.receipt===result.id),b.action,u.role==='owner',b.note)}catch{console.warn('project mail')}
  return res.json(result)
 }catch(e){
  const ok=e.status>=400&&e.status<500
  if(!ok)console.error('projects unavailable')
  return res.status(ok?e.status:503).json({error:ok?e.message:'처리 결과를 확인하지 못했습니다. 내역을 다시 확인하세요.'})
 }
}
