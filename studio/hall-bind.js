const $=s=>document.querySelector(s),$$=s=>document.querySelectorAll(s)
const shown=gpList.slice(0,7).map((x,i)=>({...x,model:x.name,photo:gpPic(i),show:{model:MODELS.find(v=>v.by&&(x.extra[2]===v.id||x.name.toLowerCase()===v.id||x.name.toLowerCase()===v.name.toLowerCase()))?.id||'photo',paint:Math.max(0,PAINTS.findIndex(v=>v[0]===x.extra[0])),wall:/^#[a-f0-9]{6}$/i.test(x.extra[1])?x.extra[1]:'#282c32',name:x.name}}))
for(const x of shown){
 const m=modelOf(x.show.model)
 if(m?.by){const a=document.createElement('a');a.href=m.src;a.textContent=m.name+' · '+m.by+' · CC BY 4.0 · 모델 최적화';gpContacts.append(a)}
}
document.body.dataset.view='home'
for(const [s,v] of Object.entries({'.name':gpData.N,'#line':gpData.H,'#hallNote':gpData.D,'#exitN':gpData.N,'#biz':gpData.F,'#shopInfo':[gpData.N,gpData.L,gpData.T,gpData.P].join(' · ')}))$(s).textContent=v
$('#topCall').href=phoneLink
$('#foot details').hidden=true
$('#menuBtn').onclick=()=>$('#nav').classList.toggle('open')
$$('a[href^="#/"]').forEach(a=>{a.href='#'+(a.hash.slice(2)||'home');a.onclick=()=>$('#nav').classList.remove('open')})
$('#filter').replaceChildren($('#q'))
$('#filter').onsubmit=e=>e.preventDefault()
function renderCards(){
 const q=$('#q').value.toLowerCase()
 $('#cards').innerHTML=gpList.map((x,i)=>[x,i]).filter(([x])=>(x.name+x.desc).toLowerCase().includes(q)).map(([x,i])=>'<a class="card sale" href="'+phoneLink+'"><figure><img alt="" src="'+gpEscape(gpPic(i))+'"></figure><h3>'+gpEscape(x.name)+'</h3><p>'+gpEscape(x.desc)+'</p><strong>'+gpEscape(x.price)+'</strong></a>').join('')
 $('#none').hidden=!!$('#cards').children.length
 $('#count').textContent=$('#cards').children.length
}
$('#q').oninput=renderCards
$('#clear').onclick=()=>{$('#q').value='';renderCards()}
renderCards()
$('#infos').innerHTML=shown.map(x=>'<article><h2>'+gpEscape(x.name)+'</h2><p>'+gpEscape(x.desc)+'</p><a class="btn main" href="'+phoneLink+'">'+gpEscape(x.price)+'</a></article>').join('')
$('#show').style.setProperty('--n',shown.length)
;(async()=>{
 try{
  const room=new Showroom($('#gl'),$('#show'),$('.pin'),{frame:overlay,lost:()=>flat(gpData.D)})
  if(!await room.build(shown,gpData.N,p=>$('#load').style.setProperty('--p',p)))return flat(gpData.D)
  if(shown.every(x=>x.show.model==='photo'))window.gpIndustry?.hall(room)
  const go=i=>scrollTo({top:room.toY(i+2),behavior:'smooth'})
  shown.forEach((x,i)=>{
   const b=document.createElement('button');b.style.left=(i+.5)*100/shown.length+'%';b.textContent=x.name;b.onclick=()=>go(i);$('#ticks').append(b)
   const e=document.createElement('i');e.className='stop';e.style.setProperty('--k',(2+i)/room.end);$('#show').append(e)
  })
  $('#load').hidden=true;$('#goIn').disabled=false;$('#goIn').onclick=()=>go(0)
  document.body.classList.add('lit')
  addEventListener('resize',()=>room.layout());addEventListener('scroll',()=>room.scrolled());room.layout();room.scrolled()
 }catch(e){console.warn(e.message);flat(gpData.D)}
})()
