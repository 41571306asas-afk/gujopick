window.studioRequest=async data=>{
 const r=await fetch('/api/studio',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),cache:'no-store'})
 const d=await r.json()
 if(!r.ok||d.error)throw Error(d.error||'요청 실패')
 return d
}
