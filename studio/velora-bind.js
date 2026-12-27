/* ORIGINAL */
const progress=id=>clamp(-$(id).getBoundingClientRect().top/Math.max(1,$(id).offsetHeight-innerHeight),0,1)
$('filmLoad').remove()
document.querySelector('.hero-model').textContent=gpData.N
document.querySelector('.hero-lede').textContent=gpData.I
document.querySelector('.hero-ctas .btn-line').textContent='3D 보기'
styleNode.append('#gpContact{bottom:14px}.hero-model{font-size:clamp(32px,6vw,84px);line-height:1.14}.hero-lede{margin-top:8px}.hero-ctas{margin-top:14px}.hero-phase{bottom:70px}.hero-phase .label{display:none}')
$('glStatus').remove()
$('fModel').replaceChildren(...gpList.map(x=>new Option(x.name)))
$('fTime').replaceChildren(new Option(gpData.T))
for(const id of ['fName','fPhone'])$(id).parentElement.hidden=true
$('applyForm').noValidate=true
let zoom=1,pick=0,last=-1,dragX
function photo(i){
 pick=(i+gpList.length)%gpList.length
 $('glWrap').dataset.product=pick
 const x=gpItem(pick)
 $('glPoster').firstElementChild.src=gpPic(pick)
 for(const [id,text] of Object.entries({annoNum:String(pick+1),annoTag:gpData.I,annoTitle:x.name,annoBody:x.desc,colorName:x.name,colorPrice:x.price,angleRead:String(pick+1),zoomRead:Math.round(zoom*100)+'%'}))$(id).textContent=text
 if(!$('glWrap').querySelector('canvas'))$('glPoster').style.transform='scale('+zoom+')'
 document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('on',+b.dataset.view===pick))
}
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>photo(+b.dataset.view))
document.querySelectorAll('[data-orbit]').forEach(b=>b.onclick=()=>{
 const k=b.dataset.orbit
 if(k.startsWith('pitch'))return
 zoom=k==='reset'?1:clamp(zoom+(k==='zoom-in'?.2:-.2),1,2)
 photo(k==='reset'?0:pick)
})
$('glWrap').onpointerdown=e=>{dragX=e.clientX;e.target.setPointerCapture(e.pointerId)}
$('glWrap').onpointerup=e=>{if(Math.abs(e.clientX-dragX)>20)photo(pick+(e.clientX<dragX?1:-1))}
function sync(){
 const h=progress('top'),transition=ease(seg(h,.35,.6)),v=progress('studio')
 $('layerCar').style.transform='translateY('+(100-100*transition)+'%)'
 $('layerCar').querySelector('picture').style.transform='translateY('+(100*transition-100)+'%)'
 $('heroBar').style.width=h*100+'%'
 for(const [el,a] of [[$('phase1'),1-transition],[$('phase2'),transition]]){
  el.style.opacity=a;el.style.visibility=a?'visible':'hidden';el.style.pointerEvents=a>.5?'auto':'none'
 }
 $('glWrap').dataset.turn=v*2*Math.PI
 $('studioBar').style.width=v*100+'%'
 const i=Math.round(v*(gpList.length-1))
 if(i!==last)photo(last=i)
 if(!modelsSyncing&&!modelsAnim)renderModels(progress('models'))
 $('cockpitUi').style.opacity=ease(seg(progress('cockpit'),.1,.5))
}
addEventListener('scroll',sync,{passive:true});addEventListener('resize',()=>{measurePanels();sync()});sync()
