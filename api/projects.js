import {serveTrial} from '../studio/trial.mjs'
import {previous,attach,blockers} from '../studio/membership.mjs'
import {broadcast,settings,subscribe} from '../studio/notices.mjs'
import {identity} from '../studio/identity.mjs'
import {preview,read,change} from '../studio/database.mjs'
import {check} from '../studio/workflow.mjs'
import {dashboard,project} from '../studio/projects.mjs'
export default async function handler(req,res){
 res.setHeader('Cache-Control','private,no-store')
 try{
  if(req.method==='GET'&&req.query?.trial)return await serveTrial(req,res,read)
  check(req.method==='POST'&&req.headers.origin==='https://'+req.headers.host&&req.headers['content-type']?.startsWith('application/json'),'잘못된 요청입니다.',403)
  const u=await identity(req)
  check(u&&['customer','owner'].includes(u.role),'로그인 후 이용하세요.',401)
  const b=req.body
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
   if(data.admin)for(const row of data.rows)if(row.privacy)row.blockers=blockers(s,row.uid)
   return res.json({...data,pushKey:preview?null:settings()?.pub})
  }
  const result=await change(s=>project(s,u,b,!!preview))
  if(!preview&&process.env.GP_PUSH==='enabled'&&!['expense','production','saveDraft','manage','restore','opened'].includes(b.action)){
   try{
    const s=(await read()).value
    const row=s.orders.find(x=>x.receipt===result.id)
    if(row)await broadcast(s,row.uid,u.role!=='owner')
   }catch{console.warn('Project notification unavailable')}
  }
  return res.json(result)
 }catch(e){
  const ok=e.status>=400&&e.status<500
  if(!ok)console.error('projects unavailable')
  return res.status(ok?e.status:503).json({error:ok?e.message:'처리 결과를 확인하지 못했습니다. 내역을 다시 확인하세요.'})
 }
}
