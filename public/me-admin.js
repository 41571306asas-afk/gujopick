// 총관리자용 구조픽 ME 현황과 아이디 조회. 자료는 서버(gp_call)가 총관리자 로그인일 때만 준다.
(()=>{
const app=document.getElementById('app'),$=s=>app.querySelector(s)
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),num=n=>Number(n||0).toLocaleString('ko-KR'),won=n=>num(n)+'원'
const day=v=>v?new Date(v).toLocaleDateString('ko-KR',{timeZone:'Asia/Seoul',year:'numeric',month:'numeric',day:'numeric'}):'',when=v=>v?new Date(v).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',month:'numeric',day:'numeric',hour:'numeric',minute:'2-digit'}):''
const short=v=>{const [,m,d]=v.split('-');return +m+'월 '+ +d+'일'}
const tiers=['무료','플러스','프리미엄'],kinds={inquiry:'문의',application:'신청',reservation:'예약',subscribe:'구독',poll:'투표',goods:'상품',digital:'디지털 상품',vod:'강의',tip:'후원',guest:'방명록'}
const blocks={about:'소개',social:'인스타그램',gallery:'갤러리',link:'링크',text:'본문',title:'제목',photo:'사진',video:'유튜브',line:'구분선',group:'링크 모음',sns:'SNS 모음',imageLink:'사진 링크',slider:'슬라이드',beforeAfter:'전후 비교',contact:'전화·문자',mail:'이메일',kakao:'카카오톡',vcard:'연락처 저장',rich:'서식 글',list:'목록',quote:'인용문',notice:'공지',faq:'자주 묻는 질문',copytext:'복사 버튼',space:'여백',location:'지도',hours:'영업시간',countdown:'카운트다운',calendar:'일정',timeline:'이력',pdfShare:'PDF',globalShop:'해외 판매',tiktok:'TikTok',clips:'영상 모음',musicList:'음악 목록',attachment:'파일',spotify:'Spotify',soundcloud:'SoundCloud',audio:'오디오',vimeo:'Vimeo',movie:'영상',menuList:'메뉴판',statsBox:'숫자 카드',profileCard:'멤버 카드',steps:'진행 과정',storefront:'스마트스토어',membership:'멤버십',sponsor:'스폰서',affiliate:'제휴 링크',fourFrame:'AI 네컷',spinCard:'회전 캐릭터',pageSearch:'페이지 검색'}
const ways={direct:'직접 입력·알 수 없음',instagram:'인스타그램',threads:'스레드',kakao:'카카오톡',google:'구글',naver:'네이버',youtube:'유튜브',share:'공유 링크',other:'기타'}
async function call(op,p={}){
 const r=await fetch('/api/account',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,p})}),d=await r.json().catch(()=>({error:'응답을 읽지 못했어요. 잠시 후 다시 시도해 주세요.'}))
 if(!r.ok||d.error){const e=Error(d.error||'불러오지 못했어요. 잠시 후 다시 시도해 주세요.');e.auth=/총관리자|로그인/.test(e.message);throw e}
 return d
}
const card=(title,body,side='',note='')=>'<section class="card">'+(title?'<div class="hd"><div><h2>'+title+'</h2>'+(note?'<p>'+note+'</p>':'')+'</div>'+side+'</div>':'')+body+'</section>'
const kpi=a=>'<dl class="kpi">'+a.map(([k,v,unit,note])=>'<div><dt>'+k+'</dt><dd>'+num(v)+'<em>'+unit+'</em></dd><small>'+note+'</small></div>').join('')+'</dl>'
const lines=(a,cls='')=>'<dl class="lines '+cls+'">'+a.filter(x=>x&&x[1]!=null&&x[1]!=='').map(([k,v,note,c])=>'<div class="'+(c||'')+'"><dt>'+k+(note?'<small>'+note+'</small>':'')+'</dt><dd>'+v+'</dd></div>').join('')+'</dl>'
const none=t=>'<p class="none">'+t+'</p>'
const bars=(rows,empty)=>rows.length?'<div class="rows">'+rows.map(r=>'<div class="row"><span class="t">'+esc(r.name)+'</span><span class="e"><b>'+num(r.n)+'</b></span><span class="track"><i style="width:'+(100*r.n/rows[0].n).toFixed(1)+'%"></i></span></div>').join('')+'</div>':none(empty)
const inbox=o=>Object.keys(o.kinds).length?'<div class="set">'+Object.entries(o.kinds).sort((a,b)=>b[1]-a[1]).map(([k,n])=>'<span>'+(kinds[k]||esc(k))+'<b>'+num(n)+'</b></span>').join('')+'</div>':none('최근 30일 동안 들어온 접수가 없어요.')
// 날짜별 막대 하나. 누르거나 올리면 그날 숫자가 뜨고, 표로도 볼 수 있다
const chart=(id,series)=>'<div id="'+id+'"><div class="plot"></div><details><summary>표로 보기</summary><div class="scroll"><table><thead><tr><th>날짜</th>'+series.map(s=>'<th>'+s[1]+'</th>').join('')+'</tr></thead><tbody></tbody></table></div></details></div>'
function plot(id,daily,series){
 const box=$('#'+id),host=box.querySelector('.plot')
 box.querySelector('tbody').innerHTML=[...daily].reverse().map(d=>'<tr><td>'+short(d.day)+'</td>'+series.map(s=>'<td>'+num(d[s[0]])+'</td>').join('')+'</tr>').join('')
 const show=([key,name,unit])=>{
  const max=Math.max(1,...daily.map(d=>d[key]))
  host.innerHTML='<div class="cols" role="group" aria-label="최근 30일 '+name+'">'+daily.map(d=>'<button type="button" aria-label="'+short(d.day)+' '+num(d[key])+unit+'"><i style="height:'+(d[key]?Math.max(3,100*d[key]/max):0)+'%"></i></button>').join('')+'</div><div><span>'+short(daily[0].day)+'</span><span>오늘</span></div><span class="tip" aria-hidden="true"></span>'
  const tip=host.querySelector('.tip'),all=[...host.querySelectorAll('.cols button')]
  const at=i=>{all.forEach((b,k)=>b.classList.toggle('on',k===i));const d=daily[i],b=all[i];tip.textContent=short(d.day)+' '+num(d[key])+unit;const half=tip.offsetWidth/2;tip.style.left=Math.max(half,Math.min(host.clientWidth-half,b.offsetLeft+b.offsetWidth/2))+'px'}
  const peak=daily.reduce((m,d,i)=>d[key]>=daily[m][key]?i:m,0),first=daily[peak][key]?peak:daily.length-1
  all.forEach((b,i)=>{b.onpointerenter=b.onfocus=b.onclick=()=>at(i)});host.onpointerleave=()=>at(first);at(first)
 }
 const seg=app.querySelector('[data-seg="'+id+'"]')
 if(seg){seg.innerHTML=series.map((s,i)=>'<button type="button" aria-pressed="'+!i+'">'+s[1]+'</button>').join('');[...seg.children].forEach((b,i)=>b.onclick=()=>{[...seg.children].forEach(x=>x.setAttribute('aria-pressed',x===b));show(series[i])})}
 show(series[0])
}
const seg=id=>'<div class="seg" role="group" aria-label="볼 숫자" data-seg="'+id+'"></div>'
const finder=(v='')=>'<section class="card find"><h2>아이디로 페이지 조회</h2><form><label class="at"><span>gujo.me/</span><input name="q" aria-label="아이디" value="'+esc(v)+'" placeholder="아이디" maxlength="120" autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="search" required></label><button class="b p">조회</button></form><p>주소를 통째로 붙여 넣어도 돼요. 이름이나 이메일로 적으면 맞는 페이지를 찾아 드려요.</p></section>'
const clean=v=>v.trim().normalize('NFC').toLowerCase().replace(/^(https?:\/\/)?((www\.)?(gujo\.me|gujopick\.com)\/)?@?/,'').replace(/[/?#].*$/,'')
function wireFinder(){
 $('.find form').onsubmit=async e=>{
  e.preventDefault();const b=e.target.querySelector('button'),say=$('.find p'),q=e.target.elements.q.value.trim(),h=clean(q);b.disabled=true;say.className='';say.textContent='찾는 중이에요.'
  try{
   const d=/[@.]/.test(h)||/\s/.test(h)?{missing:true}:await call('mePage',{handle:h})
   if(!d.missing){location.hash='@'+encodeURIComponent(d.handle);if(at===d.handle)paint(d);return}
   const found=await call('mePages',{q:h||q})
   if(!found.total){say.className='no';say.textContent='‘'+q+'’ 검색 결과가 없어요. 아이디를 다시 확인해 주세요.';return}
   if(found.total===1){location.hash='@'+encodeURIComponent(found.rows[0].handle);return}
   say.textContent='‘'+q+'’ 검색 결과 '+num(found.total)+'개예요. 아래에서 골라 주세요.'
   if(at){location.hash='q='+encodeURIComponent(h||q);return}
   list.q=h||q;list.show='all';list.page=0;await pages();$('#list').scrollIntoView({block:'start'})
  }catch(x){say.className='no';say.textContent=x.message}finally{b.disabled=false}
 }
}
/* ---------- 전체 현황 ---------- */
const list={q:'',show:'all',sort:'new',page:0};let at='',turn=0
async function pages(){
 const box=$('#rows');if(!box)return
 const mine=++pages.n;box.style.opacity=.5
 try{
  const d=await call('mePages',list);if(mine!==pages.n||!box.isConnected)return
  $('#listNote').textContent=(list.q?'‘'+list.q+'’ 검색 결과 ':'')+num(d.total)+'개'
  box.innerHTML=d.rows.length?d.rows.map(r=>'<button type="button" class="row" data-h="'+esc(r.handle)+'"><span><span class="t">'+esc(r.name||r.handle)+(r.visible&&r.active?'':'<span class="tag h">'+(r.active?'비공개':'계정 중지')+'</span>')+(r.level?'<span class="tag b1">'+tiers[r.level]+'</span>':'')+'</span><small>gujo.me/'+esc(r.handle)+'</small><small>'+esc(r.owner)+', '+day(r.created)+' 만듦</small></span><span class="e"><b>'+num(r.recent)+'명</b><small>30일 방문</small></span></button>').join(''):none(list.q?'맞는 페이지가 없어요.':'조건에 맞는 페이지가 없어요.')
  box.querySelectorAll('[data-h]').forEach(b=>b.onclick=()=>{location.hash='@'+encodeURIComponent(b.dataset.h)})
  const last=Math.max(0,Math.ceil(d.total/20)-1);$('#pg').hidden=!last;$('#pgNow').textContent=(list.page+1)+' / '+(last+1);$('#prev').disabled=!list.page;$('#next').disabled=list.page>=last;$('#clear').hidden=!list.q
 }catch(e){box.innerHTML=none(esc(e.message))}finally{box.style.opacity=''}
}
pages.n=0
async function home(){
 const mine=++turn;at=''
 app.innerHTML='<div class="head"><h1>구조픽 ME 현황</h1></div><div class="skel"></div><div class="skel"></div>'
 try{
  const d=await call('meOverview');if(mine!==turn)return
  const t=d.traffic,m=d.money,paid=m.gross-m.refund+m.stripe,series=[['visitors','방문자','명'],['views','조회수','회'],['made','새 페이지','개']]
  app.innerHTML='<div class="head"><h1>구조픽 ME 현황</h1><button type="button" class="b" id="again">새로고침</button></div>'+finder(list.q)+
   kpi([['만든 사람',d.makers,'명','페이지 '+num(d.pages)+'개, 공개 '+num(d.open)+'개'],['총방문자',t.all.visitors,'명',d.since?day(d.since)+'부터':'아직 방문 없음'],['오늘 방문자',t.today.visitors,'명','조회 '+num(t.today.views)+'회'],['확인된 결제금액',paid,'원','환불을 뺀 금액']])+
   card('최근 30일',chart('days',series),seg('days'),'방문자는 하루에 같은 사람을 한 번만 세고, 날짜별로 더해요. 검색 로봇은 빼요.')+
   '<div class="two">'+card('만든 사람과 페이지',lines([['구조픽 회원',num(d.members)+'명','총관리자 제외'],['페이지를 만든 회원',num(d.makers)+'명',d.members?'회원의 '+Math.round(100*Math.min(d.makers,d.members)/d.members)+'%':''],['오늘 만든 페이지',num(d.made.today)+'개'],['최근 7일',num(d.made.week)+'개'],['최근 30일',num(d.made.month)+'개'],['비공개 페이지',num(d.pages-d.open)+'개']]))+
   card('방문',lines([['오늘',num(t.today.visitors)+'명','조회 '+num(t.today.views)+'회, 링크 클릭 '+num(t.today.clicks)+'회'],['최근 7일',num(t.week.visitors)+'명','조회 '+num(t.week.views)+'회, 링크 클릭 '+num(t.week.clicks)+'회'],['최근 30일',num(t.month.visitors)+'명','조회 '+num(t.month.views)+'회, 링크 클릭 '+num(t.month.clicks)+'회'],['전체',num(t.all.visitors)+'명','조회 '+num(t.all.views)+'회, 링크 클릭 '+num(t.all.clicks)+'회']]))+'</div>'+
   '<div class="two">'+card('결제',lines([['확인된 결제금액',won(paid),'환불을 뺀 금액','sum'],['구조픽 결제창',won(m.gross-m.refund),m.refund?'환불 '+won(m.refund)+' 반영':num(m.count)+'건'],['판매자 결제사',won(m.stripe),'Stripe가 알려 준 금액'],['구조픽 수수료',won(m.fee)],['판매자가 결제 확인으로 바꾼 주문',won(m.marked),'최근 30일 '+num(m.markedCount)+'건. 실제 입금은 구조픽이 확인할 수 없어요.'],['주문 요청 금액',won(m.asked),'최근 30일, 취소 제외. 결제 전 금액이에요.']])+'<div class="acts"><a class="b" href="#settle">판매자 정산 보기</a></div>')+
   card('이용권',lines([['프리미엄 이용 중',num(d.plans.premium)+'명'],['플러스 이용 중',num(d.plans.plus)+'명'],['7일 안에 끝남',num(d.plans.ending)+'명'],['자동 결제 중',num(d.plans.billing)+'명',d.plans.billing?'':'이용권 자동 결제는 아직 열지 않았어요. 지금은 직접 켜 준 회원만 있어요.']])+'<div class="acts"><a class="b" href="/#/admin">이용권 주기</a></div>')+'</div>'+
   card('손님이 남긴 접수',inbox(d.inbox),'','최근 30일 '+num(d.inbox.total)+'건, 아직 처리 전 '+num(d.inbox.fresh)+'건')+
   card('방문이 많은 페이지',d.top.length?'<div class="rows">'+d.top.map(r=>'<button type="button" class="row" data-h="'+esc(r.handle)+'"><span><span class="t">'+esc(r.name||r.handle)+'</span><small>gujo.me/'+esc(r.handle)+'</small></span><span class="e"><b>'+num(r.visitors)+'명</b><small>링크 클릭 '+num(r.clicks)+'회</small></span></button>').join('')+'</div>':none('최근 30일 방문이 없어요.'),'','최근 30일')+
   '<section class="card" id="list"><div class="hd"><div><h2>모든 페이지</h2><p id="listNote"></p></div><div class="seg" role="group" aria-label="정렬">'+[['new','최신순'],['visits','방문순'],['edited','수정순']].map(([k,v])=>'<button type="button" data-sort="'+k+'" aria-pressed="'+(k===list.sort)+'">'+v+'</button>').join('')+'</div></div><div class="chips">'+[['all','전체'],['open','공개'],['hidden','비공개'],['paid','유료'],['quiet','한 달 방문 없음']].map(([k,v])=>'<button type="button" data-show="'+k+'" aria-pressed="'+(k===list.show)+'">'+v+'</button>').join('')+'<button type="button" id="clear" hidden>검색 지우기</button></div><div class="rows" id="rows"></div><div class="pg" id="pg" hidden><button type="button" class="b" id="prev">이전</button><small id="pgNow"></small><button type="button" class="b" id="next">다음</button></div></section>'
  $('#again').onclick=home;wireFinder();plot('days',d.daily,series)
  app.querySelectorAll('.rows [data-h]').forEach(b=>b.onclick=()=>{location.hash='@'+encodeURIComponent(b.dataset.h)})
  const press=(sel,b)=>app.querySelectorAll(sel).forEach(x=>x.setAttribute('aria-pressed',x===b))
  app.querySelectorAll('[data-sort]').forEach(b=>b.onclick=()=>{press('[data-sort]',b);list.sort=b.dataset.sort;list.page=0;pages()})
  app.querySelectorAll('[data-show]').forEach(b=>b.onclick=()=>{press('[data-show]',b);list.show=b.dataset.show;list.page=0;pages()})
  $('#clear').onclick=()=>{list.q='';list.page=0;$('.find input').value='';pages()}
  $('#prev').onclick=()=>{list.page--;pages()};$('#next').onclick=()=>{list.page++;pages()}
  pages()
 }catch(e){if(mine===turn)fail(e,home)}
}
function fail(e,again){
 app.innerHTML='<div class="head"><h1>구조픽 ME 현황</h1></div><p id="err" role="alert">'+esc(e.message)+'</p><div>'+(e.auth?'<a class="b p" href="/#/login">총관리자로 로그인</a> ':'')+'<button type="button" class="b" id="retry">다시 불러오기</button></div>'
 $('#retry').onclick=again
}
/* ---------- 페이지 하나 ---------- */
async function one(h){
 const mine=++turn;at=h
 app.innerHTML='<div class="head"><div><button type="button" class="back" data-back>전체 현황으로</button><h1>gujo.me/'+esc(h)+'</h1></div></div><div class="skel"></div><div class="skel"></div>';$('[data-back]').onclick=leave;scrollTo(0,0)
 try{const d=await call('mePage',{handle:h});if(mine===turn)paint(d)}catch(e){if(mine===turn)fail(e,()=>one(h))}
}
const leave=()=>{location.hash=''}
function paint(d){
 const back='<button type="button" class="back" data-back>전체 현황으로</button>'
 if(d.missing){app.innerHTML='<div class="head"><div>'+back+'<h1>없는 아이디예요</h1></div></div>'+finder(d.handle);$('[data-back]').onclick=leave;$('.find p').className='no';$('.find p').textContent='gujo.me/'+d.handle+' 주소로 만든 페이지가 없어요. 삭제했거나 아직 아무도 쓰지 않는 주소예요.';return wireFinder()}
 at=d.handle
 const t=d.traffic,m=d.money,o=d.owner,x=d.tools,url='https://gujo.me/'+encodeURIComponent(d.handle),open=d.visible&&o.active,paid=m.net+m.stripe,series=[['visitors','방문자','명'],['views','조회수','회']]
 const link=(name,on,note)=>'<span class="'+(on?'':'off')+'">'+name+(on?'<b>'+(note||'연결됨')+'</b>':' 안 씀')+'</span>'
 app.innerHTML='<div class="head"><div>'+back+'</div></div><section class="card"><div class="who">'+(open?'<img alt="" src="https://gujo.me/api/me?portrait='+encodeURIComponent(d.handle)+'">':'<i>'+esc((d.name||d.handle).slice(0,1))+'</i>')+'<div><h1>'+esc(d.name||d.handle)+'<span class="tag '+(open?'d':'h')+'">'+(!o.active?'계정 중지':d.visible?'공개 중':'비공개')+'</span>'+(d.level?'<span class="tag b1">'+tiers[d.level]+'</span>':'')+'</h1><small>gujo.me/'+esc(d.handle)+(d.job?', '+esc(d.job):'')+'</small></div></div><div class="acts">'+(open?'<a class="b p" href="'+url+'" target="_blank" rel="noopener">페이지 열기</a>':'')+'<a class="b" href="/#/admin">이용권 주기</a><a class="b" href="/?tab=members#/admin">회원 관리</a>'+(o.boss?'':'<button type="button" class="b" data-reset>비밀번호 재설정 링크</button>')+'</div><p class="resetSay" role="status" hidden></p></section>'+
  kpi([['오늘 방문자',t.today.visitors,'명','조회 '+num(t.today.views)+'회'],['최근 30일',t.month.visitors,'명','조회 '+num(t.month.views)+'회'],['총방문자',t.all.visitors,'명',d.last?'마지막 방문 '+when(d.last):'아직 방문 없음'],['확인된 결제금액',paid,'원','환불을 뺀 금액']])+
  card('최근 30일',chart('days',series),seg('days'))+
  '<div class="two">'+card('많이 누른 링크',bars(d.links,'최근 30일 동안 누른 링크가 없어요.'),'','최근 30일')+card('어디서 들어왔나',bars(d.channels.map(c=>({name:ways[c.name]||'기타',n:c.n})),'최근 30일 방문이 없어요.'),'','최근 30일 방문자')+'</div>'+
  '<div class="two">'+card('손님이 남긴 접수',inbox(d.inbox),'','최근 30일 '+num(d.inbox.total)+'건, 처리 전 '+num(d.inbox.fresh)+'건'+(d.inbox.last?', 마지막 '+when(d.inbox.last):''))+
  card('결제',lines([['확인된 결제금액',won(paid),'','sum'],['구조픽 결제창',won(m.net),num(m.count)+'건, 환불 반영'],['판매자 결제사',won(m.stripe)],['판매자가 결제 확인으로 바꾼 주문',won(m.marked),'최근 30일. 실제 입금은 구조픽이 확인할 수 없어요.'],['주문 요청 금액',won(m.asked),'최근 30일, 취소 제외']]))+'</div>'+
  '<div class="two">'+card('주인',lines([['이름',esc(o.name)],['상호',esc(o.shop)],['이메일',esc(o.email)],['연락처',esc(o.phone)],['가입',day(o.joined)+(o.kakao?', 카카오 연결':'')],['찾은 이유',esc(o.source)],['마지막 로그인',when(o.seen)],['이용권',tiers[d.level]+(d.level&&d.until?', '+day(d.until)+'까지':'')],['다른 페이지',d.others.map(p=>'<a href="#@'+encodeURIComponent(p.handle)+'">'+esc(p.handle)+'</a>'+(p.visible?'':' (비공개)')).join(', ')]],'w'))+
  card('페이지',lines([['만든 날',day(d.created)],['마지막 수정',when(d.updated)],['저장한 횟수',num(d.rev)+'번'],['블록',num(d.blocks)+'개'+(d.hiddenBlocks?', 숨김 '+num(d.hiddenBlocks)+'개':'')],['용량',(d.size/1048576).toFixed(1)+'MB / 1.5MB'],['검색 노출',d.index?'허용':'안 함'],['함께 관리하는 사람',num(d.team)+'명']],'w')+'<div class="set" style="margin-top:12px">'+link('개인 도메인',!!x.domain,x.linked?x.domain&&esc(x.domain):'확인 중')+link('인스타 자동 DM',x.instagram)+link('접수 알림톡',x.alert)+link('구글 시트',x.sheet)+link('Stripe',x.stripe)+link('장바구니',d.cart,'사용 중')+'</div>')+'</div>'+
  card('쓰고 있는 블록',d.kinds.length?'<div class="set">'+d.kinds.map(k=>'<span>'+(blocks[k.kind]||kinds[k.kind]||esc(k.kind))+'<b>'+num(k.n)+'</b></span>').join('')+'</div>':none('블록이 없어요.'))+finder()
 $('[data-back]').onclick=leave;const pic=$('.who img');if(pic)pic.onerror=()=>pic.replaceWith(Object.assign(document.createElement('i'),{textContent:(d.name||d.handle).slice(0,1)}))
 // 비밀번호를 잊은 고객에게 직접 전할 한 번짜리 링크
 const reset=$('[data-reset]'),said=$('.resetSay')
 if(reset)reset.onclick=async()=>{
  if(!confirm((o.name||o.email)+'님에게 보낼 비밀번호 재설정 링크를 만들까요?'))return
  reset.disabled=true
  try{
   const r=await call('recoverLink',{member:o.id});let ok=true;try{await navigator.clipboard.writeText(r.url)}catch{ok=false}
   said.innerHTML='<b>'+(ok?'링크를 복사했어요.':'아래 링크를 복사해 주세요.')+'</b> '+esc(o.email)+' 본인에게만 보내세요. 1시간 안에 한 번만 쓸 수 있어요.<input readonly aria-label="비밀번호 재설정 링크" value="'+esc(r.url)+'">';said.hidden=false
  }catch(e){said.textContent=e.message;said.hidden=false}finally{reset.disabled=false}
 }
 plot('days',d.daily,series);wireFinder();scrollTo(0,0)
}
/* ---------- 판매자 정산 ---------- */
async function pay(op,p={}){
 const r=await fetch('/api/settle',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,...p})}),d=await r.json().catch(()=>({error:'응답을 읽지 못했어요. 잠시 후 다시 시도해 주세요.'}))
 if(d.login){const e=Error('총관리자로 로그인해 주세요.');e.auth=true;throw e}
 if(d.error){const e=Error(d.error);e.auth=/총관리자/.test(d.error);throw e}return d
}
const sent={sent:['입금 완료','d'],failed:['보내지 못함','x'],unknown:['직접 확인 필요','x'],waiting:['페이플에 돈이 부족함','h'],ready:['보낼 준비','h'],asked:['보내는 중','h'],running:['보내는 중','h']}
const fri=v=>{const d=new Date(v+'T00:00:00Z');return (d.getUTCMonth()+1)+'월 '+d.getUTCDate()+'일'}
function csv(name,rows){
 const cell=v=>{let s=String(v??'');if(/^[=+\-@\t\r]/.test(s)&&!/^-?\d+$/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'}
 const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
async function settle(note=''){
 const mine=++turn;at=''
 const head='<div class="head"><div><button type="button" class="back" data-back>전체 현황으로</button><h1>판매자 정산</h1></div></div>'
 app.innerHTML=head+'<div class="skel"></div><div class="skel"></div>';$('[data-back]').onclick=leave;scrollTo(0,0)
 let d;try{d=await pay('boss',{bank:true})}catch(e){if(mine===turn)fail(e,settle);return}
 if(mine!==turn)return
 // 결제 키가 없으면 어떻게 보일지 예시로 채운다. 단추는 눌러도 바뀌지 않는다
 const off=d.off
 if(off){
  const t=new Date(Date.now()+32400000),add=n=>new Date(t.getTime()+n*86400000).toISOString().slice(0,10),f=(12-t.getUTCDay())%7,one=(name,amount,state,payday,x={})=>({id:'e',name,amount,state,payday:add(payday),bank_name:'예시은행',tail:'1234',holder:'예시',...x})
  d={today:add(0),mode:'example',policy:{open:true,send:true,fee:true,pg_bps:null},sellers:{all:3,ok:3},sent:1284000,bank:{ok:true,won:642000},sum:{sale:2140000,refund:120000,fee:0,vat:0,pg:0,net:2020000},due:[{day:add(f),net:412000,sellers:3},{day:add(f+7),net:230000,sellers:2}],
   payouts:[one('예시 꽃집',184000,'sent',f-7),one('예시 사진관',97000,'sent',f-7),one('예시 공방',52000,'waiting',f-7,{msg:'페이플에 돈이 들어오면 바로 보내요.'})],owed:[{id:'e',name:'예시 공방',email:'example@example.com',phone:'',won:18000}],refunds:[{id:'e',shop:'예시 꽃집',label:'봄맞이 튤립 꽃다발',amount:32000,state:'requested',created:Date.now()-7200000,reason:'색이 사진과 달라요',need:0}]}
 }
 const p=d.policy,s=d.sum,odd=d.payouts.filter(x=>x.state==='unknown'),q=new Date(d.today+'T00:00:00Z'),y=q.getUTCFullYear(),m=q.getUTCMonth(),iso=(a,b)=>new Date(Date.UTC(a,b,1)).toISOString().slice(0,10),n=Math.floor(m/3)*3
 const terms=[[iso(y,n-3),iso(y,n),'지난 분기'],[iso(y,n),iso(y,n+3),'이번 분기'],[iso(y-(m<6?1:0),m<6?6:0),iso(y,m<6?0:6),'지난 반기'],[iso(y,0),iso(y+1,0),y+'년']]
 const sw=(k,on,name,why)=>'<div class="ln2"><span><b>'+name+'</b><small>'+why+'</small></span><button type="button" class="b '+(on?'':'p')+'" data-set="'+k+'" data-to="'+!on+'">'+(on?'끄기':'켜기')+'</button></div>'
 app.innerHTML=head+(note?'<p class="card" role="status">'+esc(note)+'</p>':'')+'<p id="err" role="alert"></p>'+
 (off?'<section class="card" style="background:var(--ambert);color:var(--amber)"><b>예시 화면이에요</b><p>숫자와 이름은 모두 예시예요. 페이플 심사가 끝나고 결제 키를 넣으면 실제 판매와 입금이 나와요.</p></section>':d.mode!=='live'?'<p class="card">시험 모드예요. 실제 돈은 움직이지 않아요.</p>':'')+
 kpi([['판매자에게 보낸 돈',d.sent,'원','판매자 '+num(d.sellers.ok)+'명 계좌 확인'],['앞으로 보낼 돈',d.due.reduce((a,x)=>a+x.net,0),'원',d.due[0]?fri(d.due[0].day)+'부터':'예정 없음'],['구조픽 수수료',s.fee,'원','부가세 '+won(s.vat)+' 별도'],['페이플 잔액',d.bank?.ok?d.bank.won:0,'원',d.bank?.ok?'보낼 수 있는 돈':'확인하지 못함']])+
 (odd.length?card('직접 확인해 주세요','<p style="margin-bottom:8px">보냈는지 확인하지 못한 입금이에요. 페이플 관리자에서 이체 내역을 본 뒤 골라 주세요. 확인 없이 다시 보내면 두 번 나갈 수 있어요.</p>'+odd.map(x=>'<div class="row"><span><span class="t">'+esc(x.name)+'</span><small>'+esc(x.bank_name)+' '+esc(x.tail)+' '+esc(x.holder)+', '+fri(x.payday)+'</small></span><span class="e"><b>'+won(x.amount)+'</b></span><div class="acts" style="grid-column:1/-1;margin-top:8px"><button type="button" class="b" data-as="sent" data-id="'+x.id+'">이체됐어요</button><button type="button" class="b" data-as="failed" data-id="'+x.id+'">이체 안 됐어요, 다시 보내기</button></div></div>').join('')):'')+
 (d.owed.length?card('판매자가 갚을 돈','<div class="rows">'+d.owed.map(x=>'<div class="row"><span><span class="t">'+esc(x.name)+'</span><small>'+esc(x.email)+' '+esc(x.phone)+'</small></span><span class="e"><b>'+won(x.won)+'</b><br><button type="button" class="b" data-got="'+x.id+'" data-won="'+x.won+'">계좌로 받았어요</button></span></div>').join('')+'</div>','','새 카드 결제가 멈춰 있어요'):'')+
 card('진행 중인 환불',d.refunds.length?'<div class="rows">'+d.refunds.map(x=>'<div class="row"><span><span class="t">'+esc(x.shop)+', '+esc(x.label)+'</span><small>'+when(x.created)+' '+(x.state==='requested'?'손님 요청, 판매자 확인 전':x.need>0?'판매자가 '+won(x.need)+'을 내면 환불':'카드 취소 중')+'. '+esc(x.reason)+'</small></span><span class="e"><b>'+won(x.amount)+'</b><br><button type="button" class="b" data-force="'+x.id+'" data-need="'+x.need+'">구조픽이 먼저 환불</button></span></div>').join('')+'</div>':none('진행 중인 환불이 없어요.'),'','손님은 환불을 요청하고 3영업일 안에 돌려받아야 해요')+
 card('입금',(d.due.length?lines(d.due.map(x=>[fri(x.day)+' 예정',won(x.net),'판매자 '+x.sellers+'명'])):'')+(d.payouts.length?'<div class="rows">'+d.payouts.map(x=>'<div class="row"><span><span class="t">'+esc(x.name)+'<span class="tag '+sent[x.state][1]+'">'+sent[x.state][0]+'</span></span><small>'+fri(x.payday)+', '+esc(x.bank_name)+' '+esc(x.tail)+(x.msg&&x.state!=='sent'?', '+esc(x.msg):'')+'</small></span><span class="e"><b>'+won(x.amount)+'</b></span></div>').join('')+'</div>':none('아직 보낸 입금이 없어요.')),'<button type="button" class="b" data-run>지금 확인</button>','매주 금요일 오전 10시부터 보내고, 못 보낸 건 매일 다시 확인해요')+
 card('판매 합계',lines([['판매',won(s.sale)],['환불',won(s.refund)],['구조픽 수수료',won(s.fee),'부가세 '+won(s.vat)],['카드 수수료',won(s.pg)],['판매자 몫',won(s.net),'','sum']]))+
 card('세무 자료','<p>판매자별, 달별 판매와 환불, 수수료를 엑셀로 받아요. 국세청 제출은 세무사님이 해 주세요.</p><div class="acts">'+terms.map((t,i)=>'<button type="button" class="b" data-term="'+i+'">'+t[2]+'</button>').join('')+'</div>')+
 card('설정',sw('open',p.open,'카드 판매','켜면 계좌를 등록한 판매자의 상품에 카드 결제가 열려요')+sw('send',p.send,'금요일 자동 입금','끄면 결제는 받고 입금만 멈춰요')+sw('fee',p.fee,'구조픽 수수료','끄면 새 판매부터 구조픽 수수료를 받지 않아요. 카드 수수료는 그대로예요')+'<form class="ln2" data-rate><span><b>카드 수수료</b><small>페이플 계약서의 비율(부가세 포함). 새 주문부터 적용돼요</small></span><span style="display:flex;gap:8px;align-items:center"><label class="at" style="width:112px;flex:none"><input name="pg" inputmode="decimal" aria-label="카드 수수료 퍼센트" value="'+(p.pg_bps==null?'':p.pg_bps/100)+'" placeholder="3.19"><span>%</span></label><button class="b">저장</button></span></form>')
 $('[data-back]').onclick=leave
 const act=(b,fn)=>async()=>{if(off){$('#err').textContent='예시 화면이라 바뀌지 않아요. 페이플 키를 넣으면 쓸 수 있어요.';$('#err').scrollIntoView({block:'center'});return}b.disabled=true;$('#err').textContent='';try{const t=await fn();if(t!==undefined)await settle(t)}catch(e){$('#err').textContent=e.message;$('#err').scrollIntoView({block:'center'})}finally{b.disabled=false}}
 for(const b of app.querySelectorAll('[data-set]'))b.onclick=act(b,async()=>{const k=b.dataset.set,to=b.dataset.to==='true';if(!confirm({open:to?'카드 판매를 열까요? 실제 결제가 시작돼요.':'카드 판매를 닫을까요? 이미 판 금액은 그대로 입금돼요.',send:to?'자동 입금을 켤까요?':'자동 입금을 멈출까요?',fee:to?'새 판매부터 구조픽 수수료를 받을까요?':'새 판매부터 구조픽 수수료를 받지 않을까요?'}[k]))return;await pay('set',{[k]:to});return '저장했어요.'})
 const rate=$('[data-rate]');rate.onsubmit=e=>{e.preventDefault();act(rate.querySelector('button'),async()=>{const v=Math.round(parseFloat(rate.pg.value)*100);if(!(v>=0&&v<=1000))throw Error('카드 수수료는 0%부터 10%까지 적을 수 있어요.');await pay('set',{pg:v});return '카드 수수료를 '+v/100+'%로 저장했어요.'})()}
 for(const b of app.querySelectorAll('[data-as]'))b.onclick=act(b,async()=>{if(!confirm(b.dataset.as==='sent'?'페이플에서 이체된 것을 확인했나요?':'페이플에서 이체되지 않은 것을 확인했나요? 다음 확인 때 다시 보내요.'))return;await pay('again',{id:b.dataset.id,as:b.dataset.as});return '저장했어요.'})
 for(const b of app.querySelectorAll('[data-got]'))b.onclick=act(b,async()=>{const v=prompt('실제로 받은 금액을 적어 주세요.',b.dataset.won);if(v===null)return;const w=Number(v.replace(/\D/g,''));await pay('got',{member:b.dataset.got,amount:w,key:crypto.randomUUID()});return won(w)+'을 받은 것으로 적었어요.'})
 for(const b of app.querySelectorAll('[data-force]'))b.onclick=act(b,async()=>{if(!confirm('손님에게 바로 환불할까요?'+(+b.dataset.need>0?' 모자란 '+won(b.dataset.need)+'은 판매자가 구조픽에 갚을 돈으로 남아요.':'')+' 되돌릴 수 없어요.'))return;const r=await pay('force',{id:b.dataset.force});return r.ok?'환불했어요.':'환불을 처리하고 있어요.'})
 for(const b of app.querySelectorAll('[data-term]'))b.onclick=act(b,async()=>{const [from,to,name]=terms[b.dataset.term],r=await pay('sheet',{from,to});if(!r.rows.length)throw Error(name+'에는 판매가 없어요.');csv('구조픽ME_세무자료_'+from.slice(0,7)+'.csv',[['달','사업자등록번호','상호','예금주','이메일','연락처','판매 건수','판매 금액','환불 금액','판매-환불','구조픽 수수료','수수료 부가세','카드 수수료','판매자 몫'],...r.rows.map(x=>[x.month,x.biz||'',x.company,x.name,x.email,x.phone,x.n,x.sale,x.refund,x.total,x.fee,x.vat,x.pg,x.net])])})
 $('[data-run]').onclick=act($('[data-run]'),async()=>{const r=await pay('run'),x=r.payouts||{};return x.note||('확인했어요. 입금 완료 '+(x.sent||0)+'건, 보내는 중 '+(x.running||0)+'건, 기다리는 중 '+(x.waiting||0)+'건')})
}
function route(){
 let h='';try{h=decodeURIComponent(location.hash.slice(1))}catch{}
 if(h.startsWith('@')&&h.length>1)return one(clean(h))
 if(h==='settle')return settle()
 if(h.startsWith('q='))Object.assign(list,{q:h.slice(2,62),show:'all',page:0})
 home()
}
addEventListener('hashchange',route)
window.gpAdmin?.mount('me',{own:{me:()=>{if(location.hash)location.hash='';else home()}}})
route()
})()
