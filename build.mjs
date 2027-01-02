import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
const read=p=>fs.readFileSync(p,'utf8'),write=(p,v)=>fs.writeFileSync(p,v);
for(let i=1;i<=6;i++)execFileSync('tar',['xf','media'+i+'.tar','-C','public']);
let file='public/assets/index-vf1xhrg0.js';
let code=read(file).replace('var X=dm();','var X=window.connectGujopick(()=>Tt, (plan,count)=>J8(plan,count));')
.replace(/wH="https:\/\/muse.ai[^"]+",gR="[^"]+"/,'wH="/maker.html#/new",gR="/menu-photo"')
.replace('h||p?s("a",{href:"#/mypage"','B?s("p",{className:"mt-6",children:"접수번호 "+B}):h||p?s("a",{href:"#/mypage"')
.replace('pe.linked||c?s("a",{href:"#/photo/jobs"','pe.id?null:pe.linked||c?s("a",{href:"#/photo/jobs"');
if(code.includes('var X=dm();')||!code.includes('window.connectGujopick'))throw Error('Missing site adapter');
write(file,code.replaceAll(/userId:Or\(([OdK])\)/g,"userId:($1||null)").replace('if(r)await X.logout','await X.logout').replace('T.role==="customer"?n("button",{type:"button",disabled:Pe,onClick:()=>p({kind:"grant-staff"', 'T.role==="customer"?n("button",{hidden:true,type:"button",disabled:Pe,onClick:()=>p({kind:"grant-staff"').replace('placeholder:"예: ABCDE-23456"','placeholder:"GP- 접수번호 입력"').replace('z.message&&s("p",{className:"mt-3 text-sm leading-relaxed text-[var(--dim)]",children:z.message})','z.receipt&&s("p",{className:"mt-3 text-xs font-bold",children:"접수번호 "+z.receipt}),z.message&&s("p",{className:"mt-3 text-sm leading-relaxed text-[var(--dim)]",children:z.message})'));

// 월 구독 세 가지에 "PG사 가입 없이 온라인 결제" 안내(pay/promise.mjs)
write(file,(await import('./pay/promise.mjs')).planCopy(read(file)));
for(let i=1;i<=6;i++)execFileSync('tar',['xf','samples'+i+'.tar','-C','public']);
// 휴대폰으로 음식을 찍는 인물 사진은 쓰지 않는다. 쓰이던 네 자리는 메뉴 사진으로 바꾸고 원본 파일도 내보내지 않는다
{
 const old='content-cafe-9vga85v9.jpg',code=read(file),alt='alt:"카페 메뉴를 휴대폰으로 촬영하는 모습"'
 if(code.split(old).length!==2||code.split(alt).length!==4)throw Error('Removed photo target missing')
 write(file,code.replace(old,'cafe-vanilla-9qa5cbdj.jpg').replaceAll(alt,'alt:"나무 받침에 놓인 바닐라 라떼"').replace('caption:"만드는 과정",alt:"나무','caption:"신메뉴 소개",alt:"나무'))
 fs.rmSync('public/assets/'+old)
}
const scripts='<script defer src="/gp-kakao.js"></script><script src="/delivery.js"></script><script src="/members.js"></script>';
for(const f of ['delivery.js','members.js'])fs.copyFileSync(f,'public/'+f);
write('public/index.html',read('main.html').replace('<script src="/connect.js">',scripts+'<script src="/connect.js">'));
write('public/order.html',read('order-page.html').replace('<script type="module"',scripts+'<script type="module"'));
const order='public/assets/index-e56e1dsf.js';
let js=read(order).replace('T.notifyStatus==="sent"){jr("sent");return}', 'T.notifyStatus==="sent"){jr("sent");return}if(T.notifyStatus==="failed"){jr("failed");return}').replace('function Zg(){let[e,t]=V("landing"),[i,r]=V(null),[a,n]=V("")','function Zg(){let q=new URLSearchParams(location.search),sample=Ce.find(v=>v.id===q.get("sample")),formOnly=q.has("gpForm");let[e,t]=V(sample&&!formOnly?"preview":"landing"),[i,r]=V(sample||null),[a,n]=V(formOnly&&sample?sample.id:"")').replace('var Li=Fh();','var Li=window.websiteActions(Rp,FR,()=>Jt);')
.replace('href:"#top","aria-label":"구조픽 홈으로"','href:"/","aria-label":"구조픽 홈으로"');
if(!js.includes('window.websiteActions('))throw Error('Unexpected order page');
// 신청 알림은 서버가 보낸다(studio/office.mjs). 손님 브라우저에서 메일을 보내던 옛 코드와 받는 주소를 화면 파일에서 뺀다
{const old=/var fn="[^"]+@[^"]+",MR=`https:\/\/formsubmit\.co\/ajax\/\$\{fn\}`;async function bg\(e,t\)\{/;if(!old.test(js))throw Error('Unexpected order mail');js=js.replace(old,'var fn="hello@gujopick.com",MR="/";async function bg(e,t){return{status:"failed",detail:""};')}
write(order,js);
write(file,read(file).replace('children:[n("div",{children:[s("label",{htmlFor:"auth-email"', 'children:[s("p",{className:"text-sm text-[var(--dim)]",children:"처음 방문하셨다면 회원가입 후 이용해 주세요. 비밀번호는 8자 이상 입력해 주세요."}),n("div",{children:[s("label",{htmlFor:"auth-email"').replace('다른 기기의 로그인은 종료됐습니다.','다른 기기의 로그인은 종료됐습니다.').replace('회원가입 후 내 작업에 아래 연결 코드를 입력하면 이 신청이 내 계정에 연결됩니다.','마이페이지에서 신청 내역을 확인할 수 있습니다.'));
let app=read('public/app.js');
let answer=app.slice(app.indexOf('const answer=q=>'),app.indexOf('const send=q=>',app.indexOf('정확한 상담은 신청 폼')));
write('public/connect.js',read('connect.js')+'\nfunction consult(q){const SERVICES=[];'+answer+';return answer(q).text}');

for(const p of ['members.js','delivery.js','connect.js','assets/index-vf1xhrg0.js','assets/index-e56e1dsf.js'])execFileSync('node',['--check','public/'+p]);

// Expose only the connected owner workflows. Member IDs are UUIDs.
const adminCode=read(file)
.replace('hR.map((Q)=>n("button"','hR.filter(Q=>["dashboard","applications","members","revisions"].includes(Q.id)).map((Q)=>n("button"')
.replace('I==="dashboard"&&QR()', 'I==="dashboard"&&n("div",{children:[s("div",{className:"mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4",children:[["오늘 상담신청",Oe.todayApps,"applications"],["신규 신청",Oe.newApps,"applications"],["전체 회원",V.members.length,"members"],["수정 요청",V.revisionRequests.length,"revisions"]].map(([label,value,key])=>n("button",{className:"rounded-2xl border border-[var(--border)] bg-white p-5 text-left",onClick:()=>et(key),children:[s("div",{className:"text-sm text-[var(--dim)]",children:label}),s("strong",{className:"text-2xl",children:value})]},label))}),s("a",{href:"/tm.html",className:"mb-6 block rounded-2xl bg-blue-600 p-5 text-lg font-bold text-white",children:"TM 영업관리  →"}),s("a",{href:"/menu-photo#/admin",className:"mb-6 block rounded-2xl bg-blue-600 p-5 text-lg font-bold text-white",children:"포토 입금 확인 · 결과물 관리 →"}),s("gp-me-referrals",{}),s("gp-booth-report",{}),JR()]})')
.replace('${z.shopName} ${z.name} ${z.phone} ${z.industry} ${z.message}', '${z.receipt} ${z.shopName} ${z.name} ${z.phone} ${z.industry} ${z.message}')
.replace('!["contracted","in_progress","completed"].includes(z.status)&&s("button"', 'false&&s("button"')
.replace('n("select",{"aria-label":`${z.shopName} 담당자 배정`','n("select",{hidden:true,"aria-label":`${z.shopName} 담당자 배정`')
.replaceAll('vr("직원 계정 만들기",()=>p({kind:"staff-account"}))','null')
.replace('z=V.members.filter((T)=>T.role==="staff").length','z=V.members.filter((T)=>T.role==="owner").length')
.replace('직원(관리자) ${z}명','대표 ${z}명')
.replace('s("option",{value:"staff",children:"직원(관리자)"})','s("option",{value:"owner",children:"대표"})')
.replace('T.role==="staff"?s(Re,{cls:"bg-black text-white ring-black",children:"직원 · 관리자 권한"})','T.role==="owner"?s(Re,{cls:"bg-black text-white ring-black",children:"대표 관리자"})')
.replace(/children:\[T\.role==="customer"\?n\("button",\{hidden:true,.*?T\.active\?s\(Xa,\{label:"사용 중지"/,'children:[T.role==="owner"?null:s("a",{href:"https://gujo.me/leave.html#m="+T.id,target:"_blank",rel:"noopener",style:{order:1,color:"#c8371f"},className:"inline-flex h-10 items-center rounded-lg border border-[var(--border)] px-4 text-sm font-bold",children:"탈퇴 처리"}),T.role==="owner"?null:T.active?s(Xa,{label:"사용 중지"')
.replace(" 직원은 '직원 계정 만들기'로 바로 만들 수 있습니다.","")
.replace('직원 권한을 회수하면 그 계정은 고객 계정으로 돌아가고 관리자 페이지에 들어올 수 없습니다. 담당자 실적과 수수료 기록은 그대로 남습니다.','사용을 중지하면 해당 회원의 모든 로그인 세션이 종료됩니다. 신청 내역은 유지됩니다. 탈퇴 처리는 그 회원의 자료를 모두 지우며 되돌릴 수 없습니다.');
write(file,adminCode);
execFileSync('node',['--check',file]);

// 로고 포트폴리오 7종 새 이미지·설명 교체 + 온솥 깨진 글자 수정.
// /assets/ 는 1년 캐시라 새 파일 이름을 쓰고, 본문 스크립트 주소에도 내용 해시를 붙인다.
{
  const logos = [
    ['him', 'logo-him-y5q2qva7.jpg', '종이 압인 · 한글 자모 심볼', '노란 벽 입체 사인 · 바벨 한글 심볼', '#17181c', '#f5b921', '#151517', '#ffc31f', '흰 종이에 힘 글자의 자모 구조로 조형한 심볼이 찍힌 힘짐 로고 클로즈업', '노란 벽에 검은 입체 글자로 붙인 힘짐 로고, 바벨이 힘 글자의 획이 되는 심볼'],
    ['limit', 'logo-limit-zk0g2h67.jpg', '검은 종이 · L 바벨 레터폼', 'LED 발광 간판 · 한계선 돌파 워드마크', '#f4f5f7', '#e63b2e', '#f6f5f1', '#ff3a1e', '검은 질감 종이에 흰 L자와 붉은 바벨 플레이트로 찍힌 리밋짐 로고 클로즈업', '어두운 벽에 켜진 LED 간판, 붉은 I가 한계선을 뚫고 올라가는 리밋짐 LIMIT 로고'],
    ['bullfit', 'logo-bullfit-74vc44n2.jpg', '크림 종이 압인 · 황소 마스코트 배지', '주황 철판 간판 · 황소 심볼', '#191b1e', '#f5b921', '#191412', '#ee4a1b', '아치형 BULLFIT 글자 아래 노란 뿔의 황소 마스코트와 크로스핏 배너가 있는 불핏 로고', '주황색 철판 위에 검은 황소 얼굴과 크림색 BULLFIT 글자를 올린 불핏 로고'],
    ['yeou', 'logo-yeou-r8gpyykv.jpg', '종이 압인 · 여우 라인 일러스트', '두꺼운 종이 활판 인쇄 · 여우 얼굴 심볼', '#274068', '#e07b39', '#33201a', '#d9561c', '아치 테두리 안에 앉은 여우 라인 일러스트와 세로 여우 글자가 찍힌 여우커피 로고 클로즈업', '살구색 종이에 눌러 찍은 여우 얼굴과 코끝에서 떨어지는 커피 방울, 여우커피 로고'],
    ['barrel', 'logo-barrel-cs90mm84.jpg', '검은 종이 금박 · 원형 배지', '녹색 종이 금박 · 오크통 음표', '#d9b45c', '#8a6420', '#ddb56c', '#0f241d', '검은 종이에 금박으로 찍힌 배럴노트 원형 배지와 오크통, 밀 이삭 클로즈업', '짙은 녹색 종이에 금박으로 찍은 배럴노트 로고, 오크통이 음표가 되고 보리 이삭이 감싼 심볼'],
    ['taegun', 'logo-taegun-9xpx5sfe.jpg', '종이 압인 · 육각 TG 모노그램', '콘크리트 외벽 간판 · TG 건물 심볼', '#2e333b', '#7c828c', '#0f2348', '#f2641a', '연회색 종이에 음각으로 찍힌 태건건설 육각 테두리 안 TG 모노그램 클로즈업', '노출 콘크리트 벽에 붙인 태건건설 입체 간판, T와 G로 세운 건물에 주황 지붕을 얹은 심볼'],
    ['hongyeon', 'logo-hongyeon-g8xe3ksx.jpg', '레드 배경 카드 · 연꽃 라인 엠블럼', '붉은 종이 금박 · 겹연꽃 문장', '#c8102e', '#7a0a1e', '#9c101c', '#f0d49a', '붉은 배경 위 흰 카드에 아치 창과 연꽃 라인 엠블럼, 세리프 영문이 찍힌 홍연 로고', '붉은 종이에 금박으로 찍은 홍연 로고, 회문 테두리 안 겹연꽃과 물결 문양'],
    ['onsot', 'logo-onsot-21dxhfcz.jpg'],
  ];
  let c = read(file);
  const swap = (a, z) => {
    if (c.split(a).length !== 2) throw Error('Unexpected logo markup: ' + a.slice(0, 60));
    c = c.replace(a, () => z);
  };
  for (const [id, old, style, style2, fg, accent, fg2, accent2, alt, alt2] of logos) {
    const name = 'logo-' + id + '-2612.jpg';
    fs.copyFileSync('logos/' + name, 'public/assets/' + name);
    swap('./assets/' + old, './assets/' + name);
    if (!style) continue;
    swap('style:"' + style + '",fg:"' + fg + '",accent:"' + accent + '"', 'style:"' + style2 + '",fg:"' + fg2 + '",accent:"' + accent2 + '"');
    swap('alt:"' + alt + '"', 'alt:"' + alt2 + '"');
  }
  write(file, c);
  execFileSync('node', ['--check', file]);
}

const brandLogo=await import('./brand/install.mjs');brandLogo.bundles(file,order);

// Premium white signup (시안 1안): Toss/Apple-style spacing, soft filled
// inputs, blue point color, plus a required "구조픽을 찾은 이유" field whose
// value is sent with the register request and shown in the admin member list.
{
  let auth = read(file);
  const patch = (before, after) => {
    if (auth.split(before).length !== 2) throw Error('Unexpected signup markup: ' + before.slice(0, 60));
    auth = auth.replace(before, () => after);
  };
  patch('bg-[var(--surface-alt)]",children:n("div",{className:"mx-auto grid w-full max-w-[1120px] gap-0 px-5 py-10 sm:px-6 sm:py-16',
    'bg-white",children:n("div",{className:"mx-auto grid w-full max-w-[1120px] gap-0 px-5 py-12 sm:px-6 sm:py-20');
  patch('h-fit rounded-3xl border border-[var(--border)] bg-white p-6 shadow-[0_24px_60px_-32px_rgba(11,30,82,0.35)] sm:p-9',
    'h-fit rounded-[28px] bg-white p-7 shadow-[0_2px_8px_rgba(0,0,0,0.04),0_24px_64px_-24px_rgba(11,30,82,0.18)] ring-1 ring-black/[0.04] sm:p-10');
  patch('className:"mt-8 space-y-5"', 'className:"mt-7 space-y-6"');
  patch('var fr="h-[52px] w-full rounded-lg border border-[var(--border)] bg-white px-4 text-base outline-none transition focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/15",kr="mb-2 block text-sm font-bold"',
    'var fr="h-[56px] w-full rounded-2xl border border-transparent bg-[#f2f4f6] px-5 text-base font-medium text-[#191f28] outline-none transition placeholder:font-normal placeholder:text-[#b0b8c1] focus:border-[var(--accent)] focus:bg-white focus:ring-4 focus:ring-[var(--accent)]/10",kr="mb-2.5 block text-[13px] font-semibold text-[#4e5968]"');
  patch('shopName:F.trim()})', 'shopName:F.trim(),discoverySource:document.getElementById("auth-source")?.value||""})');
  patch('if(!u)return O("개인정보 수집·이용에 동의해 주세요.")',
    'if(!document.getElementById("auth-source")?.value)return O("구조픽을 찾은 이유를 선택해 주세요.");if(!u)return O("개인정보 수집·이용에 동의해 주세요.")');
  const consent = 'n("label",{className:"flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-[var(--dim)]",children:[s("input",{type:"checkbox",checked:u';
  const sourceField = 'n("div",{children:[s("label",{htmlFor:"auth-source",className:kr,children:"구조픽을 찾은 이유"}),n("select",{id:"auth-source",name:"discoverySource",required:!0,defaultValue:"",className:fr+" appearance-none",children:[s("option",{value:"",disabled:!0,children:"선택해 주세요"}),...["네이버 검색","인스타그램","지인 추천","광고","기타"].map((v)=>s("option",{value:v,children:v}))]})]}),';
  patch(consent, sourceField + consent);
  patch('개인정보(이메일, 이름, 연락처, 가게명) 수집·이용에 동의합니다.',
    '개인정보(이메일, 이름, 연락처, 가게명, 구조픽을 찾은 이유) 수집·이용에 동의합니다.');
  auth = auth.replace('className:"h-[54px] w-full rounded-lg bg-[var(--accent)] text-base font-bold text-white transition hover:bg-[var(--accent-strong)] disabled:opacity-60",children:h.isPending',
    'className:"h-[56px] w-full rounded-2xl bg-[var(--accent)] text-base font-bold text-white transition hover:bg-[var(--accent-strong)] active:scale-[0.99] disabled:opacity-60",children:h.isPending');
  if (!auth.includes('auth-source') || !auth.includes('discoverySource:document')) throw Error('Signup source field missing');
  // Surface the source in the admin member list when the backend returns it.
  auth = auth.replace('T.phone&&` · ${T.phone}`', 'T.phone&&` · ${T.phone}`,T.discoverySource&&` · 유입: ${T.discoverySource}`');
  write(file, auth);
  execFileSync('node', ['--check', file]);
}

// Publish the support mailbox separately from private application notifications.
const support = 'hello@gujopick.com';
const tel = '070-8027-1512';
const contactLink = 's("a",{href:"mailto:'+support+'",className:"font-semibold underline",children:"'+support+'"})';
function addContact(bundle, before, after) {
  const source = read(bundle);
  if (source.split(before).length !== 2) throw Error('Unexpected contact markup in '+bundle);
  write(bundle, source.replace(before, () => after));
}
for (const channel of ['서비스 신청 폼 또는 AI 상담', '구조픽 포토 신청 폼']) {
  const suffix = channel.startsWith('서비스') ? ' · 사업자 정보는 계약 시 계약서에 명시합니다' : '';
  const attrs = suffix ? 'className:"mt-3",' : '';
  addContact(file, 's("p",{'+attrs+'children:"상호 : 구조픽 · 문의 : '+channel+'으로 접수'+suffix+'"',
    'n("p",{'+attrs+'children:["상호 : 구조픽 · 이메일 문의 ", '+contactLink+', " · '+channel+'으로도 접수 가능'+suffix+'"]');
}
addContact(file, '명시합니다. 문의는 서비스 신청 폼 또는 AI 상담으로 접수해 주세요.',
  '명시합니다. 고객센터 '+tel+', 이메일 '+support+', 서비스 신청 폼 또는 AI 상담으로 문의해 주세요.');
addContact(file, '개인정보 관련 문의는 서비스 신청 폼 또는 AI 상담으로 접수해 주세요.',
  '방문 통계 안내 · 매일 바뀌는 브라우저 식별자, 유입 채널과 캠페인, 페이지 이동 시각, 공유 클릭과 신청 여부를 서비스 분석을 위해 30일간 보관합니다. 영업 링크 안내 · 구조픽 직원이나 파트너가 보낸 링크(gujo.me/r/ 로 시작)로 접속하면 담당 직원, 들어온 앱이나 사이트 이름, 휴대폰과 PC 구분, 접속 시각을 30일짜리 쿠키로 구분해 기록하고 180일 뒤 삭제합니다. 30일 안에 가입하면 담당 직원이 상담과 인센티브 정산을 위해 상호, 이름, 연락처, 진행 단계와 결제금액을 볼 수 있습니다. 파트너 링크 안내 · 구조픽 파트너가 보낸 링크도 같은 방식으로 기록합니다. 그 링크로 가입한 분이 결제하면 파트너에게는 상호의 첫 글자와 상품, 결제금액, 환불 여부만 보이고 이름과 연락처는 보이지 않습니다. 파트너가 만들어 넘긴 홈페이지는 상호와 결제 여부, 결제금액이 보입니다. 파트너로 등록한 분의 이름, 연락처, 계좌(사업자는 상호와 사업자등록번호)는 정산과 세금 신고에 쓰고 세법에 따라 5년간 보관합니다. 브라우저의 추적 거부 설정을 켜면 기록하지 않습니다. 고객 홈페이지 안내 · 구조픽으로 만든 홈페이지에 남긴 문의와 예약의 이름과 연락처, 내용은 그 홈페이지 운영자에게 전달하고, 문의는 90일 뒤, 예약 연락처는 예약일에서 90일 뒤 삭제합니다. 분쟁을 조정하거나 민원을 처리할 때 구조픽 관리자가 문의, 예약, 주문 내역을 확인할 수 있고, 열어 본 시각을 기록합니다. 구조픽 ME 안내 · 페이지에 남긴 문의, 예약, 주문의 이름과 연락처, 내용은 그 페이지 운영자에게 전달하고 30일 뒤 삭제합니다. 비밀번호 재설정 인증번호는 Resend를 통해 가입한 이메일로 보냅니다. 소식 메일은 Resend를 통해 구독자의 이메일로 보냅니다. 새 접수 알림을 켜면 기기의 알림 주소를 보관하고 끄면 바로 삭제합니다. 인스타그램을 연결하면 계정 아이디와 이름, 연결 토큰, 자동 답장 규칙을 답장 발송에만 쓰고, 연결을 해제하거나 삭제를 요청하면 바로 삭제합니다. 개인정보 관련 문의는 '+support+', 서비스 신청 폼 또는 AI 상담으로 접수해 주세요.');
addContact(order, 'children:"이 페이지의 견본은 가상의 가게 예시입니다."})',
  'children:"이 페이지의 견본은 가상의 가게 예시입니다."}),c("p",{className:"mt-2 text-base",children:["이메일 문의 ", '+contactLink+']})');
// 견본과 웹플랫폼을 베끼지 못하게 하는 조항과, 웹플랫폼을 산 사람이 받는 것
{const {feeText}=await import('./shop/fees.mjs')
 addContact(file, '["자료 제공과 검수",', '["견본과 웹플랫폼의 권리","구조픽이 만든 홈페이지 견본, 편집 도구, 웹플랫폼의 디자인, 코드, 글, 움직임에 관한 권리는 구조픽(애디랩컴퍼니) 또는 정당한 권리자에게 있습니다. 허락 없이 전부 또는 일부를 복제하거나, 프로그램으로 모아 가거나, 숨긴 코드를 풀어 보거나, AI의 학습이나 코드 만들기에 넣거나, 이를 이용해 비슷한 상품을 만들어 팔 수 없습니다. 어기면 이용을 멈추고 삭제를 요청하며, 생긴 손해를 법에 따라 청구합니다. 구경하거나, 구조픽에서 내 가게로 바꿔 써 보거나, 출처를 밝히고 짧게 소개하는 것은 자유롭습니다. 견본이 다른 주소에서 열리면 그 주소를 구조픽에 알리는 표시가 들어 있고, 방문한 사람의 정보는 모으지 않습니다. 고객이 올린 사진, 상호, 글의 권리는 고객에게 있습니다."],["웹플랫폼 이용 범위","웹플랫폼을 구매하면 고른 플랫폼 한 벌을 구조픽 서버에서 기간 제한 없이 운영할 수 있습니다. 구매 금액은 990,000원 한 번이고 월 이용료는 없습니다. 사진과 파일은 합쳐 30GB까지 둘 수 있습니다. 결제 화면에서 카드나 무통장입금으로 낸 거래에는 업체의 한 달 거래액에 따라 결제 이용료('+feeText()+', 부가세와 카드사 수수료 별도)가 있고 업체의 정산 금액에서 뺍니다. 소스 코드는 제공하지 않으며, 플랫폼을 복제하거나 다시 팔 수 없습니다. 플랫폼을 다른 사람에게 넘길 때는 구조픽에 알려 운영자를 바꿉니다. 회원과 거래 기록은 엑셀로 받을 수 있습니다. 구조픽이 이 서비스를 끝낼 때는 90일 전에 알리고 자료를 받을 시간을 드립니다."],["자료 제공과 검수",');}
// 구조픽이 직접 파는 것과 회원이 파는 것을 나눠 알린다
addContact(file, '["자료 제공과 검수",', '["직접 판매와 입점 판매","홈페이지 제작, 메뉴 사진, 월 관리, 이용권처럼 구조픽이 직접 파는 상품은 구조픽(애디랩컴퍼니)이 판매자입니다. 구조픽 ME 페이지에 회원이 올린 상품은 그 회원이 판매자이고, 구조픽은 통신판매중개자로서 거래 당사자가 아닙니다. 판매자가 누구인지는 결제 화면에 표시합니다. 입점 상품의 내용, 배송, 환불은 판매자가 책임지며, 분쟁이 생기면 구조픽이 판매자 정보를 제공하고 해결을 돕습니다."],["구조픽 ME 판매 대금과 환불","구조픽 ME 카드 판매를 이용하는 경우의 조건입니다. 손님이 카드로 결제한 대금은 전자결제대행사 페이플을 통해, 판매자 화면에 표시한 수수료와 부가세를 뺀 뒤 판매자가 등록한 계좌로 보냅니다. 목요일부터 수요일까지의 판매분을 다음 주 금요일에 보냅니다. 발송하지 않은 주문, 이용일이 지나지 않은 예약, 환불을 처리 중인 주문은 그 사유가 끝난 뒤의 금요일에 보냅니다. 결제대행사나 은행 사정으로 늦어지면 확인되는 날 바로 보냅니다. 판매자는 손님의 청약철회와 환불 요청을 법에서 정한 기간 안에 처리해야 합니다. 입금한 뒤의 환불은 다음 입금액에서 빼고, 모자란 금액은 판매자가 냅니다. 내지 않은 금액이 있으면 새 카드 결제와 페이지 삭제가 제한되고, 구조픽이 손님에게 먼저 환불한 뒤 판매자에게 청구할 수 있습니다. 구조픽은 부가가치세법에 따라 판매 내역을 국세청에 제출할 수 있습니다."],["자료 제공과 검수",');
addContact(file, '["보관과 삭제",', '["구조픽 ME 판매와 정산","구조픽 ME 카드 판매를 이용하는 경우입니다. 상품을 카드로 결제하면 주문한 페이지의 판매자에게 주문 내용과 결제 상태를 전달합니다. 판매자가 계좌를 등록하면 계좌번호와 생년월일 또는 사업자등록번호를 계좌 확인을 위해 페이플에 전달하고 구조픽은 저장하지 않습니다. 은행 이름, 계좌 끝 네 자리, 예금주, 페이플이 준 계좌 식별값은 정산에만 씁니다. 판매자가 적은 상호, 대표자, 사업자등록번호, 연락처, 주소와 이메일은 결제하는 손님에게 보여 줍니다. 판매와 정산 기록은 법에 따라 5년간 보관합니다."],["보관과 삭제",');
addContact(file, '["보관과 삭제",', '["구조픽 ME 후기","상품을 산 분이 접수증이나 주문 화면에서 후기를 쓰면 적은 이름, 별점, 후기 글, 고른 옵션, 쓴 날짜가 판매 페이지에 공개됩니다. 주문자 이름과 연락처는 공개하지 않습니다. 쓴 분이 지우거나 판매 페이지가 없어질 때까지 보관합니다. 판매자는 답글을 달거나 글을 가릴 수 있고, 가린 후기의 별점은 평균에 그대로 들어가며 가린 개수를 함께 보여 줍니다."],["보관과 삭제",')
addContact(file, '["보관과 삭제",', '["홈페이지 무료 공개 안내","홈페이지를 하루 무료로 공개하면 끝나기 전과 끝난 뒤에 한 번씩 이메일과 카카오톡으로 알려 드립니다. 이메일은 Resend, 카카오톡은 솔라피와 카카오를 통해 보내며, 가입할 때 적은 이메일과 휴대폰 번호, 가게 이름, 끝나는 시각만 전달합니다. 언제 보냈는지는 13개월 동안 보관합니다."],["가입과 신청 횟수 제한","자동으로 가입하거나 비밀번호를 맞혀 보는 일을 막으려고 접속 주소(IP)마다 시도한 횟수를 몇 분 동안 셉니다. 다른 곳에는 쓰지 않습니다."],["보관과 삭제",')
if (process.env.R2_FILE_BUCKET) addContact(file, '["보관과 삭제",', '["구조픽 ME 자료 파일","판매자가 전자책이나 강의 파일을 올리면 공개되지 않는 저장소(Cloudflare R2)에 보관하고, 산 분에게만 잠깐 열리는 주소로 드립니다. 환불을 확인할 때 쓰려고 산 분이 자료를 처음 연 시각과 횟수를 보관하고 판매자와 함께 봅니다. 결제가 끝나면 적어 주신 이메일로 주문 확인 메일을 한 번 보냅니다(발송사 Resend). 판매자가 파일을 지우면 저장소에서도 지웁니다."],["보관과 삭제",')
// 홈페이지는 손님이 만들고 미리 본 뒤에 결제한다. 약관과 상품 설명이 실제 순서와 환불 기준을 같게 말하도록 맞춘다
addContact(file, '홈페이지 제작은 두 가지 구조 시안을 먼저 보여드리고, 마음에 드는 방향을 고르신 뒤 결제하시면 제작에 들어갑니다. 결제 후 구조 교체는 1회 무료입니다.',
  '홈페이지를 직접 만드시는 경우 만들기, 고치기, 미리보기는 무료이고, 처음 공개한 때부터 하루(24시간) 동안 무료로 열립니다. 무료 공개는 사업자번호 하나에 한 번, 사업자번호가 없으면 한 사람당 한 번입니다. 완성된 화면을 확인하고 계속 운영하실 때 결제하며, 결제하면 만든 내용과 주소가 그대로 이어집니다. 제작을 맡기시는 경우에는 작업 범위, 기간, 금액, 환불 기준을 적은 견적서를 먼저 보내 드리고, 동의와 결제를 확인한 뒤 작업을 시작합니다.');
addContact(file, '표시 가격은 부가세 별도일 수 있습니다."],["월 구독",',
  '홈페이지 제작비는 부가세를 포함한 금액이고, 다른 서비스의 부가세 포함 여부는 견적서나 결제 화면에 표시합니다."],["홈페이지 환불 기준","홈페이지를 직접 만들어 결제하신 경우의 기준입니다. 결제 전에 완성된 화면을 무료로 확인하실 수 있으므로, 결제하고 홈페이지가 열린 뒤에는 단순 변심으로 환불되지 않습니다. 이 내용은 결제 화면에서 따로 알리고 동의를 받습니다. 홈페이지가 작동하지 않거나 안내한 내용과 다르면 구조픽이 먼저 고쳐 드리고, 고치지 못하면 제작비를 전액 환불합니다. 같은 주문을 두 번 결제했거나 금액이 잘못 결제된 경우, 결제했지만 홈페이지가 열리지 않은 경우에도 전액 환불합니다. 호스팅은 남은 기간을 날짜로 계산해 환불합니다. 도메인은 등록 전에는 전액 환불하고, 등록한 뒤에는 등록 기관에 낸 비용이 있어 환불되지 않습니다. 전화 상담으로 신청하신 경우에도 같은 기준을 적용합니다. 다만 전자상거래법과 방문판매법 등 법에서 청약철회나 환불을 보장하는 경우에는 이 기준보다 법이 먼저 적용됩니다. 환불은 고객센터 '+tel+' 또는 '+support+'으로 요청해 주세요."],["맡기는 제작의 환불 기준","로고, 영상, 플레이스, 맞춤 홈페이지처럼 구조픽이 직접 작업하는 상품은 작업 전에 보내 드린 견적서의 환불 기준을 따릅니다. 견적서에 환불 기준이 없으면 작업을 시작하기 전에는 전액 환불하고, 시작한 뒤에는 이미 한 작업의 금액을 뺀 나머지를 환불합니다."],["월 구독",');
addContact(file, '완성 후 함께 확인한 뒤 오픈하며, 이후 수정은 구독 또는 별도 협의로 진행합니다.', '맡기신 제작은 완성본을 함께 확인한 뒤 오픈하며, 이후 수정은 구독 또는 별도 협의로 진행합니다. 직접 만드신 홈페이지는 결제한 뒤에도 편집기에서 직접 고칠 수 있습니다.');
addContact(file, '두 가지 시안을 먼저 비교해 보고 마음에 들 때만 결제하세요.', '직접 고치고 미리 본 뒤 마음에 들 때만 결제하세요.');
addContact(file, '["두 가지 시안 비교","가게 사진과 문구를 넣어 두 가지 구조 시안을 만들어 보여드립니다."],["결제 · 제작","마음에 드는 시안을 고르고 결제하면 제작에 들어갑니다. 결제 후 구조 교체 1회는 무료입니다."],["오픈","완성된 홈페이지를 함께 확인한 뒤 오픈합니다. 호스팅과 도메인도 함께 연결합니다."]',
  '["고치고 미리 보기","가게 사진과 문구를 넣고 고치면서 바로 확인합니다. 처음 공개하면 하루 동안 무료로 열립니다."],["결제","완성된 화면을 보고 계속 운영할 때만 결제합니다. 만든 내용과 주소가 그대로 이어집니다."],["정식 운영","결제한 뒤에도 사진과 글을 직접 고칠 수 있습니다. 월 이용료는 없고, 도메인은 필요할 때만 고릅니다."]');
addContact(file, '["두 가지 구조 시안 비교","가게 사진과 문구를 넣어 두 가지 시안을 먼저 보여드립니다."],["마음에 들 때만 결제","결제 후 구조 교체 1회는 무료입니다."]',
  '["결제 전 무료 미리보기","가게 사진과 문구를 넣은 화면을 고치면서 확인합니다. 처음 공개하면 하루 동안 무료로 열립니다."],["마음에 들 때만 결제","결제한 뒤에도 사진과 글을 직접 고칠 수 있습니다."]');
addContact(file, '{label:"시안 비교",title:"두 가지 시안을 비교합니다",body:"가게 사진과 문구가 들어간 시안을 보고 결정합니다.",items:["두 가지 구조 시안","마음에 들 때만 결제","결제 후 구조 교체 1회 무료"]}',
  '{label:"미리보기",title:"우리 가게 화면을 확인합니다",body:"가게 사진과 문구가 들어간 화면을 보고 결정합니다.",items:["직접 고치며 확인","하루 무료 공개","마음에 들 때만 결제"]}');
addContact(file, '"신청하면 두 가지 구조 시안을 비교해 보여드립니다","마음에 들 때만 결제, 결제 후 구조 교체 1회 무료"',
  '"사진과 문구를 넣은 화면을 결제 전에 무료로 확인합니다","마음에 들 때만 결제, 결제한 뒤에도 직접 수정"');
addContact(file, '홈페이지는 두 가지 구조 시안을 먼저 보여드립니다. 플레이스부터', '홈페이지는 직접 고치면서 미리 볼 수 있습니다. 플레이스부터');
addContact(file, 'check:"결제 후 구조 교체 1회 무료"', 'check:"완성본을 확인하고 오픈해요"');
// 고객이 만든 홈페이지에서 파는 상품의 수수료, 정산, 주문 정보. 판매자는 계좌를 넣을 때 이 조건에 동의한다(shop/orders.mjs 의 deal). 요율은 shop/fees.mjs 한 곳에서 가져온다
{const {feeText}=await import('./shop/fees.mjs'),card=(await import('./pay/payple.mjs')).mode()!=='off'
 addContact(file, '["자료 제공과 검수",', '["홈페이지 판매와 수수료","구조픽으로 만든 홈페이지에서 온라인 결제를 켠 경우의 조건입니다. 상품과 이용권, 숙소의 판매자는 그 홈페이지를 운영하는 회원이고, 구조픽은 통신판매중개자로서 거래 당사자가 아닙니다. 상품의 내용과 배송, 교환, 환불은 판매자가 책임지며, 판매자는 손님의 청약철회와 환불 요청을 법에서 정한 기간 안에 처리해야 합니다. 구조픽 수수료는 한 달 결제 금액 '+feeText()+'이고 부가세는 따로 더합니다. 각 구간의 요율은 그 구간에 든 금액에만 적용하고, 환불한 금액에는 수수료를 받지 않습니다. 판매자는 돈을 받을 계좌를 넣을 때 이 조건에 동의하며, 동의하기 전의 주문에는 수수료가 없습니다. '+(card?'카드로 결제된 대금은 구매가 확정된 뒤 수수료와 부가세, 카드사 수수료를 빼고 매주 금요일에 판매자 계좌로 보냅니다. ':'')+'무통장입금처럼 판매자가 바로 받은 대금의 수수료는 '+(card?'카드 정산에서 빼고, 빼지 못한 금액은 ':'')+'매달 1일에 청구합니다. 1,000원보다 적으면 다음 달로 넘깁니다. 10일까지 내지 않으면 판매자가 직접 받는 결제 수단을 멈추고, 내면 바로 다시 엽니다. '+(card?'정산한 뒤 환불된 금액은 다음 정산에서 빼거나 청구합니다. ':'')+'구조픽은 부가가치세법에 따라 판매 내역을 국세청에 제출할 수 있습니다."],["자료 제공과 검수",')
 addContact(file, '["보관과 삭제",', '["홈페이지 주문","구조픽으로 만든 홈페이지에서 주문하면 이름, 휴대폰 번호, 받는 주소, 배송 요청과 남긴 말을 그 홈페이지의 판매자에게 전달합니다. 무통장입금을 고르면 입금하는 분 이름과 현금영수증 번호도 전달합니다. 환불받을 계좌는 판매자가 환불을 처리하면 지웁니다. 결제창만 열고 결제하지 않은 주문은 2일 뒤, 접수만 했거나 입금하지 않은 주문은 90일 뒤 지우고, 결제한 주문은 전자상거래법에 따라 5년간 보관합니다. 판매자가 넣은 계좌는 정산과 입금 안내에만 쓰고, 입금 계좌는 주문한 손님에게만 보여 줍니다.'+(card?' 정산 받을 계좌를 넣으면 계좌번호와 생년월일 또는 사업자등록번호를 계좌 확인을 위해 페이플에 전달하며, 생년월일은 저장하지 않습니다.':'')+' 이메일을 적으면 주문과 배송 안내를 보내며, 메일은 Resend를 통해 보냅니다."],["홈페이지 회원","구조픽으로 만든 홈페이지에 회원으로 가입하면 이메일, 이름, 휴대폰 번호, 배송지, 주문 내역, 광고 수신 동의 여부를 그 홈페이지의 운영자가 회원 관리와 주문 처리에 씁니다. 구조픽은 운영자를 대신해 보관합니다. 회원 정보는 홈페이지마다 따로 두고 다른 홈페이지와 나누지 않습니다. 비밀번호는 알아볼 수 없게 바꿔 보관합니다. 카카오, 네이버, 구글로 로그인하면 그 회사에서 회원번호와 손님이 동의한 이메일, 이름, 휴대폰 번호를 받아 가입과 로그인에만 쓰고, 받은 회원번호는 탈퇴할 때 함께 지웁니다. 탈퇴하면 회원 정보를 바로 지우고, 주문 기록만 전자상거래법에 따라 5년간 보관합니다. 로그인 상태는 30일짜리 쿠키로 기억합니다. 만 14세 미만은 가입할 수 없습니다. 쿠폰과 적립금을 받거나 쓰면 그 내역을 회원 정보와 함께 보관하고 탈퇴할 때 지웁니다."],["홈페이지 상품 후기","구조픽으로 만든 홈페이지에서 산 상품에 후기를 쓰면 가운데를 가린 이름, 별점, 글, 고른 옵션, 올린 사진을 그 상품 화면에 누구나 볼 수 있게 싣습니다. 사진에 들어 있는 촬영 위치 같은 정보는 지웁니다. 후기는 쓴 분이 주문 화면에서 언제든 고치거나 지울 수 있고, 탈퇴해도 남으므로 지우고 싶으면 탈퇴하기 전에 지워 주세요. 예약금을 결제할 때 고른 날짜와 시간은 주문 내용으로 판매자에게 전달합니다. 장바구니는 쓰시는 기기에만 저장합니다."],["보관과 삭제",')
}
// 구글 애널리틱스(ga.js). 보내는 항목, 쿠키 기간, 제외하는 화면이 바뀌면 이 문구도 함께 고친다. 보관 기간은 애널리틱스 관리 화면의 데이터 보관 설정과 같아야 한다
addContact(file, '["보관과 삭제",', '["구글 애널리틱스와 국외 이전","어디에서 들어와 어떤 화면을 보는지 알아보고 서비스를 고치려고 구글 애널리틱스를 씁니다. 받는 곳은 미국의 Google LLC(개인정보 문의 https://support.google.com/policies/contact/general_privacy_form)이고, 구조픽 화면을 볼 때마다 암호화한 통신으로 보냅니다. 보내는 항목은 본 화면의 주소와 제목, 들어온 사이트와 광고 이름, 기기와 브라우저 종류, 접속 주소(IP)로 짐작한 대략의 지역, 신청과 문의 단추를 눌렀는지 여부, 브라우저를 구분하는 무작위 번호입니다. 이름, 연락처, 이메일, 입력한 내용과 접수번호는 보내지 않습니다. 번호는 쿠키(_ga)에 1년간 두고, 구글에 쌓인 기록은 마지막 방문에서 최대 14개월 뒤 지워집니다. 맞춤 광고에는 쓰지 않습니다. 고객이 만든 홈페이지와 구조픽 ME 페이지의 방문은 이 기록에 넣지 않습니다. 원하지 않으면 브라우저에서 추적 거부를 켜거나 구글이 주는 차단 프로그램(https://tools.google.com/dlpage/gaoptout)을 설치하시면 보내지 않습니다. 쿠키를 지우거나 막으면 이전 방문과 이어지지 않습니다. 어느 쪽이든 서비스는 똑같이 쓸 수 있습니다."],["보관과 삭제",');
// 구조픽 회원의 카카오 로그인(supabase/functions/gujopick-kakao). 받는 것은 회원번호와 확인된 이메일뿐이다
addContact(file, '["보관과 삭제",', '["카카오 로그인","카카오로 구조픽에 가입하거나 로그인하면 카카오에서 회원번호와 확인된 카카오계정 이메일을 받아 가입과 로그인에만 씁니다. 이름과 연락처, 가게 이름은 가입할 때 직접 적은 것을 씁니다. 카카오 동의 화면에 나오는 닉네임은 구조픽 회원 정보에 저장하지 않고, 카카오 비밀번호는 받지 않습니다. 탈퇴하면 카카오 회원번호도 함께 지웁니다. 구조픽으로 만든 홈페이지에서 카카오로 로그인하는 경우는 위의 홈페이지 회원 항목을 따릅니다."],["보관과 삭제",');
// 사진과 영상을 R2에 두기 시작한 배포에만 넣는다
if (process.env.R2_PUBLIC_URL) addContact(file, '["보관과 삭제",', '["홈페이지 사진과 영상","공개한 홈페이지의 사진과 직접 올린 영상은 손님에게 빠르게 보여 드리려고 클라우드플레어(Cloudflare R2)에 복사해 둡니다. 촬영 위치 같은 사진 속 정보는 지우고 올립니다. 홈페이지에서 빼거나 이용이 끝나면 함께 지웁니다."],["보관과 삭제",');
// 회원 탈퇴(public/leave.html, db/leave-20261231.sql). 지우는 것과 남기는 것이 바뀌면 이 문구도 함께 고친다
addContact(file, '확인 후 지체 없이 삭제합니다."],["문의"', '확인 후 지체 없이 삭제합니다. 회원은 탈퇴 화면(gujo.me/leave.html)에서 직접 탈퇴할 수 있습니다. 탈퇴하면 회원 정보와 상담신청, 만든 홈페이지와 웹플랫폼, 구조픽 ME 페이지, 받은 문의와 상담을 바로 지우고, 올린 사진과 영상 파일은 7일 안에 저장소에서도 지웁니다. 결제한 적이 있으면 결제와 계약 기록, 그 주문을 한 사람을 확인할 이메일, 이름, 연락처, 가게 이름만 전자상거래법에 따라 5년간 따로 보관한 뒤 지웁니다."],["문의"');
addContact(file, '["보관과 삭제",', '["상담 채팅","구조픽 ME 페이지와 홈페이지의 상담창에서 남긴 대화, 사진, 연락처는 그 페이지의 운영자가 답하는 데에만 씁니다. 답할 때 참고하도록 들어온 주소, 광고나 링크에 담긴 검색어, 보던 화면 이름, 기기와 브라우저 종류, 짐작한 접속 지역을 함께 보여 드립니다. 접속 주소(IP)는 그대로 남기지 않고 되돌릴 수 없는 값으로 바꿔, 한꺼번에 많이 보내는 것을 막는 데에만 씁니다. 사진은 공개되지 않는 저장소(Cloudflare R2)에 둡니다. 마지막 대화에서 30일, 연락처를 남긴 상담은 90일이 지나면 지웁니다."],["보관과 삭제",');
// 카드 결제 안내는 결제가 켜진 배포에만 넣는다. 켜지지 않은 운영 화면에 없는 기능을 약속하지 않는다.
if ((await import('./pay/payple.mjs')).mode() !== 'off') {
  addContact(file, '["자료 제공과 검수",', '["카드 결제와 자동결제","카드 결제는 전자결제대행사 페이플을 통해 처리합니다. 결제 화면에 표시한 금액이 한 번 결제됩니다. 월 관리 자동결제는 동의하신 금액이 이용 종료일마다 등록한 카드로 결제되고, 결제하지 못하면 1일 뒤와 3일 뒤에 다시 시도합니다. 자동결제는 주문 화면에서 언제든 해지할 수 있으며, 해지하면 다음 결제일부터 청구하지 않습니다. 환불이 확정되면 결제한 카드로 취소합니다."],["자료 제공과 검수",');
  // 용량 플랜 금액은 화면과 같은 표(studio/site/plans.mjs)에서 가져온다
  {const {PLANS,PAID}=await import('./studio/site/plans.mjs'),list=PAID.map(k=>PLANS[k].label+' 월 '+PLANS[k].price.toLocaleString('ko-KR')+'원').join(', ');
  addContact(file, '["자료 제공과 검수",', '["홈페이지 용량 플랜","홈페이지 제작비에는 사진 용량 '+PLANS.base.gb+'GB가 들어 있고, 플랜을 신청하지 않아도 홈페이지는 계속 열립니다. 더 필요하면 '+list+' 플랜을 신청할 수 있습니다. 금액은 부가세를 포함합니다. 카드를 등록한 날 첫 달을 결제하고 이용 종료일마다 자동으로 결제합니다. 더 큰 플랜으로 바꾸면 그날 결제하고 남은 기간의 금액만큼 이용일을 더합니다. 더 작은 플랜은 다음 결제일부터 적용합니다. 언제든 해지할 수 있고, 해지하면 결제한 기간이 끝날 때까지 이용합니다. 첫 결제일부터 7일 안에 늘어난 용량과 플랜 기능을 쓰지 않았다면 전액 환불합니다. 구조픽의 잘못으로 이용하지 못한 기간은 이용일을 더하거나 그만큼 환불합니다. 플랜이 끝나도 홈페이지는 그대로 열리지만 구조픽 표시가 다시 보이고 올린 영상은 보이지 않습니다. '+PLANS.base.gb+'GB를 넘는 사진과 영상은 90일 동안 보관하고, 그 뒤에는 이메일로 미리 알리고 지울 수 있습니다. 요금을 올릴 때는 30일 전에 알리며, 원하지 않으면 그 전에 해지할 수 있습니다."],["자료 제공과 검수",');}
  addContact(file, '["보관과 삭제",', '["카드 결제","카드로 결제하면 주문번호, 상품명, 금액, 이메일을 전자결제대행사 페이플에 전달합니다. 카드번호와 비밀번호는 페이플 결제창에만 입력하며 구조픽은 저장하지 않습니다. 구조픽은 카드사 이름, 가린 카드번호, 승인번호를 보관하고, 자동결제를 등록하면 결제에 쓰는 카드 식별값을 해지할 때까지 보관합니다. 대금 결제 기록은 전자상거래법에 따라 5년간 보관합니다."],["보관과 삭제",');
}
for (const bundle of [file, order]) execFileSync('node', ['--check', bundle]);

// Use the existing account mutation and return routes for the six-step signup.
function StepJoin({login,fields,source,choose,agree,consent,pending,error,report,finish}) {
  const [step,go]=y(0),[visible,reveal]=y(false);
  const total=login?2:6, action=login?'로그인':'회원가입', last=step===5;
  const [label,title,hint,name,type,max,auto]=[
    login?['아이디 또는 이메일','아이디나 이메일을 입력해 주세요','','email','text',120,'username']:['이메일','이메일을 입력해 주세요','name@example.com','email','email',120,'email'],
    ['비밀번호','비밀번호를 만들어 주세요','8자 이상 입력해 주세요','password','password',72,'new-password'],
    ['이름','이름을 알려주세요','홍길동','name','text',50,'name'],
    ['연락처','연락처를 입력해 주세요','010-1234-5678','phone','tel',20,'tel'],
    ['가게명','가게 이름이 무엇인가요?','예: 구름커피','shopName','text',80,'organization'],
    ['가입 경로','구조픽을 찾은 이유','']
  ][step];
  const [value,set]=fields[step]||[];
  function move(next){report('');reveal(false);go(next)}
  function submit(event){
    event.preventDefault();
    if(pending)return;
    if(login&&step===1){
      if(!value)return report('비밀번호를 입력해 주세요.');
      report('');finish();return;
    }
    if(last){
      if(!source)return report('구조픽을 알게 된 경로를 선택해 주세요.');
      if(!agree)return report('개인정보 수집·이용에 동의해 주세요.');
      report('');finish();return;
    }
    if(!event.currentTarget.elements.namedItem(name))return;
    if(!step&&!(login&&/^[a-z0-9가-힣._-]{2,40}$/i.test(value.trim()))&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()))return report(login?'아이디나 이메일을 정확히 입력해 주세요.':'이메일 주소를 정확히 입력해 주세요.');
    if(step===1&&value.length<8)return report('비밀번호는 8자 이상으로 입력해 주세요.');
    if(step===2&&!value.trim())return report('이름을 입력해 주세요.');
    if(step===3&&(!/^[+0-9() -]+$/.test(value.trim())||!/^\d{9,15}$/.test(value.replace(/\D/g,''))))return report('연락처를 정확히 입력해 주세요.');
    move(step+1);
  }
  return n('form',{className:'gp-join',onSubmit:submit,noValidate:true,'aria-label':action,children:[
    s('style',{children:JOIN_CSS}),
    n('div',{className:'gj-line',children:[s('strong',{children:action}),n('span',{children:[s('b',{children:step+1}),' / ',total]})]}),
    s('div',{role:'progressbar','aria-label':action+' 진행 단계','aria-valuenow':step+1,'aria-valuemin':0,'aria-valuemax':total,children:s('div',{style:{width:(step+1)*100/total+'%'}})}),
    !step&&s('gp-kakao',{top:'',word:action}),
    s('h1',{'aria-live':'polite',children:login&&step?"비밀번호를 입력해 주세요":title}),
    s('p',{className:'gj-sub',children:login?(step?fields[0][0].trim():'가입할 때 쓴 이메일이나 구조픽에서 받은 아이디예요.'):['로그인할 때 사용할 이메일이에요.','나만 아는 비밀번호로 설정해 주세요.','상담 시 불러드릴 이름이에요.','신청한 서비스에 대해 안내해 드릴 번호예요.','아직 정하지 않았다면 건너뛰어도 돼요.','어디에서 구조픽을 알게 되셨나요?'][step]}),
    last?n('div',{children:[
      s('div',{className:'gj-options',role:'radiogroup','aria-label':title,children:['네이버 검색','인스타그램','지인 추천','광고','기타'].map(item=>n('label',{children:[s('input',{type:'radio',name:'discoverySource',value:item,checked:source===item,disabled:pending,onChange:()=>{choose(item);report('')}}),item]},item))}),
      n('label',{className:'gj-agree',children:[s('input',{type:'checkbox',checked:agree,disabled:pending,onChange:e=>{consent(e.target.checked);report('')}}),'[필수] 회원 서비스 제공을 위한 개인정보(이메일, 이름, 연락처, 가게명, 구조픽을 찾은 이유) 수집·이용에 동의합니다.']})
    ]}):n('div',{children:[
      s('label',{htmlFor:'gj-'+name,className:'gj-label',children:label+(step===4?' (선택)':'')}),
      n('div',{className:'gj-box',children:[
        s('input',{id:'gj-'+name,name,type:visible?'text':type,value,maxLength:max,autoComplete:login&&step?'current-password':auto,autoCapitalize:'none',spellCheck:false,placeholder:login&&step?'비밀번호':hint,disabled:pending,autoFocus:step>0,enterKeyHint:login&&step?'go':'next',required:step!==4,'aria-invalid':!!error,onChange:e=>{set(e.target.value);report('')}}),
        step===1&&s('button',{type:'button',onClick:()=>reveal(!visible),children:visible?'숨기기':'보기'})
      ]})
    ]},name),
    error&&s('p',{role:'alert',children:error}),
    n('div',{className:'gj-buttons',children:[
      step>0&&s('button',{type:'button',disabled:pending,onClick:()=>move(step-1),children:'이전'}),
      s('button',{type:'submit',disabled:pending,children:pending?action+' 중…':login&&step?'로그인':last?'가입 완료':step===4&&!value.trim()?'건너뛰기':'다음'},'next')
    ]}),
    login?n('p',{className:'gj-login',children:step?['비밀번호를 잊으셨나요? ',s('a',{href:'/reset.html',children:'다시 정하기'})]:['아직 계정이 없나요? ',s('a',{href:'#/signup',children:'회원가입'})]}):!step&&n('p',{className:'gj-login',children:['이미 계정이 있나요? ',s('a',{href:'#/login',children:'로그인'})]})
  ]});
}
const JOIN_CSS=`
.gp-join{width:min(100%,496px);margin:auto;padding:clamp(32px,9vh,100px) 24px 100px;min-height:85svh;color:#191f28;letter-spacing:-.025em;word-break:keep-all}
.gj-line,.gj-buttons,.gj-box,.gj-agree,.gj-options label{display:flex;align-items:center;gap:12px}
.gj-line{justify-content:space-between;color:#6b7684;font-size:15px}
.gj-line b,.gj-login a,.gj-box button{color:#2264e6;font-weight:700}
.gp-join [role=progressbar]{height:5px;margin:14px 0 42px;background:#edf1f6;border-radius:9px;overflow:hidden}
.gp-join [role=progressbar] div{background:#2975f9;height:100%;border-radius:9px;transition:width .25s}
gp-kakao[top]{display:block;min-height:134px;margin-bottom:28px!important}
.gp-join h1{font-size:clamp(25px,6.7vw,33px);font-weight:750;line-height:1.32;letter-spacing:-.05em}
.gj-sub{overflow-wrap:anywhere;margin:12px 0 36px;color:#626c79;font-size:16px;line-height:1.6}
.gj-label{font-weight:600;font-size:14px;color:#4e5968}
.gj-box,.gj-options label{background:#f5f7fa;border:2px solid transparent;border-radius:16px;padding:0 16px;margin-top:8px}
.gj-box:focus-within,.gj-options label:has(:focus-visible){border-color:#2975f9;background:white}
.gj-box input{border:0;outline:none;background:none;padding:17px 0;width:100%;min-width:0;font-size:18px}
.gj-box button{flex:none;min-height:44px}
.gj-options label{min-height:48px;font-size:16px;font-weight:600;cursor:pointer}
.gj-options label:has(:checked){background:#edf5ff;color:#1459d1}
.gj-agree{align-items:flex-start;font-size:14px;color:#4e5968;line-height:1.6;margin-top:20px;cursor:pointer}
.gp-join input:is([type=radio],[type=checkbox]){width:19px;height:19px;flex:none;accent-color:#2264e6}
.gp-join [role=alert]{margin-top:12px;font-size:14px;color:#c12c39}
.gj-buttons{margin-top:34px}
.gj-buttons button{height:56px;font-size:17px;font-weight:700;border-radius:16px;background:#f2f4f6;color:#4e5968;width:28%}
.gj-buttons button[type=submit]{background:#2064e8;color:white;flex:1}
.gj-buttons button:disabled{opacity:.55}
.gj-login{margin-top:24px;color:#6b7684;text-align:center;font-size:15px}
@media(max-width:800px){button[aria-label="AI 채팅 상담 열기"]{display:none!important}.gp-join input:is([type=radio],[type=checkbox]){min-width:20px;min-height:20px}.gp-join{padding-top:36px}.gp-join [role=progressbar]{margin-bottom:30px}.gj-sub{margin-bottom:24px}}
@media(max-height:760px){.gp-join{padding-top:24px}.gp-join [role=progressbar]{margin-bottom:22px}.gj-sub,.gj-buttons{margin:16px 0}.gj-options label{min-height:43px}}
/* 위에 떠 있는 공통 머리글(experience/bar.js)에 첫 줄과 안내가 가리지 않게 한다 */
.gp-join{padding-top:clamp(100px,12vh,132px)!important}
@media(prefers-reduced-motion:reduce){.gp-join [role=progressbar] div{transition:none}}
`;
const joinAnchor='B=r?.user;return s("div",{className:"bg-white"';
const joinBody='B=r?.user,[source,choose]=y("");if(!B)return t.isLoading?s("div",{className:"gp-join",style:{padding:"140px 24px",textAlign:"center",minHeight:"70vh"},children:"확인 중…"}):s(StepJoin,{login:!N,fields:[[c,l],[d,o],[q,p],[f,G],[F,g]],source,choose,agree:u,consent:m,pending:h.isPending,error:R,report:O,finish:()=>h.mutate()});return s("div",{className:"bg-white"';
addContact(file,'function E8({mode:e}){',StepJoin.toString().replace('JOIN_CSS',JSON.stringify(JOIN_CSS))+'\nfunction E8({mode:e}){');
addContact(file,'discoverySource:document.getElementById("auth-source")?.value||""','discoverySource:source');
addContact(file,joinAnchor,joinBody);
addContact(file,'s(E8,{mode:l})','s(E8,{mode:l},l)');
execFileSync('node',['--check',file]);

// Keep the cockpit text in the viewport plane while the background moves.
addContact(order,'.cockpit-ui{text-shadow:0 10px',`
  @media(min-width:761px){
    .cockpit-sticky{perspective:none}
    .cockpit-ui{min-width:0;padding:0 clamp(44px,5vw,100px) clamp(42px,7vh,90px);transform:none!important}
    .cockpit-ui h2{font-size:clamp(36px,min(5vw,7.6vh),78px);line-height:1.14}
    .cockpit-ui p{margin-top:clamp(10px,2vh,20px);font-size:clamp(15px,1.2vw,18px)}
    .cockpit-list{margin-top:clamp(14px,3vh,32px)}
    .cockpit-list div{padding:clamp(6px,1.2vh,12px) 0}
  }
  @media(min-width:761px) and (max-height:560px){
    .cockpit-ui{padding-bottom:24px}
    .cockpit-ui h2{font-size:32px;margin-top:8px}
    .cockpit-ui p{font-size:14px;line-height:1.4}
    .cockpit-speed{top:20px;width:96px}
  }
  .cockpit-ui{text-shadow:0 10px`);
execFileSync('node',['--check',order]);

for(const asset of ['forge-tall.webp','forge-colors.webp','forge-stories.webp','g63-open.webp','g63-mobile.mp4','forge13.html','forge13.mp4',...Array.from({length:7},(_,i)=>'forge13-'+i+'.webp')]) fs.copyFileSync(asset,'public/'+asset);
{const {forgePublic}=await import('./experience/forge-public.mjs');fs.writeFileSync('public/forge13.html',forgePublic(fs.readFileSync('forge13.html','utf8')))}
const forge={id:'detailing',name:'포지 오토 스튜디오',category:'자동차 랩핑 · 세차',headline:'지바겐, 새로운 빛을 입다',sub:'세차부터 전체 랩핑까지',desc:'스크롤에 맞춰 지바겐의 폼 세차부터 랩핑까지 영상으로 살펴보고, 랩핑 색상과 예상 견적을 확인해 보세요.',accent:'#087970',photo:'/forge13-1.webp',photoAlt:'스튜디오의 블랙 지바겐',structureLabel:'자동차 시공 영상 스크롤형 구조',layout:'detailing'};
addContact(order,'structureLabel:"3D 시네마틱 스크롤형 구조"}];function Rp(e){','structureLabel:"3D 시네마틱 스크롤형 구조"},'+JSON.stringify(forge)+'];function Rp(e){');
// Swap the two catalog positions without changing sample IDs or stored applications.
addContact(order,'];function Rp(e){','];[Ce[1],Ce[12]]=[Ce[12],Ce[1]];function Rp(e){');
addContact(order,'case"supercar":return c("div"','case"detailing":case"supercar":return c("div"');
addContact(order,'children:s(yg,{})','children:e.layout==="detailing"?s("iframe",{src:"/forge13.html?v=fullbleed",title:"포지 오토 스튜디오 견본",className:"block h-full w-full border-0"}):s(yg,{})');
fs.copyFileSync('fashion14.html','public/fashion14.html');
fs.copyFileSync('menu-photo.html','public/menu-photo.html');
// 14번 모노 옷장과 28~32번 의류 쇼핑몰 견본은 wear/ 아래 실제 시안을 iframe 미리보기로 연다.
const fashion={id:'fashion',name:'모노 옷장',category:'패션 · 의류 쇼핑몰',headline:'위아래를 맞춰 한 벌로',sub:'코디부터 주문까지 한 화면에서',desc:'상의와 하의를 따로 넘겨 어울리는 한 벌을 맞춰 보세요. 카테고리, 색상과 사이즈, 치수표, 장바구니, 주문서까지 이어집니다.',accent:'#4f46e5',photo:'data:image/jpeg;base64,'+fs.readFileSync('wear/card-mono.jpg').toString('base64'),photoAlt:'상의와 하의를 줄마다 넘겨 맞추는 의류 쇼핑몰 첫 화면',structureLabel:'위아래 코디 맞춤 쇼핑형 구조',layout:'fashion'};
addContact(order,'];[Ce[1],Ce[12]]=[Ce[12],Ce[1]];function Rp(e){','];Ce.push('+JSON.stringify(fashion)+');[Ce[1],Ce[12]]=[Ce[12],Ce[1]];function Rp(e){');
addContact(order,'case"detailing":case"supercar":return c("div"','case"fashion":case"detailing":case"supercar":return c("div"');
addContact(order,'children:e.layout==="detailing"?s("iframe",{src:"/forge13.html?v=fullbleed",title:"포지 오토 스튜디오 견본",className:"block h-full w-full border-0"}):s(yg,{})','children:e.layout==="fashion"?s("iframe",{src:"/wear/mono.html",title:"모노 옷장 견본",className:"block h-full w-full border-0"}):e.layout==="detailing"?s("iframe",{src:"/forge13.html?v=fullbleed",title:"포지 오토 스튜디오 견본",className:"block h-full w-full border-0"}):s(yg,{})');
// 펜션 카테고리: 펜션 예약 시안 10종을 구조 견본 카탈로그에 적용한다.
// 각 시안은 /pension/ 아래 실제 페이지를 iframe 미리보기로 열고,
// 신청 폼 구조 선택에도 15~24번으로 그대로 노출된다.
const pensions=[
 {id:'pension-01',name:'숲결스테이',headline:'숲속 별장에서 보내는 하루',sub:'별장형 풀스크린 히어로',desc:'풀스크린 사진 슬라이드와 객실 교차 배치, 예약 금액 계산까지 담은 감성 별장 구조입니다.',accent:'#3d5a3a',photo:'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=1200&q=80',photoAlt:'숲속 별장 전경',structureLabel:'펜션 별장형 구조',src:'/pension/01-forest-stay.html'},
 {id:'pension-02',name:'블루아워',headline:'날짜부터 고르는 풀빌라 예약',sub:'달력 먼저, 가격은 실시간',desc:'사진보다 달력이 주인공입니다. 날짜를 고르면 객실별 총액이 바로 계산되는 예약 앱형 구조입니다.',accent:'#2064e8',photo:'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=1200&q=80',photoAlt:'풀빌라 수영장',structureLabel:'펜션 달력 예약형 구조',src:'/pension/02-pool-villa.html'},
 {id:'pension-03',name:'담연재',headline:'한옥에서 보내는 고요한 하루',sub:'두루마리 · 병풍 패널',desc:'한지와 먹, 붉은 낙관. 병풍처럼 옆으로 넘기며 보는 한옥 독채 구조입니다.',accent:'#8a3324',photo:'https://images.unsplash.com/photo-1416331108676-a22ccb276e35?auto=format&fit=crop&w=1200&q=80',photoAlt:'한옥 독채 마당',structureLabel:'펜션 한옥 두루마리형 구조',src:'/pension/03-hanok-stay.html'},
 {id:'pension-04',name:'노을재',headline:'노을과 스파, 둘만의 기념일',sub:'선셋 분할화면 · 옵션 구성',desc:'좌우로 갈라진 노을 화면에서 기념일 옵션을 골라 금액까지 합산하는 커플 스파 구조입니다.',accent:'#d95d39',photo:'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?auto=format&fit=crop&w=1200&q=80',photoAlt:'커플 스파 공간',structureLabel:'펜션 커플 분할화면형 구조',src:'/pension/04-couple-spa.html'},
 {id:'pension-05',name:'뛰뛰하우스',headline:'아이랑 마음껏 뛰는 키즈 풀펜션',sub:'파스텔 놀이터 · 연령별 추천',desc:'웃는 태양과 마스코트, 연령별 추천과 부모 안심 섹션까지 담은 키즈 풀펜션 구조입니다.',accent:'#f59e0b',photo:'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80',photoAlt:'키즈 풀펜션 수영장',structureLabel:'펜션 키즈 놀이터형 구조',src:'/pension/05-family-kids.html'},
 {id:'pension-06',name:'라온하제',headline:'고요한 하루를 위한 프라이빗 풀빌라',sub:'클래식 럭셔리 호텔',desc:'중앙 정렬과 넓은 자간, 얇은 라인. 여백으로 말하는 감성 풀빌라 구조입니다.',accent:'#8a6d3b',photo:'https://images.unsplash.com/photo-1582719508461-905c673771fd?auto=format&fit=crop&w=1200&q=80',photoAlt:'프라이빗 풀빌라 객실',structureLabel:'펜션 클래식 럭셔리형 구조',src:'/pension/06-laonhaje-poolvilla.html'},
 {id:'pension-07',name:'달빛정원',headline:'밤에 머무는 노천탕 스테이',sub:'밤 시네마틱 다크',desc:'검은 밤과 달빛 글로우, 가로로 드래그하는 객실. 밤에 보는 숙소 구조입니다.',accent:'#5b6ee1',photo:'https://images.unsplash.com/photo-1518780664697-55e3ad937233?auto=format&fit=crop&w=1200&q=80',photoAlt:'밤의 노천탕 스테이',structureLabel:'펜션 밤 시네마틱형 구조',src:'/pension/07-moonlit-garden.html'},
 {id:'pension-08',name:'소요스테이',headline:'머무는 데 필요한 것만',sub:'스위스 미니멀 인덱스',desc:'거대한 타이포와 헤어라인 그리드. 객실은 사진 없는 인덱스 리스트로 보여주는 구조입니다.',accent:'#2064e8',photo:'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=80',photoAlt:'화이트 미니멀 스테이 내부',structureLabel:'펜션 미니멀 인덱스형 구조',src:'/pension/08-soyo-stay.html'},
 {id:'pension-09',name:'바다숲',headline:'숲과 바다 사이, 베이지 리조트',sub:'리조트 브로슈어 · 아치',desc:'아치형 창과 물결 구분선, 태양이 움직이는 하루 일정. 휴양지 브로슈어 구조입니다.',accent:'#b4552d',photo:'https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=1200&q=80',photoAlt:'바다 앞 리조트 풀',structureLabel:'펜션 리조트 브로슈어형 구조',src:'/pension/09-sea-forest-resort.html'},
 {id:'pension-10',name:'청운재',headline:'화면 가득한 프라이빗 풀빌라',sub:'풀스크린 스냅 시네마틱',desc:'섹션마다 화면 가득한 사진, 객실도 풀스크린 슬라이드. 예약은 바텀시트로 올라오는 구조입니다.',accent:'#12332a',photo:'https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1200&q=80',photoAlt:'프라이빗 풀빌라 전경',structureLabel:'펜션 풀스크린 스냅형 구조',src:'/pension/10-cheongunjae-private-villa.html'}
].map(v=>({category:'펜션 · 풀빌라',layout:'pension',...v}));
addContact(order,'];Ce.push('+JSON.stringify(fashion)+');[Ce[1],Ce[12]]=[Ce[12],Ce[1]];function Rp(e){','];Ce.push('+JSON.stringify(fashion)+');Ce.push(...'+JSON.stringify(pensions)+');[Ce[1],Ce[12]]=[Ce[12],Ce[1]];function Rp(e){');
addContact(order,'case"fashion":case"detailing":case"supercar":return c("div"','case"pension":case"fashion":case"detailing":case"supercar":return c("div"');
addContact(order,'children:e.layout==="fashion"?s("iframe",{src:"/wear/mono.html"','children:e.layout==="pension"?s("iframe",{src:e.src,title:e.name+" 펜션 견본",className:"block h-full w-full border-0"}):e.layout==="fashion"?s("iframe",{src:"/wear/mono.html"');
// 중고차 딜러 3D 전시관: /dealer/ 아래 실제 시안을 iframe 미리보기로 연다. 25번으로 노출된다.
const dealer={id:'dealer-3d',name:'구조픽 모터스',category:'중고차 · 딜러 3D 전시관',headline:'차를 돌려보고 고르는 중고차 매장',sub:'수입차 · 국산차 · 슈퍼카 매장 전환',desc:'밤의 전시관에 세운 차를 360도로 돌려보고, 매물별 총비용과 점검 항목까지 확인합니다. 관리 화면에서 매물과 전시 차량을 직접 바꿔 볼 수 있습니다.',accent:'#1f63d8',photo:'/dealer/card.jpg',photoAlt:'3D 전시관에 세운 아우디 A7과 매물 가격',structureLabel:'중고차 3D 전시관형 구조',layout:'dealer',src:'/dealer/index.html'};
addContact(order,');[Ce[1],Ce[12]]=[Ce[12],Ce[1]];function Rp(e){',');Ce.push('+JSON.stringify(dealer)+');[Ce[1],Ce[12]]=[Ce[12],Ce[1]];function Rp(e){');
addContact(order,'case"pension":case"fashion":case"detailing":case"supercar":return c("div"','case"dealer":case"pension":case"fashion":case"detailing":case"supercar":return c("div"');
addContact(order,'children:e.layout==="pension"?s("iframe",{src:e.src','children:e.layout==="dealer"?s("iframe",{src:e.src,title:"중고차 딜러 3D 전시관 견본",className:"block h-full w-full border-0"}):e.layout==="pension"?s("iframe",{src:e.src');
// 33~41번 전자제품·애견·헤어 견본: templates/ 를 바탕으로 /sites/ 아래에 만든다.
const {siteSamples,writeSites}=await import('./studio/site/samples.mjs');
// 26번 구조픽 바이크, 27번 물낯: /bike/, /stay/ 아래 실제 시안을 iframe 미리보기로 연다.
const {MADE}=await import('./studio/site/made.mjs');
const framed=[
 {id:'bike',name:'구조픽 바이크',category:'중고 오토바이 매장',headline:'시동부터 걸어 보세요',sub:'매물, 검수표, 시승 예약까지 한 번에',desc:'오토바이가 달려 나오는 오프닝으로 시작해 매물과 검수표를 살펴보고, 약도 위 길 안내와 시승 예약까지 이어서 확인해 보세요.',accent:'#c4281a',photo:'/bike/card.webp',photoAlt:'벌집 모양 조명 아래 서 있는 검은 오토바이',structureLabel:'주행 오프닝형 구조',layout:'bike',src:'/bike/index.html'},
 {id:'stay',name:'물낯',category:'펜션 · 풀빌라',headline:'물가에 집 한 채',sub:'천천히 내리면 해가 집니다',desc:'화면을 채운 사진이 스크롤에 따라 작아지며 낮에서 저녁으로 바뀝니다. 방 소개와 하루 일정, 날짜별 요금 달력까지 살펴보세요.',accent:'#a5622f',photo:'/stay/card.webp',photoAlt:'해가 진 뒤 불이 켜진 물가의 단층집',structureLabel:'낮밤 전환 스크롤형 구조',layout:'stay',src:'/stay/index.html'},
 {id:'wear-hood',name:'자정상회',category:'스트리트 의류 쇼핑몰',headline:'자정에 셔터가 올라갑니다',sub:'한정 수량 판매에 맞춘 쇼핑몰',desc:'셔터를 올리면 오늘의 후드가 나오고 번호표를 뽑아 순서대로 삽니다. 상품 목록과 장바구니, 주문서까지 눌러 보세요.',accent:'#ff9d2e',photo:'/wear/card-hood.webp',photoAlt:'어두운 바탕 옆에 크림색 후드를 입은 사람',structureLabel:'셔터 오픈 한정 판매형 구조',layout:'wear',src:'/wear/hood.html'},
 {id:'wear-knit',name:'한코',category:'니트 쇼핑몰',headline:'짜임부터 보고 고르세요',sub:'돋보기로 들여다보는 니트',desc:'돋보기를 움직여 니트의 짜임을 가까이 살펴봅니다. 소재와 치수표를 확인하고 장바구니에 담아 보세요.',accent:'#a8432c',photo:'/wear/card-knit.webp',photoAlt:'흰 꽈배기 니트 위에 놓인 돋보기',structureLabel:'짜임 돋보기형 구조',layout:'wear',src:'/wear/knit.html'},
 {id:'wear-tailor',name:'가위집',category:'바지 쇼핑몰',headline:'내 키에 맞춰 자른 바지',sub:'기장을 맞춰 담는 쇼핑몰',desc:'키를 움직이면 알맞은 기장에 자르는 선이 그어집니다. 그 길이 그대로 장바구니에 담깁니다.',accent:'#d62d20',photo:'/wear/card-tailor.webp',photoAlt:'베이지 치노 밑단에 그어진 빨간 재단선',structureLabel:'기장 맞춤 주문형 구조',layout:'wear',src:'/wear/tailor.html'},
 {id:'wear-used',name:'하나뿐인 옷',category:'구제 의류 쇼핑몰',headline:'같은 옷은 두 벌 없습니다',sub:'한 벌씩 넘겨 보는 구제 옷',desc:'카드를 넘기며 마음에 드는 옷만 찜합니다. 남아 있는 옷 목록과 상태, 치수까지 확인해 보세요.',accent:'#d9a400',photo:'/wear/card-used.webp',photoAlt:'노란 바탕 위 찢어진 와이드 데님 카드',structureLabel:'한 벌씩 넘겨 찜하는 구조',layout:'wear',src:'/wear/used.html'},
 {id:'wear-denim',name:'물빠짐',category:'청바지 쇼핑몰',headline:'삼 년 뒤의 색까지',sub:'입을수록 바뀌는 청바지',desc:'눈금을 밀면 새 바지가 몇 해 입은 색으로 바뀝니다. 세탁 습관에 따라 달라지는 색을 비교하고 사이즈를 골라 보세요.',accent:'#1f3b73',photo:'/wear/card-denim.webp',photoAlt:'흰 티셔츠와 청바지를 입은 사람 아래 놓인 연도 눈금',structureLabel:'시간 눈금 변화형 구조',layout:'wear',src:'/wear/denim.html'},
 ...MADE.map(({home,groups,...x})=>({...x,layout:'made',photo:'/samples/'+x.id+'/card.webp',src:'/samples/'+x.id+'/index.html'})),
 ...siteSamples
];
addContact(order,');[Ce[1],Ce[12]]=[Ce[12],Ce[1]];function Rp(e){',');Ce.push(...'+JSON.stringify(framed)+');[Ce[1],Ce[12]]=[Ce[12],Ce[1]];function Rp(e){');
addContact(order,'case"dealer":case"pension":case"fashion"','case"made":case"site":case"wear":case"bike":case"stay":case"dealer":case"pension":case"fashion"');
addContact(order,'children:e.layout==="dealer"?s("iframe",{src:e.src','children:e.layout==="made"||e.layout==="site"||e.layout==="wear"||e.layout==="bike"||e.layout==="stay"?s("iframe",{src:e.src,title:e.name+" 견본",allow:"autoplay; clipboard-write",className:"block h-full w-full border-0"}):e.layout==="dealer"?s("iframe",{src:e.src');
// '지금 뜨는 HOT' 다섯 자리와 견본 카테고리. 카테고리 표는 studio/showcase.mjs, 화면은 experience/hot.js 에 있다.
const {GROUPS,HOT,SAMPLES}=await import('./studio/showcase.mjs');
const TOTAL=SAMPLES.length,TOTAL_KO=['','한','두','세','네','다섯','여섯','일곱','여덟','아홉'][TOTAL%10],TENS_KO=['','열','스물','서른','마흔','쉰','예순','일흔','여든','아흔'][TOTAL/10|0];
const ALL_KO=(TOTAL===20?'스무':TENS_KO+TOTAL_KO)+' 가지';
{let js=read(order);const one=(a,b)=>{if(js.split(a).length!==2)throw Error('Order anchor '+a.slice(0,70));js=js.replace(a,()=>b)};
const from=js.indexOf('c("section",{id:"structures"'),to=js.indexOf(',s("section",{id:"samples"',from);
if(from<0||to<0||to-from>9000)throw Error('Order structures section missing');
js=js.slice(0,from)+'s("gp-hot",{id:"structures",ref:e=>{if(e)e.gp={list:Ce,open:t,apply:l}}})'+js.slice(to);
one('s("div",{className:"mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3",children:Ce.map((h,G)=>s(S,{delay:G%3*90,children:c("article",{className:','s("gp-tabs",{}),s("div",{className:"mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3",children:Ce.map((h,G)=>s(S,{delay:G%3*90,children:c("article",{"data-sample":h.id,className:');
// 카드와 미리보기에서 바로 고쳐 보기. 편집기 이름은 /sites/ 견본만 뒤쪽(phone-gauge → gauge)이다.
one('children:[s("button",{type:"button",onClick:()=>t(h),"aria-label":`${h.name} 미리보기`','children:[s("a",{href:"/maker.html#/try/"+(h.layout==="site"?h.id.split("-")[1]:h.id),"aria-label":`${h.name} 견본 직접 수정하기`,style:{gridColumn:"1/-1",background:"#2064e8",color:"#fff",textAlign:"center"},className:"rounded-2xl px-4 py-3 font-extrabold",children:"직접 수정하기"}),s("button",{type:"button",onClick:()=>t(h),"aria-label":`${h.name} 미리보기`');
one('s("button",{type:"button",onClick:()=>i(e.id),className:"pointer-events-auto rounded-full bg-white px-4 py-2','s("button",{type:"button","data-gp-for":e.layout==="site"?e.id.split("-")[1]:e.id,onClick:()=>i(e.id),className:"pointer-events-auto rounded-full bg-white px-4 py-2');
js=js.replace(/(title:"구조마다 보여주는 방식이 다릅니다",sub:)"[^"]*"/,(_,a)=>a+'"카테고리를 누르면 그 업종에 어울리는 견본만 모아 보여드려요. ‘직접 수정하기’를 누르면 로그인 없이 글자와 사진을 바로 바꿔볼 수 있어요."');
one('{to:12,suffix:"종",duration:900,label:"고르는 구조"}','{to:'+TOTAL+',suffix:"종",duration:900,label:"고르는 구조"}');
// 견본에서 누르면 그 디자인으로 바로 만든다(members.js 가 만들기 화면으로 보낸다).
js=js.replaceAll('이 구조로 신청하기','이 디자인으로 만들기');
// 가격과 받는 방법 문구는 experience/order-copy.mjs 한 곳에 있다. 용량 플랜은 카드 결제가 켜져 실제로 팔 때만 적는다.
js=(await import('./experience/order-copy.mjs')).orderCopy(js,{plans:(await import('./pay/payple.mjs')).mode()!=='off'});
write(order,js)}
{const js=read('experience/hot.js').replace('/*GROUPS*/[]',()=>JSON.stringify(GROUPS)).replace('/*HOT*/[]',()=>JSON.stringify(HOT)),name='gp-hot-'+createHash('sha256').update(js).digest('hex').slice(0,12)+'.js';
write('public/'+name,js);execFileSync('node',['--check','public/'+name]);
write('public/order.html',read('public/order.html').replaceAll('열두 가지',ALL_KO).replace('</head>',()=>'<script defer src="/'+name+'"></script></head>').replace('</body>',()=>'<script defer src="/paint.js?v=2"></script></body>'))}
fs.copyFileSync('paint.js','public/paint.js');
write(order,['열두 가지','열세 가지','열네 가지'].reduce((js,x)=>js.replaceAll(x,ALL_KO),read(order)));
execFileSync('node',['--check',order]);







addContact(order,'function kR({sampleId:e,onSampleChange:t,productionMethod:i,onProductionMethodChange:r}){let[a,n]=V(""),[o,l]=V("")','function kR({sampleId:e,onSampleChange:t,productionMethod:i,onProductionMethodChange:r}){const gpMini=new URLSearchParams(window.location.search);xe(()=>{if(gpMini.has("miniShop"))setTimeout(()=>document.getElementById("apply")?.scrollIntoView(),250)},[]);let[a,n]=V((gpMini.get("miniShop")||"").slice(0,40)),[o,l]=V((gpMini.get("miniIndustry")||"").slice(0,24))');
execFileSync('node',['--check',order]);
await import('./mini-export.mjs');
if(!read(file).includes('s("gp-booth-report",{})'))throw Error('Missing booth dashboard')
fs.copyFileSync('booth-admin.js','public/booth-admin.js')
write('public/index.html',read('public/index.html').replace('</head>','<script defer src="/booth-admin.js?v=6"></script></head>'))

fs.mkdirSync('public/pension',{recursive:true});
for(const f of ['index.html','01-forest-stay.html','02-pool-villa.html','03-hanok-stay.html','04-couple-spa.html','05-family-kids.html','06-laonhaje-poolvilla.html','07-moonlit-garden.html','08-soyo-stay.html','09-sea-forest-resort.html','10-cheongunjae-private-villa.html'])fs.copyFileSync('pension/'+f,'public/pension/'+f);
for(const dir of ['dealer','bike','stay','wear','samples'])fs.cpSync(dir,'public/'+dir,{recursive:true});
execFileSync('node',['templates/pack.mjs','--check'],{stdio:'inherit'});
writeSites('public');
write('public/site-visits.js',read('site-visits.js')+read('ga.js'))
fs.copyFileSync('ga.js','public/ga.js')
for(const name of fs.readdirSync('public',{recursive:true})){
 if(!name.endsWith('.html')||name.startsWith('_next/')||name==='404.html')continue
 const target='public/'+name
 const page=read(target)
 if(/<\/head>/i.test(page))write(target,page.replace(/<\/head>/i,'<script defer src="/site-visits.js?v=3"></script></head>'))
}

addContact('public/delivery.js',' if(photos?.length&&!await sendExtra('," if(receipt&&!revision&&a.type!=='추가 옵션 문의')window.gpApplied?.(receipt);\n if(photos?.length&&!await sendExtra(")
addContact(order,'o=At(0);if(e==="admin")','o=At(0);xe(()=>{window.gpScreen?.(e==="preview"&&i?i.layout:e==="admin"?"admin":a?"form":"")},[e,i,a]);if(e==="admin")')
// Dedicated sample documents mount the existing renderer without the order landing page.
addContact(order,'children:s(Zg,{})',`children:document.body.dataset.gpDemo?s(yR,{
 sample:Ce.find(v=>v.id===document.body.dataset.gpDemo),
 onBack:()=>location.assign('/examples'),
 onApply:id=>location.assign('/order.html?gpForm=1&sample='+encodeURIComponent(id))
}):s(Zg,{})`)
for(const script of [order,'public/gp-pick.js','public/delivery.js','public/paint.js','public/booth-admin.js','public/site-visits.js'])execFileSync('node',['--check',script])

fs.copyFileSync('me.html','public/me.html')
if(process.env.VERCEL_GIT_COMMIT_MESSAGE?.includes('[me-commerce]'))execFileSync(process.execPath,['qa/me-commerce.mjs'],{stdio:'inherit'})
execFileSync(process.execPath,['qa/me-acts.mjs'],{stdio:'inherit'})
execFileSync(process.execPath,['tests/banner-choice.mjs'],{stdio:'inherit'})
execFileSync(process.execPath,['tests/ga.mjs'],{stdio:'inherit'})
fs.copyFileSync('me-service.html','public/me-service.html')
// 카드 판매 안내도 결제 키가 있는 배포에서만 바꾼다
if((await import('./pay/payple.mjs')).mode()!=='off'){
 let page=fs.readFileSync('public/me-service.html','utf8')
 for(const [a,b] of [
  ["<div class=\"card\"><h3 style=\"font-size:17px\">카드 결제와 금요일 입금</h3><p>손님이 카드로 결제하고, 판매 대금은 다음 주 금요일에 내 계좌로 들어와요. 결제대행사 심사가 끝나면 열려요. <a href=\"/me-order.html?demo=1\" style=\"text-decoration:underline\">결제 화면 예시 보기</a></p></div>",""],
  [" ['▤','상품 주문 받기',"," ['₩','카드 결제와 금요일 입금','계좌만 등록하면 손님이 카드로 결제하고, 판매 대금은 다음 주 금요일에 내 계좌로 들어와요.'],\n ['▤','상품 주문 받기',"],
  ["'결제대행사 심사가 끝나면 열려요'","'계좌만 등록하면 바로 사용'"],
  [" 결제대행사 심사가 끝나면 열리고, 그 전까지는 주문만 받아요.'"," 마케팅 메뉴의 카드 결제와 정산에서 계좌를 등록하면 바로 쓸 수 있어요.'"],
 ]){if(page.split(a).length!==2)throw Error('me-service copy '+a.slice(0,30));page=page.replace(a,()=>b)}
 fs.writeFileSync('public/me-service.html',page)
}
fs.copyFileSync('me-home.html','public/me-home.html')
if((await import('./pay/payple.mjs')).mode()!=='off'){
 let page=fs.readFileSync('public/me-home.html','utf8')
 for(const [a,b] of [
  ['상품을 올리면 주문이 접수함으로 바로 들어와요. 카드 결제는 심사가 끝나면 열려요.','손님이 카드로 결제하고, 판매 대금은 다음 주 금요일에 내 계좌로 들어와요.'],
  [' 카드 결제는 결제대행사 심사가 끝나면 열리고, 그 전까지는 주문만 받아요.',''],
 ]){if(page.split(a).length!==2)throw Error('me-home copy '+a.slice(0,30));page=page.replace(a,()=>b)}
 fs.writeFileSync('public/me-home.html',page)
}
fs.copyFileSync('me-templates.js','public/me-templates.js')
for(const f of ['me-look.js','me-stickers.js','me-drafts.js','me-studio.js','me-studio.css','me-acts.js','me-show.js','me-goods.js'])fs.copyFileSync(f,'public/'+f)
fs.cpSync('me-assets','public/assets',{recursive:true})
for(const f of ['me-look.js','me-stickers.js','me-drafts.js','me-studio.js','me-acts.js','me-show.js','me-goods.js'])execFileSync('node',['--check','public/'+f])
execFileSync('node',['--check','public/me-templates.js'])
const identity=await import('./portfolio/identity.mjs')
await identity.install(file)
// 홈페이지 가격 문구(메인, 비용 계산기, 자주 묻는 질문, 약관)는 experience/home-copy.mjs 한 곳에 있다. 아래 search-pages 가 이 묶음에서 가격을 읽으므로 먼저 바꾼다.
write(file,(await import('./experience/home-copy.mjs')).homeCopy(read(file)));
execFileSync('node',['--check',file])
const catalog=await import('./search-pages.mjs')
const {examplesPage}=await import('./portfolio/page.mjs')
const {samplePages}=await import('./portfolio/sample-pages.mjs')
const directSamples=samplePages([...catalog.samples,...pensions,dealer,...framed],catalog.esc)
{const ids=directSamples.map(s=>s.id),miss=[...ids.filter(x=>!SAMPLES.includes(x)),...SAMPLES.filter(x=>!ids.includes(x))];if(miss.length)throw Error('studio/showcase.mjs 의 카테고리와 견본 목록이 다릅니다: '+miss.join(', '))}
await examplesPage({samples:directSamples,esc:catalog.esc,fee:catalog.fee})

// 검색용 정적 페이지에도 펜션 카테고리를 반영한다 (search-pages는 기존 14종만 읽음).
{
 const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
 const cards=pensions.map(v=>'<a href="/order.html?sample='+v.id+'#/homepage"><img src="'+esc(v.photo)+'" alt="'+esc(v.photoAlt)+'" width="500" height="320" loading="lazy"><b>펜션 · 풀빌라 홈페이지 견본</b><span>'+esc(v.structureLabel)+'</span></a>').join('')
  +[dealer,...framed].map(v=>'<a href="/order.html?sample='+v.id+'#/homepage"><img src="'+v.photo+'" alt="'+esc(v.photoAlt)+'" width="500" height="320" loading="lazy"><b>'+esc(v.category)+' 홈페이지 견본</b><span>'+esc(v.structureLabel)+'</span></a>').join('');
 const anchor='위아래 코디 맞춤 쇼핑형 구조</span></a>';
 for(const file of ['public/order.html','public/index.html']){
  let html=read(file);
  if(!html.includes(anchor))throw Error('Pension search anchor missing in '+file);
  html=html.replace(anchor,()=>anchor+cards)
   .replaceAll('견본 14종','견본 '+TOTAL+'종').replaceAll('견본 구조 14종','견본 구조 '+TOTAL+'종');
  write(file,html);
 }
 write(file,read(file).replaceAll('견본 구조 14종','견본 구조 '+TOTAL+'종'));
 for(const f of ['public/feed.xml','public/search/routes.js'])write(f,read(f).replaceAll('견본 14종','견본 '+TOTAL+'종').replaceAll('견본 구조 14종','견본 구조 '+TOTAL+'종'));
}

// 펜션 시안 SEO: sitemap(이미지 포함)·llms 반영 + canonical/OG/Twitter/구조화 데이터 보완 (딜러 시안은 noindex라 제외)
{
 const escA=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');

 const pensionUrls=['https://gujo.me/pension/',...pensions.map(v=>'https://gujo.me'+v.src)];
 let sm=read('public/sitemap.xml').replaceAll('견본 14종','견본 '+TOTAL+'종');
 for(const [i,u] of pensionUrls.entries())if(!sm.includes('<loc>'+u+'</loc>')){
  const v=pensions[i-1],img=v?v.photo:'https://gujo.me/search/pension-homepage.jpg',ttl=v?v.name+' · '+v.structureLabel:'펜션 예약 홈페이지 시안 10종';
  sm=sm.replace('</urlset>','  <url><loc>'+u+'</loc><changefreq>monthly</changefreq><priority>0.8</priority><image:image><image:loc>'+escA(img)+'</image:loc><image:title>'+escA(ttl)+'</image:title></image:image></url>\n</urlset>');
 }
 write('public/sitemap.xml',sm);
 const pensionLlms='\n## 펜션 · 풀빌라 웹제작 견본\n\n- [펜션 예약 홈페이지 시안 10종](https://gujo.me/pension/): 구조가 서로 다른 펜션·풀빌라 사이트제작 견본 10종. 사진·가격은 예시이며 실제 예약이 아닙니다.\n'
  +pensions.map(v=>'- ['+v.name+' · '+v.structureLabel+'](https://gujo.me'+v.src+'): '+v.desc).join('\n')+'\n';
 for(const f of ['public/llms.txt','public/llms-full.txt']){
  let llms=read(f).replaceAll('견본 14종','견본 '+TOTAL+'종');
  if(!llms.includes('## 펜션 · 풀빌라 웹제작 견본'))llms+=pensionLlms;
  write(f,llms);
 }
 const targets=[['public/pension/index.html','https://gujo.me/pension/','펜션 예약 홈페이지 시안 10종 | 구조픽','구조가 서로 다른 펜션·풀빌라 웹제작 견본 10종을 비교하세요. 달력 예약형·별장형·키즈형·한옥형 예약 화면과 금액 계산을 확인하세요. 사진·가격은 예시입니다.','https://gujo.me/search/pension-homepage.jpg'],
  ...pensions.map(v=>['public'+v.src,'https://gujo.me'+v.src,v.name+' · '+v.structureLabel+' | 구조픽',v.desc+' 사진·가격은 예시 템플릿입니다.',v.photo])];
 for(const [file,url,title,desc,img] of targets){
  let html=read(file);
  if(html.includes('rel="canonical"'))continue;
  // 제목·설명을 OG와 일치시켜 검색 결과 표기를 통일한다 (화면 디자인은 그대로)
  html=html.replace(/<title[^>]*>[\s\S]*?<\/title>/i,()=>'<title>'+escA(title)+'</title>')
   .replace(/<meta\s+name="description"[^>]*>/i,()=>'<meta name="description" content="'+escA(desc)+'">');
  const ld={'@context':'https://schema.org','@graph':[
   {'@type':'WebPage','@id':url+'#page',url,name:title,description:desc,inLanguage:'ko-KR',isPartOf:{'@id':'https://gujo.me/#website'},primaryImageOfPage:{'@type':'ImageObject',url:img}},
   {'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'구조픽',item:'https://gujo.me/'},{'@type':'ListItem',position:2,name:'펜션 견본 10종',item:'https://gujo.me/pension/'},...(url.endsWith('/pension/')?[]:[{'@type':'ListItem',position:3,name:title,item:url}])]}]};
  const meta='<meta name="keywords" content="펜션 홈페이지 제작,풀빌라 홈페이지,펜션 예약 사이트,웹제작,사이트제작,구조픽"><meta name="author" content="구조픽"><meta name="application-name" content="구조픽"><meta name="apple-mobile-web-app-title" content="구조픽"><meta name="theme-color" content="#1b4fce"><link rel="alternate" hreflang="ko-KR" href="'+url+'"><link rel="alternate" hreflang="x-default" href="'+url+'">'+brandLogo.links+'<link rel="manifest" href="/site.webmanifest"><link rel="alternate" type="application/rss+xml" title="구조픽 웹제작 안내" href="https://gujo.me/feed.xml"><link rel="canonical" href="'+url+'"><meta name="robots" content="index,follow,max-image-preview:large">'
   +'<meta property="og:type" content="website"><meta property="og:site_name" content="구조픽"><meta property="og:locale" content="ko_KR"><meta property="og:url" content="'+url+'"><meta property="og:title" content="'+escA(title)+'"><meta property="og:description" content="'+escA(desc)+'"><meta property="og:image" content="'+escA(img)+'"><meta property="og:image:alt" content="'+escA(title)+'">'
   +'<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="'+escA(title)+'"><meta name="twitter:description" content="'+escA(desc)+'"><meta name="twitter:image" content="'+escA(img)+'">'
   +'<script type="application/ld+json">'+JSON.stringify(ld).replaceAll('<','\\u003c')+'</script>';
  if(!/<\/head>/i.test(html))throw Error('Pension head missing in '+file);
  write(file,html.replace(/<\/head>/i,()=>meta+'</head>'));
 }
}

function resolveMeHost(){
 const host=location.hostname.toLowerCase()
 if(location.pathname!=='/'||['gujo.me','www.gujo.me','gujopick.com','www.gujopick.com','me.gujo.me','ad.gujo.me','photo.gujo.me','shop.gujo.me','dm.gujo.me','admin.gujo.me','localhost','127.0.0.1'].includes(host)||host.endsWith('.vercel.app')||location.protocol!=='https:')return
 document.documentElement.style.visibility='hidden'
 fetch('/api/me',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'host',d:{host}}),signal:AbortSignal.timeout(8000)})
 .then(r=>r.json()).then(r=>{
 if(!r.handle)throw Error()
 location.replace('/@'+encodeURIComponent(r.handle)+location.search+location.hash)
 }).catch(()=>location.replace('https://gujo.me/me'))
}
write('public/index.html',read('public/index.html').replace('<head>',()=>'<head><script>('+resolveMeHost.toString()+')()</script>'))

for(const f of ['tm','sales'])execFileSync('node',['--check','public/'+f+'.js'])
await import('./seo/finalize.mjs')

import {createHash} from 'node:crypto'
for(const name of ['photo','session']){
 const key='studio-'+name+'.js'
 const js=read('studio/'+name+'.js')
 write('public/'+key,js)
 write('public/menu-photo.html',read('public/menu-photo.html').replace('/'+key+'"','/'+key+'?v='+createHash('sha256').update(js).digest('hex').slice(0,12)+'"'))
}
const target='public/assets/index-vf1xhrg0.js'
const main=read(target)
if(!main.includes('포토 입금 확인'))throw Error('Missing studio links')
const mainNew=main.replaceAll('10장 패키지와 월 구독은','10장·50장 팩은').replaceAll('월 50장까지 나눠 추가','50장까지 나눠 추가')
write(target,mainNew)
const v=createHash('sha256').update(mainNew).digest('hex').slice(0,12)
write('public/index.html',read('public/index.html').replace(/index-vf1xhrg0\.js(\?v=\w+)?/g,'index-vf1xhrg0.js?v='+v))

import {makeFrames} from './studio/frame-build.mjs'
makeFrames('public')
write('public/photo-motion.js',read('studio/photo-motion.js'))
import {preview as demoPreview} from './studio/demo.mjs'
import {photoPreview} from './studio/photo-demo.mjs'
if(process.env.VERCEL_ENV==='preview')photoPreview('public')
if(process.env.VERCEL_ENV==='preview')demoPreview('public',read(order))
import {compileLayout} from './studio/layout-build.mjs'
write('public/customer-layout.js',compileLayout(read(order),read('studio/bind.js')))
execFileSync('node',['--check','public/customer-layout.js'])
// Private customer projects. Keep account and marketing pages independent.
for(const ext of ['js','html'])fs.copyFileSync('studio/projects.'+ext,'public/projects.'+ext)
write('public/projects.js',read('public/projects.js').replace('function assessment()',()=>read('studio/self.mjs').replaceAll('export ','')+'\n'+read('studio/photo-process.js')+'\n'+read('studio/editor.js')+'\n'+read('studio/workbench.js')+'\nfunction assessment()'))
const projectLink='s("a",{href:"/checkout.html",className:"mb-4 block rounded-2xl bg-blue-50 p-5 font-bold text-blue-700",children:"주문·결제 내역 및 쇼핑몰 관리 →"}),s("a",{href:"/projects.html",className:"mb-6 block rounded-2xl bg-blue-600 p-5 text-lg font-bold text-white",children:"셀프 홈페이지 만들기 · 신청 및 납품 관리 →"}),'
let linked=read(target)
for(const key of ['s("a",{href:"/tm.html"']){
 if(!linked.includes(key))throw Error('Project link target missing')
 linked=linked.replace(key,projectLink+key)
}
write(target,linked)
write('public/index.html',read('public/index.html').replace('index-vf1xhrg0.js?v='+v,'index-vf1xhrg0.js?v='+createHash('sha256').update(linked).digest('hex').slice(0,12)))
if(process.env.VERCEL_ENV==='preview'){
 for(const f of ['public/projects.js',target])execFileSync('node',['--check',f])
 for(const test of ['studio/projects-test.mjs','studio/self-test.mjs','studio/control-test.mjs','studio/production-test.mjs','studio/bank-test.mjs','guide/test.mjs','seo/check.mjs'])execFileSync('node',[test],{stdio:'inherit'})
}
for(const f of ['tm','sales'])write('public/'+f+'.html',read('public/'+f+'.html').replace(new RegExp(f+'\\.js(?:\\?v=\\w+)?"'),f+'.js?v='+createHash('sha256').update(read('public/'+f+'.js')).digest('hex').slice(0,12)+'"'))
if(process.env.VERCEL_ENV==='preview'){
 write('public/order.html',read('public/order.html').replace(/<body[^>]*>/,'$&<aside style="padding:10px;background:#edf4ff;text-align:center">프리뷰 전용 · 실제 연락처와 사진을 입력하지 마세요. <a href="/menu-photo#/auth">시험 로그인</a> · <a href="/projects.html">내 프로젝트</a></aside>'))
}
if(process.env.VERCEL_ENV==='preview'){
 // The legacy order bundle sends its own email for unrecognized notifyStatus values.
 const marker='T.notifyStatus==="sent"'
 if(!read(order).includes(marker))throw Error('Check preview mail fallback')
 write(order,read(order).replace(marker,'T.notifyStatus==="preview"){jr("failed");return}if('+marker))
 execFileSync('node',['--check',order])
 write('public/site-visits.js','// Preview traffic is excluded.\n')
 write('public/ga.js','// Preview traffic is excluded.\n')
 for(const f of ['index.html','order.html','projects.html','tm.html','sales.html','me-admin.html','menu-photo.html']){
  const path='public/'+f
  write(path,read(path).replace(/<head[^>]*>/i,'$&<meta http-equiv="Content-Security-Policy" content="connect-src \'self\'">'))
 }
}
if(process.env.VERCEL_ENV==='preview'){
 // No credentials or remote database in synthetic API tests.
 for(const suite of ['pay/test.mjs','studio/ops-test.mjs','studio/ops-local-test.mjs','studio/restore-test.mjs','studio/launch-test.mjs']){
  execFileSync(process.execPath,['--no-warnings',suite],{env:{PATH:process.env.PATH},stdio:'inherit'})
 }
}
fs.copyFileSync('studio/alerts-sw.js','public/alerts-sw.js')
fs.copyFileSync('studio/maker-sw.js','public/maker-sw.js') // 새 문의 알림(studio/site/alerts.mjs)
fs.copyFileSync('studio/maker.webmanifest','public/maker.webmanifest')
// 고객 홈페이지 편집기, 견본 관리, 견본 사진. 목록은 studio/site/assets.mjs 한 곳에서 관리한다.
import {assets as makerAssets,photoModule} from './studio/site/assets.mjs'
execFileSync('node',['templates/pack.mjs','--check'],{stdio:'inherit'})
for(const [to,src] of Object.entries(makerAssets())){fs.mkdirSync('public/'+to.split('/').slice(0,-1).join('/'),{recursive:true});fs.copyFileSync(src,'public/'+to)}
write('public/maker/photo-process.mjs',photoModule())
// 등록된 모든 견본에 편집 기능이 있는지 확인한다. 없거나 원본과 어긋나면 여기서 멈춘다.
execFileSync('node',['--no-warnings','originals/pack.mjs','--check'],{stdio:'inherit'})
{const {covered}=await import('./originals/covered.mjs');console.log('PASS 편집할 수 있는 견본 '+covered(directSamples)+'종')}
execFileSync(process.execPath,['--no-warnings','tests/try-sample.mjs'],{env:{PATH:process.env.PATH},stdio:'inherit'})
import {buildPublicDemo} from "./studio/public-demo-pages.mjs";buildPublicDemo()
if(process.env.VERCEL_ENV==='preview'){
 execFileSync(process.execPath,['--no-warnings','studio/site/test.mjs'],{env:{PATH:process.env.PATH},stdio:'inherit'})
 execFileSync(process.execPath,['--no-warnings','studio/site/plan-test.mjs'],{env:{PATH:process.env.PATH},stdio:'inherit'})
 execFileSync(process.execPath,['--no-warnings','studio/site/bot-test.mjs'],{env:{PATH:process.env.PATH},stdio:'inherit'})
 execFileSync(process.execPath,['--no-warnings','studio/site/lang-test.mjs'],{env:{PATH:process.env.PATH},stdio:'inherit'})
 execFileSync(process.execPath,['--no-warnings','studio/site/people-test.mjs'],{env:{PATH:process.env.PATH},stdio:'inherit'})
 execFileSync(process.execPath,['--no-warnings','studio/site/give-test.mjs'],{env:{PATH:process.env.PATH},stdio:'inherit'})
 execFileSync(process.execPath,['--no-warnings','studio/site/renew-test.mjs'],{env:{PATH:process.env.PATH},stdio:'inherit'})
 execFileSync(process.execPath,['--no-warnings','originals/test.mjs'],{env:{PATH:process.env.PATH},stdio:'inherit'})
 execFileSync(process.execPath,['--no-warnings','originals/auto/test.mjs'],{env:{PATH:process.env.PATH},stdio:'inherit'})
 execFileSync(process.execPath,['--no-warnings','tests/blog.mjs'],{env:{PATH:process.env.PATH},stdio:'inherit'})
 execFileSync(process.execPath,['--no-warnings','tests/showcase.mjs'],{env:{PATH:process.env.PATH},stdio:'inherit'})
 execFileSync(process.execPath,['--no-warnings','tests/modules.mjs'],{env:{PATH:process.env.PATH},stdio:'inherit'})
 execFileSync(process.execPath,['--no-warnings','tests/pick.mjs'],{env:{PATH:process.env.PATH},stdio:'inherit'})
 execFileSync(process.execPath,['--no-warnings','tests/paper.mjs'],{env:{PATH:process.env.PATH},stdio:'inherit'})
 execFileSync(process.execPath,['--no-warnings','tests/site-commerce.mjs'],{env:{PATH:process.env.PATH},stdio:'inherit'})
 execFileSync(process.execPath,['--no-warnings','tests/leave.mjs'],{env:{PATH:process.env.PATH},stdio:'inherit'})
 for(const t of ['tests/expiry.mjs','tests/talk.mjs','tests/solapi.mjs','studio/cron-test.mjs'])execFileSync(process.execPath,['--no-warnings',t],{env:{PATH:process.env.PATH},stdio:'inherit'})
 const {demo}=await import('./studio/site/demo.mjs');demo('public')
 fs.copyFileSync('qa/photos.html','public/qa-photos.html');fs.copyFileSync('qa/photos-list.txt','public/qa-photos-list.txt');fs.copyFileSync('qa/refer.html','public/qa-refer.html');fs.copyFileSync('qa/stock.html','public/qa-stock.html');fs.copyFileSync('qa/see.html','public/qa-see.html')
}
{const {installSamples}=await import('./shop/samples.mjs');installSamples('public')}
if(process.env.VERCEL_ENV==='preview')execFileSync(process.execPath,['--no-warnings','shop/test.mjs'],{env:{PATH:process.env.PATH},stdio:'inherit'})
{const {installHub}=await import('./hub/build.mjs');installHub('public')}
{const {installPartner}=await import('./partner/build.mjs');installPartner('public')}
if(process.env.VERCEL_ENV==='preview')execFileSync(process.execPath,['--no-warnings','hub/store-check.mjs'],{stdio:'inherit',timeout:120000}) // 진짜 저장소가 시험용과 똑같이 움직이는지
await import('./admin/install.mjs')
await import('./my/install.mjs')
await import('./experience/install.mjs')
brandLogo.verify()
if(process.env.VERCEL_GIT_COMMIT_MESSAGE?.includes('[store-check]'))execFileSync(process.execPath,['--no-warnings','qa/store-check.mjs'],{stdio:'inherit',timeout:240000})

if(!read('public/assets/index-vf1xhrg0.js').includes('gp-me-referrals'))throw Error('ME administrator panel missing')
const botFile='public/robots.txt'
if(fs.existsSync(botFile)&&!read(botFile).includes('/me-sitemap.xml'))fs.appendFileSync(botFile,'\nSitemap: https://gujo.me/me-sitemap.xml\n')
execFileSync(process.execPath,['qa/me-growth.mjs'],{stdio:'inherit',timeout:25000})

// 견본 화면마다 업종 이름에 맞는 제목, 설명, 구조화 정보를 붙이고 검색에 열어 둔다(seo/demos.mjs)
;(await import('./seo/demos.mjs')).installDemos()
await import('./seo/service-client.mjs')
await import('./seo/service-domains-build.mjs')
await import('./seo/changed.mjs')

execFileSync(process.execPath,["tests/service-domains.mjs"],{stdio:"inherit",timeout:20000})
execFileSync(process.execPath,["tests/service-seo-runtime.mjs"],{stdio:"inherit",timeout:20000})
execFileSync(process.execPath,["--no-warnings","guard/test.mjs"],{stdio:"inherit",timeout:60000})
// 만들기, 웹플랫폼, 파트너 모집 화면은 방문 집계를 넣는 단계보다 늦게 설치된다(파트너 화면은 정산 비율을 정하기 전에는 없다). 구글 애널리틱스만 여기서 넣는다
{const tag='<script defer src="/ga.js?v='+createHash('sha256').update(read('ga.js')).digest('hex').slice(0,12)+'"></script>'
 for(const f of ['maker.html','platform.html','platform/demo/index.html','partner.html']){if(f==='partner.html'&&!fs.existsSync('public/'+f))continue;const h=read('public/'+f);if(h.split('</head>').length!==2||/\/(?:ga|site-visits)\.js/.test(h))throw Error('애널리틱스 넣을 자리 '+f);write('public/'+f,h.replace('</head>',()=>tag+'</head>'))}
 for(const f of ['_service/root/index.html','me-home.html','services.html','booth.html','order.html','pricing.html','examples.html','maker.html','platform.html'])if((read('public/'+f).match(/\/(?:ga|site-visits)\.js/g)||[]).length!==1)throw Error('애널리틱스가 없거나 두 번 들어간 화면 '+f)
 console.log('PASS 애널리틱스 들어간 화면')}
{const {guard}=await import('./guard/build.mjs');guard('public')} // 맨 마지막: 공개되는 화면 코드의 설명을 지우고 견본에 출처 표시를 넣는다
// 전용 명함은 사이트 머리글과 메뉴를 붙이지 않으므로 모든 단계가 끝난 뒤에 넣는다
;{const {installCards}=await import('./cards/install.mjs');installCards('public');console.log('PASS 전용 명함')}
