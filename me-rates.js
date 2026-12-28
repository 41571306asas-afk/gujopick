// 요금 스위치 상태를 읽어 화면 문구를 바꾼다. 꺼져 있으면 아무것도 바꾸지 않는다.
// 금액과 수수료율은 여기에 적지 않는다. 관리자가 켰을 때만 서버가 내려준다.
(function(){
 const off={plan:false,fee:false},won=n=>Number(n).toLocaleString('ko-KR')+'원'
 const cap=n=>{n=Number(n);const e=Math.floor(n/1e8),m=Math.round(n%1e8/1e4);return [e?e.toLocaleString('ko-KR')+'억':'',m?m.toLocaleString('ko-KR')+'만':''].filter(Boolean).join(' ')+' 원'}
 const pct=b=>(b/100).toLocaleString('ko-KR')+'%'
 const get=(r,id)=>r.plans.find(p=>p.id===id)
 const many=(v,u)=>v==null?'무제한':Number(v).toLocaleString('ko-KR')+u
 const cost=p=>'월 '+won(p.won)
 const T={
  most:r=>r.plan&&String(Math.max(...r.plans.map(p=>p.pages))),
  mostName:r=>r.plan&&'한 계정에 담는 페이지, 최대',
  sell:r=>r.fee&&'내 결제 링크를 연결하거나 구조픽 결제로 받아요. 수수료는 <a href="/me/pricing#fee">요금 안내</a>에 있어요.',
  acts:r=>r.plan&&'만지는 연출 14종은 PREMIUM이에요. 꾸미고 미리 보는 건 누구나 할 수 있어요.',
  free:r=>r.plan&&'네, FREE로 시작하면 0원이에요. 페이지 '+many(get(r,'free').pages,'개')+', 이메일 한 달 '+many(get(r,'free').mails,'건')+', 방문 통계 '+many(get(r,'free').days,'일')+'까지 쓸 수 있어요. 더 필요하면 '+r.plans.filter(p=>p.won).map(p=>p.name+' '+cost(p)).join(', ')+'으로 올릴 수 있어요. 동의 없이 결제되는 일은 없어요.',
  paid:r=>r.fee&&'내 결제 링크를 연결하면 대금을 직접 받아요. 구조픽 결제로 받은 금액에는 누적 거래액에 따라 '+pct(r.fees[0].bps)+'에서 '+pct(r.fees.at(-1).bps)+'까지 판매 수수료가 붙어요. PG 수수료는 따로예요.',
  pages:r=>r.plan&&r.plans.map(p=>p.name+' '+p.pages+'개').join(', ')+'까지 만들 수 있어요. 가게와 개인 계정, 행사 안내를 따로 나눠 쓰기 좋아요.',
  zero:r=>r.plan&&'시작은',
  note:r=>r.plan&&r.plans.filter(p=>p.won).map(p=>p.name+' '+cost(p)).join('<br>')+'<br><a href="/me/pricing">요금제 비교하기</a>',
  own:r=>r.plan&&String(get(r,'free').pages),
  stat:r=>r.plan&&many(get(r,'free').days,'일'),
  only0:r=>r.plan&&null, // 요금제를 켜면 0원이 아니게 되는 줄
  only0fee:r=>r.fee&&null
 }
 function apply(r,root=document){for(const e of root.querySelectorAll('[data-rate]')){const v=T[e.dataset.rate]?.(r);if(v===false||v===undefined)continue;if(v===null)e.hidden=true;else e.innerHTML=v}}
 function plans(r){
  const rows=p=>[['페이지',many(p.pages,'개')],['자동 DM','무제한'],['문의 알림톡','무제한'],['이메일',p.mails==null?'무제한':'한 달 '+many(p.mails,'건')],['데이터',many(p.days,'일')],...(p.act?[['만지는 연출','14종']]:[])]
  return '<div class="priceGrid rate3">'+r.plans.map(p=>'<div class="price'+(p.id==='premium'?' hot':'')+'" id="'+p.id+'"><small class="eyebrow">'+p.name+'</small><div class="amt">'+(p.won?'<small>월</small> ':'')+won(p.won)+'</div><dl>'+rows(p).map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')+'</dl>'+(p.won?'<a class="btn'+(p.id==='premium'?'':' ghost')+'" href="mailto:hello@gujopick.com?subject='+encodeURIComponent('구조픽 ME '+p.name+' 신청')+'">'+p.name+' 신청하기</a>':'<a class="btn ghost" href="/me/editor?start=1">무료로 시작하기</a>')+'</div>').join('')+'</div>'+
  '<p class="note rateNote">블록 62종, 개인 도메인, 주문·예약 접수, 팀원 권한, QR 코드는 모든 요금제에 들어 있어요.<br>데이터는 방문 통계를 볼 수 있는 기간이에요. 고객이 남긴 접수 내역은 개인정보라 요금제와 상관없이 30일 뒤에 지워요.<br>자동 DM은 인스타그램 계정, 알림톡은 SOLAPI 계정을 연결해서 써요. 알림톡 발송비는 연결한 계정에서 나가요.</p>'
 }
 function fees(r){
  let from=0
  return '<div id="fee" class="rateFee"><h2>판매 수수료</h2><p>구조픽 결제로 받은 누적 거래액 기준이에요. 많이 팔수록 낮아져요.</p><table><thead><tr><th scope="col">누적 거래액</th><th scope="col">구조픽 수수료</th></tr></thead><tbody>'+r.fees.map(f=>{const t=!from?cap(f.upto)+' 이하':f.upto?cap(from)+' 초과~'+cap(f.upto):cap(from)+' 초과';from=f.upto;return '<tr><th scope="row">'+t+'</th><td>'+pct(f.bps)+'</td></tr>'}).join('')+'</tbody></table><p class="note">구간을 넘은 금액부터 낮은 수수료를 적용해요. 환불하면 수수료도 돌려드려요. PG 수수료와 부가세는 별도예요. 내 결제 링크로 직접 받은 돈에는 수수료가 없어요.</p></div>'
 }
 const load=fetch('/api/me?rates=1',{headers:{Accept:'application/json'}}).then(r=>r.ok?r.json():off).then(r=>({plan:r.plan===true&&Array.isArray(r.plans),fee:r.fee===true&&Array.isArray(r.fees),plans:r.plans,fees:r.fees})).catch(()=>off)
 window.GP_RATES={load,apply,plans,fees,won,cap,pct}
 const go=()=>load.then(r=>{if(r.plan||r.fee)apply(r)})
 document.readyState==='loading'?document.addEventListener('DOMContentLoaded',go):go()
})()
