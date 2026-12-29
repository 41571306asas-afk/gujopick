import {demoShopAction} from '../studio/public-demo.mjs'
import {serviceCors,sameOrOfficial} from '../studio/service-domains.mjs'
import {getVercelOidcToken} from '@vercel/oidc'
export default async function handler(req,res){
 if(serviceCors(req,res,'checkout'))return
 res.setHeader('Cache-Control','private, no-store')
 res.setHeader('X-Robots-Tag','noindex')
 const fail=(code,error)=>res.status(code).json({error})
 if(req.method!=='POST'||!sameOrOfficial(req,'checkout')||!req.headers['content-type']?.startsWith('application/json'))return fail(403,'접근할 수 없습니다.')
 const p=req.body
 if(p?.source==="gp-demo-shop"){try{return res.json(await demoShopAction(p))}catch(e){return fail(e.status>=400&&e.status<500?e.status:503,e.status>=400&&e.status<500?e.message:"체험 주문을 처리하지 못했습니다.")}}
 if(!p||!['store','quote','request','list','save','cancel','sellerAccept','sellerReject','sellerShip','sellerComplete','refundRequest','refundDecision'].includes(p.op)||JSON.stringify(p).length>15000)return fail(400,'지원하지 않는 요청입니다.')
 if(process.env.VERCEL_ENV!=='production')return res.json({preview:true})
 const sid=(req.headers.cookie||'').match(/(?:^|; *)__Host-gp=([a-f0-9]{64})(?:;|$)/)?.[1]||''
 if(!sid&&p.op!=='store')return res.json({login:true})
 try{
  const token=await getVercelOidcToken()
  const r=await fetch('https://glwjgiqoozvvdztflwfp.supabase.co/functions/v1/gp-checkout',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({sid,p}),signal:AbortSignal.timeout(12000),redirect:'error'})
  if(r.status===409)return fail(409,'가격 또는 주문 상태가 변경됐습니다. 새로고침 후 다시 확인해 주세요.')
  if(!r.ok)throw Error()
  return res.json(await r.json())
 }catch{return fail(503,'주문 정보를 가져오지 못했습니다. 잠시 후 다시 시도해 주세요.')}
}
