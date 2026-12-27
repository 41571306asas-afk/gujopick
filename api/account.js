export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store');
 const source=req.headers.origin;
 if(req.method!=='POST'||!req.headers['content-type']?.startsWith('application/json')||(source&&source!=='https://'+req.headers.host))return res.status(403).json({error:'잘못된 접근입니다.'});
 const {op,p={}}=req.body||{};
 if(process.env.VERCEL_ENV==='preview'&&process.env.VERCEL_GIT_COMMIT_REF==='preview/studio-check-1227'){
  const {identity,qaAuth}=await import('../studio/identity.mjs')
  try{
   if(['login','register','logout'].includes(op))return res.json(await qaAuth(req,res,{...p,op}))
   if(op==='getViewerAccess'){
    const profile=await identity(req)
    const user=profile?.role==='guest'?null:profile
    return res.json({user,role:user?.role||'guest',isOwner:user?.role==='owner'})
   }
   return res.status(409).json({error:'시험 신청과 관리는 구조픽 포토 화면을 이용해 주세요.'})
  }catch(e){return res.status(e.status||503).json({error:e.status?e.message:'시험 계정 연결 실패'})}
 }
 const cookie='__Host-gp';
 const sid=(req.headers.cookie||'').match(/(?:^|; *)__Host-gp=([a-f0-9]{64})(?:;|$)/)?.[1]||'';
 const session=(s='')=>res.setHeader('Set-Cookie',cookie+'='+s+'; Path=/; Max-Age='+(s?604800:0)+'; Secure; HttpOnly; SameSite=Lax');
 if(op==='logout')session();
 try{
  const r=await fetch('https://glwjgiqoozvvdztflwfp.supabase.co/functions/v1/gujopick',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,p,sid}),signal:AbortSignal.timeout(20000)});
  const d=await r.json();
  if(d.session){session(d.session);delete d.session}
  if(op==='getViewerAccess'&&r.ok&&!d.user&&sid)session();
  return res.status(r.status).json(d);
 }catch{return res.status(503).json({error:'서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.'})}
}
