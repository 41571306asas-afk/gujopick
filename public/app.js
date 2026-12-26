const SAMPLES=["1번 시네마틱 스크롤형","2번 기업 랜딩형","3번 중고차 매물형","4번 카페 메뉴형","5번 헤어샵형","6번 빵집형","7번 필라테스형","8번 헬스장형","9번 네일샵형","10번 술집형","11번 카페 프랜차이즈형","12번 3D 시네마틱 스크롤형","아직 잘 모르겠어요 — 시안 보고 정할게요"];
const chips=document.getElementById("sampleChips"),sel=document.getElementById("structureSel");
SAMPLES.forEach((s,i)=>{const o=document.createElement("option");o.textContent=s;sel.append(o);
 if(i<12){const b=document.createElement("button");b.type="button";b.textContent=s;
 b.onclick=()=>{document.querySelectorAll(".chips button").forEach(x=>x.classList.remove("on"));b.classList.add("on");sel.value=s;document.getElementById("apply").scrollIntoView({behavior:"smooth"})};chips.append(b)}});
// 숫자 카운트업 (1부터)
const io=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;io.unobserve(e.target);
 const end=+e.target.dataset.count,suf=e.target.dataset.suffix||"",t0=performance.now();
 const tick=t=>{const p=Math.min(1,(t-t0)/1200);e.target.textContent=Math.round(1+(end-1)*p).toLocaleString()+suf;if(p<1)requestAnimationFrame(tick)};requestAnimationFrame(tick)}));
document.querySelectorAll("[data-count]").forEach(el=>io.observe(el));
// 예상금액: 제작비 99,000 + 선택 옵션 (기본 꺼짐)
const est=()=>{let v=99000;if(document.getElementById("hosting").checked)v+=39000;
 if(document.getElementById("domain").checked)v+=29000;
 document.getElementById("estimate").textContent=v.toLocaleString()+"원";return v.toLocaleString()+"원"};
["hosting","domain"].forEach(id=>document.getElementById(id).onchange=est);
document.querySelectorAll("[data-type]").forEach(a=>a.onclick=()=>document.querySelector('[name=type]').value=a.dataset.type);
document.getElementById("applyForm").onsubmit=async e=>{e.preventDefault();
 const f=new FormData(e.target),body=Object.fromEntries(f);body.estimate=est();
 const r=document.getElementById("result");r.textContent="접수 중…";
 try{const res=await fetch("/api/apply",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
 const d=await res.json();
 let sent=d.notifyStatus==="sent";
 if(d.ok&&!sent){try{const fr=await fetch("https://formsubmit.co/ajax/isk7136@nate.com",{method:"POST",headers:{"Content-Type":"application/json",Accept:"application/json"},body:JSON.stringify({_subject:`[구조픽] 새 신청 접수 ${d.receipt} — ${body.shop||body.name}`,_template:"table",접수번호:d.receipt,신청종류:body.type,이름:body.name,연락처:body.phone,가게명:body.shop,업종:body.industry,선택구조:body.structure,요청사항:body.message,예상금액:body.estimate})});
 sent=String((await fr.json()).success)==="true"}catch{}}
 r.textContent=d.ok?`신청이 접수됐어요. 접수번호 ${d.receipt}`+(sent?" · 알림 메일이 발송됐습니다.":""):(d.error||"접수에 실패했어요. 다시 시도해 주세요.");
 if(d.ok)e.target.reset();}catch{r.textContent="네트워크 오류예요. 다시 시도해 주세요."}};
