import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
const read=p=>fs.readFileSync(p,'utf8'),write=(p,v)=>fs.writeFileSync(p,v);
for(let i=1;i<=6;i++)execFileSync('tar',['xf','media'+i+'.tar','-C','public']);
let file='public/assets/index-vf1xhrg0.js';
let code=read(file).replace('var X=dm();','var X=window.connectGujopick(()=>Tt, (plan,count)=>J8(plan,count));')
.replace(/wH="https:\/\/muse.ai[^"]+",gR="[^"]+"/,'wH="/order.html#/homepage",gR="/#/photo"')
.replace('h||p?s("a",{href:"#/mypage"','B?s("p",{className:"mt-6",children:"접수번호 "+B}):h||p?s("a",{href:"#/mypage"')
.replace('pe.linked||c?s("a",{href:"#/photo/jobs"','pe.id?null:pe.linked||c?s("a",{href:"#/photo/jobs"');
if(code.includes('var X=dm();')||!code.includes('window.connectGujopick'))throw Error('Missing site adapter');
write(file,code.replaceAll(/userId:Or\(([OdK])\)/g,"userId:($1||null)").replace('if(r)await X.logout','await X.logout').replace('T.role==="customer"?n("button",{type:"button",disabled:Pe,onClick:()=>p({kind:"grant-staff"', 'T.role==="customer"?n("button",{hidden:true,type:"button",disabled:Pe,onClick:()=>p({kind:"grant-staff"').replace('placeholder:"예: ABCDE-23456"','placeholder:"GP- 접수번호 입력"').replace('z.message&&s("p",{className:"mt-3 text-sm leading-relaxed text-[var(--dim)]",children:z.message})','z.receipt&&s("p",{className:"mt-3 text-xs font-bold",children:"접수번호 "+z.receipt}),z.message&&s("p",{className:"mt-3 text-sm leading-relaxed text-[var(--dim)]",children:z.message})'));

for(let i=1;i<=6;i++)execFileSync('tar',['xf','samples'+i+'.tar','-C','public']);
const scripts='<script src="/delivery.js"></script><script src="/members.js"></script>';
for(const f of ['delivery.js','members.js'])fs.copyFileSync(f,'public/'+f);
write('public/index.html',read('main.html').replace('<script src="/connect.js">',scripts+'<script src="/connect.js">'));
write('public/order.html',read('order-page.html').replace('<script type="module"',scripts+'<script type="module"'));
const order='public/assets/index-e56e1dsf.js';
let js=read(order).replace('T.notifyStatus==="sent"){jr("sent");return}', 'T.notifyStatus==="sent"){jr("sent");return}if(T.notifyStatus==="failed"){jr("failed");return}').replace('function Zg(){let[e,t]=V("landing"),[i,r]=V(null)','function Zg(){let sample=Ce.find(v=>v.id===new URLSearchParams(location.search).get("sample"));let[e,t]=V(sample?"preview":"landing"),[i,r]=V(sample||null)').replace('var Li=Fh();','var Li=window.websiteActions(Rp,FR,()=>Jt);')
.replace('href:"#top","aria-label":"구조픽 홈으로"','href:"/","aria-label":"구조픽 홈으로"');
if(!js.includes('window.websiteActions('))throw Error('Unexpected order page');
write(order,js);
write(file,read(file).replace('children:[n("div",{children:[s("label",{htmlFor:"auth-email"', 'children:[s("p",{className:"text-sm text-[var(--dim)]",children:"처음 방문하셨다면 회원가입 후 이용해 주세요. 비밀번호는 8자 이상 입력해 주세요."}),n("div",{children:[s("label",{htmlFor:"auth-email"').replace('다른 기기의 로그인은 종료됐습니다.','다른 기기의 로그인은 종료됐습니다.').replace('회원가입 후 내 작업에 아래 연결 코드를 입력하면 이 신청이 내 계정에 연결됩니다.','마이페이지에서 신청 내역을 확인할 수 있습니다.'));
let app=read('public/app.js');
let answer=app.slice(app.indexOf('const answer=q=>'),app.indexOf('const send=q=>',app.indexOf('정확한 상담은 신청 폼')));
write('public/connect.js',read('connect.js')+'\nfunction consult(q){const SERVICES=[];'+answer+';return answer(q).text}');

for(const p of ['members.js','delivery.js','connect.js','assets/index-vf1xhrg0.js','assets/index-e56e1dsf.js'])execFileSync('node',['--check','public/'+p]);

// Expose only the connected owner workflows. Member IDs are UUIDs.
const adminCode=read(file)
.replace('hR.map((Q)=>n("button"','hR.filter(Q=>["dashboard","applications","members","revisions"].includes(Q.id)).map((Q)=>n("button"')
.replace('I==="dashboard"&&QR()', 'I==="dashboard"&&n("div",{children:[s("div",{className:"mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4",children:[["오늘 상담신청",Oe.todayApps,"applications"],["신규 신청",Oe.newApps,"applications"],["전체 회원",V.members.length,"members"],["수정 요청",V.revisionRequests.length,"revisions"]].map(([label,value,key])=>n("button",{className:"rounded-2xl border border-[var(--border)] bg-white p-5 text-left",onClick:()=>et(key),children:[s("div",{className:"text-sm text-[var(--dim)]",children:label}),s("strong",{className:"text-2xl",children:value})]},label))}),JR()]})')
.replace('${z.shopName} ${z.name} ${z.phone} ${z.industry} ${z.message}', '${z.receipt} ${z.shopName} ${z.name} ${z.phone} ${z.industry} ${z.message}')
.replace('!["contracted","in_progress","completed"].includes(z.status)&&s("button"', 'false&&s("button"')
.replace('n("select",{"aria-label":`${z.shopName} 담당자 배정`','n("select",{hidden:true,"aria-label":`${z.shopName} 담당자 배정`')
.replaceAll('vr("직원 계정 만들기",()=>p({kind:"staff-account"}))','null')
.replace('z=V.members.filter((T)=>T.role==="staff").length','z=V.members.filter((T)=>T.role==="owner").length')
.replace('직원(관리자) ${z}명','대표 ${z}명')
.replace('s("option",{value:"staff",children:"직원(관리자)"})','s("option",{value:"owner",children:"대표"})')
.replace('T.role==="staff"?s(Re,{cls:"bg-black text-white ring-black",children:"직원 · 관리자 권한"})','T.role==="owner"?s(Re,{cls:"bg-black text-white ring-black",children:"대표 관리자"})')
.replace(/children:\[T\.role==="customer"\?n\("button",\{hidden:true,.*?T\.active\?s\(Xa,\{label:"사용 중지"/,'children:[T.role==="owner"?null:T.active?s(Xa,{label:"사용 중지"')
.replace(" 직원은 '직원 계정 만들기'로 바로 만들 수 있습니다.","")
.replace('직원 권한을 회수하면 그 계정은 고객 계정으로 돌아가고 관리자 페이지에 들어올 수 없습니다. 담당자 실적과 수수료 기록은 그대로 남습니다.','사용을 중지하면 해당 회원의 모든 로그인 세션이 종료됩니다. 신청 내역은 유지됩니다.');
write(file,adminCode);
execFileSync('node',['--check',file]);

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
  '명시합니다. 문의는 '+support+', 서비스 신청 폼 또는 AI 상담으로 접수해 주세요.');
addContact(file, '개인정보 관련 문의는 서비스 신청 폼 또는 AI 상담으로 접수해 주세요.',
  '개인정보 관련 문의는 '+support+', 서비스 신청 폼 또는 AI 상담으로 접수해 주세요.');
addContact(order, 'children:"이 페이지의 견본은 가상의 가게 예시입니다."})',
  'children:"이 페이지의 견본은 가상의 가게 예시입니다."}),c("p",{className:"mt-2 text-base",children:["이메일 문의 ", '+contactLink+']})');
for (const bundle of [file, order]) execFileSync('node', ['--check', bundle]);
