function qA({to:value,suffix=""}){
 const ref=oe(null)
 k(()=>{
  const node=ref.current,card=node?.closest('dd')?.parentElement
  if(!card||matchMedia('(prefers-reduced-motion: reduce)').matches||!window.IntersectionObserver)return
  const order=Array.from(card.parentElement.children).indexOf(card)
  const label=node.firstElementChild.firstChild,format=new Intl.NumberFormat('ko-KR')
  // The label is aria-hidden. Keep the accessible total stable throughout.
  let frame=0,first,previous=-1,last=0
  card.classList.add('gp-pending')
  const observer=new IntersectionObserver(entries=>{
   if(!entries.some(e=>e.isIntersecting&&e.intersectionRatio>=.35))return
   observer.disconnect()
   function tick(now){
    first??=now+order*130
    if(now>=first&&now-last>=40){
     last=now
     if(previous<0)card.classList.add('gp-count')
     const progress=Math.min(1,(now-first)/1150)
     const next=Math.round(value*(1-(1-progress)**3))
     if(next!==previous){label.nodeValue=format.format(next)+suffix;previous=next}
     if(progress>=1)return
    }
    frame=requestAnimationFrame(tick)
   }
   frame=requestAnimationFrame(tick)
  },{threshold:.35})
  observer.observe(card)
  return ()=>{observer.disconnect();cancelAnimationFrame(frame);card.classList.remove('gp-pending','gp-count');label.nodeValue=format.format(value)+suffix}
 },[value,suffix])
 return s("span",{ref,"aria-label":value.toLocaleString("ko-KR")+suffix,children:n("span",{"aria-hidden":true,children:value.toLocaleString("ko-KR")+suffix})})
}
