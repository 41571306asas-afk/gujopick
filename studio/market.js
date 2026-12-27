function ledger(admin){
 if(!db.test||user?.role==='guest')return ''
 const {settlements=[],listings=[],sales=[]}=db
 const add=admin?'':'<form onsubmit="registerItem(event)" class="field"><label>판매 상품<input name="title" maxlength="60" required></label><label>가격 (원)<input name="price" required min="100" max="10000000" type="number"></label><button class="btn">상품 승인 요청</button></form>'
 const items=listings.map(l=>'<div class="card"><b>'+esc(l.shop)+' · '+esc(l.title)+'</b><p>'+won(l.price)+' · '+(l.active?'판매 중':'승인 대기')+'</p>'+(l.active?'<a class="btn ghost" href="/menu-photo#/me-checkout/'+l.id+'">상품 주문 링크</a>':'')+(admin?'<button class="btn" onclick="toggleListing(\''+l.id+'\','+!l.active+')">'+(l.active?'판매 중단':'승인')+'</button>':'')+'</div>').join('')
 const orders=sales.map(o=>'<p>'+esc(o.request)+' · '+won(o.pay)+' · '+esc(o.status)+' · '+(o.paid?'결제 확인':'미결제')+'</p>').join('')
 const pending=admin?db.orders.filter(o=>o.seller&&o.status==='완료'&&o.paid&&!settlements.some(t=>t.receipt===o.receipt)).map(o=>'<form class="card field" onsubmit="settle(event,\''+o.receipt+'\')"><b>'+esc(o.request)+' · '+won(o.pay)+'</b><p>'+esc(o.receipt)+'</p>'+[['pg','결제 수수료'],['fee','판매 수수료'],['refund','환불액']].map(([k,label])=>'<label>'+label+'<input type="number" min="0" required name="'+k+'"></label>').join('')+'<button class="btn">정산 내역 생성</button></form>').join(''):''
 const rows=settlements.map(t=>'<article class="card"><b>'+esc(t.receipt)+'</b><p>결제 '+won(t.gross)+' · 결제 수수료 '+won(t.pg)+' · 판매 수수료 '+won(t.fee)+' · 환불 '+won(t.refund)+'</p><strong>정산액 '+won(t.net)+' · '+esc(t.status)+'</strong>'+(admin&&!t.reference?'<button class="btn ghost" onclick="reconcile(\''+t.receipt+'\')">확인 번호 기록</button>':'')+'</article>').join('')
 return '<details><summary style="cursor:pointer;font-weight:700;padding:20px 0">ME 판매 상품과 정산</summary><p class="muted">프리뷰 전용 · 정산 내역을 대조해도 송금되지 않습니다.</p>'+add+items+orders+pending+rows+'</details>'
}
window.registerItem=e=>{e.preventDefault();const f=e.target.elements;return mutate({op:'list',title:f.title.value,price:+f.price.value})}
window.toggleListing=(id,active)=>mutate({id,active,op:'activate'})
window.settle=(e,id)=>{e.preventDefault();const f=e.target.elements;return mutate({id,op:'settle',pg:+f.pg.value,fee:+f.fee.value,refund:+f.refund.value})}
window.reconcile=id=>{const reference=prompt('시험 대조 번호');if(reference)mutate({id,op:'reconcile',reference})}
window.googleConnect=unlink=>run(async()=>{
 const r=await fetch('/api/search-console',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({unlink})})
 const v=await r.json()
 if(!r.ok)throw Error(v.error)
 if(v.url)location.assign(v.url)
 else{await refresh();render()}
})
