// 사진 메뉴의 용량 막대와 용량 플랜 창. 금액과 사용량은 모두 서버가 정하고 여기서는 보여 주기만 한다.
import {$,h,dialog,toast,ask} from './kit.mjs'
import {PLANS,PAID,GB,size} from '../plans.mjs'
const won=n=>n.toLocaleString('ko-KR')+'원',day=v=>{const [,m,d]=v.split('-').map(Number);return m+'월 '+d+'일'}
// 사진 한 장을 2.5MB로 넉넉히 잡은 장수. 실제로는 더 많이 들어간다
const shots=gb=>'사진 약 '+(Math.floor(gb*1024/2.5/100)*100).toLocaleString('ko-KR')+'장'
export function roomBar(r){
 if(!r)return ''
 const p=Math.min(100,r.used/r.cap*100),say=r.full?'용량을 다 썼습니다. 새 사진을 올리려면 쓰지 않는 사진을 빼거나 용량을 늘려 주세요.':r.near?'사진 자리가 거의 찼습니다. 미리 용량을 늘려 두면 끊기지 않습니다.':''
 return `<div class="room ${r.full?'full':r.near?'near':''}"><div class="room-t"><b>${size(r.used)} / ${size(r.cap)}</b><button type="button" class="link" data-room>${r.tier==='base'?'용량 늘리기':'플랜 관리'}</button></div><div class="room-b" role="img" aria-label="용량 ${Math.round(p)}퍼센트 사용"><i style="width:${p?Math.max(1.5,p):0}%"></i></div>${say?`<p>${say}</p>`:''}</div>`
}
// api(action,data): 편집기의 /api/projects 호출. card: 카드 결제가 켜져 있는지, settle: 저장 중인 내용을 마저 저장
export function planDialog(r,{api,card,settle,shop,reload}){
 const mine=r.tier,rows=PAID.map(k=>{const p=PLANS[k],now=k===mine,next=k===r.next;return `<label class="plan ${now?'now':''}"><input type="radio" name="tier" value="${k}" ${now?(r.auto?'':'checked'):k==='p15'&&mine==='base'?'checked':''}><span><b>${p.label}</b><small>${shots(p.gb)}</small></span><span class="plan-w"><b>월 ${won(p.price)}</b>${now?'<small>이용 중</small>':next?'<small>'+day(r.end)+'부터</small>':''}</span></label>`}).join('')
 const state=mine==='base'?`지금은 기본 ${PLANS.base.gb}GB를 쓰고 있습니다.`:`${PLANS[mine].label} 플랜을 ${day(r.end)}까지 쓸 수 있습니다.${r.auto?' 그날 자동으로 결제됩니다.':' 자동결제가 꺼져 있어 그 뒤에는 기본 용량으로 돌아갑니다.'}`
 const d=dialog(`<form class="dlg"><h2>${mine==='base'?'용량 늘리기':'용량 플랜 관리'}</h2><p>${state}</p><div class="plans">${rows}</div><ul class="ck"><li>모든 플랜에서 홈페이지 아래 구조픽 표시가 ${r.film?'빠지고, 직접 찍은 영상을 올릴 수 있습니다':'빠집니다'}.</li>${r.langs===undefined?'':'<li>외국인 손님에게 그 나라 말로 보여 줍니다. 15GB 플랜은 영어, 30GB와 100GB 플랜은 영어, 일본어, 중국어(간체, 번체)입니다.</li>'}${r.talk===undefined?'':'<li>30GB와 100GB 플랜에는 실시간 상담이 들어 있습니다. 손님이 부르면 알림이 오고 상담함에서 바로 답합니다.</li>'}<li>온라인 결제는 기본 용량과 모든 플랜에서 PG사 가입 없이 무료로 붙입니다${card?'':'(지금은 여는 준비 중입니다)'}. 가입비와 월 이용료는 없고, 손님이 결제한 금액에서만 수수료를 뺍니다.</li><li>매달 카드로 자동 결제되고 언제든 해지할 수 있습니다. 해지하면 결제한 날까지 그대로 씁니다.</li><li>기본으로 돌아가도 홈페이지는 그대로 열립니다. ${PLANS.base.gb}GB를 넘으면 새로 올리는 것만 막고, 넘는 사진은 90일 동안 보관합니다.</li></ul><p class="hint" data-say></p>${r.paid?'':'<p class="hint">홈페이지 제작비를 결제하고 정식 운영을 시작하면 신청할 수 있습니다.</p>'}${r.paid&&!card?'<p class="hint">카드 자동결제를 준비하고 있습니다. 준비가 끝나면 여기에서 바로 신청할 수 있습니다.</p>':''}<div class="acts">${mine!=='base'&&r.auto?'<button type="button" class="link" data-stop>해지하기</button>':''}<button type="button" data-close>닫기</button><button class="go" ${r.paid&&card?'':'disabled'}>신청하기</button></div></form>`,'plan-d')
 const f=$('form',d),go=$('.go',f),say=$('[data-say]',f)
 const draw=()=>{const k=f.elements.tier.value,p=PLANS[k];if(!k||k===mine&&!r.next&&r.auto){go.disabled=true;say.textContent='';return}
  go.disabled=!(r.paid&&card);const up=mine!=='base'&&p.price>PLANS[mine].price,down=mine!=='base'&&p.price<PLANS[mine].price
  go.textContent=mine==='base'?`월 ${won(p.price)} 시작하기`:k===mine?(r.next?'지금 플랜 유지하기':'자동결제 다시 켜기'):up?'바로 올리기':'다음 결제부터 바꾸기'
  say.textContent=up?`오늘 ${won(p.price)}을 결제하고 바로 바뀝니다. 남은 기간의 값만큼 이용일을 더해 드립니다.`:down?`${day(r.end)}까지는 지금 플랜을 쓰고, 그날부터 월 ${won(p.price)}으로 바뀝니다.${r.used>p.gb*GB?' 지금 쓰는 사진이 '+size(r.used)+'라서 바뀐 뒤에는 새 사진을 올릴 수 없습니다.':''}`:''}
 f.addEventListener('change',draw);draw()
 f.onsubmit=async e=>{e.preventDefault();const k=f.elements.tier.value,was=go.textContent;go.disabled=true;go.textContent='처리하는 중'
  try{await settle?.().catch(()=>{});const x=await api('hostPlan',{token:crypto.randomUUID(),id:r.order,version:r.version,tier:k,price:PLANS[k].price})
   if(x.card)return location.assign('/checkout.html?plan='+encodeURIComponent(r.order))
   toast(x.done||'바꿨습니다.');d.close();await reload?.()}
  catch(x){toast(x.message);await reload?.().then(n=>{if(n)r.version=n.version}).catch(()=>{});go.disabled=false;go.textContent=was}}
 $('[data-stop]',f)?.addEventListener('click',async()=>{if(!await ask('용량 플랜을 해지할까요?',day(r.end)+'까지는 그대로 쓰고, 그 뒤에는 기본 '+PLANS.base.gb+'GB로 돌아갑니다. 홈페이지는 그대로 열리고, 넘는 사진은 90일 동안 보관합니다.','해지하기'))return
  try{const q=await fetch('/api/pay',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'stopCard',id:r.order})}),j=await q.json();if(!q.ok||j.error)throw Error(j.error||'해지하지 못했습니다.');toast('해지했습니다. '+day(r.end)+'까지 쓸 수 있습니다.');d.close();await reload?.()}catch(x){toast(x.message)}})
 return d
}
