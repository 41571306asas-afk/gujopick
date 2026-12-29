(()=>{
 const $=s=>document.querySelector(s),input=$('#library input')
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
