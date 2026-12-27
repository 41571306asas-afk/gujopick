import {account} from '../studio/auth-recovery.mjs'
import {qaAuth,identity} from '../studio/identity.mjs'
import {preview} from '../studio/database.mjs'
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store');
 const source=req.headers.origin;
 if(req.method!=='POST'||!req.headers['content-type']?.startsWith('application/json')||(source&&source!=='https://'+req.headers.host))return res.status(403).json({error:'잘못된 접근입니다.'});
 const {op,p={}}=req.body||{};
 const cookie='__Host-gp';
 const sid=(req.headers.cookie||'').match(/(?:^|; *)__Host-gp=([a-f0-9]{64})(?:;|$)/)?.[1]||'';
 const session=(s='')=>res.setHeader('Set-Cookie',cookie+'='+s+'; Path=/; Max-Age='+(s?604800:0)+'; Secure; HttpOnly; SameSite=Lax');
 if(op==='logout')session();
 try{
  if(preview){
   if(op==='getViewerAccess'){const user=await identity(req);return res.json({user,isOwner:user?.role==='owner'})}
   if(['register','login','logout'].includes(op))return res.json(await qaAuth(req,res,{...p,op}))
   return res.status(403).json({error:'운영 계정과 분리된 시험 환경입니다.'})
  }
  const r=await account({op,p,sid})
  const {d}=r
  if(d.session){session(d.session);delete d.session}
  if(op==='getViewerAccess'&&r.ok&&!d.user&&sid)session();
  return res.status(r.status).json(d);
 }catch(e){if(preview&&e.status===400)return res.status(400).json({error:e.message});return res.status(503).json({error:'서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.'})}
}
