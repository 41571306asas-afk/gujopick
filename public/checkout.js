const $=s=>document.querySelector(s),app=$('#app'),error=$('#err')
const esc=x=>String(x??'').replace(/[<>&"']/g,c=>'&#'+c.charCodeAt(0)+';')
const won=n=>Number(n).toLocaleString('ko-KR')+'원'
const link=(label,url)=>'<a class="btn" href="'+esc(url)+'">'+esc(label)+'</a>'
const row=(a,b)=>'<div class="row"><span>'+a+'</span><b>'+b+'</b></div>'
const box=(h,b)=>'<article><h2>'+esc(h)+'</h2>'+b+'</article>'
const view=(h,b)=>{app.innerHTML='<h1>'+esc(h)+'</h1>'+b;scrollTo(0,0)}
const note='<p class="muted">카드·해외 결제와 자동 청구는 아직 이용할 수 없습니다.</p>'
const shopURL=id=>'https://gujopick.com/checkout.html?shop='+encodeURIComponent(id)
const params=new URLSearchParams(location.search),receipt=new URLSearchParams(location.hash.slice(1)).get('receipt')
const button=(label,fn,main=false)=>{
 const b=document.createElement('button');b.type='button';b.textContent=label;if(main)b.className='primary'
 b.onclick=async()=>{if(b.disabled)return;b.disabled=true;error.textContent='';try{await fn()}catch(e){error.textContent=e.message}finally{b.disabled=false}}
 return b
}
async function api(p){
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
 if(channel==='main'){app.insertAdjacentHTML('beforeend',link('내 프로젝트','/projects.html'));return}
 const key=crypto.randomUUID()
 app.append(button(channel==='me'?'내 주문에 연결':'주문 요청 보내기',async()=>{
  if(!$('#agree').checked)throw Error('주문 요청에 동의해 주세요.')
  const result=await api({...input,op:'request',amount:q.amount,expected:q.lines,key,consent:true})
  if(!result)return
  history.replaceState(null,'','/checkout.html')
  view('요청을 접수했어요',box('아직 결제되지 않았습니다',lines(q)+'<small>주문 번호 '+esc(result.id)+'</small>')+link('내 주문 확인','/checkout.html'))
 },true))
}
async function store(source){
 const s=await api({op:'store',source});if(!s)return
 view('쇼핑몰',box('상품 선택',s.items.map((p,i)=>row(esc(p.label)+'<small>'+won(p.price)+'</small>',p.available?'<input type="number" min="0" max="'+Math.min(99,p.available)+'" step="1" value="0" aria-label="'+esc(p.label)+' 수량" id="q'+i+'">':'품절')).join('')||'현재 판매 중인 상품이 없습니다.'))
 if(!s.items.length)return
 const btn=button('주문서 확인',async()=>{
  const items=cart()
  if(!items.length||items.some(p=>!Number.isInteger(p.qty)||p.qty<1||p.qty>99))throw Error('구매 수량을 확인해 주세요.')
  await checkout('shop',source,items)
 },true)
 const cart=()=>s.items.map((p,i)=>({id:p.id,qty:Number($('#q'+i)?.value||0)})).filter(x=>x.qty)
 app.append(btn)
 app.oninput=()=>btn.textContent=won(s.items.reduce((n,p,i)=>n+p.price*Number($('#q'+i)?.value||0),0))+' 주문서 확인'
}
function edit(project,item={}){
 view('상품 관리',box(item.id?'상품 수정':'새 상품','<form><label>상품명<input required maxlength="80" name="label" value="'+esc(item.label)+'"></label><label>가격 (원)<input name="price" required type="number" min="1" max="100000000" value="'+esc(item.price)+'"></label><label>재고 수량<input name="available" required type="number" min="0" max="100000" value="'+esc(item.available??0)+'"></label><label><input type="checkbox" name="visible" '+(item.visible?'checked':'')+'> 상점에 공개</label><button class="primary">저장</button></form>')+link('돌아가기','/checkout.html'))
 const f=$('form')
 f.onsubmit=async e=>{
  e.preventDefault();const btn=f.querySelector('button');if(btn.disabled)return;btn.disabled=true
  try{const x=Object.fromEntries(new FormData(f));if(await api({op:'save',id:item.id,rev:item.rev,source:project,label:x.label,price:Number(x.price),available:Number(x.available),visible:!!x.visible}))await list()}catch(e){error.textContent=e.message}finally{btn.disabled=false}
 }
}
async function list(){
 const d=await api({op:'list'});if(!d)return
 const actions='<nav>'+link('내 프로젝트','/projects.html')+link('사진 크레딧','/menu-photo#/my')+link('월 구독 안내','/#subscription')+'</nav>'
 view(d.admin?'주문 관리':'주문과 결제',actions+box('구조픽 서비스',d.main.map(p=>row(esc(p.label)+'<small>'+esc(p.status)+'</small>',p.status==='입금 대기'?link(won(p.price)+' 입금 안내','/checkout.html?main='+encodeURIComponent(p.id)):esc(p.end)+'까지 · 월 '+won(p.renew)+(p.stop==='true'?' · 갱신 중단':''))).join('')||'입금 대기 중인 주문이나 월 관리 내역이 없습니다.')+note)
 for(const p of d.projects){
  const section=document.createElement('article')
  section.innerHTML='<h2>'+esc(p.label)+' 쇼핑몰</h2>'+link('상점 보기',shopURL(p.id))
  section.append(button('상점 주소 복사',async()=>{await navigator.clipboard.writeText(shopURL(p.id));error.textContent='주소를 복사했습니다.'}),button('상품 등록',()=>edit(p.id)))
  for(const x of d.catalog.filter(x=>x.project===p.id)){
   const r=document.createElement('div');r.className='row';r.innerHTML='<span>'+esc(x.label)+'<small>'+won(x.price)+' · 재고 '+x.available+' · '+(x.visible?'공개':'비공개')+'</small></span>'
   r.append(button('수정',()=>edit(p.id,x)));section.append(r)
  }
  app.append(section)
 }
 if(d.projects.length||d.requests.some(r=>r.selling)){
  app.insertAdjacentHTML('beforeend',box('채널별 누적 결제액',row('ME',won(d.volume.me))+row('쇼핑몰',won(d.volume.shop))+'<small>결제 전 요청은 제외합니다. 각 채널의 환불액을 차감하며 매월 초기화하지 않습니다. 1천만 원, 1억 원, 10억 원, 30억 원을 넘는 부분부터 3.5% → 3% → 2% → 1.5% → 1%를 적용합니다. PG 수수료와 부가세는 별도입니다. 실제 정산은 아직 시작되지 않았습니다.</small>'))
 }
 app.insertAdjacentHTML('beforeend','<h2>최근 주문 요청</h2>')
 if(!d.requests.length)app.insertAdjacentHTML('beforeend','<small>주문 요청이 없습니다.</small>')
 for(const q of d.requests){
  const section=document.createElement('article')
  section.innerHTML='<small>'+esc(q.created.slice(0,10))+' · '+(q.selling?'판매':q.mine?'구매':'관리')+' · '+(q.channel==='me'?'ME':'쇼핑몰')+' · '+(q.state==='cancelled'?'요청 취소':'결제 전')+'</small>'+lines(q)+'<small>'+esc(q.id)+'</small>'
  if(q.mine&&q.state==='requested'&&q.channel==='shop')section.append(button('요청 취소',async()=>{if(confirm('이 주문 요청을 취소할까요?')&&await api({op:'cancel',id:q.id}))await list()}))
  app.append(section)
 }
}
async function init(){
 if(receipt)return checkout('me',receipt)
 if(params.has('main')||params.has('plan')){
  const {open}=await import('/pay.js'),plan=params.has('plan')
  return open(params.get('main')||params.get('plan'),plan,params.get('pay'),()=>plan?list():checkout('main',params.get('main')))
 }
 if(params.has('shop'))return store(params.get('shop'))
 return list()
}
init().catch(e=>{view('주문을 확인할 수 없습니다',link('내 주문으로','/checkout.html'));error.textContent=e.message})
