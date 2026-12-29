// Only top-level sample sites need their own actions. Embedded editors and
// the order preview already have controls outside their frame.
(()=>{
 if(window!==window.top||!document.body.dataset.gpSample)return
 const id=document.body.dataset.gpSample
 const bar=document.createElement('div')
 bar.className='gp-tools fixed'
 bar.innerHTML='<div role="group" aria-label="견본 메뉴"><button type="button" aria-label="견본 목록으로 돌아가기">돌아가기</button><button type="button">이 디자인으로 만들기</button></div>'
 const [back,apply]=bar.querySelectorAll('button')
 back.onclick=()=>location.assign('/examples')
 // /sites/ 견본의 편집기 이름은 업종-견본에서 뒤쪽이다.
 apply.onclick=()=>location.assign('/maker.html#/new/'+encodeURIComponent(location.pathname.startsWith('/sites/')?id.split('-')[1]:id))
 document.body.append(bar)
 document.documentElement.classList.add('gp-preview','gp-standalone')
 function shift(){
  const nodes=document.querySelectorAll('header,nav,#sh-h,.bar-t')
  for(const el of nodes)el.classList.remove('gp-shift-top')
  const offsets=[]
  for(const el of nodes){
   const style=getComputedStyle(el)
   if(!['fixed','sticky'].includes(style.position)||style.top==='auto')continue
   const top=parseFloat(style.top)
   if(top>=0&&top<100)offsets.push([el,top])
  }
  for(const [el,top] of offsets){
   el.style.setProperty('--gp-before-top',top+'px')
   el.classList.add('gp-shift-top')
  }
 }
 shift()
 addEventListener('resize',shift)
 addEventListener('load',shift,{once:true})
})()
