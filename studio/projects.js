(()=>{
const $=s=>document.querySelector(s),root=$('#root'),sheet=$('#sheet'),msg=$('#msg')
const h=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const won=n=>Number(n||0).toLocaleString('ko-KR')+'원'
const date=d=>new Date(d).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'})
const today=()=>new Date(Date.now()+32400000).toISOString().slice(0,10)
let db,busy=false,filter=''
const text=(n,l,v='',type='text',req=true)=>`<label>${l}<input name="${n}" type="${type}" ${type==='number'?'min="0" max="1000000000"':''} ${req?'required':''} value="${h(v)}"></label>`
const memo=(l,v='')=>`<label>${l}<textarea name="note" maxlength="1200" required>${h(v)}</textarea></label>`
const consent=l=>`<label><input name="consent" type="checkbox" required> ${l}</label>`
const form=(a,l,fields='')=>`<form data-action="${a}">${fields}<button type="submit">${l}</button></form>`
const fold=(l,x)=>`<details><summary>${l}</summary>${x}</details>`
const go=(url,l)=>`<a href="${h(url)}" target="_blank" rel="noopener noreferrer">${l} ↗</a>`
async function api(data){
 const r=await fetch('/api/projects',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
 if(r.status===401){root.innerHTML='<section><h2>내 프로젝트</h2><p>구조픽 포토에서 로그인한 뒤 이 화면으로 돌아와 새로고침해 주세요.</p><a href="/menu-photo#/auth">로그인하기 →</a></section>';throw Error('')}
 const d=await r.json()
 if(!r.ok)throw Error(d.error)
 return d
}
function card(o,i){
 const a=db.admin,s=o.status,q=o.quote,m=o.staff
 let x=''
 if(a){
  if(['신청 접수','견적 제안'].includes(s))x+=form('quote','견적 보내기',text('price','총액 (원)',q?.price,'number')+text('limit','수정 가능 횟수',q?.limit??1,'number')+memo('작업 범위 · 납기 · 대금 및 환불 조건',q?.terms))
  if(s==='입금 대기')x+=form('paid','입금 확인 후 제작 시작',text('price','실제 입금액 (원)','','number')+memo('고유 입금 확인번호'))
  if(['제작 중','수정 요청'].includes(s))x+=fold('시안 두 가지 보내기',form('samples','시안 보내기',text('first','1안','','url')+text('second','2안','','url')))
  if(['제작 중','시안 확정','수정 요청'].includes(s))x+=form('deliver','결과물 전달',text('url','고객에게만 공유한 HTTPS 결과물 링크','','url')+memo('납품 안내'))
  if(o.claim)x+=form('resolve','직접 송금 후 환불 확정',text('price','송금액','','number')+memo('이체 확인번호')+'<input type="hidden" name="approve" value="yes">')+form('resolve','환불 거절',memo('거절 사유'))
  if(o.paid&&s!=='취소됨')x+=fold('성과 보고 · 구독 기한',form('report','보고서 전달',text('until','관리 만료일',o.until,'date',false)+memo('측정 기간 · 자료 출처 · 검색 및 광고 성과',o.report)))
  x+=fold('내부 상담 · 비용',form('manage','기록 저장',text('manager','담당자',m.manager)+text('cost','직접 원가',m.cost,'number')+text('follow','다음 연락일',m.follow,'date',false)+memo('내부 메모',m.memo)))
 }else{
  if(s==='견적 제안')x+=form('accept','견적 동의',consent('아래 견적의 작업 범위, 금액 및 조건에 동의합니다.'))
  if(s==='입금 대기')x+=db.test?'<b>시험 중입니다. 송금하지 마세요.</b>':'<p>담당자에게 입금 계좌를 확인해 주세요.</p>'
  if(s==='시안 선택')x+=form('select','선택 확정','<select name="choice"><option value="0">1안</option><option value="1">2안</option></select>')
  if(s==='납품 확인')x+=form('finish','최종 인수 확인')+(o.revisions<q.limit?form('revise','수정 요청',memo('수정할 부분')):'')
  if(s==='완료'&&!o.review)x+=fold('구매 후기 작성',form('review','후기 저장','<select name="rating">'+[5,4,3,2,1].map(x=>'<option value="'+x+'">'+x+'점</option>').join('')+'</select>'+memo('이용 후기')+'<label><input type="checkbox" name="consent"> 후기 공개 허용 (선택)</label>'))
  if(o.paid&&!o.claim&&s!=='취소됨')x+=fold('환불 요청',form('dispute','환불 검토 요청',text('price','요청 금액 (원)','','number')+memo('사유')))
 }
 if(['신청 접수','견적 제안','입금 대기'].includes(s))x+=fold('입금 전 취소',form('cancel','취소 확정',memo('취소 사유')))
 return `<article data-i="${i}"><span>${s}</span> <small>${date(o.date)} · ${o.test?'시험 · ':''}${h(o.receipt)}</small>
 <h2>${h(o.shop)} · ${o.service}</h2><small>${h(o.email)} ${a?' · '+h(o.source)+' · '+h(m.manager)+' '+h(m.follow):''}</small><p>${h(o.request)}</p>
 ${q?`<h3>${won(q.price)} · 수정 ${o.revisions}/${q.limit}회</h3><p>${h(q.terms)}</p><button data-print>견적서${o.accepted?' · 계약 확인서':''} PDF / 인쇄</button>`:''}
 ${o.samples?o.samples.map((v,j)=>go(v,(j+1)+'안'+(o.choice===j?' 선택됨':''))).join('　'):''}
 ${o.delivery?'<p>'+go(o.delivery,'결과물 열기')+'</p>':''}
 ${o.keepUntil?'<small>구조픽 링크 표시 기한 '+date(o.keepUntil)+'</small>':''}
 ${o.claim?'<p>환불 검토 '+won(o.claim.price)+' · '+h(o.claim.reason)+'</p>':''}
 ${o.refund?'반환 완료 '+won(o.refund):''}
 ${o.report?'<h3>관리 보고서</h3><p>'+h(o.report)+'</p>':''}
 ${o.until?'<b>관리 기한 '+h(o.until)+(o.until<today()?' (만료)':'')+'</b>':''}
 ${x}${fold('문의 · 답변',form('message','등록',memo('내용')))}
 ${fold('진행 내역 '+o.log.length+'건',o.log.slice().reverse().map(e=>'<p><small>'+date(e.date)+' · '+e.by+'</small><br>'+h(e.label)+' '+h(e.note)+'</p>').join(''))}
 </article>`
}
function list(){
 $('#rows').innerHTML=db.rows.map((o,i)=>[o.email,o.shop,o.status,o.service,o.staff?.manager,o.receipt].join(' ').toLowerCase().includes(filter.toLowerCase())?card(o,i):'').join('')||'<p>표시할 신청이 없습니다.</p>'
}
function render(){
 const a=db.admin
 root.innerHTML=`<h1>${a?'프로젝트 관리':'내 프로젝트'}</h1>${db.test?'<span>프리뷰 · 실제 개인정보 입력 및 송금 금지</span>':''}
 ${a?`<section><a href="/tm.html">TM 영업관리 →</a>　<a href="/menu-photo#/admin">포토 관리 →</a><h3>서비스별 누계</h3>
 ${Object.entries(db.totals).map(([k,t])=>'<p><b>'+h(k)+'</b> · 신청 '+t.count+'건 · 동의 '+t.won+'건<br>입금 '+won(t.paid)+' · 환불 '+won(t.refund)+' · 원가 '+won(t.cost)+' · 차액 '+won(t.paid-t.refund-t.cost)+'</p>').join('')}
 <p>연락 예정일 도래 ${db.rows.filter(o=>o.staff.follow&&o.staff.follow<=today()).length}건</p><button id="export">내역 CSV</button></section>`:
 '<section>'+form('create','서비스 신청',text('shop','업체명')+'<label>서비스<select name="service">'+db.services.map(x=>'<option>'+x+'</option>').join('')+'</select></label>'+memo('요청 내용')+consent('신청 처리에 계정 이메일, 업체명 및 요청 내용을 사용합니다.'))+'</section>'}
 <input type="search" placeholder="업체명, 이메일, 담당자, 상태, 접수번호" aria-label="신청 검색" id="filter" value="${h(filter)}"><div id="rows"></div>`
 $('#filter').oninput=e=>{filter=e.target.value;list()}
 list()
 if(a)$('#export').onclick=()=>{
  const rows=[['구분','접수번호','업체','서비스','담당','상태','입금','환불','원가','연락일'],...db.rows.map(o=>[o.test?'시험':'실제',o.receipt,o.shop,o.service,o.staff.manager,o.status,o.paid?o.quote.price:0,o.refund||0,o.staff.cost,o.staff.follow])]
  const csv=rows.map(row=>row.map(v=>'"'+String(v??'').replace(/^\s*[=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n')
  const link=document.createElement('a');link.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv'}));link.download='projects.csv';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000)
 }
}
async function load(){
 db=await api({action:'list'});render()
}
root.onsubmit=async e=>{
 e.preventDefault()
 if(busy)return
 const f=e.target,o=db.rows[f.closest('article')?.dataset.i],action=f.dataset.action
 const b=Object.fromEntries(new FormData(f))
 for(const k of ['price','limit','cost','rating','choice'])if(k in b)b[k]=Number(b[k])
 b.approve=b.approve==='yes';b.consent=b.consent==='on'
 if(action==='accept')b.price=o.quote.price
 if(['paid','resolve','accept','cancel','finish','select','deliver'].includes(action)&&!confirm(f.querySelector('button').textContent+' 처리할까요? 실제 송금은 실행하지 않습니다.'))return
 busy=true;msg.textContent='';f.querySelector('button').disabled=true
 const token=f.dataset.token??=crypto.randomUUID()
 try{
  const {id}=await api({...b,action,token,source:new URLSearchParams(location.search).get('utm_source'),id:o?.receipt,version:o?.version})
  filter='';await load()
  root.querySelector('article[data-i="'+db.rows.findIndex(x=>x.receipt===id)+'"]')?.scrollIntoView()
 }catch(err){msg.textContent=err.message}finally{busy=false;f.querySelector('button').disabled=false}
}
root.onclick=e=>{
 const o=db.rows[e.target.closest('article')?.dataset.i]
 if(!o)return
 if(e.target.matches('[data-print]')){
  sheet.innerHTML='<h2>구조픽 · '+(o.accepted?'계약 확인서':'견적서')+'</h2><p>'+h(o.receipt)+'<br>'+h(o.shop)+' · '+o.service+'<br>'+date(o.quote.date)+'</p><h3>'+won(o.quote.price)+'</h3><p>'+h(o.quote.terms)+'</p><p>수정 '+o.quote.limit+'회</p>'+(o.accepted?'<p>'+h(o.email)+' · 동의 '+date(o.accepted)+'</p>':'')+'<button onclick="print()">인쇄 / PDF 저장</button> <button onclick="this.closest(\'dialog\').close()">닫기</button>'
  sheet.showModal()
 }
 if(!db.admin&&o.delivery&&e.target.href===o.delivery)api({action:'opened',token:crypto.randomUUID(),id:o.receipt,version:o.version}).then(()=>{o.version++;o.log.push({label:"납품 링크 열기",by:"고객",date:new Date().toISOString()})}).catch(()=>{msg.textContent='열람 기록을 갱신하려면 새로고침하세요.'})
}
$('#refresh').onclick=()=>load().catch(e=>msg.textContent=e.message)
$('#refresh').onclick()
})()
