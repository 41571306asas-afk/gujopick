// 총관리자 화면: 고객별 홈페이지. 누가 무엇을 만들었는지, 문의와 주문, 매출이 어떤지 보고, 그 고객의 관리 화면을 보기 전용으로 연다.
import {$,$$,h,ask,toast,api as call} from './kit.mjs'
import {DEMO,Q,sample} from './people-sample.mjs'
import {label} from './shop.mjs'
import {span} from '../price.mjs'
const STEP={paid:['결제 완료','on'],free:['무료 공개 중','on'],wait:['입금 대기','wait'],end:['무료 공개 끝남','off'],draft:['작성 중','']}
const day=t=>new Date(t).toLocaleDateString('ko-KR',{year:'numeric',month:'long',day:'numeric'}),num=n=>Number(n||0).toLocaleString('ko-KR')
const ago=t=>{const m=Math.max(0,Math.round((Date.now()-Date.parse(t))/60000));return m<1?'방금':m<60?m+'분 전':m<1440?Math.floor(m/60)+'시간 전':m<43200?Math.floor(m/1440)+'일 전':day(t)}
const chip=(k,n)=>`<span class="ppl-c ${STEP[k][1]}">${STEP[k][0]}${n?' '+n:''}</span>`,who=p=>h(p.email||'이메일 없는 계정')+(p.me?' <small>(내 계정)</small>':'')
const api=DEMO?sample:call,NOTE=DEMO?'<p class="ppl-x"><b>예시 화면입니다.</b> 고객과 숫자는 모두 지어낸 것이고 실제 고객이 아닙니다.</p>':''
// 이 화면은 admin.gujo.me 에서 열리고 로그인은 gujo.me 에 남는다. 사진은 gujo.me 주소로 불러야 막히지 않는다.
const PIC=(/\.gujo\.me$/.test(location.hostname)?'https://gujo.me':'')+'/api/studio?id='
let find='',step=''
const fail=(app,bar,e)=>{app.innerHTML=bar('고객별 홈페이지')+`<main class="page box"><h1>${e.status===401?'관리자 로그인이 필요합니다':'열 수 없습니다'}</h1><p>${h(e.message)}</p>${e.status===401?'<p><a class="btnlike" href="/#/login">로그인</a></p>':''}</main>`}
const won=n=>(n<0?'-':'')+num(Math.abs(n))+'원',time=t=>new Date(t).toLocaleString('ko-KR',{month:'long',day:'numeric',hour:'2-digit',minute:'2-digit'}),cards=L=>'<dl class="ppl-t">'+L.map(([a,b,c])=>`<div><dt>${a}</dt><dd>${b}</dd>${c?`<small>${c}</small>`:''}</div>`).join('')+'</dl>'
export async function peoplePage(app,bar){
 let people;try{({people}=await api('own.list'))}catch(e){return fail(app,bar,e)}
 const has=k=>people.filter(p=>p.count[k]).length,sites=people.reduce((a,p)=>a+p.n,0),sum=f=>people.reduce((a,p)=>a+f(p),0)
 app.innerHTML=bar('고객별 홈페이지')+`<main class="page ppl">${NOTE}<h1>고객별 홈페이지</h1><p>고객을 누르면 홈페이지, 문의함, 주문내역, 매출을 볼 수 있습니다.</p>
 ${people.length?cards([['만든 사람',num(people.length)+'명','홈페이지 '+num(sites)+'개'],['고객 매출 이번 달',won(sum(p=>p.sold.month)),'누적 '+won(sum(p=>p.sold.all))],['구조픽 매출 이번 달',won(sum(p=>p.fee.month)),'누적 '+won(sum(p=>p.fee.all))]]):''}
 <div class="tools"><input type="search" placeholder="이메일이나 업체 이름으로 찾기" aria-label="고객 찾기" value="${h(find)}"></div>
 <div class="chips" role="group" aria-label="상태로 고르기"><button type="button" data-s="">전체 ${people.length}</button>${Object.keys(STEP).filter(has).map(k=>`<button type="button" data-s="${k}">${STEP[k][0]} ${has(k)}</button>`).join('')}</div><ul class="ppl-l"></ul></main>`
 if(step&&!has(step))step=''
 const draw=()=>{
  const q=find.trim().toLowerCase(),L=people.filter(p=>(!step||p.count[step])&&(!q||[p.email,...p.shops].join(' ').toLowerCase().includes(q)))
  $$('[data-s]',app).forEach(b=>b.setAttribute('aria-pressed',b.dataset.s===step))
  $('.ppl-l').innerHTML=L.map(p=>`<li><a href="#/person/${h(p.key)}"><span class="ppl-m"><b>${who(p)}${p.partner?' <em class="ppl-c on">파트너</em>':''}</b><span>${h(p.shops.slice(0,3).join(', ')||'업체 이름 없음')}${p.shops.length>3?' 외 '+(p.shops.length-3)+'곳':''}</span><small>홈페이지 ${p.n}개 · 마지막 작업 ${ago(p.last)}</small>${p.sold.all||p.fee.all||p.fee.wait?`<small>${[p.sold.all?'고객 매출 '+won(p.sold.all):'',p.fee.all?'구조픽에 낸 돈 '+won(p.fee.all):'',p.fee.wait?'입금 대기 '+won(p.fee.wait):''].filter(Boolean).join(' · ')}</small>`:''}</span><span class="ppl-s">${Object.keys(STEP).filter(k=>p.count[k]).map(k=>chip(k,p.count[k]>1?p.count[k]:'')).join('')}</span></a></li>`).join('')||`<li class="ppl-0">${people.length?'찾는 고객이 없습니다.':'아직 홈페이지를 만든 고객이 없습니다.'}</li>`
 }
 draw();$('.tools input').oninput=e=>{find=e.target.value;draw()};$('.chips').onclick=e=>{const b=e.target.closest('[data-s]');if(b){step=b.dataset.s;draw()}}
}
// ---- 고객 한 사람
const TABS=[['sites','홈페이지'],['leads','문의함'],['orders','주문·예약'],['money','매출']]
const badge=(t,c='')=>`<span class="ppl-c ${c}">${t}</span>`
const BOOK={requested:['확정 기다림','wait'],confirmed:['예약 확정','on'],completed:['이용 완료','on'],cancelled:['취소','off']}
const none=t=>`<p class="ppl-0">${t}</p>`
function sitesTab({sites}){
 const link=o=>o?.open&&(o.domain||o.publicKey||o.key)&&(o.domain?'https://'+o.domain+'/':'/site/'+(o.publicKey||o.key)),left=o=>o?.open&&!o.paid&&o.until?' · '+span(Date.parse(o.until)-Date.parse(o.now))+' 남음':''
 return sites.map(s=>{const L=link(s.order);return `<article class="ppl-a"><header><h2>${h(s.shop||'이름 없는 홈페이지')}</h2>${chip(s.step)}</header><p>${h(s.industry)} · ${h(s.tpl.title)} · ${won(s.order?.price||s.price)}${left(s.order)}</p>
 <dl><div><dt>방문 7일</dt><dd>${num(s.n.v7)}</dd></div><div><dt>방문 30일</dt><dd>${num(s.n.v30)}</dd></div><div><dt>전화 누름 30일</dt><dd>${num(s.n.c30)}</dd></div><div><dt>문의 30일</dt><dd>${num(s.n.l30)}${s.n.fresh?`<small>새 문의 ${s.n.fresh}</small>`:''}</dd></div></dl>
 <small>만든 날 ${day(s.date)} · 마지막 작업 ${ago(s.touched||s.date)} · ${s.published?s.published+'번 게시':'게시한 적 없음'}</small>
 <div class="acts">${s.shut?'<span class="hint">개인정보 처리를 요청한 고객이라 화면을 열 수 없습니다.</span>':`<a class="btnlike sm" href="/maker.html${Q}#/see/${h(s.id)}">홈페이지 수정 화면 보기</a>`}${L?`<a class="btnlike sm sub" href="${h(L)}" target="_blank" rel="noopener">공개된 홈페이지</a>`:''}</div></article>`}).join('')+'<p class="hint">모두 보기 전용이라 눌러도 고객 홈페이지가 바뀌지 않습니다.</p>'
}
async function leadsTab(d,key){
 const {rows}=await api('own.leads',{key});if(!rows.length)return none('받은 문의가 없습니다.')
 return rows.map(r=>`<article class="lead ppl-a"><header><h2>${h(r.name)}</h2>${badge(h(r.status),r.status==='신규'?'wait':r.status==='완료'?'on':'')}</header><p>${h(r.shop||'이름 없는 홈페이지')} · ${time(r.at)}</p><p><a href="tel:${h(r.phone.replace(/[^\d+]/g,''))}">${h(r.phone)}</a></p>${r.item||r.answers.length?`<dl>${[['품목',r.item],...r.answers].filter(x=>x[1]).map(([k,v])=>`<dt>${h(k)}</dt><dd>${h(v)}</dd>`).join('')}</dl>`:''}<p class="ppl-w">${h(r.message)}</p>${r.photos?.length?`<div class="ph">${r.photos.map(k=>`<a href="${PIC+h(k)}" target="_blank" rel="noopener"><img src="${PIC+h(k)}" alt="문의 사진"></a>`).join('')}</div>`:''}</article>`).join('')+'<p class="hint">분쟁을 돕거나 문의를 처리할 때만 확인해 주세요. 연 시각이 기록에 남습니다. 처리 상태는 고객만 바꿀 수 있고, 90일이 지난 문의는 지워집니다.</p>'
}
const phone=v=>String(v||'').replace(/^(01\d|02|0\d\d)(\d{3,4})(\d{4})$/,'$1-$2-$3'),dial=v=>v?`<a href="tel:${h(String(v).replace(/[^\d+]/g,''))}">${h(phone(v))}</a>`:''
const mark=r=>r.claim?badge(h(label(r)),'wait'):r.paid&&r.refunded>=r.total?badge('전액 환불','off'):r.state==='cancelled'?badge('취소됨','off'):r.state==='asked'?badge('결제 전'):badge(h(label(r)),r.refunded?'wait':'on')
async function ordersTab(d,key){
 const {orders,books}=await api('own.trade',{key}),off=orders.filter(r=>r.state==='cancelled').length
 setTimeout(()=>$$('.ppl-v details[data-o]').forEach(x=>x.ontoggle=async()=>{
  if(!x.open||x.dataset.done)return;x.dataset.done=1;const box=$('div',x);try{const o=await api('own.order',{id:x.dataset.o})
   box.innerHTML=`<ul>${o.lines.map(l=>`<li>${h(l.n)}${l.o?' ('+h(l.o)+')':''}${l.q>1?' '+l.q+'개':''} · ${won(l.p*l.q)}</li>`).join('')}</ul><p>주문한 분 ${h(o.buyer?.n||'')} ${dial(o.buyer?.p)}${o.receiver&&o.receiver!==o.buyer?.n?'<br>받는 분 '+h(o.receiver):''}</p>${o.claim?`<p class="ppl-r"><b>손님이 취소를 요청했습니다</b> ${time(o.claim.at)}<br>${h(o.claim.reason)}</p>`:''}${o.refunds.map(r=>`<p class="ppl-r"><b>환불 ${won(r.amount)}</b> ${time(r.at)}</p>`).join('')}${o.ask?`<p>요청 사항 ${h(o.ask)}</p>`:''}${o.pay?`<p>${h([o.pay.method,o.pay.name].filter(Boolean).join(' · '))} · ${time(o.pay.at)} 결제</p>`:''}${o.track?`<p>${h(o.track.co)} ${h(o.track.no)}</p>`:''}<p><small>처리 기록</small></p><ul>${o.log.slice().reverse().map(l=>`<li>${time(l.at)} · ${h(l.by)} · ${h(l.t)}</li>`).join('')}</ul>${DEMO?'':`<p><a href="/maker.html#/shop/${h(x.dataset.site)}">주문 관리 화면에서 직접 처리하기</a></p>`}`}catch(e){delete x.dataset.done;box.textContent=e.message}
 }))
 return `<h2 class="ppl-h">주문 ${num(orders.length)}건${off?' (취소 '+num(off)+'건 포함)':''}</h2>`+(orders.map(r=>`<article class="ppl-a"><header><h2>${h(r.n||'상품')}${r.c>1?' 외 '+(r.c-1)+'건':''}</h2>${mark(r)}</header><p><b>${won(r.total)}</b>${r.refunded?' · 환불 '+won(r.refunded):''}${r.shop?' · '+h(r.shop):''}</p><small>${h(r.who)} · ${r.a?h(r.a)+' ~ '+h(r.b)+' · ':''}${time(r.at)} 주문</small><details class="ppl-d" data-o="${h(r.id)}" data-site="${h(r.site)}"><summary>자세히 보기</summary><div>불러오는 중입니다.</div></details></article>`).join('')||none('받은 주문이 없습니다.'))
 +(books.length?`<h2 class="ppl-h">날짜 예약 ${num(books.length)}건</h2>`+books.map(r=>{const [t,c]=BOOK[r.status]||[r.status,''];return `<article class="ppl-a"><header><h2>${h(r.label)}</h2>${badge(t,c)}</header><p><b>${h(r.date)}${r.time?' '+h(r.time):''}${r.checkout?' ~ '+h(r.checkout):''}</b> · ${won(r.amount)}${r.shop?' · '+h(r.shop):''}</p>${r.contact?`<p>연락처 ${h(r.contact)}</p>`:''}<small>${time(r.created)} 신청</small></article>`}).join('')+'<p class="hint">날짜 예약 금액은 손님이 낸 돈이 아니라 예약할 때 안내한 금액입니다.</p>':'')
}
function moneyTab({shop,book,fee}){
 const T=(head,rows)=>`<div class="ppl-tb"><table><thead><tr>${head.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map((x,i)=>i?`<td>${x}</td>`:`<th>${x}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`
 const t=shop.total,cut=x=>x.fee+x.vat+x.pg,B=[['확정 기다림',book.wait],['예약 확정',book.on],['이용 완료',book.done],['취소',book.off]]
 return `<h2 class="ppl-h">고객이 손님에게 판 금액</h2>`+cards([['결제',won(t.gross),num(t.paid)+'건'],['환불',won(t.refunds)],['수수료',won(cut(t)),t.paid?'구조픽 '+won(t.fee)+', 부가세 '+won(t.vat)+(t.pg?', 카드사 '+won(t.pg):''):''],['수수료 뺀 금액',won(t.due),t.bank?'통장으로 바로 받은 '+won(t.bank)+' 포함':'정산 완료 '+won(t.out)]])
 +(shop.months.length?T(['달','결제','환불','수수료','받는 돈'],shop.months.map(m=>[h(m.month.replace('-','.')),num(m.gross),num(m.refunds),num(cut(m)),num(m.due)]))+'<p class="hint">주문한 달 기준이고 단위는 원입니다.</p>':none('아직 결제된 주문이 없습니다.'))
 +(t.asked?`<p class="hint">결제 전인 주문 ${num(t.asked)}건은 매출에 넣지 않았습니다.</p>`:'')
 +(B.some(([,b])=>b.n)?`<h2 class="ppl-h">날짜 예약</h2>`+cards(B.map(([k,b])=>[k,num(b.n)+'건',b.n?won(b.won):'']))+'<p class="hint">안내한 금액이고 실제로 받았는지는 확인되지 않아 매출에 넣지 않았습니다.</p>':'')
 +`<h2 class="ppl-h">고객이 구조픽에 낸 돈</h2>`+cards([['누적',won(fee.all),'환불을 뺀 금액'],['이번 달',won(fee.month)],['입금 대기',won(fee.wait)]])+(fee.rows.length?T(['내용','금액','날짜'],fee.rows.map(r=>[h(r.what)+(r.shop||r.how?`<small>${h([r.shop,r.how].filter(Boolean).join(' · '))}</small>`:''),won(r.won),r.at?day(r.at):'날짜 없음'])):none('아직 결제한 내역이 없습니다.'))
 +fee.plans.map(p=>`<p class="hint">${h(p.name||'월 관리')} ${p.shop?h(p.shop)+' · ':''}매달 ${won(p.price)} · ${h(p.end)}까지${p.stop?' · 해지 예정':p.auto?' · 카드 자동결제':''}</p>`).join('')
}
export async function personPage(app,bar,key,tab){
 let d;const now=location.hash;try{d=await api('own.person',{key})}catch(e){return fail(app,bar,e)}
 if(location.hash!==now)return;const {person:p,sites,fee,shop,book,logs}=d,fresh=sites.reduce((n,s)=>n+s.n.fresh,0),at=TABS.some(t=>t[0]===tab)?tab:'sites',t=shop.total,M=new Date(Date.now()+32400000).toISOString().slice(0,7),mon=shop.months.find(m=>m.month===M),near=book.wait.n+book.on.n+book.done.n
 app.innerHTML=bar('고객별 홈페이지')+`<main class="page ppl one">${NOTE}<p class="ppl-b"><a href="#/people">← 고객 목록</a></p><h1>${who(p)}${p.partner?' <em class="ppl-c on">파트너</em>':''}</h1><p>처음 만든 날 ${day(p.first)} · 마지막 작업 ${ago(p.last)} · 문의 알림 받는 기기 ${p.bells}대</p>
 ${sites.every(s=>s.shut)?'':`<p class="ppl-go"><a class="btnlike" href="/maker.html${Q}#/boss/${h(key)}">사장님 관리페이지 보기</a> <button type="button" class="btnlike sub" data-mate>${p.partner?'파트너에서 빼기':'파트너로 정하기'}</button></p>`}
 ${cards([['고객 매출 이번 달',won(mon?mon.gross-mon.refunds:0),'누적 '+won(t.gross-t.refunds)],['주문',num(t.orders)+'건',t.claims?'취소·반품 요청 '+num(t.claims)+'건':t.todo?'처리할 주문 '+num(t.todo)+'건':near?'날짜 예약 '+num(near)+'건':''],['새 문의',num(fresh)+'건'],['구조픽에 낸 돈',won(fee.all),fee.wait?'입금 대기 '+won(fee.wait):'']])}
 <nav class="ppl-n" aria-label="고객 정보">${TABS.map(([k,l])=>`<a href="#/person/${h(key)}/${k}" ${k===at?'aria-current="page"':''}>${l}${k==='leads'&&fresh?`<em aria-label="새 문의 ${fresh}건">${fresh}</em>`:''}</a>`).join('')}</nav><section class="ppl-v"><p class="ppl-0">불러오는 중입니다.</p></section>
 ${logs.length?`<details class="ppl-g"><summary>관리자가 열어 본 기록</summary><ul>${logs.map(x=>`<li>${time(x.at)} · ${x.what==='leads'?'문의함':x.what==='trade'?'주문·예약':x.what==='home'?'사장님 관리페이지':'관리 화면'}${x.shop?' · '+h(x.shop):''}</li>`).join('')}</ul></details>`:''}</main>`
 $('[data-mate]',app)?.addEventListener('click',async e=>{
  const on=!p.partner,b=e.target;if(!await ask(on?'이 고객을 파트너로 정할까요?':'파트너에서 뺄까요?',on?'전용 링크와 사장님에게 넘기기 단추가 생기고, 결제마다 적립됩니다. 정산은 영업·정산 화면의 파트너에서 봅니다.':'링크와 넘기기 단추가 꺼지고 내일부터의 결제는 적립하지 않습니다. 쌓인 금액은 그대로 정산합니다.',on?'파트너로 정하기':'빼기'))return
  b.disabled=true;try{await api('own.partner',{key,on});toast(on?'파트너로 정했습니다.':'파트너에서 뺐습니다.');if(DEMO){p.partner=on;b.textContent=on?'파트너에서 빼기':'파트너로 정하기';b.disabled=false}else personPage(app,bar,key,tab)}catch(x){b.disabled=false;toast(x.message)}
 })
 const box=$('.ppl-v');let html;try{html=await ({sites:sitesTab,leads:leadsTab,orders:ordersTab,money:moneyTab})[at](d,key)}catch(e){html=none(h(e.message))}
 if(box.isConnected)box.innerHTML=html
}
