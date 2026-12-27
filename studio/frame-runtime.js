const {profile:pBiz,images:picBiz,trial:isTrial}=JSON.parse(document.getElementById('gp-payload').textContent)
const gpList=(pBiz.items||pBiz.industry||'상품 안내').split('\n').filter(x=>x.trim()).map(line=>{
 const [name,price,desc]=line.split('|').map(x=>x.trim())
 return {name,price:price||'문의',desc:desc||pBiz.industry}
})
const gpItem=n=>gpList[n%gpList.length]
const gpPictures=['cover','second','third','fourth','fifth','space'].map(k=>picBiz[k]).filter(Boolean)
const gpPic=n=>gpPictures[n%gpPictures.length]||picBiz.logo||'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="900" height="700"%3E%3Crect width="100%25" height="100%25" fill="%232c383c"/%3E%3C/svg%3E'
const phoneLink='tel:'+pBiz.phone.replace(/\D/g,'')
const mobileShop=/중고폰|스마트폰|휴대폰|핸드폰/.test(pBiz.industry)
const gpData={N:pBiz.shop,I:pBiz.industry,H:pBiz.tagline||pBiz.shop,D:pBiz.intro||pBiz.industry,P:pBiz.phone,L:pBiz.address||'전화 문의',R:pBiz.closed||'전화 문의',T:pBiz.hours||'전화 문의',G:mobileShop?'취급 기종':'상품 · 서비스',J:mobileShop?'모델명과 상태에 따라 금액이 달라질 수 있어요.':'세부 조건은 문의해 주세요.',Q:mobileShop?'매입 상담':'상담 문의',q:mobileShop?'기종과 용량, 상태를 알려주세요.':'궁금한 항목을 알려주세요.',F:pBiz.shop+' · 대표 '+pBiz.representative+' · '+pBiz.registration}
for(let i=0;i<3;i++){const v=gpItem(i);gpData['ABC'[i]]=v.name;gpData['abc'[i]]=v.desc;gpData['XYZ'[i]]=v.price}
const gpDay=Array.from({length:6},(_,i)=>({t:'0'+(i+1),label:gpItem(i).name,title:gpItem(i).name,desc:gpItem(i).desc,img:gpPic(i)}))
const gpEscape=x=>String(x).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const gpText=gpFrame.html.replace(/\{\{(.*?)\}\}/g,(_,key)=>gpEscape(gpData[key]??key.replaceAll('_',' ')))
const styleNode=document.createElement('style')
styleNode.textContent=gpFrame.css+'\n#gpContact{position:fixed;z-index:9990;right:12px;bottom:84px;max-width:86vw;background:#17283b;color:white;padding:9px 16px;border-radius:18px;font:600 14px/1.7 system-ui;box-shadow:0 4px 18px #0002}#gpContact a{color:white;display:block}#gpContact summary{cursor:pointer}#gpContact img{height:28px;display:inline;vertical-align:middle;max-width:56px;object-fit:contain}body{overflow-wrap:anywhere}'
if(gpFrame.id==='11')styleNode.append(' .hero{overflow:clip}')
document.head.appendChild(styleNode)
document.body.innerHTML=gpText
document.querySelectorAll('[data-pic]').forEach(x=>{x.src=gpPic((gpFrame.id==='13'&&x.closest('#win')||gpFrame.id==='12'&&x.closest('picture'))?0:+x.dataset.pic);x.alt=gpItem(+x.dataset.pic).name})
const gpContacts=document.createElement('details');gpContacts.id='gpContact'
const gpLinks=[[phoneLink,pBiz.phone],[pBiz.place||(pBiz.address?'https://map.naver.com/p/search/'+encodeURIComponent(pBiz.address):''),'오시는 길'],[pBiz.instagram,'인스타그램'],[pBiz.kakao,'카카오톡']]
gpContacts.innerHTML='<summary>'+(picBiz.logo?'<img src="'+gpEscape(picBiz.logo)+'" alt=""> ':'')+(isTrial?'무료 체험 · ':'')+gpData.Q+'</summary><p>'+gpEscape(gpData.F)+'</p>'+gpLinks.filter(x=>x[0]).map(([href,l])=>'<a rel="noreferrer" href="'+gpEscape(href)+'">'+gpEscape(l)+'</a>').join('')
document.body.append(gpContacts)
document.querySelectorAll('a[href^="tel:"]').forEach(el=>el.href=phoneLink)
document.querySelectorAll('svg text').forEach(el=>el.textContent='')
if(gpFrame.id==='13')document.querySelectorAll('#way svg').forEach(el=>el.setAttribute('aria-label','방문 안내 도식'))

function gpAmount(v){
 const m=String(v||'').trim().replace(/[,\s]/g,'').match(/^(\d{1,9})(만)?원?$/)
 return m?Number(m[1])*(m[2]?10000:1):0
}
function gpRooms(rooms){
 Object.values(rooms).forEach((r,i)=>{
  const x=gpItem(i)
  Object.assign(r,{no:'0'+(i+1),name:gpEscape(x.name),display:gpEscape(x.price),img:gpPic(i),alt:gpEscape(x.name),desc:gpEscape(x.desc),sub:gpEscape(x.desc),feats:[gpEscape(gpData.T),gpEscape(gpData.L)],spec:[['분야',gpEscape(gpData.I)],['가격',gpEscape(x.price)],['문의',gpEscape(gpData.P)]],en:'0'+(i+1),price:gpAmount(x.price),weekday:gpAmount(x.price),weekend:gpAmount(x.price)})
 })
 return rooms
}
function gpCard(el,i){
 const x=gpItem(i)
 el.innerHTML='<img src="'+gpEscape(gpPic(i))+'" alt=""><div><h3>'+gpEscape(x.name)+'</h3><p class="spec">'+gpEscape(x.desc)+'</p></div><div class="room-side"><div class="amt">'+gpEscape(x.price)+'</div><button type="button" class="select-btn">선택</button></div>'
}
let gpChoice=0
if(+gpFrame.id<=10||gpFrame.id==='12'){
 const update=()=>{
  const [a,b]=[...document.querySelectorAll('input[type=date]')].map(el=>el.valueAsNumber)
  const nights=(b-a)/86400000
  const amount=gpAmount(gpItem(gpChoice).price)
  const total=amount&&nights>0&&nights<=365?nights+'박 · '+(amount*nights).toLocaleString('ko-KR')+'원':''
  document.querySelectorAll('#sumTotal,#rTotal,#mTotal,#bbSum,#total,#totalPrice').forEach(el=>{el.textContent=total||gpItem(gpChoice).price})
  let out=gpContacts.querySelector('output')
  if(!out){out=document.createElement('output');gpContacts.append(out)}
  out.textContent=total?'기본 숙박료 '+total:''
 }
 document.addEventListener('change',()=>requestAnimationFrame(update))
 document.addEventListener('click',()=>requestAnimationFrame(update))
}
function gpSync(i){
 if(Number.isInteger(i)&&i>=0)gpChoice=i
 const x=gpItem(gpChoice)
 document.querySelectorAll('#sumRoom,#rRoom,#rowRoomLabel,#roomNow,#bbDetail').forEach(v=>v.textContent=x.name)
 document.querySelectorAll('#sumRoomPrice,#sumTotal,#rTotal,#mTotal,#bbSum,#total,#rowRoom,#totalPrice').forEach(v=>v.textContent=x.price)
 document.querySelectorAll('#sumImg').forEach(v=>v.src=gpPic(gpChoice))
 document.querySelectorAll('#hint,#guestHint,#sumDates,#mDates').forEach(v=>v.textContent=gpData.J)
 document.querySelectorAll('[data-pick]').forEach(x=>{if(x.textContent.includes('객실'))x.textContent='선택'})
 return null
}
function gpConsult(ev){
 ev.preventDefault();ev.stopImmediatePropagation()
 gpContacts.open=true
}
document.addEventListener('submit',gpConsult,true)
document.addEventListener('click',ev=>{
 const button=ev.target.closest('button,[data-room],[data-select-room],[data-pick]')
 if(!button)return
 if(button.matches('#reserveBtn,#mBtn,#bbBtn,#bookSubmit,#sheetSubmit,#bookBtn,button[type=submit]')||button.textContent.trim()===gpData.Q)return gpConsult(ev)
 for(const k of ['room','select-room','pick']){
  const el=button.closest('[data-'+k+']')
  if(el){const values=[...new Set([...document.querySelectorAll('[data-'+k+']')].map(n=>n.getAttribute('data-'+k)))];gpSync(values.indexOf(el.getAttribute('data-'+k)));break}
 }
},true)
document.addEventListener('change',e=>{if(e.target.matches('#roomSel,#bbRoom,select[name=room]'))gpSync(e.target.selectedIndex)})
document.querySelectorAll('input[type=checkbox],[data-opt]').forEach((el,j)=>{
 const x=gpList[3+j]
 const wrap=el.closest('label')||el
 if(!x){wrap.style.display='none';return}
 const label=document.createElement('span')
 label.textContent=' '+x.name+' · '+x.price
 if(el.matches('input'))wrap.replaceChildren(el,label);else el.replaceChildren(label)
})
document.querySelectorAll('#guestName,#guestPhone,textarea').forEach(x=>{x.disabled=true;x.placeholder='직접 전화 문의'})
