import {timingSafeEqual} from 'node:crypto'
import {read,change,preview} from '../studio/database.mjs'
import {provider,collect,reconcile,hasPending} from '../studio/deposits.mjs'
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store')
 const secret=process.env.GP_DEPOSIT_SECRET
 const token=Buffer.from(req.headers.authorization||'')
 const expected=Buffer.from('Bearer '+secret)
 if(req.method!=='POST'||!secret||secret.length<32||token.length!==expected.length||!timingSafeEqual(token,expected))return res.status(403).end()
 const cfg=provider(process.env,preview)
 if(!cfg)return res.status(503).end()
 try{
  if(!hasPending((await read()).value))return res.json({credited:0,review:0})
  const {default:popbill}=await import('popbill')
  popbill.config(cfg.config)
  const rows=await collect(popbill.EasyFinBankService(),cfg)
  const {result}=await change(s=>({result:reconcile(s,rows,cfg.field)}))
  return res.json(result)
 }catch{return res.status(503).json({error:'입금 조회를 완료하지 못했습니다.'})}
}
