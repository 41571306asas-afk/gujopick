// Keep one source per visit. Do not interrupt playback on resize or orientation changes.
function gpBrandFilm({hd,standard,compact,original,poster}){
 const ref=oe(null)
 const [choice]=y(()=>{
  const net=navigator.connection
  const speed=net?.downlink
  const weak=net?.saveData||/2g/.test(net?.effectiveType||'')||speed<1.9
  const mobile=matchMedia('(max-width: 760px)').matches
  if(weak)return compact
  if(speed<4)return standard
  if(!mobile&&speed>=9&&navigator.hardwareConcurrency>=6&&devicePixelRatio>=2)return original
  return hd
 })
 k(()=>{
  const video=ref.current
  if(!video||matchMedia('(prefers-reduced-motion: reduce)').matches||navigator.connection?.saveData)return
  let visible=false,started=false,pausedByUser=false,autoPause=false
  function begin(){
   if(!visible||document.hidden||pausedByUser||!video.paused||video.ended||video.readyState<2)return
   const ahead=video.buffered.length?video.buffered.end(0):0
   if(!started&&ahead<Math.min(video.duration,3.5)&&video.readyState<4)return
   video.play().catch(()=>{})
  }
  function sync(){
   if(visible&&!document.hidden)begin()
   else if(!video.paused){autoPause=true;video.pause()}
  }
  function played(){started=true;autoPause=false;pausedByUser=false}
  function paused(){pausedByUser=!autoPause;autoPause=false}
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()})
  observer.observe(video)
  document.addEventListener('visibilitychange',sync)
  const events={progress:begin,canplaythrough:begin,canplay:begin,play:played,pause:paused}
  for(const [event,fn] of Object.entries(events))video.addEventListener(event,fn)
  return ()=>{
   observer.disconnect()
   document.removeEventListener('visibilitychange',sync)
   for(const [event,fn] of Object.entries(events))video.removeEventListener(event,fn)
  }
 },[])
 const manual=matchMedia('(prefers-reduced-motion: reduce)').matches||navigator.connection?.saveData
 return n('video',{ref,className:'gp-film',poster,playsInline:true,muted:true,loop:true,controls:true,preload:manual?'metadata':'auto','aria-label':'구조픽 브랜드 영상',
  children:[...new Set([choice,hd,original])].map(src=>s('source',{src,type:'video/mp4'},src))})
}
