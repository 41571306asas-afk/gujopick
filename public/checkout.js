import {DEMO_SHOP,demoToken,demoNav} from './demo-commerce-client.js'
import {bookingPage} from './booking.js?v=demo1'
const $=s=>document.querySelector(s),app=$('#app'),error=$('#err')
const esc=x=>String(x??'').replace(/[<>&"']/g,c=>'&#'+c.charCodeAt(0)+';')
const won=n=>Number(n).toLocaleString('ko-KR')+'원'
const link=(label,url)=>'<a class="btn" href="'+esc(url)+'">'+esc(label)+'</a>'
const row=(a,b)=>'<div class="row"><span>'+a+'</span><b>'+b+'</b></div>'
const box=(h,b)=>'<article><h2>'+esc(h)+'</h2>'+b+'</article>'
const view=(h,b)=>{app.innerHTML='<h1>'+esc(h)+'</h1>'+b;scrollTo(0,0)}
const note='<p class="muted">카드·간편결제는 페이플 가맹점 승인 및 연동 검증 후 제공됩니다. 현재 카드 정보를 수집하거나 결제하지 않습니다.</p>'
const shopURL=id=>(['gujopick.com','gujo.me'].includes(location.hostname)?location.origin:'https://gujo.me')+'/checkout.html?shop='+encodeURIComponent(id)
const params=new URLSearchParams(location.search),receipt=new URLSearchParams(location.hash.slice(1)).get('receipt')
const button=(label,fn,main=false)=>{
 const b=document.createElement('button');b.type='button';b.textContent=label;if(main)b.className='primary'
 b.onclick=async()=>{if(b.disabled)return;b.disabled=true;error.textContent='';try{await fn()}catch(e){error.textContent=e.message}finally{b.disabled=false}}
 return b
}
async function api(p){
 if(p.source===DEMO_SHOP)p={...p,demoToken:demoToken()}
 const res=await fetch('/api/checkout',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(p)})
 const d=await res.json()
 if(d.login){
  view('로그인 후 확인해 주세요',box('안전한 주문 확인','<p>새 창에서 구조픽에 로그인한 후 이 화면으로 돌아오세요.</p><a href="/#/login" target="_blank" rel="noopener" class="btn">로그인</a>'))
  $('article').append(button('로그인 후 계속',()=>location.reload(),true))
  return null
 }
 if(d.preview){view('미리보기',box('운영 정보 보호','미리보기에서는 실제 회원 정보와 주문을 불러오지 않습니다.'));return null}
 if(!res.ok||d.error)throw Error(d.error||'주문 확인에 실패했습니다.')
 return d
}
const lines=q=>q.lines.map(l=>row(esc(l.label)+' × '+l.qty,won(l.lineTotal??l.price*l.qty))).join('')+row('합계','<span class="price">'+won(q.amount)+'</span>')
async function checkout(channel,source,items){
 const input={channel,source,items}
 const q=await api({op:'quote',...input});if(!q)return
 const bank=q.deposit
 let info=channel==='main'?box('입금 대기',bank?.account?row('입금 계좌',esc(bank.bank)+' '+esc(bank.account))+row('예금주',esc(bank.holder))+(bank.code?row('입금자 코드',esc(bank.code)):'')+'<small>기존 신청 내역입니다. 이미 송금했다면 다시 입금하지 마세요. 담당자 확인 후 반영됩니다.</small>':'담당자와 협의한 입금 방법을 확인해 주세요. 이미 신청한 주문은 다시 접수할 필요가 없습니다.'):box('결제 전 안내','<p>판매자에게 주문 요청만 전달됩니다. 상품 가격과 수량을 확인해 주세요. 결제, 배송 및 재고 확보는 이루어지지 않습니다.</p>'+(channel==='me'?'<small>기존 ME 접수증을 계정에 연결합니다. 접수 취소는 판매자에게 요청하세요.</small>':'<small>배송지와 배송 비용은 판매자와 별도로 협의해 주세요.</small>')+'<label><input type="checkbox" id="agree"> 결제 전 주문 요청에 동의합니다.</label>')
 view('주문서',box(channel==='me'?'구조픽 ME':channel==='main'?'구조픽 서비스':'쇼핑몰 상품',lines(q))+note+info)
 if(channel==='main'){app.insertAdjacentHTML('beforeend',box('결제 수단','<div class="row"><span>무통장입금</span><b>이용 가능</b></div><div class="row"><span>카드 · 간편결제</span><button disabled type="button">준비 중</button></div>')+link('내 프로젝트','/projects.html'));return}
 const key=crypto.randomUUID()
 app.append(button(channel==='me'?'내 주문에 연결':'주문 요청 보내기',async()=>{
  if(!$('#agree').checked)throw Error('주문 요청에 동의해 주세요.')
  const result=await api({...input,op:'request',amount:q.amount,expected:q.lines,key,consent:true})
  if(!result)return
  history.replaceState(null,'','/checkout.html')
  view('요청을 접수했어요',box('아직 결제되지 않았습니다',lines(q)+'<small>주문 번호 '+esc(result.id)+'</small>')+link('내 주문 확인','/checkout.html'))
 },true))
}
function freight(section,d,channel,source){
 const policy=d.policies.find(x=>x.channel===channel&&x.source===source)
 const form=document.createElement('form')
 form.innerHTML='<h3>배송비 설정</h3><small>주문당 한 번 적용됩니다. 기본 배송비 0원은 무료, 기준 금액 0원은 조건 없이 기본 배송비입니다.</small><label>기본 배송비 (원)<input type="number" name="fee" min="0" max="1000000" required value="'+esc(policy?.fee)+'"></label><label>무료배송 기준 금액 (원)<input type="number" name="threshold" min="0" max="1000000000" required value="'+esc(policy?.threshold)+'"></label><button>배송비 저장</button> <output></output>'
 form.onsubmit=async e=>{
  e.preventDefault()
  const out=form.querySelector('output')
  try{if(await api({cart:'v3',op:'save',channel,source,fee:+form.fee.value,threshold:+form.threshold.value}))out.textContent='저장했습니다.'}catch(e){out.textContent=e.message}
 }
 section.append(form)
}
async function store(source,channel){
 const demo=source===DEMO_SHOP,base={cart:'v3',channel,source},s=await api({...base,op:'store'})
 if(!s)return
 const key='gp-cart/3/'+channel+'/'+source
 const fee=sum=>s.threshold>0&&sum>=s.threshold?0:s.fee
 const terms=s.fee==null?'배송비 설정 대기':s.fee===0?'무료배송':'배송비 '+won(s.fee)+(s.threshold?' · '+won(s.threshold)+' 이상 무료':'')
 let cart=[],delivery={}
 try{cart=JSON.parse(sessionStorage.getItem(key)||'[]').filter(x=>s.items.some(i=>i.id===x.id)&&Number.isInteger(x.qty)&&x.qty>0)}catch{}
 const save=()=>{try{sessionStorage.setItem(key,JSON.stringify(cart))}catch{}}
 const product=x=>s.items.find(i=>i.id===x.id)
 const title=demo?'모노 옷장 · 체험':channel==='me'?'구조픽 ME':'쇼핑몰'
 const image=i=>/^(https:\/\/|\/assets\/|\/wear\/p\/|data:image\/(jpeg|png|webp);base64,)/i.test(i.photo||'')?'<img class="cover" alt="'+esc(i.label)+'" referrerpolicy="no-referrer" src="'+esc(i.photo)+'">':'<div class="cover empty">상품 이미지 준비 중</div>'
 function screen(name,markup,back){
  error.textContent=''
  view(name,markup)
  const nav=document.createElement('nav')
  nav.append(button(back?'‹ 이전':'상품 목록',back||browse),button('장바구니 ('+cart.reduce((n,x)=>n+x.qty,0)+')',basket))
  app.prepend(nav)
  if(demo)app.insertAdjacentHTML("afterbegin",demoNav)
 }
 function browse(){
  screen(title,'<p class="muted">'+esc(terms)+'</p><div id="cards"></div>')
  if(!s.items.length)$('#cards').textContent='현재 구매 가능한 상품이 없습니다.'
  for(const i of s.items){
   const b=button('',()=>detail(i))
   b.innerHTML=image(i)+'<strong>'+esc(i.label)+'</strong><span>'+won(i.price)+'</span><small>'+(i.available?'상세 보기 ›':'품절')+'</small>'
   $('#cards').append(b)
  }
 }
 function step(i,n,change){
  const el=document.createElement('div');el.className='step'
  const input=document.createElement('input')
  input.type='number';input.min=1;input.max=Math.min(99,i.available);input.value=n;input.setAttribute('aria-label',i.label+' 수량')
  function set(v){
   if(!Number.isInteger(v)||v<1||v>+input.max){error.textContent='수량은 1~'+input.max+'개로 선택해 주세요.';return}
   error.textContent='';input.value=v;change(v)
  }
  input.oninput=()=>{error.textContent='';if(input.value)set(+input.value)}
  input.onblur=()=>{if(!input.value||!input.validity.valid)set(n)}
  el.append(button('−',()=>set(+input.value-1)),input,button('+',()=>set(+input.value+1)))
  return el
 }
 function detail(i){
  const opts=i.options||[],prev=cart.find(x=>x.id===i.id)
  screen('상품 상세','<article class="product">'+image(i)+'<div><h2>'+esc(i.label)+'</h2><p class="price">'+won(i.price)+'</p><p class="desc">'+esc(i.description||'')+'</p><small>'+esc(terms)+'</small>'+(opts.length?'<label>옵션<select id="choice">'+opts.map(o=>'<option>'+esc(o)+'</option>').join('')+'</select></label>':'')+'<div id="qty"></div><strong id="sum"></strong></div></article>',browse)
  if(!i.available){$('#qty').textContent='품절';return}
  if(prev?.choice&&$('#choice'))$('#choice').value=prev.choice
  const picked=!prev&&first===i&&/^[1-9][0-9]?$/.test(params.get('qty')||'')?Number(params.get('qty')):null
  let n=Math.min(picked||prev?.qty||1,i.available)
  const price=v=>{n=v;$('#sum').textContent='상품 금액 '+won(v*i.price)}
  $('#qty').append(step(i,n,price));price(n)
  app.append(button(prev?'장바구니 수정':'장바구니 담기',()=>{
   if(!$('#qty input').reportValidity()||!$('#qty input').value)return
   const choice=$('#choice')?.value||''
   if(opts.length&&!opts.includes(choice))throw Error('옵션을 선택해 주세요.')
   cart=cart.filter(x=>x.id!==i.id);cart.push({id:i.id,qty:n,choice});save();basket()
  },true))
 }
 function basket(){
  screen('장바구니','<div id="goods"></div><article id="bill"></article>',browse)
  if(!cart.length){$('#goods').textContent='담긴 상품이 없습니다.';$('#bill').remove();app.append(button('상품 보러 가기',browse,true));return}
  function bill(){
   const sum=cart.reduce((n,x)=>n+x.qty*product(x).price,0)
   $('#bill').innerHTML=row('상품 금액',won(sum))+row('배송비',s.fee==null?'미설정':won(fee(sum)))+(s.fee!=null?row('합계','<span class="price">'+won(sum+fee(sum))+'</span>'):'')+'<small>'+esc(terms)+'</small>'
  }
  for(const x of cart){
   const i=product(x),el=document.createElement('article')
   el.innerHTML='<div class="line">'+image(i)+'<div><b>'+esc(i.label)+'</b><small>'+esc(x.choice)+' '+won(i.price)+'</small></div></div>'
   el.append(step(i,x.qty,n=>{x.qty=n;save();bill()}),button('수정',()=>detail(i)),button('삭제',()=>{cart=cart.filter(y=>x!==y);save();basket()}))
   $('#goods').append(el)
  }
  bill()
  app.append(button('계속 쇼핑하기',browse),button(demo?'주문서 확인':'배송지 입력',async()=>{
   if(cart.some(x=>x.qty>product(x).available))throw Error('재고가 부족합니다. 수량을 확인해 주세요.')
   if(s.fee==null)throw Error('판매자가 배송비를 설정한 후 주문할 수 있습니다.')
   const input={...base,items:cart.map(x=>({...x}))}
   const q=await api({...input,op:'quote'})
   if(!q)return
   if(JSON.stringify(cart)!==JSON.stringify(input.items))return basket()
   if(cart.some(x=>!q.lines.some(l=>l.id===x.id&&l.rev===product(x).rev))||q.lines.at(-1).price!==fee(q.amount-q.lines.at(-1).price))throw Error('상품 또는 배송비가 변경됐습니다. 새로고침해 주세요.')
   if(demo)review(q,input);else address(q,input)
  },true))
 }
 function address(q,input){
  screen('배송지 입력','<article><form id="destination"><div class="pair"><label>받는 분<input name="name" autocomplete="name" required maxlength="40"></label><label>휴대전화<input type="tel" name="phone" required maxlength="13" autocomplete="tel" placeholder="010-0000-0000"></label></div><label>우편번호<input name="zip" inputmode="numeric" required pattern="[0-9]{5}" maxlength="5" autocomplete="postal-code"></label><label>도로명 또는 지번 주소<input name="street" required minlength="5" maxlength="150" autocomplete="address-line1"></label><label>상세 주소 (선택)<input name="detail" maxlength="100" autocomplete="address-line2"></label><small>공동현관 비밀번호는 입력하지 마세요.</small>'+row('배송비 포함',won(q.amount))+'<button class="primary">주문서 확인</button></form></article>',basket)
  const f=$('#destination')
  for(const [k,v] of Object.entries(delivery))f.elements[k].value=v
  f.oninput=()=>error.textContent=''
  f.onsubmit=e=>{
   e.preventDefault()
   delivery=Object.fromEntries([...new FormData(f)].map(([k,v])=>[k,v.trim()]))
   delivery.phone=delivery.phone.replace(/[ -]/g,'')
   if(!delivery.name||delivery.street.length<5||!/^0[0-9]{8,10}$/.test(delivery.phone)){error.textContent='받는 분, 연락처와 주소를 확인해 주세요.';return}
   review(q,input)
  }
 }
 function review(q,input){
  screen('주문서',box(title,lines(q))+(demo?box('체험 주문','<p>실제 결제·배송 없이 접수번호를 발급합니다.</p><label><input type="checkbox" id="agree"> 체험 주문 접수에 동의합니다.</label>'):box('배송지',destination(delivery)+'<label><input type="checkbox" id="agree"> 주문 요청 및 배송을 위해 판매자에게 이름·전화번호·주소를 제공합니다. 동의하지 않으면 주문할 수 없습니다. 구조픽은 취소 시 즉시, 접수 후 30일이 지나면 자동 삭제합니다.</label>'))+'<small>결제와 재고 확보는 진행되지 않습니다.</small>',()=>demo?basket():address(q,input))
  const id=crypto.randomUUID()
  app.append(button('주문 요청 보내기',async()=>{
   if(!$('#agree').checked)throw Error(demo?'체험 주문에 동의해 주세요.':'배송 정보 제공에 동의해 주세요.')
   const r=await api({...input,op:'request',key:id,delivery,amount:q.amount,expected:q.lines,consent:true})
   if(!r)return
   cart=[];save();delivery={}
   history.replaceState(null,'',demo?'/checkout.html?demoHistory=1':'/checkout.html')
   view('주문 요청을 접수했어요',box(demo?'체험 접수 완료 · 결제 없음':'결제 전',lines(q)+'<small>주문 번호 '+esc(r.id)+'</small>')+link(demo?'체험 접수 내역':'내 주문 확인',demo?'/checkout.html?demoHistory=1':'/checkout.html')+(demo?demoNav:''))
  },true))
 }
 const first=s.items.find(x=>x.id===params.get('item'))
 if(params.has('nativeCart')){
  const raw=params.get('nativeCart');let incoming
  try{if(raw.length>7000)throw Error();incoming=JSON.parse(raw)}catch{}
  const seen=new Set()
  const valid=Array.isArray(incoming)&&incoming.length>0&&incoming.length<=30&&incoming.every(x=>{
   if(!x||typeof x.id!=='string'||typeof x.choice!=='string'||seen.has(x.id))return false
   seen.add(x.id);const i=s.items.find(y=>y.id===x.id),opts=i?.options||[]
   return i&&Number.isInteger(x.qty)&&x.qty>=1&&x.qty<=Math.min(99,i.available)&&(opts.length?opts.includes(x.choice):x.choice==='')
  })
  history.replaceState(null,'','/checkout.html?'+channel+'='+encodeURIComponent(source)+'&basket=1')
  if(!valid){browse();error.textContent='선택한 상품, 옵션 또는 재고가 변경되었습니다. 실제 상품을 다시 선택해 주세요.'}
  else{
   const items=incoming.map(x=>({id:x.id,qty:x.qty,choice:x.choice}))
   screen('주문 상품 확인',items.map(x=>'<article><strong>'+esc(product(x).label)+'</strong><p>'+esc(x.choice)+' · '+x.qty+'개 · '+won(product(x).price*x.qty)+'</p></article>').join('')+'<p>판매자가 등록한 현재 가격과 재고를 기준으로 확인합니다.'+(cart.length?' 계속하면 기존 장바구니가 교체됩니다.':'')+'</p>',browse)
   app.append(button('선택한 상품으로 주문서 계속',()=>{cart=items;save();basket()},true))
  }
 }else if(first)detail(first);else if(params.has('basket'))basket();else browse()
}
function destination(d){
 return '<p>'+esc(d.name)+' · '+esc(d.phone)+'<br>['+esc(d.zip)+'] '+esc(d.street)+' '+esc(d.detail)+'</p>'
}
function edit(project,item={}){
 view('상품 관리',box(item.id?'상품 수정':'새 상품','<form><label>상품명<input required maxlength="80" name="label" value="'+esc(item.label)+'"></label><label>상품 사진 주소<input name="photo" maxlength="1800" value="'+esc(item.photo)+'" placeholder="https://… 또는 /assets/…"></label><label>상품 설명<textarea name="description" rows="4" maxlength="2000">'+esc(item.description)+'</textarea></label><label>가격 (원)<input name="price" required type="number" min="1" max="100000000" value="'+esc(item.price)+'"></label><label>재고 수량<input name="available" required type="number" min="0" max="100000" value="'+esc(item.available??0)+'"></label><label><input type="checkbox" name="visible" '+(item.visible?'checked':'')+'> 상점에 공개</label><button class="primary">저장</button></form>')+link('돌아가기','/checkout.html'))
 const f=$('form')
 f.onsubmit=async e=>{
  e.preventDefault();const btn=f.querySelector('button');if(btn.disabled)return;btn.disabled=true
  try{const x=Object.fromEntries(new FormData(f));if(await api({op:'save',id:item.id,rev:item.rev,source:project,photo:x.photo.trim(),description:x.description.trim(),label:x.label,price:Number(x.price),available:Number(x.available),visible:!!x.visible}))await list()}catch(e){error.textContent=e.message}finally{btn.disabled=false}
 }
}
async function list(){
 const d=await api({op:'list'});if(!d)return
 const actions='<nav>'+link('내 프로젝트','/projects.html')+link('사진 크레딧','/menu-photo#/my')+link('월 구독 안내','/#subscription')+'</nav>'
 view(d.admin?'주문 관리':'주문과 결제',actions+box('구조픽 서비스',d.main.map(p=>row(esc(p.label)+'<small>'+esc(p.status)+'</small>',p.status==='입금 대기'?link(won(p.price)+' 입금 안내','/checkout.html?main='+encodeURIComponent(p.id)):esc(p.end)+'까지 · 월 '+won(p.renew)+(p.stop==='true'?' · 갱신 중단':''))).join('')||'입금 대기 중인 주문이나 월 관리 내역이 없습니다.')+note)
 for(const h of d.stores||[]){
  const el=document.createElement('article');el.innerHTML='<h2>ME · @'+esc(h)+'</h2>'+link('상품 보기','/checkout.html?me='+encodeURIComponent(h))
  freight(el,d,'me',h);app.append(el)
 }
 for(const p of d.projects){
  const section=document.createElement('article')
  section.innerHTML='<h2>'+esc(p.label)+' 쇼핑몰</h2>'+link('상점 보기',shopURL(p.id))
  freight(section,d,'shop',p.id)
  section.insertAdjacentHTML('beforeend',link('예약 관리','/checkout.html?manageBooking='+encodeURIComponent(p.id)))
  section.append(button('상점 주소 복사',async()=>{await navigator.clipboard.writeText(shopURL(p.id));error.textContent='주소를 복사했습니다.'}),button('상품 등록',()=>edit(p.id)))
  for(const x of d.catalog.filter(x=>x.project===p.id)){
   const r=document.createElement('div');r.className='row';r.innerHTML='<span>'+esc(x.label)+'<small>'+won(x.price)+' · 재고 '+x.available+' · '+(x.visible?'공개':'비공개')+'</small></span>'
   r.append(button('수정',()=>edit(p.id,x)));section.append(r)
  }
  app.append(section)
 }
 if(d.projects.length||d.requests.some(r=>r.selling)){
  app.insertAdjacentHTML('beforeend',box('채널별 누적 결제액',row('ME',won(d.volume.me))+row('쇼핑몰',won(d.volume.shop))+'<small>결제 전 요청은 제외합니다. 쇼핑몰은 환불액을 뺀 주문별 결제액의 0.3%입니다. ME는 판매자별로 환불액을 뺀 누적 결제액에 3.5%를 적용합니다. 1천만 원, 1억 원, 10억 원, 30억 원 초과분에는 각각 3%, 2%, 1.5%, 1%를 적용하며 매월 초기화하지 않습니다. 수수료 부가세와 PG 수수료는 별도입니다. 실제 정산은 아직 시작되지 않았습니다.</small>'))
 }
 if(d.settlement?.length)app.insertAdjacentHTML('beforeend',box('월별 정산 내역',d.settlement.map(x=>'<div style="border-top:1px solid #ddd;padding:12px 0"><b>'+esc(x.month)+' · '+(x.channel==='me'?'ME':'쇼핑몰')+'</b>'+row('승인 금액',won(x.gross))+row('환불 금액',won(x.refunds))+row('플랫폼 수수료',won(x.platform))+row('PG 수수료·세금 차감 전 금액',won(x.before_pg))+'</div>').join('')+'<small>실제 지급액이 아닙니다. 페이플 실제 정산 자료와 대사한 후 송금합니다.</small>'))
 app.insertAdjacentHTML('beforeend','<h2>최근 주문 요청</h2>')
 if(!d.requests.length)app.insertAdjacentHTML('beforeend','<small>주문 요청이 없습니다.</small>')
 for(const q of d.requests){
  const section=document.createElement('article')
  section.innerHTML='<small>'+esc(q.created.slice(0,10))+' · '+(q.selling?'판매':q.mine?'구매':'관리')+' · '+(q.channel==='me'?'ME':'쇼핑몰')+' · '+(q.state==='cancelled'?'요청 취소':'결제 전')+'</small>'+lines(q)+'<small>'+esc(q.id)+'</small>'
  if(q.delivery)section.insertAdjacentHTML('beforeend',destination(q.delivery))
  if(q.channel==='shop'&&q.fulfillment){
   const stage={new:'신규 주문',accepted:'접수 완료',shipped:'배송 중',completed:'거래 완료'}[q.fulfillment]
   section.insertAdjacentHTML('beforeend','<div class="row"><span>'+esc(stage)+'</span><b>'+(!q.captured?'미결제':q.paid===q.amount?'결제 확인':q.paid===0?'환불 완료':'부분 환불')+'</b></div>')
   if(q.tracking)section.insertAdjacentHTML('beforeend','<small>'+esc(q.carrier)+' · '+esc(q.tracking)+'</small>')
   const update=async(op,extra={})=>{if(await api({op,id:q.id,rev:q.fulfillmentRev,...extra}))await list()}
   if(q.selling&&q.state==='requested'){
    if(q.fulfillment==='new')section.append(button('주문 접수',()=>update('sellerAccept')))
    if(!q.captured&&!q.stockHeld&&['new','accepted'].includes(q.fulfillment))section.append(button('주문 거절',async()=>{if(confirm('미결제 주문을 거절할까요?'))await update('sellerReject')}))
    if(q.captured&&q.paid===q.amount&&q.fulfillment==='accepted'&&!(q.refunds||[]).some(r=>['requested','approved'].includes(r.state))){
     const f=document.createElement('form');f.innerHTML='<label>택배사<input name="carrier" required maxlength="40"></label><label>송장 번호<input name="tracking" required maxlength="60"></label><button type="submit">배송 등록</button>'
     f.onsubmit=async e=>{e.preventDefault();const btn=f.querySelector('button');btn.disabled=true;try{await update('sellerShip',{carrier:f.carrier.value,tracking:f.tracking.value})}catch(e){error.textContent=e.message}finally{btn.disabled=false}}
     section.append(f)
    }
    if(q.fulfillment==='shipped'&&q.paid===q.amount)section.append(button('배송 완료',()=>update('sellerComplete')))
   }
  }

  if(q.mine&&!q.captured&&!q.stockHeld&&q.state==='requested'&&(q.channel==='shop'||q.cart_source))section.append(button('요청 취소',async()=>{if(confirm('이 주문 요청을 취소할까요?')&&await api({op:'cancel',id:q.id}))await list()}))
  if(q.stockAttention&&q.selling)section.insertAdjacentHTML('beforeend','<p>재고 복원 수동 확인 필요 · 상품 관리에서 재고를 확인해 주세요.</p>')
  if(q.stockHeld)section.insertAdjacentHTML('beforeend','<p>재고 확보 · 결제 승인 확인 중</p>')
  const refunds=q.refunds||[]
  for(const r of refunds){
   section.insertAdjacentHTML('beforeend','<p>환불 '+won(r.amount)+' · '+esc(({requested:'요청',approved:'승인 대기 (송금 전)',rejected:'거절',completed:'PG 확인 완료'})[r.state])+'<small>'+esc(r.reason)+'</small></p>')
   if(q.selling&&r.state==='requested')for(const approve of [true,false])section.append(button(approve?'환불 요청 승인':'환불 요청 거절',async()=>{if(confirm(approve?'환불 요청만 승인합니다. 실제 송금은 하지 않습니다.':'환불 요청을 거절할까요?')&&await api({op:'refundDecision',id:r.id,approve}))await list()}))
  }
  if((q.mine||q.selling)&&q.paid>0&&!refunds.some(r=>['requested','approved'].includes(r.state))){
   const f=document.createElement('form');f.innerHTML='<label>환불 요청 금액<input type="number" name="amount" min="1" max="'+q.paid+'" required value="'+q.paid+'"></label><label>환불 사유<input name="reason" required maxlength="200"></label><button>환불 요청</button><small>실제 결제 취소 또는 송금이 아닙니다.</small>'
   f.onsubmit=async e=>{e.preventDefault();const b=f.querySelector('button');b.disabled=true;try{if(await api({op:'refundRequest',id:q.id,amount:+f.amount.value,reason:f.reason.value.trim()}))await list()}catch(e){error.textContent=e.message}finally{b.disabled=false}};section.append(f)
  }
  app.append(section)
 }
}
async function demoHistory(){
 const r=await api({op:'demoList',source:DEMO_SHOP,channel:'shop'});if(!r)return
 view('내 체험 접수 내역',demoNav+box('주문',r.orders.length?r.orders.map(x=>'<section>'+lines(x)+'<small>접수번호 '+esc(x.id)+'</small></section>').join(''):'접수된 주문이 없습니다.')+box('예약',r.bookings.length?r.bookings.map(x=>'<section>'+row(esc(x.label),won(x.amount))+'<p>'+esc(x.date)+' ~ '+esc(x.checkout)+'</p><small>접수번호 '+esc(x.id)+'</small></section>').join(''):'접수된 예약이 없습니다.'))
}
async function init(){
 if(params.has('demoHistory'))return demoHistory()
 if(params.has('booking')||params.has('manageBooking'))return bookingPage(params.get('booking')||params.get('manageBooking'),params.has('manageBooking'))
 if(receipt)return checkout('me',receipt)
 if(params.has('main')||params.has('plan')){
  const {open}=await import('/pay.js'),plan=params.has('plan')
  return open(params.get('main')||params.get('plan'),plan,params.get('pay'),()=>plan?list():checkout('main',params.get('main')))
 }
 if(params.has('shop'))return store(params.get('shop'),'shop')
 if(params.has('me'))return store(params.get('me'),'me')
 return list()
}
init().catch(e=>{view('주문을 확인할 수 없습니다',link('내 주문으로','/checkout.html'));error.textContent=e.message})
