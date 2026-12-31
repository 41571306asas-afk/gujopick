(()=>{
 async function call(op,args={}){
  const r=await fetch('/api/booth',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,...args})})
  if(!r.ok)throw Error(r.status===403?'대표 관리자 계정으로 다시 로그인해 주세요.':'불러오지 못했어요. 다시 시도해 주세요.')
  return op==='viewprint'?r.blob():r.json()
 }
 const channel={instagram:'인스타그램',threads:'Threads',kakao:'카카오톡',naver:'네이버',google:'구글',facebook:'페이스북',youtube:'유튜브',daum:'다음',share:'공유 링크',qr:'QR',other:'기타 유입',direct:'직접·출처 미상'}
 const source=s=>(channel[s.replace(/_ad$/,'')]||'기타')+(s.endsWith('_ad')?' 광고':'')
 const views={home:'메인',card:'공유 프로필',profile:'프로필',order:'홈페이지 제작',account:'계정',photo:'사진 서비스',booth:'실사네컷',sample:'견본',other:'기타 메뉴',form:'신청서 작성',detailing:'지바겐 견본',fashion:'패션 견본',bike:'오토바이 견본',stay:'숙소 견본',wear:'의류 쇼핑몰 견본',site:'전자제품·애견·헤어 견본',supercar:'스포츠카 견본',listing:'매물 견본',timetable:'시간표 견본',gym:'헬스장 견본',gallery:'갤러리 견본',cinematic:'시네마틱 견본',corporate:'기업 견본',bar:'바 견본',restaurant:'음식점 견본',today:'오늘의 메뉴 견본','menu-board':'메뉴판 견본'}
 const action={apply_click:'신청 클릭',applied:'신청 접수 완료',share:'공유 클릭',share_ig:'인스타 공유 클릭',share_threads:'Threads 공유 클릭',share_talk:'카카오 공유 클릭',share_invite:'초대 공유 클릭',share_link:'링크 복사 클릭',download:'저장 클릭',done:'결과 확인'}
 const time=t=>new Date(t).toLocaleTimeString('ko-KR',{hour12:false,timeZone:'Asia/Seoul'})
 function el(tag,txt){const n=document.createElement(tag);n.textContent=txt;return n}
 function showPeople(box,list,live){
  const opened=new Set(Array.from(box.querySelectorAll('details[open]'),x=>x.dataset.vid))
  box.replaceChildren()
  if(!list.length)box.append(el('p',live?'지금 접속 중인 방문자가 없어요.':'기록된 방문이 없어요.'))
  for(const a of list){
   const item=document.createElement('details'),sec=Math.max(0,Math.floor((Date.parse(a.seen)-Date.parse(a.since))/1000))
   item.dataset.vid=a.label;item.open=opened.has(a.label)
   const title=el('summary','#'+a.label.slice(0,6)+' · '+source(a.source)+' → '+views[a.page]+' · '+(live?Math.floor(sec/60)+'분 '+sec%60+'초':time(a.seen)))
   item.append(title,el('small','첫 화면 · '+views[a.entry]+'　최근 신호 · '+time(a.seen)))
   for(const h of a.history)item.append(el('div',time(h.at)+'　'+views[h.screen]+(action[h.event]?' · '+action[h.event]:'')))
   box.append(item)
  }
 }
 function tracking(root,days){
  const host=document.createElement('section')
  host.innerHTML=`<style>
   #liveTitle{color:#0a7a53} .paths details{border-bottom:1px solid #e2e7ef;padding:4px 0;overflow-wrap:anywhere}
   .paths details div{margin:6px 0;color:#4a5463;font-size:14px}
   .paths{max-height:350px;overflow:auto;margin-bottom:18px}.paths summary{font-weight:600}
   #channels td:first-child{white-space:normal;overflow-wrap:anywhere;max-width:220px}
  </style>
  <div class="card"><header><h2 id="liveTitle">실시간 접속 확인 중</h2><button>새로고침</button></header>
  <small>15초마다 갱신 · 최근 40초 내 열린 화면 기준 · 최대 100명 표시</small>
  <div class="paths" id="nowList"></div></div>
  <div class="card"><div class="tools"><h2>유입 및 신청 전환</h2><select aria-label="유입 분석 날짜"></select></div>
  <div id="channelReport"></div>
  <details><summary>최근 방문 경로 30명</summary><div class="paths" id="past"></div></details>
  <details><summary>광고 링크 만들기</summary><p>공유할 공개 페이지와 유입 채널을 골라 주세요.</p>
   <div class="tools"><select aria-label="광고 페이지" id="dest"><option value="/">메인</option><option value="/photo">실사네컷</option><option value="/profile">미니프로필</option><option value="/order.html#/homepage">홈페이지 제작</option></select>
   <select aria-label="광고 채널" id="src"></select><input placeholder="캠페인 코드 예: winter" maxlength="40" style="max-width:100%">
   <button id="makeUrl">광고 링크 복사</button></div><p style="overflow-wrap:anywhere" id="urlMsg"></p></details></div>`
  root.prepend(host)
  const q=s=>host.querySelector(s),dates=q('select'),box=q('#channelReport')
  for(const d of days)dates.add(new Option(d.day,d.day))
  for(const k of ['instagram','threads','kakao','naver','google','facebook','youtube','daum'])q('#src').add(new Option(channel[k],k))
  q('#makeUrl').onclick=async()=>{
   const name=q('input').value.trim(),msg=q('#urlMsg')
   if(!/^[a-zA-Z가-힣0-9_-]{1,40}$/.test(name)||/[0-9]{8}/.test(name)){msg.textContent='개인정보 없이 한글·영문·숫자·하이픈·밑줄로 입력해 주세요.';return}
   const url=new URL(q('#dest').value,'https://gujo.me')
   url.search=new URLSearchParams({utm_source:q('#src').value,utm_medium:'paid',utm_campaign:name})
   try{await navigator.clipboard.writeText(url.href);msg.textContent='복사했어요 · '+url.href}catch{msg.textContent=url.href}
  }
  let fetching=false
  async function live(){
   if(fetching||document.hidden||!host.isConnected)return
   fetching=true
   try{
    const r=await call('online')
    q('#liveTitle').textContent='● 현재 접속 '+r.count+'명'
    showPeople(q('#nowList'),r.people,true)
   }catch(e){q('#liveTitle').textContent=e.message;q('#nowList').replaceChildren()}finally{fetching=false}
  }
  async function load(){
   const date=dates.value
   try{
    const r=await call('insights',{date})
    if(date!==dates.value)return
    box.innerHTML=`<div class="metrics"></div><div class="table"><table><thead><tr><th>첫 유입 · 캠페인</th><th>방문</th><th>신청</th><th>전환율</th></tr></thead><tbody id="channels"></tbody></table></div>
    <small>일별 첫 유입 기준 · 전환율은 방문 브라우저 중 한 번 이상 신청한 비율이에요. 공유 유입은 공유 링크로 방문한 브라우저 수예요.</small>`
    for(const [title,n] of [['방문자',r.visits],['접수 완료',r.leads],['공유 클릭',r.shares],['공유 유입',r.shared],['네컷 방문',r.booth],['견본 방문',r.sample],['네컷 → 견본',r.boothSample],['네컷 → 접수',r.via]]){
     const card=el('div',title);card.append(el('strong',n));q('.metrics').append(card)
    }
    for(const t of r.sources){
     const row=q('#channels').insertRow()
     for(const val of [source(t.source)+(t.campaign?' · '+t.campaign:''),t.visitors,t.leads,(100*t.buyers/t.visitors).toFixed(1)+'%'])row.insertCell().textContent=val
    }
    const c=r.cost,usd=v=>'$'+(v/1e6).toFixed(3)
    box.append(el('p','네컷 AI 원가 추정 '+(c.measured?usd(c.micro):'—')+' ('+c.measured+'/'+c.total+'건 측정) · 네컷 경유 신청당 '+(c.measured&&c.measured===c.total&&r.via?usd(c.micro/r.via):'—')),el('small','성공한 생성의 토큰 정가 기준 · 광고비, 세금, 할인 제외'))
    showPeople(q('#past'),r.recent,false)
   }catch(e){box.textContent=e.message;q('#past').replaceChildren()}
  }
  dates.onchange=load;q('button').onclick=()=>{load();live()}
  live();load()
  return setInterval(live,15000)
 }
 class BoothReport extends HTMLElement{
  constructor(){super();this.attachShadow({mode:'open'});this.urls=[];this.version=0}
  clear(){
   clearInterval(this.liveTimer);this.version++
   this.urls.forEach(u=>URL.revokeObjectURL(u));this.urls=[]
   this.shadowRoot.replaceChildren()
  }
  disconnectedCallback(){this.clear();clearInterval(this.timer);window.removeEventListener('pagehide',this.hide)}
  connectedCallback(){
   this.hide=()=>this.clear()
   window.addEventListener('pagehide',this.hide)
   this.timer=setInterval(()=>{if(!document.hidden)this.load(this.day)},300000)
   this.load()
  }
  async load(day){
   this.clear()
   const root=this.shadowRoot,v=this.version
   root.innerHTML=`<style>
    :host{display:block;color:#141b27;font-size:15px;line-height:1.5}
    header,.tools{display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap}.tools{margin:4px 0}
    button,select,input{font:inherit;font-weight:650;letter-spacing:inherit;border:1px solid #d3dae5;min-height:40px;padding:0 14px;border-radius:10px;background:#fff;color:#141b27}button{cursor:pointer;white-space:nowrap}button:hover{border-color:#a9b5c6;background:#fafbfd}button:disabled{opacity:.45;cursor:default}input{font-weight:550;background:#fff;color:#141b27;min-height:46px}input::placeholder{color:#737c8a}:is(button,select,input,summary):focus-visible{outline:2px solid #2563eb;outline-offset:2px}
    h2{font-size:17px;font-weight:700;letter-spacing:-.025em;margin:0}small{font-size:14px;color:#566173;font-weight:450}p{color:#566173}
    .metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;margin:14px 0}
    .metrics div{background:#f2f5f9;border-radius:10px;padding:14px 16px;font-size:14px;color:#566173}strong{display:block;font-size:24px;font-weight:740;letter-spacing:-.045em;color:#141b27}
    #gallery{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(140px,100%),1fr));gap:14px;margin:14px 0}
    img{display:block;width:100%;border-radius:14px;margin:8px 0}#gallery button{width:100%;font-size:14px}
    .table{max-height:260px;overflow:auto;margin:10px 0 14px}table{width:100%;border-collapse:collapse;text-align:right;font-size:15px;white-space:nowrap;font-variant-numeric:tabular-nums}
    th{position:sticky;top:0;background:white;font-size:14px;font-weight:600;color:#566173}td,th{padding:10px 8px;border-bottom:1px solid #e2e7ef}:is(td,th):first-child{text-align:left;padding-left:0}:is(td,th):last-child{padding-right:0}
    summary{cursor:pointer;margin:12px 0;font-weight:650}
    .card{background:#fff;border:1px solid #e2e7ef;border-radius:14px;padding:18px 20px;margin-bottom:14px}
    #bars{display:flex;gap:6px;margin:22px 0 14px;align-items:end}
    #bars div{flex:1;min-width:0;text-align:center;font-size:13px;color:#566173}
    #bars i{display:block;margin:4px auto;width:60%;max-width:44px;border-radius:5px 5px 0 0;background:#7aa0f3}
    #bars div:last-child i{background:#2563eb}
   </style><section id="visits" class="card" hidden>
    <div class="tools"><h2>사이트 방문 통계</h2><button id="reloadStats">새로고침</button></div>
    <div class="metrics"></div><small>한국 시간 · 일별 브라우저 기준 추정치 · 관리자 화면 제외</small>
    <div id="bars"></div>
    <details><summary>날짜별 방문자와 페이지 조회 · 최근 30일</summary><div class="table"><table><thead><tr><th>날짜</th><th>방문자</th><th>조회수</th></tr></thead><tbody id="daily"></tbody></table></div></details>
    <div class="tools"><b>페이지별 통계</b><select id="visitDate" aria-label="방문 날짜"></select></div>
    <div class="table"><table><thead><tr><th>페이지</th><th>방문자</th><th>조회수</th></tr></thead><tbody id="pages"></tbody></table></div>
    <small>한 브라우저가 여러 페이지를 보면 페이지별로 각각 집계돼요. 집계 시작 전 기록은 없어요.</small>
   </section><section class="card" id="booth"><header><h2>실사네컷 · 오늘</h2><button>새로고침</button></header>
   <div id="cards" class="metrics"></div><small>한국 시간 · 완성한 브라우저 기준으로 중복을 제외해요. 초대 촬영은 양쪽을 집계해요.</small>
   <details><summary>최근 30일 이용 내역</summary><div class="table"><table><thead><tr><th>날짜</th><th>이용자</th><th>완성</th><th>원본</th><th>초대</th><th>보관 중</th></tr></thead><tbody id="printDays"></tbody></table></div></details>
   <div class="tools"><b>보관 사진 · 7일</b><select aria-label="사진 날짜" hidden></select></div>
   <p role="status">기록 확인 중…</p><div id="gallery"></div></section>`
   const q=s=>root.querySelector(s),status=q('#booth>p'),dates=q('select[aria-label="사진 날짜"]')
   q('#reloadStats').onclick=()=>this.load(this.day)
   q('#booth header button').onclick=()=>this.load()
   try{
    const data=await call('report',{date:day})
    if(v!==this.version)return
    this.day=data.selected
    this.liveTimer=tracking(root,data.days)
    if(data.traffic){
     const labels={home:'메인',card:'공유 프로필',profile:'프로필 생성',order:'홈페이지 신청',account:'로그인·회원',photo:'사진 서비스',booth:'실사네컷',sample:'견본·기타',other:'기타 메뉴'}
     const stats=data.days.map(({day})=>data.traffic.find(t=>t.day===day&&t.page===null)||{day,views:0,visitors:0})
     const [now,before]=stats,peak=Math.max(1,...stats.slice(0,7).map(t=>t.visitors))
     const row=(id,...values)=>{const tr=q(id).insertRow();for(const val of values)tr.insertCell().textContent=val}
     for(const [label,count] of [['오늘 방문자',now.visitors],['오늘 조회수',now.views],['어제 방문자',before?.visitors||0],['어제 조회수',before?.views||0]]){
      const cell=document.createElement('div');cell.textContent=label;cell.append(document.createElement('strong'));cell.lastChild.textContent=count.toLocaleString('ko-KR');q('#visits .metrics').append(cell)
     }
     for(const t of stats.slice(0,7).reverse()){
      const bar=document.createElement('div'),fill=document.createElement('i')
      fill.style.height=Math.max(2,88*t.visitors/peak)+'px'
      bar.append(String(t.visitors),fill,t.day.slice(5).replace('-','/'));q('#bars').append(bar)
     }
     const selector=q('#visitDate')
     for(const t of stats){
      row('#daily',t.day,t.visitors,t.views)
      selector.add(new Option(t.day,t.day))
     }
     selector.onchange=()=>{
      q('#pages').replaceChildren()
      const rows=data.traffic.filter(t=>t.page&&t.day===selector.value).sort((a,b)=>b.visitors-a.visitors)
      for(const r of rows)row('#pages',labels[r.page],r.visitors,r.views)
      if(!rows.length)row('#pages','기록 없음','–','–')
     }
     selector.onchange();q('#visits').hidden=false
    }
    const t=data.days[0]
    for(const [label,count] of [['이용자(추정)',t.users],['완성 건수',t.total],['친구 초대 완성',t.invite],['보관 사진',t.saved]]){
     const card=document.createElement('div')
     card.textContent=label;card.append(document.createElement('strong'));card.lastChild.textContent=count;q('#cards').append(card)
    }
    for(const [i,d] of data.days.entries()){
     const row=q('#printDays').insertRow()
     for(const val of [d.day,d.users,d.total,d.local,d.invite,d.saved])row.insertCell().textContent=val
     if(i<8)dates.add(new Option(d.day+' · '+d.saved+'장',d.day,false,d.day===data.selected))
    }
    dates.hidden=false;dates.onchange=()=>this.load(dates.value)
    status.textContent=data.pictures.length?'보관에 동의한 완성 사진 축소본만 표시해요.':'해당 날짜에 보관 중인 사진이 없어요.'
    let page=0
    const more=document.createElement('button');more.textContent='더 보기';q('#booth').append(more)
    const list=async()=>{
     more.disabled=true
     for(const item of data.pictures.slice(page,page+8)){
      if(v!==this.version)return
      const box=document.createElement('div'),pic=new Image(),del=document.createElement('button')
      box.textContent=new Date(item.time).toLocaleTimeString('ko-KR',{timeZone:'Asia/Seoul',hour:'2-digit',minute:'2-digit'})+' · '+({solo:'솔로',join:'초대',single:'함께','local-solo':'원본 솔로','local-single':'원본 함께'}[item.kind]||'네컷')
      pic.alt='보관 사진';del.textContent='보관 사진 삭제'
      del.onclick=async()=>{
       if(!confirm('관리자 보관 사진을 삭제할까요? 이용 통계는 유지돼요.'))return
       try{await call('forgetprint',{id:item.id});if(this.version===v)this.load(this.day)}catch(e){status.textContent=e.message}
      }
      box.append(pic,del);q('#gallery').append(box)
      try{
       const blob=await call('viewprint',{id:item.id})
       if(v!==this.version)return
       pic.src=URL.createObjectURL(blob);this.urls.push(pic.src)
      }catch(e){pic.alt=e.message}
     }
     page+=8;more.disabled=false;more.hidden=page>=data.pictures.length
    }
    more.onclick=list;await list()
   }catch(e){status.textContent=e.message}
  }
 }
 customElements.define('gp-booth-report',BoothReport)
})()

;(()=>{
 class MeReferrals extends HTMLElement{
  connectedCallback(){
   if(this.shadowRoot)return
   const root=this.attachShadow({mode:'open'})
   root.innerHTML=`<style>
   :host{display:block;font-size:15px;line-height:1.5;color:#141b27}
   button,select,input{font:inherit;font-weight:650;letter-spacing:inherit;border:1px solid #d3dae5;min-height:40px;padding:0 14px;border-radius:10px;background:#fff;color:#141b27}button{cursor:pointer;white-space:nowrap}button:hover{border-color:#a9b5c6;background:#fafbfd}button:disabled{opacity:.45;cursor:default}input{font-weight:550;background:#fff;color:#141b27;min-height:46px}input::placeholder{color:#737c8a}:is(button,select,input,summary):focus-visible{outline:2px solid #2563eb;outline-offset:2px}
    h2{font-size:17px;font-weight:700;letter-spacing:-.025em;margin:0}small{font-size:14px;color:#566173;font-weight:450}p{color:#566173;margin:6px 0 14px}
   section{background:#fff;border:1px solid #e2e7ef;border-radius:14px;padding:18px 20px}
   header,nav{display:flex;align-items:center;gap:10px;justify-content:space-between;flex-wrap:wrap}input{width:min(320px,100%);margin-bottom:10px}
   strong{font-size:17px;font-weight:700;letter-spacing:-.025em;display:block;margin:14px 0}
   table{min-width:780px;width:100%;border-collapse:collapse;text-align:right;font-variant-numeric:tabular-nums}
   th,td{padding:12px 8px;border-bottom:1px solid #e2e7ef}th{font-size:14px;font-weight:600;color:#566173;white-space:nowrap}
   :is(th,td):first-child{text-align:left;max-width:260px;overflow-wrap:anywhere;padding-left:0}:is(th,td):last-child{padding-right:0}
   td small{display:block;font-size:13px}nav{margin-top:14px}
   </style><section><header><h2>구조픽 ME · 회원별 추천 가입</h2><button id="refresh">새로고침</button></header>
   <p>가입 전 30일 이내 마지막 추천 클릭 기준 · 중복 사용 및 기존 계정 로그인 제외. 공개 전환은 추천 가입자 중 현재 공개 페이지가 있는 회원 수예요.</p>
   <strong role="status"></strong><input type="search" aria-label="추천 회원 검색" placeholder="이름 · 상호 · @주소 · 회원 ID">
   <div style="overflow:auto"><table><thead><tr><th>추천 회원 / 페이지</th><th>하단 클릭</th><th>DM 클릭</th><th>하단 가입</th><th>DM 가입</th><th>신규 가입 합계</th><th>최근 30일 가입</th><th>공개 전환</th></tr></thead><tbody></tbody></table></div>
   <nav><button id="prev">이전</button><span></span><button id="next">다음</button></nav></section>`
   const q=x=>root.querySelector(x)
   let data=[],page=0
   const draw=()=>{
    const s=q('input').value.trim().toLowerCase()
    const list=data.filter(x=>[x.name,x.shop,x.id,x.handles].join(' ').toLowerCase().includes(s))
    const sum=k=>list.reduce((n,r)=>n+Number(r[k]),0)
    q('strong').textContent='회원 '+list.length+'명 · 클릭 '+sum('clicks')+'회 · 가입 '+sum('total')+'명 · 공개 '+sum('published')+'명'
    q('tbody').replaceChildren()
    for(const r of list.slice(page*25,page*25+25)){
     const tr=q('tbody').insertRow(),who=tr.insertCell()
     who.textContent=[r.name,r.shop].filter(Boolean).join(' · ')
     for(const line of [r.handles,r.id])if(line){const el=document.createElement('small');el.textContent=line;who.append(el)}
     for(const v of [r.clicks-r.dmClicks,r.dmClicks,r.total-r.dm,r.dm,r.total,r.recent,r.published])tr.insertCell().textContent=v
    }
    q('span').textContent=(page+1)+' / '+Math.max(1,Math.ceil(list.length/25))
    q('#prev').disabled=!page;q('#next').disabled=(page+1)*25>=list.length
   }
   q('#prev').onclick=()=>{page--;draw()};q('#next').onclick=()=>{page++;draw()}
   q('input').oninput=()=>{page=0;draw()}
   const refresh=async()=>{
    data=[];page=0;draw();q('strong').textContent='집계 중…';q('#refresh').disabled=true
    try{const r=await window.gpCall('meReferralReport');if(!Array.isArray(r.rows))throw Error();data=r.rows;draw()}
    catch{q('strong').textContent='총관리자 로그인과 연결 상태를 확인하세요.'}
    finally{q('#refresh').disabled=false}
   }
   q('#refresh').onclick=refresh;refresh()
   const plan=document.createElement('gp-me-premium');plan.style.cssText='display:block;margin-top:14px';root.append(plan)
  }
 }
 // 프리미엄 이용권: 결제가 열리기 전이나 계좌로 받은 회원에게 직접 켜 준다
 class MePremium extends HTMLElement{
  connectedCallback(){
   if(this.shadowRoot)return
   const root=this.attachShadow({mode:'open'})
   root.innerHTML=`<style>
   :host{display:block;font-size:15px;line-height:1.5;color:#141b27;background:#fff;border:1px solid #e2e7ef;border-radius:14px;padding:18px 20px}*{box-sizing:border-box}
   button,select,input{font:inherit;font-weight:650;border:1px solid #d3dae5;min-height:40px;padding:0 14px;border-radius:10px;background:#fff;color:#141b27}button{cursor:pointer;white-space:nowrap}button:hover{border-color:#a9b5c6;background:#fafbfd}button:disabled{opacity:.45;cursor:default}button.on{border-color:#2563eb;background:#2563eb;color:#fff}input{font-weight:550;color:#141b27;min-height:46px;flex:1;min-width:200px}:is(button,select,input):focus-visible{outline:2px solid #2563eb;outline-offset:2px}
   h2{font-size:17px;font-weight:700;letter-spacing:-.025em;margin:0}h3{font-size:15px;margin:22px 0 4px}p{color:#566173;margin:6px 0 14px}form{display:flex;gap:8px;flex-wrap:wrap}
   .row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:12px 0;border-bottom:1px solid #e2e7ef}.row>span{flex:1;min-width:200px;overflow-wrap:anywhere}.row small{display:block;font-size:13px;color:#566173}
   </style><h2>구조픽 ME 이용권</h2><p>같은 등급은 연장되며 등급 변경 시 지금부터 새 기간을 적용해요. 끄면 페이지는 기본 모습으로 돌아가요. 고객 설정은 지워지지 않아요.</p>
   <form><input type="search" aria-label="회원 찾기" placeholder="이름 · 이메일 · 상호 · @주소" minlength="2" required><button>찾기</button></form><p role="status"></p><div id="hit"></div><h3>이용 중이거나 켜 준 회원</h3><div id="all"></div>`
   const q=x=>root.querySelector(x),say=t=>{q('[role=status]').textContent=t}
   const call=async d=>{const r=await fetch('/api/me',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'premium',h:'',d,v:0})}),j=await r.json();if(!r.ok||j.error||j.login)throw Error(j.error||'총관리자 로그인을 확인하세요.');return j}
   const day=v=>v?new Date(v).toLocaleDateString('ko-KR',{year:'numeric',month:'long',day:'numeric'}):''
   const list=(box,rows,empty)=>{box.replaceChildren();if(!rows.length){const p=document.createElement('p');p.textContent=empty;return box.append(p)}
    for(const r of rows){const row=document.createElement('div'),who=document.createElement('span'),sub=document.createElement('small'),pick=document.createElement('select'),go=document.createElement('button'),live=r.until&&new Date(r.until)>new Date()
     row.className='row';who.textContent=r.name||r.email;sub.textContent=[r.email,r.handles,['무료','플러스','프리미엄'][r.level],live?day(r.until)+'까지 이용 중':r.until?day(r.until)+'에 끝남':'이용권 없음',r.note].filter(Boolean).join(' · ');who.append(sub)
     const tier=document.createElement('select');tier.setAttribute('aria-label','이용권 등급');tier.add(new Option('플러스','plus'));tier.add(new Option('프리미엄','premium'));tier.value=r.level===2?'premium':'plus';who.append(tier)
     pick.setAttribute('aria-label',(r.name||r.email)+' 기간');for(const [v,t] of [[1,'1개월'],[3,'3개월'],[6,'6개월'],[12,'12개월'],...(live?[[0,'지금 끄기']]:[])]){const o=document.createElement('option');o.value=v;o.textContent=t;pick.append(o)}
     go.className='on';go.textContent=live?'적용':'켜기'
     go.onclick=async()=>{const n=+pick.value;if(!confirm((r.name||r.email)+' 회원 '+(n?tier.selectedOptions[0].text+' '+n+'개월 '+(live?(r.level===2)===(tier.value==='premium')?'연장할까요?':'기존 이용권을 교체할까요?':'적용할까요?'):'지금 끌까요?')))return;go.disabled=true;try{const a=await call({mode:'give',member:r.id,tier:tier.value,months:n,note:'관리자'});say((r.name||r.email)+(n?' · '+day(a.until)+'까지 켰어요.':' · 껐어요.'));q('#hit').replaceChildren();await all()}catch(e){say(e.message);go.disabled=false}}
     row.append(who,pick,go);box.append(row)}}
   const all=async()=>{try{list(q('#all'),(await call({mode:'list'})).rows,'아직 켜 준 회원이 없어요.')}catch(e){q('#all').textContent=e.message}}
   q('form').onsubmit=async e=>{e.preventDefault();say('찾는 중…');try{const {rows}=await call({mode:'find',q:q('input').value.trim()});say(rows.length?'':'찾는 회원이 없어요.');list(q('#hit'),rows,'')}catch(e){say(e.message)}}
   all()
  }
 }
 if(!customElements.get('gp-me-premium'))customElements.define('gp-me-premium',MePremium)
 if(!customElements.get('gp-me-referrals'))customElements.define('gp-me-referrals',MeReferrals)
})()
