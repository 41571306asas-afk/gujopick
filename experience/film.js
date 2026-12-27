const gpLoops=__LOOP_SOURCES__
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
 // Stream the first pass, then queue the same AVC packets ahead of the boundary.
 // Keep at most the preceding, current and next pass in the decoder buffer.
 function connect(video){
  const spec=gpLoops[choice.split('/').pop()]
  const mime=spec&&'video/mp4; codecs="'+spec[1]+'"'
  function native(){
   video.loop=true
   video.src=choice
  }
  if(!mime||!window.MediaSource?.isTypeSupported?.(mime)||!window.ReadableStream){
   native()
   return
  }
  const media=new MediaSource(),url=URL.createObjectURL(media)
  const abort=new AbortController(),options={signal:abort.signal}
  let closed=false,buffer,packets,pass=1,removed=0
  function close(){
   if(closed)return
   closed=true
   abort.abort()
   URL.revokeObjectURL(url)
   packets=null
  }
  function fallback(){
   if(closed)return
   close()
   native()
  }
  function ahead(){
   if(closed||!packets||buffer.updating||media.readyState!=='open')return
   try{
    const end=pass*20.7
    if(video.currentTime>end-6){
     buffer.timestampOffset=end
     buffer.appendBuffer(packets)
     pass++
    }else if(video.currentTime-removed>42){
     removed=Math.floor(video.currentTime/20.7-1)*20.7
     buffer.remove(0,removed)
    }
   }catch{fallback()}
  }
  media.addEventListener('sourceopen',async()=>{
   try{
    buffer=media.addSourceBuffer(mime)
    buffer.addEventListener('error',fallback,options)
    media.duration=Infinity
    const response=await fetch(spec[0],{...options,priority:'high'})
    if(!response.ok||!response.body)throw Error('Stream unavailable')
    const reader=response.body.getReader(),chunks=[]
    let bytes=0,queued=0,from=0
    while(!closed){
     const {value,done}=await reader.read()
     if(closed)return
     if(!done){
      chunks.push(value)
      bytes+=value.length
      queued+=value.length
      // Limit main-thread callbacks on mobile connections with tiny chunks.
      if(queued<65536)continue
     }
     if(!queued)break
     const batch=chunks.length===from+1?chunks[from]:new Uint8Array(queued)
     if(chunks.length>from+1){
      let start=0
      for(let i=from;i<chunks.length;i++){batch.set(chunks[i],start);start+=chunks[i].length}
     }
     from=chunks.length
     queued=0
     await new Promise(resolve=>{
      buffer.addEventListener('updateend',resolve,{once:true})
      buffer.appendBuffer(batch)
     })
     if(done)break
    }
    if(closed)return
    const ranges=buffer.buffered
    if(!ranges.length||Math.abs(ranges.end(ranges.length-1)-20.7)>.01)throw Error('Incomplete pass')
    packets=new Uint8Array(bytes)
    let pos=0
    for(const chunk of chunks){packets.set(chunk,pos);pos+=chunk.length}
    video.addEventListener('timeupdate',ahead,options)
    buffer.addEventListener('updateend',ahead,options)
    ahead()
   }catch{fallback()}
  },{once:true,signal:abort.signal})
  video.addEventListener('error',fallback,options)
  video.src=url
  return close
 }
 k(()=>{
  const video=ref.current
  if(!video||matchMedia('(prefers-reduced-motion: reduce)').matches||navigator.connection?.saveData)return
  const stop=connect(video)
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
   stop?.()
   observer.disconnect()
   document.removeEventListener('visibilitychange',sync)
   for(const [event,fn] of Object.entries(events))video.removeEventListener(event,fn)
  }
 },[])
 const manual=matchMedia('(prefers-reduced-motion: reduce)').matches||navigator.connection?.saveData
 return n('video',{ref,className:'gp-film',poster,playsInline:true,muted:true,loop:!!manual,controls:true,preload:manual?'metadata':'auto','aria-label':'구조픽 브랜드 영상',
  children:manual&&[...new Set([choice,hd,original])].map(src=>s('source',{src,type:'video/mp4'},src))})
}
