(()=>{
const $=s=>document.querySelector(s),root=$('#root'),sheet=$('#sheet'),msg=$('#msg')
const h=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const won=n=>Number(n||0).toLocaleString('ko-KR')+'원'
const date=d=>new Date(d).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'})
const today=()=>new Date(Date.now()+32400000).toISOString().slice(0,10)
let db,busy=false,filter=''
const text=(n,l,v='',type='text',req=true)=>`<label>${l}<input name="${n}" type="${type}" ${type==='number'?'min="0" max="1000000000"':''} ${req?'required':''} value="${h(v)}"></label>`
const memo=(l,v='')=>`<label>${l}<textarea name="note" maxlength="1200" required>${h(v)}</textarea></label>`
// 직접 제작 상품의 견적 초안. 견적을 보낼 때 작업에 맞게 고쳐 쓴다
const DRAFT='작업 범위: \n작업 기간: \n\n환불 기준\n1. 작업 시작 전 취소: 전액 환불\n2. 작업을 시작했고 첫 시안을 받기 전: 50% 환불\n3. 첫 시안을 받은 뒤 최종본을 받기 전: 30% 환불\n4. 최종본을 받은 뒤: 단순 변심은 환불 없음\n5. 견적과 다르거나 문제가 있을 때: 구조픽이 먼저 고치고, 해결하지 못하면 해결하지 못한 작업의 금액 환불\n6. 월 단위 상품: 언제든 해지할 수 있고, 다음 달부터 청구하지 않음. 시작하지 않은 달은 전액 환불\n7. 광고비, 촬영비, 도메인처럼 외부에 이미 낸 비용은 환불에서 제외\n법에서 더 넓은 환불을 보장하면 법을 따릅니다.'
const consent=l=>`<label><input name="consent" type="checkbox" required> ${l}</label>`
const form=(a,l,fields='')=>`<form data-action="${a}">${fields}<button type="submit">${l}</button></form>`
const fold=(l,x)=>`<details><summary>${l}</summary>${x}</details>`
const go=(url,l)=>`<a href="${h(url)}" target="_blank" rel="noopener noreferrer">${l} ↗</a>`
function assessment(){
 const panel=document.createElement('details')
 panel.innerHTML='<summary>무료 자가진단 · 홈페이지와 플레이스</summary><p>이미 갖춘 항목을 선택하면 다음에 개선할 일을 알려드립니다.</p>'
 const checks=[
  ['첫 화면에 업종과 서비스 지역이 보인다','제목에 업종과 영업 지역을 함께 적어 보세요.'],
  ['휴대폰에서 바로 예약하거나 전화할 수 있다','스마트폰 첫 화면에서 예약이나 전화 버튼을 누를 수 있게 하세요.'],
  ['가격과 작업 사례를 확인할 수 있다','대표 상품의 가격과 실제 작업 사례를 나란히 보여 주세요.'],
  ['플레이스의 주소·전화번호가 홈페이지와 같다','플레이스와 홈페이지에서 상호, 주소, 전화번호를 대조하세요.'],
  ['휴무일과 예약 가능 시간이 최신이다','정기 휴무일과 임시 휴무일을 확인하고 예약 가능 시간을 갱신하세요.'],
  ['검색 유입과 실제 예약을 구분해 기록한다','광고마다 유입 경로를 구분하고 실제 접수번호와 대조하세요.']
 ]
 panel.innerHTML+=checks.map(([v])=>'<label><input type="checkbox"> '+v+'</label>').join('')+'<button>개선할 부분 보기</button><p aria-live="polite"></p>'
 panel.querySelector('button').onclick=()=>{
  const missing=[...panel.querySelectorAll('input')].flatMap((x,i)=>x.checked?[]:[checks[i][1]])
  panel.querySelector('p:last-child').textContent=missing.join('\n')||'기본 항목을 모두 확인했습니다. 실제 문의와 예약 건수를 비교해 보세요.'
 }
 // 진행 중인 신청이 있는 고객에게는 내 신청을 먼저 보여 준다
 if(db&&!db.admin&&db.rows.length)root.append(panel);else root.prepend(panel)
}

async function api(data){
 const r=await fetch('/api/projects',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
 if(r.status===401){root.innerHTML='<section><h2>내 프로젝트</h2><p>로그인하면 이 화면으로 바로 돌아옵니다.</p><a href="/#/login" onclick="try{sessionStorage.setItem(\'gp-login-back\',JSON.stringify({to:\'/projects.html\',at:Date.now()}))}catch{}">로그인하기 →</a></section>';assessment();throw Error('')}
 const d=await r.json()
 if(!r.ok)throw Error(d.error)
 return d
}
function subscriptions(o,a){
 const z=o.cycle
 if(!z)return a&&o.paid&&o.status!=='취소됨'?fold('월 관리 등록',form('plan','갱신 조건 저장',text('price','다음 한 달 요금 (원)','','number')+text('until','현재 이용 종료일','','date'))):''
 const hidden='<input type="hidden" name="end" value="'+h(z.end)+'">'
 let ui='<p><b>'+h((z.host?z.host+' · ':'')+z.phase)+'</b> · '+h(z.end)+'까지 · 월 '+won(z.price)+'</p>'
 if(z.auto?.on)ui+='<p><b>카드 자동결제</b> · '+h(z.auto.name)+' '+h(z.auto.num)+(z.auto.fail?.next?'<br>지난 결제 실패 · '+h(z.auto.fail.msg)+' · '+h(z.auto.fail.next)+'에 다시 결제':'')+'</p>'
 else if(z.auto?.why)ui+='<p>자동결제 멈춤 · '+h(z.auto.why)+'</p>'
 if(!a&&db.pay&&o.paid&&o.status!=='취소됨')ui+='<p><a href="/checkout.html?plan='+encodeURIComponent(o.receipt)+'">'+(z.auto?.on?'자동결제 관리 →':'카드 자동결제 등록 →')+'</a></p>'
 if(a&&z.cards?.length)ui+=z.cards.map(b=>'<p><button type="button" data-cardback="'+b.price+'" data-bill="'+h(b.reference)+'">'+h(b.date)+' '+h(z.host||'월 관리')+' '+won(b.price)+' 카드 취소</button></p>').join('')
 if(z.requested)ui+='<p>갱신 신청 · 입금 확인 대기</p>'
 if(a&&z.requested)ui+=form('payPlan','입금 확인 후 한 달 연장',hidden+text('price','확인한 금액','','number')+text('reference','입금 확인번호'))
 if(!z.host&&!a&&z.left<=7&&!z.requested&&!z.auto?.on)ui+=form('requestPlan','한 달 갱신 신청',hidden+'<input type="hidden" name="price" value="'+z.price+'">')
 if(!z.host&&!a&&!z.stopped&&!z.requested)ui+=form('stopPlan','다음 갱신 중단',hidden)
 return ui+z.paid.map(t=>'<small>'+t.date+' · '+won(t.price)+' · '+t.end+'까지</small><br>').join('')
}
async function download(o){
 const r=await fetch('/api/projects',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'pdf',id:o.receipt})})
 if(!r.ok||!r.headers.get('content-type')?.includes('application/pdf'))throw Error('PDF 생성 실패. 내역을 새로고침하세요.')
 const a=document.createElement('a');a.href=URL.createObjectURL(await r.blob());a.download=(o.accepted?'계약확인서-':'견적서-')+o.receipt+'.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function card(o,i){
 const a=db.admin,s=o.status,q=o.quote,m=o.staff
 let x=''
 if(a){
  if(o.automatic)x+='<p>시험 쿠폰 '+won(o.automatic)+' 자동 적용 · 할인 전 금액을 입력하세요.</p>'
  if(!o.profile&&['신청 접수','견적 제안'].includes(s))x+=form('quote','견적 보내기',text('price','총액 (원)',q?q.price+q.discount:'','number')+(o.campaign&&!o.automatic?text('discount','승인 할인액 (원)',q?.discount??0,'number'):'')+text('limit','수정 가능 횟수',q?.limit??1,'number')+memo('작업 범위 · 납기 · 대금 및 환불 조건',q?.terms||DRAFT).replace('<textarea ','<textarea rows="14" '))
  if(s==='입금 대기')x+=form('paid',o.profile?'입금 확인 후 정식 게시':'입금 확인 후 제작 시작',text('price','실제 입금액 (원)','','number')+memo('고유 입금 확인번호'))
  if(!o.trial&&(['제작 중','수정 요청'].includes(s)||s==='견적 제안'&&o.service==='홈페이지'||s==='시안 선택'&&(o.paid||o.service==='홈페이지')))x+=fold(s==='시안 선택'?'시안 다시 보내기':'시안 보내기',form('samples','시안 보내고 확인받기',text('url','시안 주소 (https://)','','url')+'<p><small>손님이 확인하기 전에는 고쳐서 다시 보낼 수 있습니다.</small></p>'))
  if(['제작 중','시안 확정','수정 요청'].includes(s))x+=form('deliver','결과물 전달',text('url','고객에게만 공유한 HTTPS 결과물 링크','','url')+memo('납품 안내'))
  if(o.claim&&o.card)x+='<p><button type="button" class="blue" data-cardback="'+o.claim.price+'">카드 '+won(o.claim.price)+' 취소</button> <small>'+h(o.card.name)+' '+h(o.card.num)+'으로 돌아갑니다. 송금할 필요가 없습니다.</small></p>'
  if(o.claim)x+=form('resolve','직접 송금 후 환불 확정',text('price','송금액','','number')+memo('이체 확인번호')+'<input type="hidden" name="approve" value="yes">')+form('resolve','환불 거절',memo('거절 사유'))
  if(o.paid&&s!=='취소됨')x+=fold('성과 보고 · 구독 기한',form('report','보고서 전달',text('until','관리 만료일',o.until,'date',false)+memo('측정 기간 · 자료 출처 · 검색 및 광고 성과',o.report)))
  if(o.privacy)x+='<p>처리 전 확인 · '+h(o.blockers?.join(', ')||'별도 확인 필요')+'<br>회원 삭제 전 ME 사이트, 팀, 결제 기록과 기존 신청을 추가로 확인하세요.</p>'
  if(m.previous)x+=form('restore','직전 상담 기록 복원')
  x+=fold('내부 상담 · 비용',form('manage','기록 저장',text('manager','담당자',m.manager)+(o.production?'<input type="hidden" name="cost" value="'+m.cost+'">':text('cost','직접 원가',m.cost,'number'))+text('follow','다음 연락일',m.follow,'date',false)+memo('내부 메모',m.memo)))
 }else{
  if(!o.cycle&&o.until&&!o.renewal&&s!=='취소됨')x+=form('renew','갱신 문의')
  if(!o.privacy)x+=fold('개인정보 처리 요청',form('privacy','정정 요청','<input type="hidden" name="request" value="개인정보 정정"><small>잘못 적힌 정보를 고쳐 달라고 요청합니다. 담당자가 확인한 뒤 처리합니다.</small>')+'<p><a href="/leave.html">회원 탈퇴는 여기에서 직접 할 수 있습니다 →</a></p>')
  if(s==='견적 제안'&&!o.profile&&o.service==='홈페이지'&&o.choice==null)x+='<p>시안을 먼저 무료로 보내드립니다. 보시고 확인하신 뒤에 견적을 확정하시면 됩니다.</p>'
  else if(s==='견적 제안')x+=form('accept',o.profile?won(q.price)+' 결제 신청':'서명하고 견적 동의',text('signer','전자서명 · 계약자 성명')+consent('위 견적의 작업 범위, 금액, 환불 기준에 동의합니다.'))
  if(s==='입금 대기'&&o.contract&&(db.pay||!db.test))x+='<p><a class="blue" href="/checkout.html?main='+encodeURIComponent(o.receipt)+'">'+(!db.pay?'주문서와 입금 안내 확인 →':o.paying?'결제 확인하기':'카드로 결제하기')+'</a></p>'
  if(s==='입금 대기')x+=db.test?'<b>시험 중입니다. 송금하지 마세요.</b>':o.profile?'<p>'+h(db.depositInfo||'입금 계좌는 담당자에게 문의하세요')+' · '+won(q.price)+'<br>입금을 확인하면 같은 주소로 바로 운영을 시작합니다.</p>':'<p>담당자에게 입금 계좌를 확인해 주세요.</p>'
  if(s==='입금 대기'&&o.profile&&!o.paying)x+=fold('입금 전에 다시 고르기',form('reopen','입금 신청 되돌리기','<small>아직 입금하지 않았을 때만 눌러 주세요. 제작 방식이나 내용을 바꾼 뒤 다시 신청할 수 있습니다.</small>'))
  if(s==='시안 선택'&&o.single)x+='<p>보내드린 시안을 보시고 마음에 들면 확인해 주세요. 고칠 점이 있으면 확인하지 마시고 아래 ‘문의 · 답변’에 적어 주세요. 고쳐서 다시 보내드립니다.</p>'+form('select','이 시안으로 확인')
  else if(s==='시안 선택')x+=form('select','선택 확정','<select name="choice"><option value="0">1안</option><option value="1">2안</option></select>')
  if(s==='납품 확인')x+=form('finish','최종 인수 확인')+(o.revisions<q.limit?form('revise','수정 요청',memo('수정할 부분')):'')
  if(s==='완료'&&!o.review)x+=fold('구매 후기 작성',form('review','후기 저장','<select name="rating">'+[5,4,3,2,1].map(x=>'<option value="'+x+'">'+x+'점</option>').join('')+'</select>'+memo('이용 후기')+'<label><input type="checkbox" name="consent"> 후기 공개 허용 (선택)</label>'))
  if(o.paid&&!o.claim&&s!=='취소됨')x+=fold('환불 요청',form('dispute','환불 검토 요청',text('price','요청 금액 (원)','','number')+memo('사유')))
 }
 if(!o.paid&&['신청 접수','견적 제안','입금 대기','시안 선택'].includes(s))x+=fold('입금 전 취소',form('cancel','취소 확정',memo('취소 사유')))
 return `<article data-i="${i}"><span>${s==='시안 선택'&&o.single?(a?'시안 확인 대기':'시안 확인'):s}</span> <small>${date(o.date)} · ${o.test?'시험 · ':''}${h(o.receipt)}</small>
 <h2>${h(o.shop)} · ${o.service}</h2><small>${h(o.email)} ${a?' · '+h(o.source)+' · '+h(m.manager)+' '+h(m.follow):''}</small><p>${h(o.request)}</p>${o.campaign?'프로모션 · 추천 코드 '+h(o.campaign):''} ${q?.discount?'할인 '+won(q.discount):''} ${o.renewal?'<span>갱신 상담 요청</span>':''} ${h(o.privacy)}
 ${q?`<h3>${won(q.price)} · ${o.profile?'직접 편집':'수정 '+o.revisions+'/'+q.limit+'회'}</h3><p style="white-space:pre-line">${h(q.terms)}</p><button data-print>견적서${o.accepted?' · 계약 확인서':''} PDF / 인쇄</button> <button data-pdf>PDF 다운로드</button>`:''}
 ${o.samples&&o.single?'<p>'+go(o.samples[0],'시안 보기')+(Number.isInteger(o.choice)?' <small>'+(a?'손님 확인함':'확인함')+'</small>':'')+'</p>':o.samples?o.samples.map((v,j)=>go(v,(j+1)+'안'+(o.choice===j?' 선택됨':''))).join('　'):''}
 ${o.delivery?'<p>'+go(o.delivery,'결과물 열기')+'</p>':''}
 ${o.keepUntil?'<small>구조픽 링크 표시 기한 '+date(o.keepUntil)+'</small>':''}
 ${o.claim?'<p>환불 검토 '+won(o.claim.price)+' · '+h(o.claim.reason)+'</p>':''}
 ${o.refund?'반환 완료 '+won(o.refund):''}
 ${o.report?'<h3>관리 보고서</h3><p>'+h(o.report)+'</p>':''}
 ${o.until?'<b>관리 기한 '+h(o.until)+(o.until<today()?' (만료)':'')+'</b>':''}
 ${o.profile?projectSite(o,a):work(o,a)}${subscriptions(o,a)}${x}${fold('문의 · 답변',form('message','등록',memo('내용')))}
 ${fold('진행 내역 '+o.log.length+'건',o.log.slice().reverse().map(e=>'<p><small>'+date(e.date)+' · '+e.by+'</small><br>'+h(e.label)+' '+h(e.note)+'</p>').join(''))}
 </article>`
}
function list(){
 $('#rows').innerHTML=db.rows.map((o,i)=>[o.email,o.shop,o.status,o.service,o.staff?.manager,o.receipt].join(' ').toLowerCase().includes(filter.toLowerCase())?card(o,i):'').join('')||'<p>표시할 신청이 없습니다.</p>'
}
function metrics(field){
 const groups=new Map()
 for(const o of db.rows){
  const k=(o.test?'시험':'실제')+' · '+(o[field]||o.staff[field]||'미지정')
  const g=groups.get(k)||[0,0,0]
  g[0]++;if(o.accepted)g[1]++;if(o.paid)g[2]+=o.quote.price+(o.cycle?.paid||[]).reduce((n,b)=>n+b.price,0)-(o.refund||0)
  groups.set(k,g)
 }
 return [...groups].map(([k,g])=>'<p>'+h(k)+' · 신청 '+g[0]+'건 · 견적 동의 '+Math.round(g[1]*100/g[0])+'% · 순입금 '+won(g[2])+'</p>').join('')
}
function render(){
 const a=db.admin
 root.innerHTML=`<h1>${a?'홈페이지 신청·납품':'내 프로젝트'}</h1>${db.test?'<span>프리뷰 · 실제 개인정보 입력 및 송금 금지</span>':''}
 ${a?score(db.metrics):''}
 ${db.offers?fold('시험 쿠폰 · 추천 코드','<p>5,000원 시험 할인 · 운영 미적용</p><p>'+(db.offers.first?'첫 구매 코드 FIRST · ':'')+(db.rows.length?'내 추천 코드 '+h(db.offers.ref):'첫 신청 후 추천 코드가 표시됩니다.')+'</p><p>사용 가능 쿠폰 '+h(db.offers.coupons.join(', ')||'없음')+'</p>'):''}
 ${a?`<section>${db.maker?'<a href="/maker-admin.html">홈페이지 견본 관리 →</a>　':''}${!db.test?fold('기존 신청 가져오기',form('attach','프로젝트로 연결',text('receipt','회원 연결된 접수번호')+'<select name="service">'+db.services.map(x=>'<option>'+x+'</option>').join('')+'</select>')):''}${db.health?'<p>사이트 점검 · '+date(db.health.time)+' · 공개 '+db.health.pages+'개 · 가이드 '+db.health.guides+'개 · '+h(db.health.errors.join(', ')||'정상')+'</p>':''}<h3>서비스별 누계</h3>
 ${Object.entries(db.totals).map(([k,t])=>'<p><b>'+h(k)+'</b> · 신청 '+t.count+'건 · 동의 '+t.won+'건<br>입금 '+won(t.paid)+' · 환불 '+won(t.refund)+' · 원가 '+won(t.cost)+' · 차액 '+won(t.paid-t.refund-t.cost)+'</p>').join('')}
 ${fold('담당자별 실적',metrics('manager'))}${fold('유입 경로별 전환',metrics('source'))}
 ${fold('관리 만료 및 미입금',db.rows.filter(o=>o.status==='입금 대기'||o.cycle?.requested||o.cycle?.left<=7||o.renewal||o.until&&o.until<=today()).map(o=>'<p>'+h(o.shop)+' · '+o.status+' '+h(o.until)+' '+(o.renewal?'갱신 문의':'')+'</p>').join(''))}
 <p>연락 예정일 도래 ${db.rows.filter(o=>o.staff.follow&&o.staff.follow<=today()).length}건</p><button id="export">내역 CSV</button></section>`:
 (db.maker?'<section><h2>새 홈페이지 편집기</h2><p>견본을 고르고 글자와 사진을 화면에서 바로 고칠 수 있습니다. 처음 공개하면 하루 동안 무료로 열립니다.</p><a href="/maker.html">홈페이지 만들기 →</a></section>':'')+'<section>'+editor(null)+'</section><section>'+form('create','서비스 신청',text('shop','업체명')+'<label>서비스<select name="service">'+db.services.map(x=>'<option>'+x+'</option>').join('')+'</select></label>'+text('campaign','쿠폰 · 추천 코드 (담당자 확인 후 적용)','','text',false)+memo('요청 내용')+consent('신청 처리에 계정 이메일, 업체명 및 요청 내용을 사용합니다.'))+'</section>'}
 <p><a href="/checkout.html">주문·결제 내역 및 쇼핑몰 상품 관리 →</a></p>
 <input type="search" placeholder="업체명, 이메일, 담당자, 상태, 접수번호" aria-label="신청 검색" id="filter" value="${h(filter)}"><div id="rows"></div>`
 if(!a&&db.rows.length){const f=root.querySelector('#filter');f.hidden=db.rows.length<4;root.querySelector('h1').after(f,root.querySelector('#rows'))}
 if(db.pushKey&&'serviceWorker' in navigator&&'PushManager' in window){
  const button=document.createElement('button')
  button.textContent='이 기기 알림 설정'
  button.onclick=async()=>{
   try{
    const registration=await navigator.serviceWorker.register('/alerts-sw.js',{scope:'/projects.html'})
    const active=await registration.pushManager.getSubscription()
    if(active&&confirm('이 기기의 구조픽 알림을 해제할까요?')){
     await api({action:'push',remove:true,address:active.endpoint});await active.unsubscribe();button.textContent='알림 해제됨';return
    }
    if(active)return
    const sub=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:db.pushKey})
    await api({action:'push',address:sub.endpoint});button.textContent='알림 켜짐'
   }catch{msg.textContent='기기 권한과 알림 설정을 확인하세요.'}
  }
  root.prepend(button)
 }
 if(!a)assessment()
 $('#filter').oninput=e=>{filter=e.target.value;list()}
 list()
 if(a)$('#export').onclick=()=>{
  const rows=[['구분','접수번호','업체','서비스','담당','상태','입금','환불','원가','연락일'],...db.rows.map(o=>[o.test?'시험':'실제',o.receipt,o.shop,o.service,o.staff.manager,o.status,o.paid?o.quote.price+(o.cycle?.paid||[]).reduce((n,b)=>n+b.price,0):0,o.refund||0,(o.production?.cost??o.staff.cost),o.staff.follow])]
  const csv=rows.map(row=>row.map(v=>'"'+String(v??'').replace(/^\s*[=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n')
  const link=document.createElement('a');link.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv'}));link.download='projects.csv';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000)
 }
}
async function load(){
 db=await api({action:'list',month:metricMonth||undefined});render()
}
root.onsubmit=async e=>{
 e.preventDefault()
 if(busy)return
 const f=e.target,o=db.rows[f.closest('article')?.dataset.i],action=e.submitter?.dataset.share?'sendDraft':f.dataset.action
 let b=Object.fromEntries(new FormData(f))
 for(const k of (['selfEdit','selfPublish','saveDraft','sendDraft'].includes(action)?[]:['hours','price','limit','cost','rating','choice','discount','minutes','hourly','hosting','ai','outside','amount']))if(k in b)b[k]=Number(b[k])
 b.approve=b.approve==='yes';b.consent=b.consent==='on'
 if(action==='accept')b.price=o.quote.price
 if(['selfEdit','selfPublish','publishTrial','extendTrial','sendFinal','sendDraft','expense','plan','stopPlan','requestPlan','payPlan','paid','resolve','accept','cancel','finish','select','deliver','renew','privacy','restore'].includes(action)&&!confirm((e.submitter||f.querySelector('button')).textContent+' 처리할까요? 실제 송금은 실행하지 않습니다.'))return
 busy=true;msg.textContent='';f.querySelector('button[type=submit]').disabled=true
 const token=f.dataset.token??=crypto.randomUUID()
 try{
  if(['selfEdit','selfPublish'].includes(action))b=await selfPayload(f,b,o)
  if(['sendDraft','saveDraft'].includes(action)){
   delete b.picture
   if(f.picture.files[0]||images.has(f)){
    const src=await picked(f,o.draft)
    const response=await fetch('/api/studio',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'file',src})})
    const data=await response.json()
    if(!response.ok||!data.key)throw Error(data.error||'사진 저장 실패')
    b.file=data.key
   }
  }
  const {id}=await api({...b,action,token,source:new URLSearchParams(location.search).get('utm_source'),id:o?.receipt,version:o?.version})
  filter='';await load()
  root.querySelector('article[data-i="'+db.rows.findIndex(x=>x.receipt===id)+'"]')?.scrollIntoView()
 }catch(err){msg.textContent=err.message}finally{busy=false;f.querySelector('button[type=submit]').disabled=false}
}
root.onchange=e=>{
 const t=e.target
 if(t.id==='period'){metricMonth=t.value;load().catch(err=>msg.textContent=err.message)}
 if(t.name==='picture')images.delete(t.form)
}
root.oninput=e=>{
 const f=e.target.form
 if(f?.dataset.action==='production'){
  const b=Object.fromEntries(new FormData(f))
  f.querySelector('[data-sum]').textContent='예상 원가 '+won(+b.ai + +b.outside + +b.hosting + Math.round(b.minutes*b.hourly/60))
 }
}
root.onclick=async e=>{
 const t=e.target
 if(t.matches('input[aria-label="공유 주소"]'))t.select()
 if(t.dataset.day){$('#dayInfo').textContent=t.dataset.day;return}
 if(t.dataset.jump){
  if(t.dataset.jump.startsWith('GP-')){location.href='/menu-photo#/admin';return}
  filter=t.dataset.jump;$('#filter').value=filter;list();$('#rows').scrollIntoView();return
 }
 const o=db.rows[e.target.closest('article')?.dataset.i]
 if(!o)return
 if(t.dataset.work){
  const f=t.form,n=f.querySelector('[data-note]')
  if(busy)return
  busy=true;t.disabled=true;n.textContent='작업 중…'
  try{await material(f,o,t.dataset.work);if(n.textContent==='작업 중…')n.textContent='완료'}
  catch(err){n.textContent=err.message||'처리 실패'}finally{busy=false;t.disabled=false}
  return
 }
 if(t.dataset.sample!=null||t.dataset.final){
  try{
   const url=await picked({picture:{files:[]}},o.design)
   viewSite(o.design,Number(t.dataset.sample??o.design.layout),url,t.dataset.final==='download')
   if(t.dataset.final&&!db.admin){
    await api({action:'opened',token:crypto.randomUUID(),id:o.receipt,version:o.version});o.version++
   }
  }catch(err){msg.textContent=err.message}
  return
 }
 if(t.dataset.cardback){
  const amount=Number(t.dataset.cardback)
  if(busy||!confirm(o.shop+' · 카드 결제 '+won(amount)+'을 취소할까요? 취소하면 되돌릴 수 없고, 담당 직원의 인센티브도 차감됩니다.'))return
  busy=true;t.disabled=true;msg.textContent=''
  try{const r=await fetch('/api/pay',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'refund',id:o.receipt,amount,bill:t.dataset.bill})}),d=await r.json();if(!r.ok||d.error)throw Error(d.error||'카드 취소를 확인하지 못했습니다.');await load();msg.textContent='카드 결제를 취소했습니다.'}
  catch(err){msg.textContent=err.message;t.disabled=false}finally{busy=false}
  return
 }
 if(e.target.matches('[data-pdf]'))return download(o).catch(err=>msg.textContent=err.message)
 if(e.target.matches('[data-print]')){
  sheet.innerHTML='<h2>구조픽 · '+(o.accepted?'계약 확인서':'견적서')+'</h2><p>'+h(o.receipt)+'<br>'+h(o.shop)+' · '+o.service+'<br>'+date(o.quote.date)+'</p><h3>'+won(o.quote.price)+'</h3><p style="white-space:pre-line">'+h(o.quote.terms)+'</p><p>'+(o.profile?'직접 편집':'수정 '+o.quote.limit+'회')+'</p>'+(o.accepted?'<p>'+h(o.email)+' · 동의 '+date(o.accepted)+'</p>':'')+'<button onclick="print()">인쇄 / PDF 저장</button> <button onclick="this.closest(\'dialog\').close()">닫기</button>'
  sheet.showModal()
 }
 if(!db.admin&&o.delivery&&e.target.href===o.delivery)api({action:'opened',token:crypto.randomUUID(),id:o.receipt,version:o.version}).then(()=>{o.version++;o.log.push({label:"납품 링크 열기",by:"고객",date:new Date().toISOString()})}).catch(()=>{msg.textContent='열람 기록을 갱신하려면 새로고침하세요.'})
}
setInterval(async()=>{
 if(document.hidden||busy||!db)return
 try{
  const next=await api({action:'list',month:metricMonth||undefined})
  if(!busy&&next.rows.some(o=>!db.rows.some(x=>x.receipt===o.receipt&&x.version===o.version)))msg.textContent='새 진행 내역이 있습니다. 작성 중인 내용을 확인한 뒤 새로고침하세요.'
 }catch{}
},30000)
$('#refresh').onclick=()=>load().catch(e=>msg.textContent=e.message)
$('#refresh').onclick()
})()
