(()=>{
 const $=s=>document.querySelector(s),input=$('#library input')
 const modal=$('dialog'),apply=$('[data-apply]')
 if(apply&&modal?.showModal){
  apply.addEventListener('click',event=>{
   if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return
   event.preventDefault()
   if(!modal.querySelector('iframe').hasAttribute('src'))modal.querySelector('iframe').src='/order.html?gpForm=1'
   modal.showModal()
  })
  $('#closeApply').onclick=()=>modal.close()
  modal.onclick=e=>{if(e.target===modal)modal.close()}
 }
 if(!input)return
 const rows=[...document.querySelectorAll('.story')],chips=[...document.querySelectorAll('.chips button')]
 let topic='-1',limit=9
 const norm=s=>s.toLowerCase().normalize('NFKC').replace(/\s/g,'')
 function draw(){
  const q=norm(input.value)
  let n=0
  for(const row of rows){
   const match=(topic==='-1'||topic===row.dataset.topic)&&norm(row.dataset.words).includes(q)
   row.hidden=!match||++n>limit
  }
  for(const chip of chips)chip.setAttribute('aria-pressed',chip.dataset.id===topic)
  $('#total').textContent=n+'편'
  $('#empty').hidden=!!n
  $('#more').hidden=n<=limit
  $('.spot').hidden=!!q||topic!=='-1'
 }
 const reset=()=>{limit=9;draw()}
 input.addEventListener('input',reset)
 chips.forEach(b=>b.onclick=()=>{topic=b.dataset.id;reset()})
 $('#more').onclick=()=>{limit+=9;draw()}
 $('#reset').onclick=()=>{topic='-1';input.value='';reset();input.focus()}
 draw()
})()
