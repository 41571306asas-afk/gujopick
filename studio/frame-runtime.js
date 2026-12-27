const {profile:pBiz,images:picBiz,trial:isTrial}=JSON.parse(document.getElementById('gp-payload').textContent)
const gpList=(pBiz.items||pBiz.industry||'상품 안내').split('\n').filter(x=>x.trim()).map(line=>{
 const [name,price,desc,...extra]=line.split('|').map(x=>x.trim())
 return {name,extra,price:price||'문의',desc:desc||pBiz.industry}
})
const gpItem=n=>gpList[n%gpList.length]
const gpPictures=['cover','second','third','fourth','fifth','space'].map(k=>picBiz[k]).filter(Boolean)
const gpPic=n=>gpPictures[n%gpPictures.length]||picBiz.logo||'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="900" height="700"%3E%3Crect width="100%25" height="100%25" fill="%232c383c"/%3E%3C/svg%3E'
const phoneLink='tel:'+pBiz.phone.replace(/\D/g,'')
const mobileShop=/중고폰|스마트폰|휴대폰|핸드폰/.test(pBiz.industry)
const gpData={N:pBiz.shop,I:pBiz.industry,H:pBiz.tagline||pBiz.shop,D:pBiz.intro||pBiz.industry,P:pBiz.phone,L:pBiz.address||'전화 문의',R:pBiz.closed||'전화 문의',T:pBiz.hours||'전화 문의',G:mobileShop?'취급 기종':'상품 · 서비스',J:mobileShop?'모델명과 상태에 따라 금액이 달라질 수 있어요.':'세부 조건은 문의해 주세요.',Q:pBiz.action?pBiz.action:mobileShop?'매입 상담':'상담 문의',q:mobileShop?'기종과 용량, 상태를 알려주세요.':'궁금한 항목을 알려주세요.',F:pBiz.shop+' · 대표 '+pBiz.representative+' · '+pBiz.registration}
for(let i=0;i<3;i++){const v=gpItem(i);gpData['ABC'[i]]=v.name;gpData['abc'[i]]=v.desc;gpData['XYZ'[i]]=v.price}
const gpDay=Array.from({length:6},(_,i)=>({t:'0'+(i+1),label:gpItem(i).name,title:gpItem(i).name,desc:gpItem(i).desc,img:gpPic(i)}))
const gpEscape=x=>String(x).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const gpText=gpFrame.html.replace(/\{\{(.*?)\}\}/g,(_,key)=>gpEscape(gpData[key]??key.replaceAll('_',' ')))
const styleNode=document.createElement('style')
styleNode.textContent=gpFrame.css+'\n#gpContact{position:fixed;z-index:9990;right:12px;bottom:84px;max-width:86vw;background:#17283b;color:white;padding:9px 16px;border-radius:18px;font:600 14px/1.7 system-ui;box-shadow:0 4px 18px #0002}#gpContact a{color:white;display:block}#gpContact summary{cursor:pointer}#gpContact img{height:28px;display:inline;vertical-align:middle;max-width:56px;object-fit:contain}body{overflow-wrap:anywhere}'
if(gpFrame.id==='11')styleNode.append(' .hero{overflow:clip}')
document.head.appendChild(styleNode)
document.body.innerHTML=gpText
const highlights=(pBiz.highlights||'').split('\n')
document.querySelectorAll('[data-gp-count]').forEach((el,i)=>{
 const [number,unit,caption]=String(highlights[i]||'').split('|').map(v=>v.trim())
 if(!/^\d{1,7}(\.\d)?$/.test(number)||!caption)return
 const wrap=el.closest('.stat'),group=el.parentElement
 if(!wrap||!group||group===wrap)return
 const suffix=document.createElement('small')
 suffix.textContent=unit||''
 el.dataset.count=number;el.dataset.dec=number.includes('.')?'1':'0'
 el.textContent=matchMedia('(prefers-reduced-motion:reduce)').matches?number:'0'
 if(el.textContent!=='0')el.removeAttribute('data-count')
 group.replaceChildren(el,suffix)
 const label=wrap.querySelector('.lab,p')||group.nextElementSibling
 if(label)label.textContent=caption
})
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
  Object.assign(r,{base:Number(x.extra[1])||1,max:Number(x.extra[2])||99,gpExtra:gpAmount(x.extra[3]),no:'0'+(i+1),name:gpEscape(x.name),display:gpEscape(x.price),img:gpPic(i),alt:gpEscape(x.name),desc:gpEscape(x.desc),sub:gpEscape(x.desc),feats:[gpEscape(gpData.T),gpEscape(gpData.L)],spec:[['분야',gpEscape(gpData.I)],['가격',gpEscape(x.price)],['문의',gpEscape(gpData.P)]],en:'0'+(i+1),price:gpAmount(x.price),weekday:gpAmount(x.price),weekend:gpAmount(x.extra[0])||gpAmount(x.price)})
 })
 return rooms
}
function gpCard(el,i,c,active){
 const x=gpItem(i)
 el.innerHTML='<img src="'+gpEscape(gpPic(i))+'" alt=""><div><h3>'+gpEscape(x.name)+'</h3><p class="spec">'+gpEscape(x.desc)+'</p></div><div class="room-side"><div class="amt">'+gpEscape(x.price)+'</div><div class="per">금·토 '+gpEscape(x.extra[0]||x.price)+'</div><div class="total-note">'+(c&&gpAmount(x.price)?'숙박료 '+c.total.toLocaleString('ko-KR')+'원':'날짜 선택')+'</div><button type="button" class="select-btn">'+(active?'선택됨 ✓':'선택')+'</button></div>'
}
let gpChoice=0
let gpDates=[],gpRefresh=()=>{}
function gpCalendar(state){
 gpDates=[state.checkin,state.checkout].map(d=>d?Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()):NaN)
 for(const [i,id] of ['ciText','coText'].entries())document.getElementById(id).value=Number.isFinite(gpDates[i])?new Date(gpDates[i]).toISOString().slice(0,10):'날짜 선택'
 gpSync(state.room)
}
if(+gpFrame.id<=10){
 const el=id=>document.getElementById(id)
 const fmt=n=>n.toLocaleString('ko-KR')+'원'
 const show=(ids,t)=>ids.split(' ').forEach(id=>{if(el(id))el(id).textContent=t})
 const val=x=>Number.parseInt(x?.value||x?.textContent,10)||0
 const out=document.createElement('output');gpContacts.append(out)
 gpRefresh=()=>{
  const [a,b]=gpDates.length?gpDates:[...document.querySelectorAll('input[type=date]')].map(x=>x.valueAsNumber)
  const nights=el('nights')?val(el('nights')):(b-a)/86400000
  const room=gpItem(gpChoice),rate=gpAmount(room.price),weekend=gpAmount(room.extra[0])||rate
  const base=val({value:room.extra[1]}),max=val({value:room.extra[2]}),fee=gpAmount(room.extra[3])
  const people=val(el('guests')||el('bbGuests')||el('guestVal'))||val(el('adultsNum'))+val(el('kidsNum'))||base||1
  const valid=Number.isFinite(a)&&Number.isInteger(nights)&&nights>0&&nights<=365
  let stay=0,options=0
  if(valid)for(let day=0;day<nights;day++)stay+=[5,6].includes(new Date(a+day*86400000).getUTCDay())?weekend:rate
  for(const option of document.querySelectorAll('[data-gp-fee]'))if(option.checked||option.getAttribute('aria-pressed')==='true'||option.classList.contains('on'))options+=Number(option.dataset.gpFee)
  const extra=valid&&base?Math.max(0,people-base)*fee*nights:0
  const warning=max&&people>max?'최대 '+max+'명까지 가능합니다':!valid?'숙박 날짜를 확인하세요':!rate?'금액 문의':''
  const total=warning||nights+'박 · '+fmt(stay+extra+options)
  show('amount sumTotal rTotal mTotal bbSum total totalPrice',total)
  const summary=el('sumRows')||el('sumLines')
  if(summary){
   summary.replaceChildren()
   for(const [title,price] of [['숙박료',stay],['인원 추가',extra],['선택 옵션',options]]){
    if(!price||warning)continue
    const row=document.createElement('div'),name=document.createElement('span'),money=document.createElement('b')
    row.className=el('sumRows')?'sum-row':'line';name.textContent=title;money.textContent=fmt(price)
    row.append(name,money);summary.append(row)
   }
  }
  show('sumStay rowRoom rRoomAmt',valid?fmt(stay):'—')
  const first=gpFrame.id==='01'
  const toggle=(id,price)=>{if(el(id))el(id).style.display=price&&!warning?'flex':'none'}
  toggle('rExtraRow',first?extra:options);toggle('rGuestRow',extra);toggle('rOptRow',options)
  show('rRoomLabel','객실료')
  show('rExtraLabel rGuest','인원 추가')
  show('rOptLabel rExtra','선택 옵션')
  show('rExtraAmt',fmt(first?extra:options))
  show('sumGuest sumExtra rGuestAmt',fmt(extra))
  show('sumOpt sumOpts rowOpt rOptAmt',fmt(options))
  show('sumNights nightsOut',valid?nights+'박':'—')
  show('sumRoomName',room.name)
  show('guestHint',max?'기준 '+(base||1)+'명 · 최대 '+max+'명':gpData.J)
  out.textContent=warning||'예상 숙박료 '+total+(extra?' · 인원 추가 '+fmt(extra):'')+(options?' · 옵션 '+fmt(options):'')
 }
 for(const k of ['change','input','click'])document.addEventListener(k,()=>requestAnimationFrame(gpRefresh))
}
function gpSync(i){
 if(Number.isInteger(i)&&i>=0)gpChoice=i
 const x=gpItem(gpChoice)
 document.querySelectorAll('#sumRoom,#rRoom,#rowRoomLabel,#roomNow,#bbDetail').forEach(v=>v.textContent=x.name)
 document.querySelectorAll('#sumRoomPrice,#sumTotal,#rTotal,#mTotal,#bbSum,#total,#rowRoom,#totalPrice').forEach(v=>v.textContent=x.price)
 document.querySelectorAll('#sumImg').forEach(v=>v.src=gpPic(gpChoice))
 document.querySelectorAll('#hint,#guestHint,#sumDates,#mDates').forEach(v=>v.textContent=gpData.J)
 document.querySelectorAll('[data-pick]').forEach(x=>{if(x.textContent.includes('객실'))x.textContent='선택'})
 gpRefresh()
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
 if(gpFrame.id==='12'&&button.id==='send')return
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
 el.dataset.gpFee=gpAmount(x.price)
 const label=document.createElement('span')
 label.textContent=' '+x.name+' · '+x.price
 if(el.matches('input'))wrap.replaceChildren(el,label);else el.replaceChildren(label)
})
document.querySelectorAll('#guestName,#guestPhone,textarea').forEach(x=>{x.disabled=true;x.placeholder='직접 전화 문의'})
