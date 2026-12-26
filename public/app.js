// 구조픽 — 회사 메인 / 홈페이지 신청 / 구조픽 포토 통합 앱 (GitHub+Vercel 운영본)
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const won=n=>Number(n).toLocaleString("ko-KR")+"원";
const store={get(k,d){try{return JSON.parse(localStorage.getItem("gp_"+k))??d}catch{return d}},set(k,v){localStorage.setItem("gp_"+k,JSON.stringify(v))}};
const SAMPLES=window.SAMPLES||[], SERVICES=window.SERVICES||[], LOGOS=window.LOGOS||[];
const svc=id=>SERVICES.find(s=>s.id===id);
const TIERS=[
 {id:"basic",name:"베이직",price:99000,items:["홈페이지 유지보수","플레이스 관리","블로그 2건","인스타 2건","월 분석 리포트"]},
 {id:"standard",name:"스탠다드",price:199000,rec:true,items:["베이직 전체","블로그 4건","인스타 4건","릴스 2건","이벤트 디자인 1건"]},
 {id:"premium",name:"프리미엄",price:399000,items:["스탠다드 전체","블로그 8건","인스타 8건","릴스 4건","이벤트 디자인 3건","확장 관리·리포트"]}];
const OPTIONS=[
 {id:"admin",name:"관리자 화면",price:59000},{id:"ai",name:"AI 검색 대응",price:39000},
 {id:"page",name:"페이지 추가 (1페이지)",price:29000},{id:"lang",name:"언어 추가 (1개)",price:29000},
 {id:"data",name:"자료 정리",price:29000},{id:"notice",name:"공지·팝업",price:9900},
 {id:"form",name:"예약/문의 폼 + 문자 알림",price:29000},{id:"place",name:"네이버 플레이스·지도 연동",price:19000},
 {id:"insta",name:"인스타 피드 연동",price:19000}];
const MONTHLY=[{id:"maint",name:"유지보수",price:19900},{id:"review",name:"리뷰 관리 구독",price:19900},{id:"care",name:"관리 플랜",price:9900}];
const logoHTML=`<span class="blocks"><i></i><i class="b"></i><i></i><i></i></span>`;
function header(){
 const u=store.get("user",null);
 return `<header class="top"><div class="wrap topin">
  <a class="logo" href="#/">${logoHTML}구조픽</a>
  <button class="burger" onclick="document.querySelector('nav.main').classList.toggle('open')" aria-label="메뉴">☰</button>
  <nav class="main">
   <a href="#/homepage">홈페이지 제작</a><a href="#/services">서비스 전체</a><a href="#/photo">구조픽 포토</a>
   <a href="#/subscription">월 구독</a><a href="#/check">무료 검색 점검</a>
   ${u?`<a href="#/mypage">마이페이지</a>`:`<a href="#/login">로그인</a>`}
   <a href="#/apply" style="color:var(--blue)">시안 신청</a>
  </nav></div></header>`;
}
function footer(){
 return `<footer class="site"><div class="wrap">
  <a class="logo" href="#/">${logoHTML}구조픽</a>
  <div class="fl"><a href="#/homepage">홈페이지 제작</a><a href="#/services">서비스</a><a href="#/photo">구조픽 포토</a><a href="#/terms">이용약관</a><a href="#/privacy">개인정보처리방침</a></div>
  <p>시안 먼저, 결제는 나중에. 제작비 99,000원 · 호스팅·도메인은 선택 사항입니다.</p>
  <p style="margin-top:8px">사업자 정보는 확정 후 표기합니다. 견본·포트폴리오는 개념 작업입니다.</p>
  <p style="margin-top:8px">© 구조픽 GUJOPICK</p></div></footer>
  <div class="bottomBar"><a class="btn" href="#/apply">무료로 시안 신청하기</a></div>`;
}
function page(html){$("#app").innerHTML=header()+html+footer();window.scrollTo(0,0);initCount();initCarousels();initBA();}
function initCount(){
 $$("[data-count]").forEach(el=>{
  const target=+el.dataset.count,suf=el.dataset.suffix||"";
  const io=new IntersectionObserver(es=>{es.forEach(e=>{if(!e.isIntersecting)return;io.disconnect();
   const t0=performance.now(),dur=1400;
   const tick=t=>{const p=Math.min(1,(t-t0)/dur),v=Math.max(1,Math.round(target*(1-Math.pow(1-p,3))));
    el.textContent=v.toLocaleString("ko-KR")+suf;if(p<1)requestAnimationFrame(tick)};
   requestAnimationFrame(tick)})},{threshold:.4});
  io.observe(el)});
}
function carouselHTML(id,cards){
 return `<div class="carousel" data-carousel="${id}"><div class="ctrack">${cards}</div>
 <div class="cnav"><button data-prev aria-label="이전">‹</button><div class="dots"></div><span data-pos></span><button data-next aria-label="다음">›</button></div></div>`;
}
function initCarousels(){
 $$("[data-carousel]").forEach(root=>{
  const track=$(".ctrack",root),cards=$$(".ccard",track);if(!cards.length)return;
  let idx=Math.min(1,cards.length-1);
  const dots=$(".dots",root);dots.innerHTML=cards.map(()=>"<i></i>").join("");
  function render(){
   const w=cards[0].offsetWidth+18,center=(root.offsetWidth-w)/2;
   track.style.transform=`translateX(${center-idx*w}px)`;
   cards.forEach((c,i)=>{const d=i-idx;c.style.transform=`rotateY(${d*-22}deg) scale(${d===0?1:.88})`;c.style.opacity=Math.abs(d)>2?.35:1;c.style.zIndex=10-Math.abs(d)});
   $$("i",dots).forEach((d,i)=>d.classList.toggle("on",i===idx));
   $("[data-pos]",root).textContent=`${idx+1} / ${cards.length}`;
  }
  $("[data-prev]",root).onclick=()=>{idx=Math.max(0,idx-1);render()};
  $("[data-next]",root).onclick=()=>{idx=Math.min(cards.length-1,idx+1);render()};
  cards.forEach((c,i)=>c.addEventListener("click",e=>{if(i!==idx){e.preventDefault();idx=i;render()}}));
  let sx=null;
  track.addEventListener("pointerdown",e=>sx=e.clientX);
  track.addEventListener("pointerup",e=>{if(sx==null)return;const dx=e.clientX-sx;
   if(dx<-40)idx=Math.min(cards.length-1,idx+1);if(dx>40)idx=Math.max(0,idx-1);sx=null;render()});
  render();addEventListener("resize",render);
 });
}
function svcCard(s){
 const href=s.id==="website"?"#/homepage":s.id==="menu-photo"?"#/photo":`#/service/${s.id}`;
 return `<a class="ccard" href="${href}"><img src="${esc(s.img)}" alt="${esc(s.name)}" loading="lazy">
 <div class="in"><h3>${esc(s.name)}</h3><p>${esc(s.desc)}</p>
 <div class="price"><small>${esc(s.unit||"제작비 한 번")}</small> ${esc(s.price)}</div></div></a>`;
}
function statsHTML(){
 return `<div class="stats">
 <div><b data-count="11" data-suffix="종">1</b><span>운영 서비스</span></div>
 <div><b data-count="99000" data-suffix="원">1</b><span>구조픽 웹사이트</span></div>
 <div><b data-count="2" data-suffix="가지">1</b><span>시안 비교 후 결정</span></div>
 <div><b data-count="5" data-suffix="종">1</b><span>바로 신청 가능</span></div></div>`;
}
function processHTML(){
 const steps=[
  ["STEP 1","신청","가게 정보와 원하는 구조를 골라 신청하세요. 결제는 아직 없습니다.","photo-1556742049-0cfed4f6a45d"],
  ["STEP 2","시안 확인","구조 2가지 시안을 비교해 보세요. 마음에 안 들면 결제 안 해도 돼요.","photo-1499951360447-b19be8fe80f5"],
  ["STEP 3","결제·제작","마음에 드는 시안만 결제하면 제작을 시작합니다. 구조 교체 1회 무료.","photo-1460925895917-afdab827c52f"],
  ["STEP 4","오픈·운영","오픈 후 수정 요청은 말로 남기면 됩니다. 구독하면 검색 성적표도 드려요.","photo-1553877522-43269d4ea984"]];
 return `<div class="steps">${steps.map((s,i)=>`<div class="step ${i===1?"hl":""}">
  <img src="https://images.unsplash.com/${s[3]}?w=800&q=80&auto=format&fit=crop" alt="" loading="lazy">
  <div class="in"><div class="no">${s[0]}</div><h3>${s[1]}</h3><p>${s[2]}</p></div></div>`).join("")}</div>`;
}
function faqHTML(list){
 return `<div class="faq">${list.map(f=>`<details><summary><span class="qb">Q</span>${esc(f[0])}</summary><p>${esc(f[1])}</p></details>`).join("")}</div>`;
}
const MAIN_FAQ=[
 ["시안 보고 마음에 안 들면요?","결제하지 않으시면 됩니다. 시안은 14일간 보실 수 있고, 두 가지 구조를 비교해 고르실 수 있어요."],
 ["99,000원에 전부 포함인가요?","제작비 99,000원만으로 시작할 수 있습니다. 호스팅 연 39,000원과 도메인 대행 연 29,000원은 선택 사항이라 필요할 때만 추가하세요. 둘 다 맡기시면 첫 결제는 167,000원입니다."],
 ["업종이 달라도 구조를 쓸 수 있나요?","네. 마음에 드는 구조는 업종이 달라도 바꿔서 주문할 수 있습니다. 결제 후 구조 교체 1회도 무료입니다."],
 ["주문제작도 가능한가요?","가능합니다. 참고 사이트와 필요한 기능을 알려주시면 별도 문의로 견적을 드립니다."],
 ["검색 1위를 보장하나요?","보장하지 않습니다. 대신 플레이스·홈페이지·인스타가 검색에서 제대로 보이도록 세팅하고, 구독 고객에게는 검색 성적표로 실제 수치를 보여드립니다."]];

// ---------- 회사 메인 ----------
function viewHome(){
 const rep=["website","naver-place","menu-photo"].map(svc).filter(Boolean);
 const rest=SERVICES.filter(s=>!["website","naver-place","menu-photo"].includes(s.id));
 page(`
 <section class="hero"><div class="wrap">
  <span class="badge">✓ 마음에 안 들면 결제 안 해도 돼요</span>
  <h1>시안 먼저 보고<br>마음에 들면<br><em>그때 결제하세요</em></h1>
  <p class="sub">홈페이지 제작비 <b>99,000원</b> · 호스팅·도메인은 선택 사항</p>
  <a class="btn" href="#/apply">무료로 시안 신청하기</a>
  <a class="btn ghost" href="#/homepage" style="margin-left:8px">구조 견본 12종 보기</a>
  <div class="film"><img src="https://images.unsplash.com/photo-1554118811-1e0d58224f24?w=1600&q=80&auto=format&fit=crop" alt="구조픽 브랜드">
   <div class="cap"><b>구조픽 GUJOPICK</b><span>사장님의 가게가 더 많은 손님과 만나도록</span></div></div>
  ${statsHTML()}
 </div></section>
 <section class="blk"><div class="wrap">
  <div class="kicker">REPRESENTATIVE</div><h2>대표 서비스 3가지</h2>
  <p class="lead">옆으로 밀면서 대표 서비스 3가지를 한눈에 비교하세요. 가운데 카드를 누르면 자세히 볼 수 있습니다.</p>
  ${carouselHTML("rep",rep.map(svcCard).join(""))}
  <div style="text-align:center;margin-top:26px">
   <button class="btn ghost" id="allSvcBtn">서비스 전체보기 (${rest.length+1}가지 더) ▾</button></div>
  <div id="allSvc" hidden style="margin-top:20px">
   ${carouselHTML("all",rest.map(svcCard).join("")+`<a class="ccard" href="#/subscription">
    <img src="https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=1200&q=80&auto=format&fit=crop" alt="월 구독">
    <div class="in"><h3>월 구독 패키지</h3><p>블로그·인스타·릴스·플레이스를 매달 한 번에 운영합니다.</p>
    <div class="price"><small>운영비 매달</small> 99,000원부터</div></div></a>`)}
  </div>
 </div></section>
 <section class="blk" style="background:var(--soft)"><div class="wrap">
  <div class="kicker">FREE CHECK</div><h2>우리 가게, 검색에서 보이나요?</h2>
  <p class="lead">가게명과 지역을 넣으면 공개 웹을 실제로 검색해 7개 항목을 점검합니다. 가짜 점수는 없습니다.</p>
  <a class="btn" href="#/check">무료 검색 점검하기</a>
 </div></section>
 <section class="blk"><div class="wrap">
  <div class="kicker">SUBSCRIPTION</div><h2>월 구독 3단계</h2>
  <p class="lead">제작비 한 번, 운영비 매달. 필요한 만큼만 고르세요.</p>
  <div class="grid">${TIERS.map(t=>`<div class="card" ${t.rec?'style="border:2px solid var(--blue)"':""}>
   ${t.rec?'<span class="pill">추천</span>':""}<h3 style="margin-top:8px">${t.name}</h3>
   <div class="price">운영비 매달 ${won(t.price)}</div>
   <ul style="list-style:none;display:grid;gap:7px;color:#374151">${t.items.map(i=>`<li>✓ ${i}</li>`).join("")}</ul>
   <a class="btn small" style="margin-top:18px" href="#/apply?type=${encodeURIComponent("월 구독 "+t.name)}">신청하기</a></div>`).join("")}</div>
  <p style="color:var(--mut);margin-top:16px;font-size:14px">고객 제공 사진·영상 기준 · 광고비, 현장 촬영, 별도 개발 제외 · 블로그는 가게 소식·메뉴 소개이며 가짜 후기가 아닙니다 · 최소 기간과 해지 조건은 문의 시 안내합니다.</p>
 </div></section>
 <section class="blk" style="background:var(--soft)"><div class="wrap">
  <div class="kicker">CALCULATOR</div><h2>비용 계산해 보기</h2>
  <p class="lead">제작비 99,000원만으로 시작할 수 있어요. 호스팅·도메인은 필요할 때만 켜세요.</p>
  <div class="card" id="calc">
   <div style="display:grid;gap:12px">
    <label class="toggle"><span><b>홈페이지 제작</b><small>시안 2가지 비교 · 구조 교체 1회 무료</small></span><b>${won(99000)}</b></label>
    <label class="toggle"><span><b>호스팅</b><small>홈페이지를 인터넷에 올려놓는 공간값 · 선택 사항</small></span>
     <span style="display:flex;gap:12px;align-items:center"><b>연 ${won(39000)}</b><input type="checkbox" id="cHost"><span class="switch"></span></span></label>
    <label class="toggle"><span><b>도메인 대행</b><small>가게 주소 등록 대행 · 도메인 있으면 제외</small></span>
     <span style="display:flex;gap:12px;align-items:center"><b>연 ${won(29000)}</b><input type="checkbox" id="cDom"><span class="switch"></span></span></label>
   </div>
   <p class="estimate" style="margin-top:20px">첫 결제 예상 <b id="cTotal">${won(99000)}</b></p>
   <a class="btn" style="margin-top:14px" href="#/apply">이 구성으로 시안 신청</a>
  </div>
 </div></section>
 <section class="blk"><div class="wrap">
  <div class="kicker">PROCESS</div><h2>진행 과정</h2><p class="lead">신청부터 오픈까지, 시안 확인이 핵심입니다.</p>
  ${processHTML()}
 </div></section>
 <section class="blk" style="padding-top:0"><div class="wrap">
  <div class="kicker">FAQ</div><h2>자주 묻는 질문</h2><div style="height:18px"></div>
  ${faqHTML(MAIN_FAQ)}
 </div></section>`);
 $("#allSvcBtn").onclick=e=>{const a=$("#allSvc");a.hidden=!a.hidden;
  e.target.textContent=a.hidden?`서비스 전체보기 (${rest.length+1}가지 더) ▾`:"접기 ▴";initCarousels()};
 const upd=()=>{$("#cTotal").textContent=won(99000+($("#cHost").checked?39000:0)+($("#cDom").checked?29000:0))};
 $("#cHost").onchange=upd;$("#cDom").onchange=upd;
}
// ---------- 서비스 전체 / 상세 ----------
function viewServices(){
 page(`<section class="blk"><div class="wrap">
 <div class="kicker">SERVICES</div><h2>서비스 전체 11종</h2>
 <p class="lead">대표 3종과 나머지 8종, 월 구독은 별도입니다.</p>
 <div class="grid">${SERVICES.map(s=>{const href=s.id==="website"?"#/homepage":s.id==="menu-photo"?"#/photo":`#/service/${s.id}`;
  return `<a class="card" href="${href}" style="padding:0;overflow:hidden">
  <img src="${esc(s.img)}" alt="" style="height:180px;width:100%;object-fit:cover" loading="lazy">
  <div style="padding:24px"><h3>${esc(s.name)}</h3><p>${esc(s.desc)}</p>
  <div class="price"><small style="color:var(--mut)">${esc(s.unit||"")}</small> ${esc(s.price)}</div></div></a>`}).join("")}</div>
 </div></section>`);
}
function viewService(id){
 const s=svc(id);if(!s)return viewServices();
 let extra="";
 if(id==="logo")extra=logoSection();
 if(id==="menu-qr")extra=qrSection();
 if(id==="reels")extra=reelsSection();
 page(`
 <section class="sampleHero" style="min-height:56svh"><img class="bg" src="${esc(s.img)}" alt="">
  <div class="shade"></div><div class="in"><div class="wrap">
  <span class="badge">${esc(s.unit||"구조픽 서비스")}</span>
  <h1 style="font-size:clamp(34px,6vw,56px);margin-top:16px">${esc(s.name)}</h1>
  <p>${esc(s.desc)}</p>
  <p style="font-size:26px;font-weight:850;margin-top:18px">${esc(s.price)}</p>
  <a class="btn" style="margin-top:20px" href="#/apply?type=${encodeURIComponent(s.name)}">신청하기</a>
  </div></div></section>
 <section class="blk"><div class="wrap">
  <h2>포함 내용</h2><div style="height:16px"></div>
  <div class="grid">${(s.includes||[]).map(i=>`<div class="card"><h3>✓</h3><p>${esc(i)}</p></div>`).join("")}</div>
 </div></section>
 ${extra}
 <section class="blk" style="padding-top:0"><div class="wrap"><h2>자주 묻는 질문</h2><div style="height:16px"></div>
 ${faqHTML((s.faq||[]).map(f=>[f.q,f.a]))}
 <div style="text-align:center;margin-top:36px"><a class="btn" href="#/apply?type=${encodeURIComponent(s.name)}">${esc(s.name)} 신청하기</a></div>
 </div></section>`);
 if(id==="logo")initLogos();
 if(id==="menu-qr")initQR();
}
function logoSection(){
 const cats=["전체","회사","카페","헬스","음식점","술집"];
 return `<section class="blk" style="background:var(--soft)"><div class="wrap">
 <div class="kicker">PORTFOLIO</div><h2>로고 포트폴리오 20종</h2>
 <p class="lead">개념 포트폴리오입니다. 등불·잔월이 대표작입니다.</p>
 <div class="chips" id="logoCats">${cats.map((c,i)=>`<button class="chip ${i===0?"on":""}" data-cat="${c}">${c}</button>`).join("")}</div>
 <div class="logos" id="logoList" style="margin-top:20px"></div>
 <div class="card"><h3>브랜드 보드</h3><p>명함·간판·인스타 프로필에 같은 색과 글꼴이 이어지도록 브랜드 보드로 정리해 드립니다.</p>
 <div style="display:flex;gap:10px;margin-top:16px">
  <span style="flex:6;height:44px;border-radius:12px;background:#1B4FCE"></span>
  <span style="flex:3;height:44px;border-radius:12px;background:#111827"></span>
  <span style="flex:1;height:44px;border-radius:12px;background:#F59E0B"></span></div>
 <p style="margin-top:10px;color:var(--mut);font-size:14px">신뢰의 블루 60 · 딥 블랙 30 · 포인트 10</p></div>
 </div></section>`;
}
function initLogos(){
 const list=$("#logoList");if(!list)return;
 const draw=cat=>{list.innerHTML=LOGOS.filter(l=>cat==="전체"||l.category===cat).map((l,i)=>`
  <div class="logocard" style="background:${esc(l.bg)};color:${esc(l.color)}">
   <span class="rank">No.${String(LOGOS.indexOf(l)+1).padStart(2,"0")} · ${esc(l.category)}</span>
   <div class="mark">${esc(l.name)}</div><small>${esc(l.desc)}</small></div>`).join("")};
 draw("전체");
 $$("#logoCats .chip").forEach(b=>b.onclick=()=>{$$("#logoCats .chip").forEach(x=>x.classList.remove("on"));b.classList.add("on");draw(b.dataset.cat)});
}
function qrSection(){
 const menu=[["아메리카노",4500,"photo-1509042239860-f550ce710b93"],["카페라떼",5500,"photo-1541167760496-1628856ab772"],
 ["바닐라라떼",6000,"photo-1572442388796-11668a67e53d"],["크로플",6500,"photo-1555507036-ab1f4038808a"]];
 return `<section class="blk" style="background:var(--soft)"><div class="wrap">
 <div class="kicker">QR MENU</div><h2>QR을 찍으면 이렇게 보여요</h2>
 <p class="lead">손님이 QR을 찍으면 메뉴·가격을 보고 바로 주문할 수 있습니다. 아래에서 직접 눌러보세요.</p>
 <div class="phone"><div class="scr">
  <div style="padding:22px 18px 8px"><b style="font-size:20px">구조카페</b><p style="color:var(--mut);font-size:14px">QR 메뉴판 미리보기</p></div>
  <div id="qrMenu">${menu.map((m,i)=>`<div class="menuItem">
   <img src="https://images.unsplash.com/${m[2]}?w=300&q=80&auto=format&fit=crop" alt="">
   <div style="flex:1"><b>${m[0]}</b><div style="color:var(--mut)">${won(m[1])}</div></div>
   <button class="btn small" data-add="${i}">담기</button></div>`).join("")}</div>
  <div style="padding:18px"><p>장바구니 <b id="qrTotal">0원</b> · <span id="qrCount">0개</span></p>
  <button class="btn" id="qrOrder" style="width:100%;margin-top:12px">주문하기</button>
  <p id="qrDone" style="margin-top:12px;font-weight:700;color:#047857"></p></div>
 </div></div></div></section>`;
}
function initQR(){
 const prices=[4500,5500,6000,6500];let total=0,count=0;
 $$("[data-add]").forEach(b=>b.onclick=()=>{total+=prices[+b.dataset.add];count++;
  $("#qrTotal").textContent=won(total);$("#qrCount").textContent=count+"개"});
 const o=$("#qrOrder");if(o)o.onclick=()=>{$("#qrDone").textContent=count?"주문이 접수됐어요. (미리보기)":"메뉴를 먼저 담아주세요."};
}
function reelsSection(){
 const v=[["바삭함 폭발","photo-1569058242253-92a9c755a0ec"],["치즈가 늘어난다","photo-1513104890138-7c749659a591"],
 ["라떼아트 한 잔","photo-1541167760496-1628856ab772"],["버거 클로즈업","photo-1568901346375-23c9450c58cd"]];
 return `<section class="blk" style="background:#111827;color:#fff"><div class="wrap">
 <div class="kicker">SHORT FORM</div><h2>릴스·쇼츠 예시</h2>
 <p class="lead" style="color:#d1d5db">세로 영상에 화면을 채우는 큰 자막으로 후킹합니다. 개념 예시입니다.</p>
 <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:16px">
 ${v.map(x=>`<div style="position:relative;border-radius:22px;overflow:hidden;aspect-ratio:9/16">
  <img src="https://images.unsplash.com/${x[1]}?w=700&q=80&auto=format&fit=crop" alt="" style="width:100%;height:100%;object-fit:cover">
  <b style="position:absolute;left:16px;right:16px;bottom:18px;font-size:26px;line-height:1.15;text-shadow:0 2px 14px rgba(0,0,0,.7)">${x[0]}</b></div>`).join("")}
 </div></div></section>`;
}
function viewSubscription(){
 page(`<section class="blk"><div class="wrap">
 <div class="kicker">SUBSCRIPTION</div><h2>월 구독 패키지</h2>
 <p class="lead">운영비 매달. 블로그·인스타·릴스·플레이스를 한 번에 운영하고, 검색 성적표로 결과를 보여드립니다.</p>
 <div class="grid">${TIERS.map(t=>`<div class="card" ${t.rec?'style="border:2px solid var(--blue)"':""}>
  ${t.rec?'<span class="pill">추천</span>':""}<h3 style="margin-top:8px">${t.name}</h3>
  <div class="price">운영비 매달 ${won(t.price)}</div>
  <ul style="list-style:none;display:grid;gap:7px;color:#374151">${t.items.map(i=>`<li>✓ ${i}</li>`).join("")}</ul>
  <a class="btn small" style="margin-top:18px" href="#/apply?type=${encodeURIComponent("월 구독 "+t.name)}">신청하기</a></div>`).join("")}</div>
 <p style="color:var(--mut);margin-top:18px">고객 제공 사진·영상 기준 · 광고비, 현장 촬영, 별도 개발 제외 · 블로그는 가게 소식·메뉴 소개이며 가짜 후기가 아닙니다 · 수정 횟수 제한 있음 · 최소 기간과 해지 조건은 문의 시 안내합니다.</p>
 </div></section>`);
}

// ---------- 홈페이지 제작 사이트 ----------
function viewHomepage(){
 page(`
 <section class="hero"><div class="wrap">
  <span class="badge">구조픽 — 구조를 고르는 홈페이지</span>
  <h1>구조를 고르면<br>시안 2가지를<br><em>비교해 드립니다</em></h1>
  <p class="sub">제작비 <b>99,000원</b> · 호스팅·도메인은 선택 사항 · 결제 후 구조 교체 1회 무료</p>
  <a class="btn" href="#/apply">무료로 시안 신청하기</a>
  ${statsHTML()}
 </div></section>
 <section class="blk" style="padding-top:10px"><div class="wrap">
  <div class="kicker">STRUCTURES</div><h2>구조 견본 12종</h2>
  <p class="lead">마음에 드는 구조는 업종이 달라도 바꿔서 주문할 수 있어요. 카드를 눌러 미리보기를 열어보세요.</p>
  ${carouselHTML("samples",SAMPLES.map(s=>`<a class="ccard" href="#/sample/${esc(s.id)}">
   <img src="${esc(s.img)}" alt="${esc(s.name)}" loading="lazy">
   <div class="in"><span class="pill">${s.no}번 · ${esc(s.industry)}</span>
   <h3 style="margin-top:10px">${esc(s.name)}</h3><p>${esc(s.desc)}</p>
   <div class="price"><small>${esc(s.structure)}</small></div></div></a>`).join(""))}
 </div></section>
 <section class="blk" style="background:var(--soft)"><div class="wrap">
  <h2>견본 전체 목록</h2><div style="height:20px"></div>
  <div class="grid">${SAMPLES.map(s=>`<a class="card" href="#/sample/${esc(s.id)}" style="padding:0;overflow:hidden">
   <img src="${esc(s.img)}" alt="" style="height:170px;width:100%;object-fit:cover" loading="lazy">
   <div style="padding:22px"><span class="pill">${s.no}번</span><h3 style="margin-top:10px">${esc(s.name)}</h3>
   <p>${esc(s.structure)} · ${esc(s.industry)}</p></div></a>`).join("")}</div>
 </div></section>
 <section class="blk"><div class="wrap">
  <div class="grid">
   <div class="card"><h3>구조픽 제작</h3><div class="price">${won(99000)}</div>
    <p>견본 구조를 골라 시안 2가지를 비교하고, 마음에 들 때만 결제합니다. 호스팅 연 39,000원, 도메인 대행 연 29,000원은 선택 사항입니다.</p>
    <a class="btn small" style="margin-top:16px" href="#/apply">시안 신청</a></div>
   <div class="card"><h3>주문제작</h3><div class="price">별도 문의</div>
    <p>참고 사이트와 필요한 기능을 알려주시면 맞춤으로 제작합니다.</p>
    <a class="btn small ghost" style="margin-top:16px" href="#/apply?type=${encodeURIComponent("주문제작 문의")}">주문제작 문의</a></div>
  </div>
  <div style="height:44px"></div><h2>진행 과정</h2><div style="height:18px"></div>${processHTML()}
  <div style="height:44px"></div><h2>자주 묻는 질문</h2><div style="height:18px"></div>${faqHTML(MAIN_FAQ)}
 </div></section>`);
}
function viewSample(id){
 const s=SAMPLES.find(x=>x.id===id)||SAMPLES[0];if(!s)return viewHomepage();
 page(`
 <div class="backbar"><div class="wrap">
  <a href="#/homepage">← 견본 목록</a><b>${s.no}번 ${esc(s.name)} · 개념 견본</b>
  <a class="btn small" href="#/apply?structure=${encodeURIComponent(s.no+"번 "+s.structure)}">이 구조로 신청하기</a>
 </div></div>
 <section class="sampleHero"><img class="bg" src="${esc(s.img)}" alt="${esc(s.name)}">
  <div class="shade"></div><div class="in"><div class="wrap">
  <span class="badge" style="background:${esc(s.color||"#1B4FCE")};color:#fff">${esc(s.structure)}</span>
  <h1 style="margin-top:18px">${esc(s.name)}</h1><p>${esc(s.desc)}</p>
  <div class="stats" style="margin-top:34px">${(s.stats||[]).map(st=>`
   <div style="background:rgba(255,255,255,.14);backdrop-filter:blur(8px);color:#fff">
   <b data-count="${esc(String(st.value).replace(/[^0-9]/g,"")||1)}" data-suffix="${esc(st.suffix||"")}">1</b>
   <span style="color:#e5e7eb">${esc(st.label)}</span></div>`).join("")}</div>
  </div></div></section>
 <section class="blk"><div class="wrap"><div class="secList">
  ${(s.sections||[]).map(sec=>`<div class="secItem"><h3>${esc(sec.title)}</h3>
   ${sec.body?`<p style="color:#4b5563;margin-bottom:12px">${esc(sec.body)}</p>`:""}
   <ul>${(sec.items||[]).map(it=>{const p=String(it).split("|");
     return `<li><span>${esc(p[0])}</span>${p[1]?`<b>${esc(p[1])}</b>`:""}</li>`}).join("")}</ul></div>`).join("")}
 </div>
 <p style="color:var(--mut);margin-top:22px;font-size:14px">개념 견본입니다. 실제 제작 시 가게 정보·사진·메뉴로 교체됩니다.${s.no===12?" 3D 모델: Lamborghini Huracán EVO (CC BY 4.0, Apple via ZeroXR)":""}</p>
 <div style="text-align:center;margin-top:30px">
  <a class="btn" href="#/apply?structure=${encodeURIComponent(s.no+"번 "+s.structure)}">이 구조로 시안 신청하기</a></div>
 </div></section>`);
}
// ---------- 신청 ----------
function applyFormHTML(preset={}){
 const types=["홈페이지 제작","주문제작 문의",...SERVICES.filter(s=>s.id!=="website").map(s=>s.name),
  ...TIERS.map(t=>"월 구독 "+t.name)];
 return `<form class="apply" id="applyForm" novalidate>
  <input name="company_website" class="trap" tabindex="-1" autocomplete="off" aria-hidden="true">
  <label>신청 종류<select name="type" id="fType">
   ${[...new Set(types)].map(t=>`<option ${preset.type===t?"selected":""}>${esc(t)}</option>`).join("")}</select></label>
  <div id="homeOpts">
   <label>선택 구조<select name="structure" id="fStructure">
    ${SAMPLES.map(s=>`<option ${preset.structure&&preset.structure.startsWith(s.no+"번")?"selected":""}>${s.no}번 ${esc(s.structure)} (${esc(s.name)})</option>`).join("")}
    <option>아직 잘 모르겠어요 — 시안 보고 정할게요</option></select></label>
   <div style="display:grid;gap:10px;margin-top:14px">
    <label class="toggle"><span><b>호스팅 추가</b><small>연 39,000원 · 선택 사항</small></span>
     <input type="checkbox" id="fHost"><span class="switch"></span></label>
    <label class="toggle"><span><b>도메인 대행 추가</b><small>연 29,000원 · 도메인 있으면 제외</small></span>
     <input type="checkbox" id="fDom"><span class="switch"></span></label>
    ${OPTIONS.map(o=>`<label class="toggle"><span><b>${o.name}</b><small>추가 옵션</small></span>
     <span style="display:flex;gap:12px;align-items:center"><b>+${won(o.price)}</b>
     <input type="checkbox" class="fOpt" value="${o.id}"><span class="switch"></span></span></label>`).join("")}
    ${MONTHLY.map(o=>`<label class="toggle"><span><b>${o.name}</b><small>매달 구독</small></span>
     <span style="display:flex;gap:12px;align-items:center"><b>월 ${won(o.price)}</b>
     <input type="checkbox" class="fMon" value="${o.id}"><span class="switch"></span></span></label>`).join("")}
    <label class="toggle"><span><b>옛 사이트 이전</b><small>별도 문의 · 자동 합계 제외</small></span>
     <input type="checkbox" id="fMove"><span class="switch"></span></label>
   </div>
   <p class="estimate" style="margin-top:16px">예상 첫 결제 <b id="fTotal">${won(99000)}</b>
    <span id="fMonthly" style="color:var(--mut);font-size:15px"></span></p>
  </div>
  <div id="customOpts" hidden>
   <label>참고 사이트<input name="refSite" placeholder="https://"></label>
   <label style="margin-top:14px">필요한 기능<textarea name="features" rows="3"></textarea></label>
   <label style="margin-top:14px">희망 일정<input name="schedule" placeholder="예: 2주 안에"></label>
  </div>
  <label>이름<input name="name" required autocomplete="name"></label>
  <label>연락처<input name="phone" required inputmode="tel" placeholder="010-0000-0000" autocomplete="tel"></label>
  <label>이메일<input name="email" type="email" autocomplete="email"></label>
  <label>가게명<input name="shop"></label>
  <label>업종<input name="industry" placeholder="예: 카페"></label>
  <label>요청사항<textarea name="message" rows="4">${esc(preset.message||"")}</textarea></label>
  <label style="font-weight:500;display:flex;gap:9px;align-items:flex-start">
   <input type="checkbox" id="fAgree" style="width:auto;margin-top:4px">
   <span>개인정보 수집·이용에 동의합니다. 신청 확인과 상담 목적으로만 사용합니다.</span></label>
  <p class="err" id="fErr"></p>
  <button class="btn" type="submit" id="fSubmit">신청하기</button>
  <div id="fResult"></div>
 </form>`;
}
function calcApply(){
 let total=99000,monthly=0;
 if($("#fHost")?.checked)total+=39000;
 if($("#fDom")?.checked)total+=29000;
 $$(".fOpt:checked").forEach(c=>total+=OPTIONS.find(o=>o.id===c.value)?.price||0);
 $$(".fMon:checked").forEach(c=>monthly+=MONTHLY.find(o=>o.id===c.value)?.price||0);
 return {total,monthly};
}
function initApplyForm(){
 const form=$("#applyForm");if(!form)return;
 const upd=()=>{const {total,monthly}=calcApply();
  if($("#fTotal"))$("#fTotal").textContent=won(total);
  if($("#fMonthly"))$("#fMonthly").textContent=monthly?`+ 매달 ${won(monthly)}`:"";
  const t=$("#fType").value;
  $("#homeOpts").hidden=t!=="홈페이지 제작";
  $("#customOpts").hidden=t!=="주문제작 문의";};
 form.addEventListener("change",upd);upd();
 form.addEventListener("submit",async e=>{
  e.preventDefault();
  const fd=new FormData(form),err=$("#fErr"),btn=$("#fSubmit");
  const name=String(fd.get("name")||"").trim(),phone=String(fd.get("phone")||"").trim();
  if(!name||!/^[0-9\-+ ]{9,}$/.test(phone)){err.textContent="이름과 연락처를 정확히 입력해 주세요.";return}
  if(!$("#fAgree").checked){err.textContent="개인정보 수집·이용에 동의해 주세요.";return}
  err.textContent="";btn.disabled=true;btn.textContent="접수 중…";
  const {total,monthly}=calcApply();
  const payload={type:$("#fType").value,name,phone,email:fd.get("email"),shop:fd.get("shop"),
   industry:fd.get("industry"),structure:$("#fStructure")?.value||"",
   message:[fd.get("message"),fd.get("refSite")?"참고: "+fd.get("refSite"):"",
    fd.get("features")?"기능: "+fd.get("features"):"",fd.get("schedule")?"일정: "+fd.get("schedule"):"",
    $("#fMove")?.checked?"옛 사이트 이전 문의":""].filter(Boolean).join("\n"),
   estimate:won(total)+(monthly?` + 매달 ${won(monthly)}`:""),
   company_website:fd.get("company_website")};
  const res=await submitApplication(payload);
  btn.disabled=false;btn.textContent="신청하기";
  const chosen=new Set($$(".fOpt:checked").map(c=>c.value));
  const upsell=OPTIONS.filter(o=>!chosen.has(o.id)).slice(0,3);
  $("#fResult").innerHTML=`<div class="ok"><b class="big">신청이 접수됐어요</b>
   <p>접수번호 <b>${esc(res.receipt)}</b> · 연결 코드 <b>${esc(res.code)}</b></p>
   <p style="margin-top:6px">알림 메일: ${res.notifyStatus==="sent"?"발송됐습니다":"발송을 확인 중입니다"}</p>
   <p style="margin-top:6px;color:#4b5563">회원가입 후 마이페이지에서 연결 코드를 입력하면 신청 내역을 볼 수 있어요.</p>
   ${upsell.length?`<p style="margin-top:16px;font-weight:800">이런 서비스는 어때요?</p>
   <div class="chips" style="margin-top:9px">${upsell.map(o=>
    `<button type="button" class="chip" data-upsell="${esc(o.name)}">${o.name} +${won(o.price)}</button>`).join("")}</div>`:""}
  </div>`;
  $$("[data-upsell]").forEach(b=>b.onclick=()=>{b.textContent="추가 문의 접수됨 ✓";b.disabled=true;
   const apps=store.get("applications",[]);const a=apps.find(x=>x.receipt===res.receipt);
   if(a){a.upsell=[...(a.upsell||[]),b.dataset.upsell];store.set("applications",apps)}});
  $("#fResult").scrollIntoView({behavior:"smooth"});
 });
}
async function submitApplication(payload){
 let receipt="GP-"+Date.now().toString(36).toUpperCase(),notifyStatus="failed";
 try{
  const r=await fetch("/api/apply",{method:"POST",headers:{"Content-Type":"application/json"},
   body:JSON.stringify(payload)});
  const d=await r.json().catch(()=>({}));
  if(d.receipt)receipt=d.receipt;notifyStatus=d.notifyStatus||"failed";
 }catch{}
 if(notifyStatus!=="sent"){
  // 브라우저에서 직접 발송 (FormSubmit, 수신 isk7136@nate.com)
  try{
   const r=await fetch("https://formsubmit.co/ajax/isk7136@nate.com",{method:"POST",
    headers:{"Content-Type":"application/json",Accept:"application/json"},
    body:JSON.stringify({_subject:`[구조픽] 새 신청 접수 ${receipt} — ${payload.shop||payload.name}`,
     _template:"table",접수번호:receipt,신청종류:payload.type,이름:payload.name,연락처:payload.phone,
     이메일:payload.email||"",가게명:payload.shop||"",업종:payload.industry||"",
     선택구조:payload.structure||"",예상금액:payload.estimate||"",요청사항:payload.message||""})});
   const d=await r.json().catch(()=>({}));
   if(String(d.success)==="true")notifyStatus="sent";
  }catch{}
 }
 const code=Math.random().toString(36).slice(2,8).toUpperCase();
 const apps=store.get("applications",[]);
 const user=store.get("user",null);
 apps.unshift({...payload,receipt,code,notifyStatus,status:"접수됨",
  userEmail:user?.email||"",createdAt:new Date().toISOString()});
 store.set("applications",apps);
 return {receipt,code,notifyStatus};
}
function viewApply(q){
 page(`<section class="blk"><div class="wrap" style="max-width:760px">
 <div class="kicker">APPLY</div><h2>시안 신청</h2>
 <p class="lead">결제는 시안을 보고 마음에 들 때만 하세요. 신청하면 알림 메일이 바로 발송됩니다.</p>
 ${applyFormHTML({type:q.get("type")||"",structure:q.get("structure")||"",message:q.get("message")||""})}
 </div></section>`);
 initApplyForm();
}

// ---------- 구조픽 포토 ----------
function baHTML(img,label,white){
 return `<div class="ba" data-ba>
  <img class="before" src="${img}" alt="${esc(label)} 원본">
  <div class="afterWrap"><img src="${img}" alt="${esc(label)} 결과"
   ${white?'style="background:#fff;object-fit:contain;padding:8%"':""}></div>
  <span class="tag" style="left:14px">원본</span><span class="tag" style="right:14px">${white?"흰 배경 예시":"결과"}</span>
  <div class="handle"></div><input type="range" min="0" max="100" value="50" aria-label="${esc(label)} 비교"></div>`;
}
function initBA(){
 $$("[data-ba]").forEach(root=>{
  const range=$("input[type=range]",root),wrap=$(".afterWrap",root),handle=$(".handle",root);
  const img=$("img",wrap);
  const set=()=>{const v=+range.value;wrap.style.clipPath=`inset(0 0 0 ${v}%)`;handle.style.left=v+"%"};
  range.addEventListener("input",set);set();
 });
}
function viewPhoto(){
 const food="https://images.unsplash.com/photo-1553163147-622ab57be1c7?w=1200&q=80&auto=format&fit=crop";
 const chicken="https://images.unsplash.com/photo-1569058242253-92a9c755a0ec?w=1200&q=80&auto=format&fit=crop";
 const burger="https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=1200&q=80&auto=format&fit=crop";
 const cards=[
  ["배경 교체",food,"가게 분위기에 맞는 배경으로 바꿉니다."],
  ["밝기·선명도 보정",burger,"어둡게 찍힌 사진을 밝고 선명하게."],
  ["배경 제거",chicken,"예시는 흰 배경, 실제 작업물은 투명 PNG 누끼로 드립니다."],
  ["포스터·SNS",food,"메뉴명·가격을 넣은 포스터 비율로 제작합니다."]];
 page(`
 <section class="hero"><div class="wrap">
  <span class="badge">구조픽 포토 — 메뉴 사진 변환</span>
  <h1>찍은 메뉴 사진,<br><em>팔리는 사진으로</em></h1>
  <p class="sub">최대 10장 업로드 · 배경 교체 / 배경 제거 / 보정 / 포스터</p>
  <a class="btn" href="#photoApply">사진 변환 신청하기</a>
  <div style="margin-top:36px">${baHTML(food,"비빔밥 보정")}</div>
  <p style="color:var(--mut);font-size:14px;margin-top:10px">개념 예시입니다. 좌우로 밀어 원본과 결과를 비교하세요.</p>
 </div></section>
 <section class="blk" style="padding-top:10px"><div class="wrap">
  <h2>변환 종류</h2><div style="height:20px"></div>
  <div class="grid">${cards.map(c=>`<div><h3 style="margin-bottom:10px">${c[0]}</h3>
   ${baHTML(c[1],c[0],c[0]==="배경 제거")}<p style="color:#4b5563;margin-top:10px">${c[2]}</p></div>`).join("")}</div>
 </div></section>
 <section class="blk" style="background:var(--soft)"><div class="wrap">
  <h2>가격</h2><div style="height:20px"></div>
  <div class="grid">
   <div class="card"><h3>1장</h3><div class="price">${won(2900)}</div><p>한 장만 빠르게.</p></div>
   <div class="card" style="border:2px solid var(--blue)"><span class="pill">추천</span><h3 style="margin-top:8px">10장</h3><div class="price">${won(19900)}</div><p>메뉴판 전체 교체용.</p></div>
   <div class="card"><h3>월 50장</h3><div class="price">${won(29900)}</div><p>신메뉴가 자주 나오는 가게용.</p></div>
  </div>
  <div style="height:36px"></div><h2>이용 방법</h2><div style="height:16px"></div>
  <div class="steps">
   <div class="step"><div class="in"><div class="no">STEP 1</div><h3>사진 업로드</h3><p>최대 10장까지 한 번에 올리세요.</p></div></div>
   <div class="step hl"><div class="in"><div class="no">STEP 2</div><h3>변환 신청</h3><p>배경·보정·포스터 중 원하는 방식을 고르세요.</p></div></div>
   <div class="step"><div class="in"><div class="no">STEP 3</div><h3>결과 받기</h3><p>마이페이지에서 완성 파일을 내려받으세요.</p></div></div>
  </div>
 </div></section>
 <section class="blk" id="photoApply"><div class="wrap" style="max-width:760px">
  <h2>사진 변환 신청</h2><p class="lead">신청하면 알림 메일이 바로 발송되고, 결과는 마이페이지에 올라갑니다.</p>
  <form class="apply" id="photoForm">
   <label>사진 업로드 (최대 10장)<input type="file" id="pFiles" accept="image/*" multiple></label>
   <div class="uploadPrev" id="pPrev"></div>
   <label>변환 종류<select id="pStyle">
    <option>배경 교체</option><option>배경 제거 (투명 PNG)</option><option>밝기·선명도 보정</option>
    <option>음료·소품 추가</option><option>포스터·SNS 제작</option><option>텍스트 넣기</option><option>화질 업스케일</option></select></label>
   <label>요금제<select id="pPlan"><option>1장 2,900원</option><option>10장 19,900원</option><option>월 50장 29,900원</option></select></label>
   <label>이름<input name="name" required></label>
   <label>연락처<input name="phone" required inputmode="tel" placeholder="010-0000-0000"></label>
   <label>가게명<input name="shop"></label>
   <label>요청사항<textarea name="message" rows="3" placeholder="메뉴명, 가격, 원하는 배경 등"></textarea></label>
   <p class="err" id="pErr"></p>
   <button class="btn" type="submit">변환 신청하기</button>
   <div id="pResult"></div>
  </form>
  <div style="height:36px"></div>
  ${faqHTML([["배경 제거 결과는 어떻게 받나요?","예시는 흰 배경으로 보여드리지만 실제 작업물은 음식만 남는 투명 PNG 누끼 파일로 드립니다."],
   ["사진은 몇 장까지 올릴 수 있나요?","한 번에 최대 10장까지 올릴 수 있습니다."],
   ["결제는 어떻게 하나요?","신청 후 입금 안내를 드리고, 입금이 확인되면 크레딧이 충전되어 변환이 진행됩니다."]])}
 </div></section>`);
 $("#pFiles").addEventListener("change",e=>{
  const files=[...e.target.files].slice(0,10);
  $("#pPrev").innerHTML=files.map(f=>`<img src="${URL.createObjectURL(f)}" alt="">`).join("")});
 $("#photoForm").addEventListener("submit",async e=>{
  e.preventDefault();const fd=new FormData(e.target);
  const name=String(fd.get("name")||"").trim(),phone=String(fd.get("phone")||"").trim();
  if(!name||phone.length<9){$("#pErr").textContent="이름과 연락처를 입력해 주세요.";return}
  const n=$("#pFiles").files.length;
  const res=await submitApplication({type:"메뉴 사진 변환",name,phone,shop:fd.get("shop"),
   structure:$("#pStyle").value+" / "+$("#pPlan").value,
   message:`사진 ${n}장\n`+(fd.get("message")||""),estimate:$("#pPlan").value});
  $("#pResult").innerHTML=`<div class="ok"><b class="big">신청이 접수됐어요</b>
   <p>접수번호 <b>${esc(res.receipt)}</b> · 연결 코드 <b>${esc(res.code)}</b></p>
   <p>알림 메일: ${res.notifyStatus==="sent"?"발송됐습니다":"발송을 확인 중입니다"}</p></div>`;
 });
}
// ---------- 무료 검색 점검 ----------
function viewCheck(){
 page(`<section class="blk"><div class="wrap" style="max-width:820px">
 <div class="kicker">FREE CHECK</div><h2>무료 검색 점검</h2>
 <p class="lead">가게명과 지역을 넣으면 공개 웹을 실제로 검색해 7개 항목을 확인합니다. 확인되지 않는 항목은 솔직하게 표시합니다.</p>
 <form class="apply" id="checkForm">
  <label>가게명<input name="shop" required placeholder="예: 얼스어스"></label>
  <label>지역·주소<input name="region" required placeholder="예: 서울 마포구 연남동"></label>
  <button class="btn" type="submit" id="checkBtn">점검하기</button>
  <div id="checkResult"></div>
 </form></div></section>`);
 $("#checkForm").addEventListener("submit",async e=>{
  e.preventDefault();const fd=new FormData(e.target),btn=$("#checkBtn"),out=$("#checkResult");
  btn.disabled=true;btn.textContent="검색 중…";out.innerHTML="<p>공개 웹을 검색하고 있어요…</p>";
  try{
   const r=await fetch("/api/search-check",{method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({shop:fd.get("shop"),region:fd.get("region")})});
   const d=await r.json();
   if(!d.items)throw new Error(d.error||"점검 실패");
   const found=d.items.filter(i=>i.status==="found").length;
   const missing=d.items.filter(i=>i.status!=="found");
   out.innerHTML=`<div class="ok" style="background:#fff;border-color:var(--line)">
    <b class="big">확인됨 ${found} · 찾지 못함/확인 불가 ${d.items.length-found}</b>
    <div style="display:grid;gap:10px;margin-top:14px">${d.items.map(i=>`
     <div style="display:flex;gap:10px;align-items:flex-start">
      <span class="pill ${i.status==="found"?"green":i.status==="notfound"?"red":"gray"}">
       ${i.status==="found"?"확인됨":i.status==="notfound"?"찾지 못함":"확인 불가"}</span>
      <span><b>${esc(i.label)}</b> <span style="color:var(--mut)">${esc(i.note||"")}</span>
      ${i.evidence?` <a href="${esc(i.evidence)}" target="_blank" rel="noopener" style="color:var(--blue);font-weight:700">근거 보기</a>`:""}</span>
     </div>`).join("")}</div>
    ${missing.length?`<a class="btn" style="margin-top:20px" href="#/apply?message=${encodeURIComponent(
      `검색 점검 결과 (${fd.get("shop")} ${fd.get("region")}): 부족한 항목 ${missing.map(m=>m.label).join(", ")}`)}">부족한 부분 상담 신청</a>`:""}
   </div>`;
  }catch(err){out.innerHTML=`<p class="err">점검에 실패했어요. 잠시 후 다시 시도해 주세요.</p>`}
  btn.disabled=false;btn.textContent="점검하기";
 });
}
// ---------- 회원 / 마이페이지 / 관리자 ----------
async function hashPw(pw){
 const buf=await crypto.subtle.digest("SHA-256",new TextEncoder().encode("gujopick:"+pw));
 return [...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,"0")).join("");
}
function authForm(mode){
 page(`<section class="blk"><div class="wrap" style="max-width:480px">
 <h2>${mode==="signup"?"회원가입":"로그인"}</h2><div style="height:20px"></div>
 <form class="apply" id="authForm">
  ${mode==="signup"?`<label>이름<input name="name" required></label>`:""}
  <label>이메일<input name="email" type="email" required></label>
  <label>비밀번호<input name="password" type="password" required minlength="6"></label>
  <p class="err" id="aErr"></p>
  <button class="btn" type="submit">${mode==="signup"?"가입하기":"로그인"}</button>
  <p style="text-align:center">${mode==="signup"
    ?'이미 계정이 있나요? <a href="#/login" style="color:var(--blue);font-weight:700">로그인</a>'
    :'처음이신가요? <a href="#/signup" style="color:var(--blue);font-weight:700">회원가입</a>'}</p>
 </form></div></section>`);
 $("#authForm").addEventListener("submit",async e=>{
  e.preventDefault();const fd=new FormData(e.target);
  const email=String(fd.get("email")).trim().toLowerCase(),pw=await hashPw(String(fd.get("password")));
  const users=store.get("users",[]);
  if(mode==="signup"){
   if(users.some(u=>u.email===email)){$("#aErr").textContent="이미 가입된 이메일입니다.";return}
   const user={name:fd.get("name"),email,pw,role:email.startsWith("admin@")?"admin":"customer",
    credits:0,createdAt:new Date().toISOString()};
   users.push(user);store.set("users",users);store.set("user",{name:user.name,email,role:user.role});
  }else{
   const u=users.find(u=>u.email===email&&u.pw===pw);
   if(!u){$("#aErr").textContent="이메일 또는 비밀번호가 맞지 않습니다.";return}
   store.set("user",{name:u.name,email,role:u.role});
  }
  location.hash="#/mypage";
 });
}
function viewMypage(){
 const user=store.get("user",null);
 if(!user){location.hash="#/login";return}
 const users=store.get("users",[]),me=users.find(u=>u.email===user.email)||{};
 const apps=store.get("applications",[]).filter(a=>a.userEmail===user.email);
 const revs=store.get("revisions",[]).filter(r=>r.email===user.email);
 page(`<section class="blk"><div class="wrap">
 <h2>${esc(user.name)}님 마이페이지</h2>
 <p class="lead">${esc(user.email)} · 사진 크레딧 ${me.credits||0}장
 ${user.role==="admin"?' · <a href="#/admin" style="color:var(--blue);font-weight:800">관리자페이지</a>':""}</p>
 <div class="grid">
  <div class="card"><h3>내 신청 ${apps.length}건</h3>
   ${apps.length?apps.map(a=>`<p style="margin-top:10px"><span class="pill">${esc(a.status)}</span>
    <b>${esc(a.type)}</b> · ${esc(a.receipt)}<br><span style="color:var(--mut)">${esc(a.structure||"")} ${esc(a.estimate||"")}</span></p>`).join("")
    :"<p>아직 신청 내역이 없습니다.</p>"}
   <form id="linkForm" style="display:flex;gap:8px;margin-top:16px">
    <input name="code" placeholder="연결 코드" style="flex:1;border:1px solid var(--line);border-radius:11px;padding:11px 13px;font:inherit">
    <button class="btn small" type="submit">신청 연결</button></form>
   <p class="err" id="linkErr"></p></div>
  <div class="card"><h3>말로 고치는 수정 요청</h3>
   <p>“영업시간 바꿔줘”처럼 한 문장으로 남기세요.</p>
   <form id="revForm" style="display:grid;gap:10px;margin-top:14px">
    <textarea name="text" rows="3" required placeholder="예: 영업시간을 밤 10시까지로 바꿔줘"
     style="border:1px solid var(--line);border-radius:12px;padding:12px;font:inherit"></textarea>
    <button class="btn small" type="submit">수정 요청하기</button></form>
   ${revs.map(r=>`<p style="margin-top:10px"><span class="pill gray">${esc(r.status)}</span> ${esc(r.text)}</p>`).join("")}</div>
  <div class="card"><h3>검색 성적표</h3>
   <p>구독 고객의 플레이스 조회·홈페이지 방문·문의 수를 매달 기록해 보여드립니다.</p>
   <p style="margin-top:10px"><span class="pill gray">아직 기록 없음</span></p></div>
 </div>
 <button class="btn ghost" id="logout" style="margin-top:26px">로그아웃</button>
 </div></section>`);
 $("#logout").onclick=()=>{store.set("user",null);location.hash="#/"};
 $("#linkForm").addEventListener("submit",e=>{
  e.preventDefault();const code=new FormData(e.target).get("code").trim().toUpperCase();
  const all=store.get("applications",[]),a=all.find(x=>x.code===code);
  if(!a){$("#linkErr").textContent="연결 코드를 찾을 수 없습니다.";return}
  a.userEmail=user.email;store.set("applications",all);viewMypage()});
 $("#revForm").addEventListener("submit",e=>{
  e.preventDefault();const text=new FormData(e.target).get("text");
  const all=store.get("revisions",[]);
  all.unshift({email:user.email,text,status:"접수됨",createdAt:new Date().toISOString()});
  store.set("revisions",all);viewMypage()});
}
function viewAdmin(){
 const user=store.get("user",null);
 if(!user||user.role!=="admin"){
  page(`<section class="blk"><div class="wrap" style="max-width:560px">
  <h2>관리자페이지</h2><p class="lead">관리자 계정으로 로그인해야 볼 수 있습니다.</p>
  <a class="btn" href="#/login">로그인</a></div></section>`);return}
 const apps=store.get("applications",[]),users=store.get("users",[]),revs=store.get("revisions",[]);
 const paid=apps.filter(a=>a.status==="결제완료").length;
 page(`<section class="blk"><div class="wrap">
 <h2>관리자페이지</h2><p class="lead">신청 ${apps.length}건 · 회원 ${users.length}명 · 결제완료 ${paid}건
 (수수료: 첫 결제 50건까지 40%, 51건부터 50%, 반복매출 20% 기간 무제한)</p>
 <div class="tabs">${["신청","수정 요청","회원·권한"].map((t,i)=>
  `<button class="chip ${i===0?"on":""}" data-tab="${i}">${t}</button>`).join("")}</div>
 <div id="tab0"><div class="tblwrap"><table><tr><th>접수번호</th><th>종류</th><th>신청자</th><th>가게</th><th>금액</th><th>메일</th><th>상태</th></tr>
 ${apps.map((a,i)=>`<tr><td>${esc(a.receipt)}</td><td>${esc(a.type)}</td>
  <td>${esc(a.name)}<br>${esc(a.phone)}</td><td>${esc(a.shop||"")} ${esc(a.industry||"")}</td>
  <td>${esc(a.estimate||"")}</td>
  <td><span class="pill ${a.notifyStatus==="sent"?"green":"red"}">${a.notifyStatus==="sent"?"발송됨":"실패"}</span></td>
  <td><select data-status="${i}">${["접수됨","상담중","시안제작","결제완료","완료","취소"].map(s=>
   `<option ${a.status===s?"selected":""}>${s}</option>`).join("")}</select></td></tr>`).join("")
  ||'<tr><td colspan="7">신청이 없습니다.</td></tr>'}</table></div></div>
 <div id="tab1" hidden><div class="tblwrap"><table><tr><th>고객</th><th>요청</th><th>상태</th></tr>
 ${revs.map(r=>`<tr><td>${esc(r.email)}</td><td>${esc(r.text)}</td><td><span class="pill">${esc(r.status)}</span></td></tr>`).join("")
  ||'<tr><td colspan="3">수정 요청이 없습니다.</td></tr>'}</table></div></div>
 <div id="tab2" hidden><div class="tblwrap"><table><tr><th>이름</th><th>이메일</th><th>권한</th><th>크레딧</th></tr>
 ${users.map(u=>`<tr><td>${esc(u.name)}</td><td>${esc(u.email)}</td><td>${esc(u.role)}</td><td>${u.credits||0}장</td></tr>`).join("")
  ||'<tr><td colspan="4">회원이 없습니다.</td></tr>'}</table></div></div>
 </div></section>`);
 $$("[data-tab]").forEach(b=>b.onclick=()=>{
  $$("[data-tab]").forEach(x=>x.classList.remove("on"));b.classList.add("on");
  [0,1,2].forEach(i=>$("#tab"+i).hidden=i!==+b.dataset.tab)});
 $$("[data-status]").forEach(sel=>sel.onchange=()=>{
  const all=store.get("applications",[]);all[+sel.dataset.status].status=sel.value;
  store.set("applications",all)});
}
function viewDoc(kind){
 const terms=kind==="terms";
 page(`<section class="blk"><div class="wrap" style="max-width:760px">
 <h2>${terms?"이용약관":"개인정보처리방침"}</h2><div style="height:20px"></div>
 ${terms?`<div class="secList">
  <div class="secItem"><h3>서비스</h3><p>구조픽은 홈페이지 제작 시안을 먼저 보여드리고, 고객이 마음에 들어 결제할 때 제작을 시작합니다. 시안 열람 기간은 14일입니다.</p></div>
  <div class="secItem"><h3>가격</h3><p>홈페이지 제작비 99,000원이며 호스팅 연 39,000원, 도메인 대행 연 29,000원은 선택 사항입니다. 주문제작은 별도 문의입니다.</p></div>
  <div class="secItem"><h3>수정·교체</h3><p>결제 후 구조 교체 1회가 무료입니다. 그 외 수정 범위는 상담 시 안내합니다.</p></div>
  <div class="secItem"><h3>금지 사항</h3><p>가짜 후기, 리뷰 조작, 허위 경력 표기는 하지 않습니다. 검색 순위 등 결과를 보장하지 않습니다.</p></div></div>`
 :`<div class="secList">
  <div class="secItem"><h3>수집 항목</h3><p>이름, 연락처, 이메일, 가게명, 업종, 요청사항을 신청 확인과 상담 목적으로 수집합니다.</p></div>
  <div class="secItem"><h3>이용·보관</h3><p>상담과 제작 진행에 필요한 기간 동안 보관하며, 목적이 끝나면 파기합니다.</p></div>
  <div class="secItem"><h3>제3자 제공</h3><p>법령에 따른 경우를 제외하고 제3자에게 제공하지 않습니다. 신청 알림 메일은 담당자 메일함으로 발송됩니다.</p></div></div>`}
 </div></section>`);
}
// ---------- AI 상담 ----------
function initChat(){
 const root=$("#chatRoot");
 root.innerHTML=`<button class="chatFab" id="chatFab">${logoHTML}AI 상담</button>
 <div class="chatBox" id="chatBox" hidden>
  <header><span>구조픽 AI 상담</span><button id="chatClose" aria-label="닫기">✕</button></header>
  <div class="chatChips">${["카페인데 뭐부터 해요?","홈페이지 총비용은요?","사진 변환 가격","검색 1위 되나요?"]
   .map(q=>`<button class="chip" data-q="${q}">${q}</button>`).join("")}</div>
  <div class="chatMsgs" id="chatMsgs"></div>
  <form class="chatIn" id="chatForm"><input id="chatInput" placeholder="업종이나 고민을 적어주세요">
  <button class="btn small" type="submit">보내기</button></form>
 </div>`;
 const msgs=store.get("chat",[{from:"bot",text:"안녕하세요, 구조픽 AI 상담입니다. 업종과 고민을 알려주시면 맞는 서비스를 추천해 드릴게요."}]);
 const draw=()=>{const box=$("#chatMsgs");
  box.innerHTML=msgs.map(m=>`<div class="msg ${m.from}">${esc(m.text)}${
   m.rec?`<a class="rec" href="${m.rec.href}">${esc(m.rec.label)} →</a>`:""}</div>`).join("");
  box.scrollTop=box.scrollHeight;store.set("chat",msgs.slice(-40))};
 const answer=q=>{
  const t=q.toLowerCase();
  if(/1위|순위|보장/.test(t))return{text:"검색 순위는 보장할 수 없습니다. 대신 플레이스·홈페이지·인스타가 검색에서 제대로 보이도록 세팅하고, 구독 고객에게는 검색 성적표로 실제 수치를 보여드립니다."};
  if(/총비용|얼마|비용|가격/.test(t)&&/홈페이지|웹/.test(t))return{text:"홈페이지는 제작비 99,000원만으로 시작할 수 있어요. 호스팅 연 39,000원과 도메인 대행 연 29,000원은 선택 사항이라, 둘 다 맡기시면 첫 결제는 167,000원입니다.",
   rec:{href:"#/apply",label:"시안 신청하기"}};
  if(/사진|메뉴/.test(t))return{text:"메뉴 사진 변환은 1장 2,900원, 10장 19,900원, 월 50장 29,900원입니다. 배경 제거 실제 작업물은 투명 PNG 누끼로 드립니다.",
   rec:{href:"#/photo",label:"구조픽 포토 보기"}};
  if(/카페|음식|식당|맛집/.test(t))return{text:"카페·음식점은 네이버 플레이스 세팅(49,000원)과 메뉴 사진 변환(10장 19,900원)부터 추천합니다. 합쳐도 68,900원이에요.",
   rec:{href:"#/apply?type="+encodeURIComponent("네이버 플레이스 세팅"),label:"플레이스 세팅 신청"}};
  if(/로고/.test(t))return{text:"로고 제작은 49,000원부터입니다. 포트폴리오에서 등불·잔월 대표작을 확인해 보세요.",
   rec:{href:"#/service/logo",label:"로고 포트폴리오"}};
  if(/구독|매달|운영/.test(t))return{text:"월 구독은 베이직 99,000원, 스탠다드 199,000원, 프리미엄 399,000원입니다. 블로그·인스타·릴스·플레이스를 매달 운영합니다.",
   rec:{href:"#/subscription",label:"월 구독 보기"}};
  if(/점검|검색|보이/.test(t))return{text:"무료 검색 점검으로 가게가 검색에서 보이는지 7개 항목을 실제로 확인해 드립니다.",
   rec:{href:"#/check",label:"무료 검색 점검"}};
  const s=SERVICES.find(s=>t.includes(s.name.split(" ")[0]));
  if(s)return{text:`${s.name}은(는) ${s.price}입니다. ${s.desc}`,
   rec:{href:s.id==="website"?"#/homepage":s.id==="menu-photo"?"#/photo":`#/service/${s.id}`,label:"자세히 보기"}};
  return{text:"정확한 상담은 신청 폼으로 남겨주시면 담당자가 확인해 드립니다. 업종과 예산을 알려주시면 여기서도 추천해 드릴게요.",
   rec:{href:"#/apply",label:"상담 신청하기"}};
 };
 const send=q=>{if(!q.trim())return;msgs.push({from:"me",text:q});
  const a=answer(q);msgs.push({from:"bot",text:a.text,rec:a.rec});draw()};
 $("#chatFab").onclick=()=>{$("#chatBox").hidden=false;draw()};
 $("#chatClose").onclick=()=>{$("#chatBox").hidden=true};
 $$("[data-q]",root).forEach(b=>b.onclick=()=>send(b.dataset.q));
 $("#chatForm").addEventListener("submit",e=>{e.preventDefault();
  send($("#chatInput").value);$("#chatInput").value=""});
}
// ---------- 라우터 ----------
function route(){
 const hash=location.hash||"#/";
 const [path,qs]=hash.slice(1).split("?");
 const q=new URLSearchParams(qs||"");
 const seg=path.split("/").filter(Boolean);
 if(seg.length===0)return viewHome();
 if(seg[0]==="homepage")return viewHomepage();
 if(seg[0]==="sample")return viewSample(seg[1]);
 if(seg[0]==="services")return viewServices();
 if(seg[0]==="service")return viewService(seg[1]);
 if(seg[0]==="photo")return viewPhoto();
 if(seg[0]==="subscription")return viewSubscription();
 if(seg[0]==="check")return viewCheck();
 if(seg[0]==="apply")return viewApply(q);
 if(seg[0]==="login")return authForm("login");
 if(seg[0]==="signup")return authForm("signup");
 if(seg[0]==="mypage")return viewMypage();
 if(seg[0]==="admin")return viewAdmin();
 if(seg[0]==="terms")return viewDoc("terms");
 if(seg[0]==="privacy")return viewDoc("privacy");
 return viewHome();
}
addEventListener("hashchange",route);
initChat();route();
