import {serviceCors,sameOrOfficial} from '../studio/service-domains.mjs'
import {preview} from '../studio/database.mjs'
import {previewLeads} from '../studio/leads.mjs'
import {visit,sales} from '../sales/server.mjs'
import {adVisit,ads} from '../ads/server.mjs'
export default async function handler(req,res){
 if(serviceCors(req,res,'tm'))return
 res.setHeader('Cache-Control','private, no-store')
 if(req.method==='GET'&&req.query?.sale)return visit(req,res)
 if(req.method==='GET'&&req.query?.ad)return adVisit(req,res)
 if(req.method!=='POST'||!sameOrOfficial(req,'tm')||
 !/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))return res.status(403).json({error:'잘못된 접근입니다.'})
 const {op,p={}}=req.body||{}
 const cookie=name=>(req.headers.cookie||'').split(/; */).find(v=>v.startsWith(name+'='))?.split('=')[1]||''
 try{
  if(typeof op==='string'&&op.startsWith('ad.'))return await ads(req,res,op.slice(3),p)
  if(typeof op==='string'&&op.startsWith('sales.'))return await sales(req,res,op.slice(6),p)
  if(preview)return await previewLeads(req,res,op,p)
  const r=await fetch('https://glwjgiqoozvvdztflwfp.supabase.co/functions/v1/gp-tm',{
   method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({op,p,sid:cookie('__Host-gp'),staff:cookie('__Host-gptm')}),signal:AbortSignal.timeout(28000)})
  const data=await r.json()
  if(!r.ok)throw Error()
  if(data.token||op==='logout'){
   res.setHeader('Set-Cookie','__Host-gptm='+(data.token||'')+'; Path=/; HttpOnly; SameSite=Strict; Secure; Max-Age='+(data.token?36000:0))
   delete data.token
  }
  return res.json(data)
 }catch{return res.status(503).json({error:'영업관리 서버에 연결할 수 없습니다. 잠시 후 다시 시도하세요.'})}
}