const $=s=>document.querySelector(s)
const meter=$('.meter'),report=$('#report'),form=$('form')
const start=performance.now()
function count(t){
 const n=Math.round(9*(matchMedia('(prefers-reduced-motion: reduce)').matches?1:Math.min(1,(t-start)/1200)))
 meter.style.setProperty('--progress',n*30+'deg')
 meter.querySelector('strong').textContent=n
 if(n<9)requestAnimationFrame(count)
}
requestAnimationFrame(count)
form.onsubmit=async e=>{
 e.preventDefault()
 const button=form.querySelector('button'),status=$('[role=status]')
 if(button.disabled)return
 button.disabled=true;report.hidden=true;status.textContent='홈페이지의 공개 정보를 확인하고 있어요…'
 try{
  const r=await fetch('/api/diagnosis',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url:form.querySelector('input').value.trim()}),signal:AbortSignal.timeout(22000)})
  const data=await r.json()
  if(!r.ok){status.textContent=data.error||'점검할 수 없는 주소입니다.';return}
  const total=data.items.filter(i=>i.ok!==null).length,ok=data.items.filter(i=>i.ok).length
  status.textContent=data.domain+' · 확인 '+ok+'개 / 보완 '+(total-ok)+'개 / 미확인 '+(12-total)+'개'
  report.replaceChildren()
  for(const item of data.items){
   const row=document.createElement('div'),tag=document.createElement('b')
   tag.textContent=item.ok===null?'미확인':item.ok?'확인':'보완 필요'
   row.append(item.label,tag)
   if(item.ok===false){const p=document.createElement('p');p.textContent=item.hint;row.append(p)}
   report.append(row)
  }
  report.hidden=false
 }catch{status.textContent='진단 응답을 받지 못했습니다. 잠시 후 다시 시도하세요.'}
 finally{button.disabled=false}
}
