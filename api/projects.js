import {identity} from '../studio/identity.mjs'
import {preview,read,change} from '../studio/database.mjs'
import {check} from '../studio/workflow.mjs'
import {dashboard,project} from '../studio/projects.mjs'
export default async function handler(req,res){
 res.setHeader('Cache-Control','private,no-store')
 try{
  check(req.method==='POST'&&req.headers.origin==='https://'+req.headers.host&&req.headers['content-type']?.startsWith('application/json'),'잘못된 요청입니다.',403)
  const u=await identity(req)
  check(u&&['customer','owner'].includes(u.role),'로그인 후 이용하세요.',401)
  const b=req.body
  if(b.action==='list')return res.json(dashboard((await read()).value,u,!!preview))
  return res.json(await change(s=>project(s,u,b,!!preview)))
 }catch(e){
  const ok=e.status>=400&&e.status<500
  if(!ok)console.error('projects unavailable')
  return res.status(ok?e.status:503).json({error:ok?e.message:'처리 결과를 확인하지 못했습니다. 내역을 다시 확인하세요.'})
 }
}
