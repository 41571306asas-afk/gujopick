if(window.top===window){
 const link=document.createElement('a')
 link.textContent='시험 로그인 · 신청 내역과 시안 보기'
 fetch('/api/studio',{method:'POST',headers:{'Content-Type':'application/json'},body:'{"op":"state"}'}).then(r=>r.json()).then(d=>{
  if(d.user?.role==='owner'){link.href='/menu-photo#/admin';link.textContent='테스트 신청 관리';if(location.hash==='#/admin')location.replace(link.href)}
 }).catch(()=>{})
 link.href='/menu-photo#/my'
 link.style='position:fixed;bottom:6px;left:6px;font-size:12px;background:#e5efff;color:#174f9a;border-radius:16px;padding:6px 10px;z-index:100'
 document.body.append(link)
}
