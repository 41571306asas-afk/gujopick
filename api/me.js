export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store')
 res.setHeader('X-Robots-Tag','noindex')
 if(req.method!=='POST'||!req.headers['content-type']?.startsWith('application/json')||req.headers.origin!=='https://'+req.headers.host)return res.status(403).json({error:'잘못된 접근입니다.'})
 const {op,h,d,v}=req.body||{}
 if(op==='qr'&&typeof h==='string'&&/^[a-z0-9가-힣_-]{2,20}$/i.test(h)){
  const {default:qr}=await import('qrcode')
  return res.json({src:await qr.toDataURL('https://gujopick.com/@'+encodeURIComponent(h),{width:1080,margin:4})})
 }
 const sid=(req.headers.cookie||'').match(/(?:^|; *)__Host-gp=([a-f0-9]{64})(?:;|$)/)?.[1]||''
 try{
  const r=await fetch('https://glwjgiqoozvvdztflwfp.supabase.co/functions/v1/gujopick-me',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,h,d,v,sid}),signal:AbortSignal.timeout(15000)})
  if(r.ok)return res.json(await r.json())
 }catch{}
 return res.status(503).json({error:'저장소에 연결하지 못했어요. 다시 시도해 주세요.'})
}
