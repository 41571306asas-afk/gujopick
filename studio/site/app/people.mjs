// 총관리자 화면: 고객별 홈페이지. 누가 무엇을 만들었는지 보고, 그 고객의 관리 화면을 보기 전용으로 연다.
import {$,$$,h,api as call} from './kit.mjs'
import {DEMO,Q,sample} from './people-sample.mjs'
import {span,won} from '../price.mjs'
const STEP={paid:['결제 완료','on'],free:['무료 공개 중','on'],wait:['입금 대기','wait'],end:['무료 공개 끝남','off'],draft:['작성 중','']}
const day=t=>new Date(t).toLocaleDateString('ko-KR',{year:'numeric',month:'long',day:'numeric'}),num=n=>Number(n||0).toLocaleString('ko-KR')
const ago=t=>{const m=Math.max(0,Math.round((Date.now()-Date.parse(t))/60000));return m<1?'방금':m<60?m+'분 전':m<1440?Math.floor(m/60)+'시간 전':m<43200?Math.floor(m/1440)+'일 전':day(t)}
const chip=(k,n)=>`<span class="ppl-c ${STEP[k][1]}">${STEP[k][0]}${n?' '+n:''}</span>`,who=p=>h(p.email||'이메일 없는 계정')+(p.me?' <small>(내 계정)</small>':'')
const api=DEMO?sample:call,NOTE=DEMO?'<p class="ppl-x"><b>예시 화면입니다.</b> 고객과 숫자는 모두 지어낸 것이고 실제 고객이 아닙니다.</p>':''
let find='',step=''
const fail=(app,bar,e)=>{app.innerHTML=bar('고객별 홈페이지')+`<main class="page box"><h1>${e.status===401?'관리자 로그인이 필요합니다':'열 수 없습니다'}</h1><p>${h(e.message)}</p>${e.status===401?'<p><a class="btnlike" href="/#/login">로그인</a></p>':''}</main>`}
export async function peoplePage(app,bar){
 let people;try{({people}=await api('own.list'))}catch(e){return fail(app,bar,e)}
 const has=k=>people.filter(p=>p.count[k]).length,sites=people.reduce((a,p)=>a+p.n,0)
 app.innerHTML=bar('고객별 홈페이지')+`<main class="page ppl">${NOTE}<h1>고객별 홈페이지</h1><p>홈페이지를 만든 사람 ${num(people.length)}명, 홈페이지 ${num(sites)}개입니다. 고객을 누르면 그 사람의 관리 화면을 볼 수 있습니다.</p>
 <div class="tools"><input type="search" placeholder="이메일이나 업체 이름으로 찾기" aria-label="고객 찾기" value="${h(find)}"></div>
 <div class="chips" role="group" aria-label="상태로 고르기"><button type="button" data-s="">전체 ${people.length}</button>${Object.keys(STEP).filter(has).map(k=>`<button type="button" data-s="${k}">${STEP[k][0]} ${has(k)}</button>`).join('')}</div><ul class="ppl-l"></ul></main>`
 if(step&&!has(step))step=''
 const draw=()=>{
  const q=find.trim().toLowerCase(),L=people.filter(p=>(!step||p.count[step])&&(!q||[p.email,...p.shops].join(' ').toLowerCase().includes(q)))
  $$('[data-s]',app).forEach(b=>b.setAttribute('aria-pressed',b.dataset.s===step))
  $('.ppl-l').innerHTML=L.map(p=>`<li><a href="#/person/${h(p.key)}"><span class="ppl-m"><b>${who(p)}</b><span>${h(p.shops.slice(0,3).join(', ')||'업체 이름 없음')}${p.shops.length>3?' 외 '+(p.shops.length-3)+'곳':''}</span><small>홈페이지 ${p.n}개 · 마지막 작업 ${ago(p.last)}</small></span><span class="ppl-s">${Object.keys(STEP).filter(k=>p.count[k]).map(k=>chip(k,p.count[k]>1?p.count[k]:'')).join('')}</span></a></li>`).join('')||`<li class="ppl-0">${people.length?'찾는 고객이 없습니다.':'아직 홈페이지를 만든 고객이 없습니다.'}</li>`
 }
 draw();$('.tools input').oninput=e=>{find=e.target.value;draw()};$('.chips').onclick=e=>{const b=e.target.closest('[data-s]');if(b){step=b.dataset.s;draw()}}
}
export async function personPage(app,bar,key){
 let d;try{d=await api('own.person',{key})}catch(e){return fail(app,bar,e)}
 const {person:p,sites}=d,link=o=>o?.open&&(o.domain||o.publicKey||o.key)&&(o.domain?'https://'+o.domain+'/':'/site/'+(o.publicKey||o.key)),left=o=>o?.open&&!o.paid&&o.until?' · '+span(Date.parse(o.until)-Date.parse(o.now))+' 남음':''
 app.innerHTML=bar('고객별 홈페이지')+`<main class="page ppl one">${NOTE}<p class="ppl-b"><a href="#/people">← 고객 목록</a></p><h1>${who(p)}</h1><p>처음 만든 날 ${day(p.first)} · 마지막 작업 ${ago(p.last)} · 문의 알림 받는 기기 ${p.bells}대</p>
 ${sites.map(s=>{const L=link(s.order);return `<article class="ppl-a"><header><h2>${h(s.shop||'이름 없는 홈페이지')}</h2>${chip(s.step)}</header><p>${h(s.industry)} · ${h(s.tpl.title)} · ${won(s.order?.price||s.price)}${left(s.order)}</p>
 <dl><div><dt>방문 7일</dt><dd>${num(s.n.v7)}</dd></div><div><dt>방문 30일</dt><dd>${num(s.n.v30)}</dd></div><div><dt>전화 누름 30일</dt><dd>${num(s.n.c30)}</dd></div><div><dt>문의 30일</dt><dd>${num(s.n.l30)}${s.n.fresh?`<small>새 문의 ${s.n.fresh}</small>`:''}</dd></div></dl>
 <small>만든 날 ${day(s.date)} · 마지막 작업 ${ago(s.touched||s.date)} · ${s.published?s.published+'번 게시':'게시한 적 없음'}</small>
 <div class="acts">${s.shut?'<span class="hint">개인정보 처리를 요청한 고객이라 화면을 열 수 없습니다.</span>':`<a class="btnlike sm" href="/maker.html${Q}#/see/${h(s.id)}">관리 화면 보기</a>`}${L?`<a class="btnlike sm sub" href="${h(L)}" target="_blank" rel="noopener">공개된 홈페이지</a>`:''}</div></article>`}).join('')}
 <p class="hint">관리 화면은 보기 전용이라 고객 홈페이지가 바뀌지 않습니다. 손님이 남긴 문의는 건수만 보이고 이름과 연락처는 나오지 않습니다. 언제 열어 보았는지는 기록에 남습니다.</p></main>`
}
