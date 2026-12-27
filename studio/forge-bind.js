const $=s=>document.querySelector(s),v=$('video'),track=$('#film'),stage=$('.stage'),portrait=matchMedia('(max-aspect-ratio:1/1)'),reduced=matchMedia('(prefers-reduced-motion:reduce)')
let idx=-1,end=12
const scenes=[0,2.46,4.45,6.35,7.95,9.85].map((t,i)=>[t,gpEscape(i?gpItem(i-1).name:gpData.N),gpEscape(i?gpItem(i-1).price:gpData.I),i?gpItem(i-1).desc:gpData.H])
/* DRAW */
const distance=()=>Math.max(1,track.offsetHeight-stage.offsetHeight)
const sync=()=>draw(Math.min(end,Math.max(0,-track.getBoundingClientRect().top*end/distance())))
addEventListener('scroll',sync);sync()
$('#play').onclick=()=>scrollTo({top:distance()*scenes[(idx+1)%6][0]/end+1,behavior:'smooth'})
$('#play').textContent='▶ 다음'
$('.compare input').oninput=e=>$('.compare').style.setProperty('--pos',e.target.value+'%')
function photo(el,i){el.style.background='center / cover no-repeat url("'+gpPic(i)+'")'}
document.querySelectorAll('.tile').forEach(photo)
$('#visit svg').replaceWith(Object.assign(document.createElement('img'),{src:picBiz.space||gpPic(0),width:320}))
$('#visit img').style.maxWidth='100%'
$('#model').replaceChildren(new Option(gpData.I))
$('#colorLabel').hidden=true
$('#time').append(new Option(gpData.T))
let current=0
function select(i){
 current=(i+gpList.length)%gpList.length
 const x=gpItem(current)
 for(const id of ['car','stepPic','reviewPhoto'])photo($('#'+id),current)
 for(const id of ['shade','reviewCar','summary','caseName'])$('#'+id).textContent=x.name
 for(const id of ['story','reviewText','duration'])$('#'+id).textContent=x.desc
 $('#total').textContent=x.price;$('#bookingSummary').textContent=x.name+' · '+x.price
 $('#service').selectedIndex=current
 $('#reviewNo').textContent=(current+1)+' / '+gpList.length
 $('#pictures').replaceChildren(Object.assign(document.createElement('img'),{src:gpPic(current)}))
}
gpList.forEach((x,i)=>{
 $('#service').append(new Option(x.name))
 for(const id of ['steps','services','cards','palette']){
  const b=document.createElement('button');b.type='button'
  b.textContent=x.name+' · '+x.price
  if(id==='palette'){photo(b,i);b.title=x.name;b.textContent=''}
  if(id==='cards'||id==='services')b.prepend(Object.assign(document.createElement('img'),{src:gpPic(i),alt:x.name}))
  if(id==='services')b.className='row'
  b.onclick=()=>{select(i);if(id==='services')$('#quote').scrollIntoView();if(id==='cards')$('#caseView').showModal()}
  $('#'+id).append(b)
 }
})
$('#closeCase').onclick=()=>$('#caseView').close()
$('#caseQuote').onclick=()=>{$('#caseView').close();$('#quote').scrollIntoView()}
$('#paintQuote').onclick=()=>$('#quote').scrollIntoView()
$('#service').onchange=e=>select(e.target.selectedIndex)
$('#prev').onclick=()=>select(current-1);$('#next').onclick=()=>select(current+1)
select(0)
