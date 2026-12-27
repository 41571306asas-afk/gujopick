 {
  const cache=window.gpPendingForm ||= new Map()
  const signature=JSON.stringify([a.shop,a.type,a.phone,a.message,a.estimate])
  if(!cache.has(signature))cache.set(signature,crypto.randomUUID())
  const key=cache.get(signature)
  const r=await fetch('/api/studio',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'website',key,shop:a.shop||a.name,phone:a.phone,industry:a.industry,structure:a.structure||a.type,message:a.message,estimate:a.estimate})})
  const d=await r.json()
  if(!r.ok||!d.receipt)throw Error(r.status===401?'구조픽 포토에서 시험 계정으로 먼저 로그인해 주세요.':d.error||'신청 실패')
  cache.delete(signature)
  window.gpApplied?.(d.receipt)
  return {receipt:d.receipt,notifyStatus:'preview'}
 }
