import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
const read=p=>fs.readFileSync(p,'utf8'),write=(p,v)=>fs.writeFileSync(p,v);
for(let i=1;i<=6;i++)execFileSync('tar',['xf','media'+i+'.tar','-C','public']);
let file='public/assets/index-vf1xhrg0.js';
let code=read(file).replace('var X=dm();','var X=window.connectGujopick(()=>Tt, (plan,count)=>J8(plan,count));')
.replace(/wH="https:\/\/muse.ai[^"]+",gR="[^"]+"/,'wH="/order.html#/homepage",gR="/menu-photo"')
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
let js=read(order).replace('T.notifyStatus==="sent"){jr("sent");return}', 'T.notifyStatus==="sent"){jr("sent");return}if(T.notifyStatus==="failed"){jr("failed");return}').replace('function Zg(){let[e,t]=V("landing"),[i,r]=V(null),[a,n]=V("")','function Zg(){let q=new URLSearchParams(location.search),sample=Ce.find(v=>v.id===q.get("sample")),formOnly=q.has("gpForm");let[e,t]=V(sample&&!formOnly?"preview":"landing"),[i,r]=V(sample||null),[a,n]=V(formOnly&&sample?sample.id:"")').replace('var Li=Fh();','var Li=window.websiteActions(Rp,FR,()=>Jt);')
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
.replace('I==="dashboard"&&QR()', 'I==="dashboard"&&n("div",{children:[s("div",{className:"mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4",children:[["오늘 상담신청",Oe.todayApps,"applications"],["신규 신청",Oe.newApps,"applications"],["전체 회원",V.members.length,"members"],["수정 요청",V.revisionRequests.length,"revisions"]].map(([label,value,key])=>n("button",{className:"rounded-2xl border border-[var(--border)] bg-white p-5 text-left",onClick:()=>et(key),children:[s("div",{className:"text-sm text-[var(--dim)]",children:label}),s("strong",{className:"text-2xl",children:value})]},label))}),s("a",{href:"/tm.html",className:"mb-6 block rounded-2xl bg-blue-600 p-5 text-lg font-bold text-white",children:"TM 영업관리  →"}),s("a",{href:"/menu-photo#/admin",className:"mb-6 block rounded-2xl bg-blue-600 p-5 text-lg font-bold text-white",children:"포토 입금 확인 · 결과물 관리 →"}),s("gp-booth-report",{}),JR()]})')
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
  '방문 통계 안내 · 매일 바뀌는 브라우저 식별자, 유입 채널과 캠페인, 페이지 이동 시각, 공유 클릭과 신청 여부를 서비스 분석을 위해 30일간 보관합니다. 개인정보 관련 문의는 '+support+', 서비스 신청 폼 또는 AI 상담으로 접수해 주세요.');
addContact(order, 'children:"이 페이지의 견본은 가상의 가게 예시입니다."})',
  'children:"이 페이지의 견본은 가상의 가게 예시입니다."}),c("p",{className:"mt-2 text-base",children:["이메일 문의 ", '+contactLink+']})');
for (const bundle of [file, order]) execFileSync('node', ['--check', bundle]);

// Use the existing account mutation and return routes for the six-step signup.
function StepJoin({login,fields,source,choose,agree,consent,pending,error,report,finish}) {
  const [step,go]=y(0),[visible,reveal]=y(false);
  const total=login?2:6, action=login?'로그인':'회원가입', last=step===5;
  const [label,title,hint,name,type,max,auto]=[
    ['이메일','이메일을 입력해 주세요','name@example.com','email','email',120,'email'],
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
    if(!step&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()))return report('이메일 주소를 정확히 입력해 주세요.');
    if(step===1&&value.length<8)return report('비밀번호는 8자 이상으로 입력해 주세요.');
    if(step===2&&!value.trim())return report('이름을 입력해 주세요.');
    if(step===3&&(!/^[+0-9() -]+$/.test(value.trim())||!/^\d{9,15}$/.test(value.replace(/\D/g,''))))return report('연락처를 정확히 입력해 주세요.');
    move(step+1);
  }
  return n('form',{className:'gp-join',onSubmit:submit,noValidate:true,'aria-label':action,children:[
    s('style',{children:JOIN_CSS}),
    n('div',{className:'gj-line',children:[s('strong',{children:action}),n('span',{children:[s('b',{children:step+1}),' / ',total]})]}),
    s('div',{role:'progressbar','aria-label':action+' 진행 단계','aria-valuenow':step+1,'aria-valuemin':0,'aria-valuemax':total,children:s('div',{style:{width:(step+1)*100/total+'%'}})}),
    s('h1',{'aria-live':'polite',children:login&&step?"비밀번호를 입력해 주세요":title}),
    s('p',{className:'gj-sub',children:login?(step?fields[0][0].trim():'가입할 때 사용한 이메일이에요.'):['로그인할 때 사용할 이메일이에요.','나만 아는 비밀번호로 설정해 주세요.','상담 시 불러드릴 이름이에요.','신청한 서비스에 대해 안내해 드릴 번호예요.','아직 정하지 않았다면 건너뛰어도 돼요.','어디에서 구조픽을 알게 되셨나요?'][step]}),
    last?n('div',{children:[
      s('div',{className:'gj-options',role:'radiogroup','aria-label':title,children:['네이버 검색','인스타그램','지인 추천','광고','기타'].map(item=>n('label',{children:[s('input',{type:'radio',name:'discoverySource',value:item,checked:source===item,disabled:pending,onChange:()=>{choose(item);report('')}}),item]},item))}),
      n('label',{className:'gj-agree',children:[s('input',{type:'checkbox',checked:agree,disabled:pending,onChange:e=>{consent(e.target.checked);report('')}}),'[필수] 회원 서비스 제공을 위한 개인정보(이메일, 이름, 연락처, 가게명, 구조픽을 찾은 이유) 수집·이용에 동의합니다.']})
    ]}):n('div',{children:[
      s('label',{htmlFor:'gj-'+name,className:'gj-label',children:label+(step===4?' (선택)':'')}),
      n('div',{className:'gj-box',children:[
        s('input',{id:'gj-'+name,name,type:visible?'text':type,value,maxLength:max,autoComplete:login&&step?'current-password':auto,placeholder:login&&step?'비밀번호':hint,disabled:pending,autoFocus:step>0,enterKeyHint:login&&step?'go':'next',required:step!==4,'aria-invalid':!!error,onChange:e=>{set(e.target.value);report('')}}),
        step===1&&s('button',{type:'button',onClick:()=>reveal(!visible),children:visible?'숨기기':'보기'})
      ]})
    ]},name),
    error&&s('p',{role:'alert',children:error}),
    n('div',{className:'gj-buttons',children:[
      step>0&&s('button',{type:'button',disabled:pending,onClick:()=>move(step-1),children:'이전'}),
      s('button',{type:'submit',disabled:pending,children:pending?action+' 중…':login&&step?'로그인':last?'가입 완료':step===4&&!value.trim()?'건너뛰기':'다음'},'next')
    ]}),
    login?n('p',{className:'gj-login',children:step?['비밀번호를 잊으셨나요? ',s('a',{href:'mailto:hello@gujopick.com',children:'초기화 문의'})]:['아직 계정이 없나요? ',s('a',{href:'#/signup',children:'회원가입'})]}):!step&&n('p',{className:'gj-login',children:['이미 계정이 있나요? ',s('a',{href:'#/login',children:'로그인'})]})
  ]});
}
const JOIN_CSS=`
.gp-join{width:min(100%,496px);margin:auto;padding:clamp(32px,9vh,100px) 24px 100px;min-height:85svh;color:#191f28;letter-spacing:-.025em;word-break:keep-all}
.gj-line,.gj-buttons,.gj-box,.gj-agree,.gj-options label{display:flex;align-items:center;gap:12px}
.gj-line{justify-content:space-between;color:#6b7684;font-size:15px}
.gj-line b,.gj-login a,.gj-box button{color:#2264e6;font-weight:700}
.gp-join [role=progressbar]{height:5px;margin:14px 0 42px;background:#edf1f6;border-radius:9px;overflow:hidden}
.gp-join [role=progressbar] div{background:#2975f9;height:100%;border-radius:9px;transition:width .25s}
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
@media(prefers-reduced-motion:reduce){.gp-join [role=progressbar] div{transition:none}}
`;
const joinAnchor='B=r?.user;return s("div",{className:"bg-white"';
const joinBody='B=r?.user,[source,choose]=y("");if(!B)return t.isLoading?s("div",{className:"gp-join",children:"확인 중…"}):s(StepJoin,{login:!N,fields:[[c,l],[d,o],[q,p],[f,G],[F,g]],source,choose,agree:u,consent:m,pending:h.isPending,error:R,report:O,finish:()=>h.mutate()});return s("div",{className:"bg-white"';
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
const forge={id:'detailing',name:'포지 오토 스튜디오',category:'자동차 랩핑 · 세차',headline:'지바겐, 새로운 빛을 입다',sub:'세차부터 전체 랩핑까지',desc:'스크롤에 맞춰 지바겐의 폼 세차부터 랩핑까지 영상으로 살펴보고, 랩핑 색상과 예상 견적을 확인해 보세요.',accent:'#087970',photo:'/forge13-1.webp',photoAlt:'스튜디오의 블랙 지바겐',structureLabel:'자동차 시공 영상 스크롤형 구조',layout:'detailing'};
addContact(order,'structureLabel:"3D 시네마틱 스크롤형 구조"}];function Rp(e){','structureLabel:"3D 시네마틱 스크롤형 구조"},'+JSON.stringify(forge)+'];function Rp(e){');
// Swap the two catalog positions without changing sample IDs or stored applications.
addContact(order,'];function Rp(e){','];[Ce[1],Ce[12]]=[Ce[12],Ce[1]];function Rp(e){');
addContact(order,'case"supercar":return c("div"','case"detailing":case"supercar":return c("div"');
addContact(order,'children:s(yg,{})','children:e.layout==="detailing"?s("iframe",{src:"/forge13.html?v=fullbleed",title:"포지 오토 스튜디오 견본",className:"block h-full w-full border-0"}):s(yg,{})');
fs.copyFileSync('fashion14.html','public/fashion14.html');
fs.copyFileSync('menu-photo.html','public/menu-photo.html');
const fashion={id:'fashion',name:'모노 옷장',category:'패션 · 의류 쇼핑몰',headline:'옷장에 가지 않아도 옷장이 옵니다',sub:'행거를 돌려 고르는 쇼핑',desc:'좌우로 밀어 행거를 돌리고, 고른 옷에 맞는 코디 세트까지 담아보세요.',accent:'#4f46e5',photo:'data:image/jpeg;base64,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',photoAlt:'올리브 자켓',structureLabel:'3D 행거 스와이프 쇼핑형 구조',layout:'fashion'};
addContact(order,'];[Ce[1],Ce[12]]=[Ce[12],Ce[1]];function Rp(e){','];Ce.push('+JSON.stringify(fashion)+');[Ce[1],Ce[12]]=[Ce[12],Ce[1]];function Rp(e){');
addContact(order,'case"detailing":case"supercar":return c("div"','case"fashion":case"detailing":case"supercar":return c("div"');
addContact(order,'children:e.layout==="detailing"?s("iframe",{src:"/forge13.html?v=fullbleed",title:"포지 오토 스튜디오 견본",className:"block h-full w-full border-0"}):s(yg,{})','children:e.layout==="fashion"?s("iframe",{src:"/fashion14.html",title:"모노 옷장 견본",className:"block h-full w-full border-0"}):e.layout==="detailing"?s("iframe",{src:"/forge13.html?v=fullbleed",title:"포지 오토 스튜디오 견본",className:"block h-full w-full border-0"}):s(yg,{})');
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
addContact(order,'children:e.layout==="fashion"?s("iframe",{src:"/fashion14.html"','children:e.layout==="pension"?s("iframe",{src:e.src,title:e.name+" 펜션 견본",className:"block h-full w-full border-0"}):e.layout==="fashion"?s("iframe",{src:"/fashion14.html"');
// 중고차 딜러 3D 전시관: /dealer/ 아래 실제 시안을 iframe 미리보기로 연다. 25번으로 노출된다.
const dealer={id:'dealer-3d',name:'구조픽 모터스',category:'중고차 · 딜러 3D 전시관',headline:'차를 돌려보고 고르는 중고차 매장',sub:'수입차 · 국산차 · 슈퍼카 매장 전환',desc:'밤의 전시관에 세운 차를 360도로 돌려보고, 매물별 총비용과 점검 항목까지 확인합니다. 관리 화면에서 매물과 전시 차량을 직접 바꿔 볼 수 있습니다.',accent:'#1f63d8',photo:'/dealer/card.jpg',photoAlt:'3D 전시관에 세운 아우디 A7과 매물 가격',structureLabel:'중고차 3D 전시관형 구조',layout:'dealer',src:'/dealer/index.html'};
addContact(order,');[Ce[1],Ce[12]]=[Ce[12],Ce[1]];function Rp(e){',');Ce.push('+JSON.stringify(dealer)+');[Ce[1],Ce[12]]=[Ce[12],Ce[1]];function Rp(e){');
addContact(order,'case"pension":case"fashion":case"detailing":case"supercar":return c("div"','case"dealer":case"pension":case"fashion":case"detailing":case"supercar":return c("div"');
addContact(order,'children:e.layout==="pension"?s("iframe",{src:e.src','children:e.layout==="dealer"?s("iframe",{src:e.src,title:"중고차 딜러 3D 전시관 견본",className:"block h-full w-full border-0"}):e.layout==="pension"?s("iframe",{src:e.src');
// 26번 구조픽 바이크, 27번 물낯: /bike/, /stay/ 아래 실제 시안을 iframe 미리보기로 연다.
const framed=[
 {id:'bike',name:'구조픽 바이크',category:'중고 오토바이 매장',headline:'시동부터 걸어 보세요',sub:'매물, 검수표, 시승 예약까지 한 번에',desc:'오토바이가 달려 나오는 오프닝으로 시작해 매물과 검수표를 살펴보고, 약도 위 길 안내와 시승 예약까지 이어서 확인해 보세요.',accent:'#c4281a',photo:'/bike/card.webp',photoAlt:'벌집 모양 조명 아래 서 있는 검은 오토바이',structureLabel:'주행 오프닝형 구조',layout:'bike',src:'/bike/index.html'},
 {id:'stay',name:'물낯',category:'펜션 · 풀빌라',headline:'물가에 집 한 채',sub:'천천히 내리면 해가 집니다',desc:'화면을 채운 사진이 스크롤에 따라 작아지며 낮에서 저녁으로 바뀝니다. 방 소개와 하루 일정, 날짜별 요금 달력까지 살펴보세요.',accent:'#a5622f',photo:'/stay/card.webp',photoAlt:'해가 진 뒤 불이 켜진 물가의 단층집',structureLabel:'낮밤 전환 스크롤형 구조',layout:'stay',src:'/stay/index.html'}
];
addContact(order,');[Ce[1],Ce[12]]=[Ce[12],Ce[1]];function Rp(e){',');Ce.push(...'+JSON.stringify(framed)+');[Ce[1],Ce[12]]=[Ce[12],Ce[1]];function Rp(e){');
addContact(order,'case"dealer":case"pension":case"fashion"','case"bike":case"stay":case"dealer":case"pension":case"fashion"');
addContact(order,'children:e.layout==="dealer"?s("iframe",{src:e.src','children:e.layout==="bike"||e.layout==="stay"?s("iframe",{src:e.src,title:e.name+" 견본",allow:"autoplay; clipboard-write",className:"block h-full w-full border-0"}):e.layout==="dealer"?s("iframe",{src:e.src');
// 카테고리 필터: 전체 / 펜션·풀빌라 / 그 외 구조
const pensionFilter=`<script>(()=>{let mode='all';const labels=[['all','전체 구조'],['pension','펜션 · 풀빌라'],['other','그 외 구조']];
function apply(){const sec=document.getElementById('samples');if(!sec)return;const grid=sec.querySelector('div.grid');if(!grid)return;
const cards=[...grid.children];if(cards.length<15)return;
let nav=document.getElementById('gp-sample-filter');
if(!nav){nav=document.createElement('div');nav.id='gp-sample-filter';nav.setAttribute('role','tablist');nav.setAttribute('aria-label','구조 카테고리');
nav.style.cssText='display:flex;flex-wrap:wrap;gap:8px;margin-top:36px';
for(const [key,label] of labels){const b=document.createElement('button');b.type='button';b.dataset.key=key;b.textContent=label;
b.style.cssText='border-radius:999px;padding:10px 18px;font-weight:800;font-size:15px;cursor:pointer;transition:.15s';
b.onclick=()=>{mode=key;apply()};nav.append(b)}
grid.before(nav)}
for(const b of nav.children){const on=b.dataset.key===mode;b.setAttribute('aria-selected',on);
b.style.background=on?'#2064e8':'#fff';b.style.color=on?'#fff':'#333d4b';b.style.border='1px solid '+(on?'#2064e8':'#d8dee7')}
for(const card of cards){const isPension=card.textContent.includes('펜션 · 풀빌라');
card.style.display=(mode==='all'||(mode==='pension')===isPension)?'':'none'}}
new MutationObserver(()=>apply()).observe(document.body,{childList:true,subtree:true});apply()})();</`+'script>';
write('public/order.html',read('public/order.html').replaceAll('열두 가지','스물일곱 가지').replace('</body>',()=>pensionFilter+'</body>'));
write(order,read(order).replaceAll('열두 가지','스물일곱 가지').replaceAll('열세 가지','스물일곱 가지').replaceAll('열네 가지','스물일곱 가지'));
execFileSync('node',['--check',order]);







addContact(order,'function kR({sampleId:e,onSampleChange:t,productionMethod:i,onProductionMethodChange:r}){let[a,n]=V(""),[o,l]=V("")','function kR({sampleId:e,onSampleChange:t,productionMethod:i,onProductionMethodChange:r}){const gpMini=new URLSearchParams(window.location.search);xe(()=>{if(gpMini.has("miniShop"))setTimeout(()=>document.getElementById("apply")?.scrollIntoView(),250)},[]);let[a,n]=V((gpMini.get("miniShop")||"").slice(0,40)),[o,l]=V((gpMini.get("miniIndustry")||"").slice(0,24))');
execFileSync('node',['--check',order]);
await import('./mini-export.mjs');
if(!read(file).includes('s("gp-booth-report",{})'))throw Error('Missing booth dashboard')
fs.copyFileSync('booth-admin.js','public/booth-admin.js')
write('public/index.html',read('public/index.html').replace('</head>','<script defer src="/booth-admin.js?v=3"></script></head>'))

fs.mkdirSync('public/pension',{recursive:true});
for(const f of ['index.html','01-forest-stay.html','02-pool-villa.html','03-hanok-stay.html','04-couple-spa.html','05-family-kids.html','06-laonhaje-poolvilla.html','07-moonlit-garden.html','08-soyo-stay.html','09-sea-forest-resort.html','10-cheongunjae-private-villa.html'])fs.copyFileSync('pension/'+f,'public/pension/'+f);
for(const dir of ['dealer','bike','stay'])fs.cpSync(dir,'public/'+dir,{recursive:true});
fs.copyFileSync('site-visits.js','public/site-visits.js')
for(const name of fs.readdirSync('public',{recursive:true})){
 if(!name.endsWith('.html')||name.startsWith('_next/')||name==='404.html')continue
 const target='public/'+name
 const page=read(target)
 if(/<\/head>/i.test(page))write(target,page.replace(/<\/head>/i,'<script defer src="/site-visits.js?v=3"></script></head>'))
}

addContact('public/delivery.js',' try {\n const fields='," if(receipt&&!revision&&a.type!=='추가 옵션 문의')window.gpApplied?.(receipt);\n try {\n const fields=")
addContact(order,'o=At(0);if(e==="admin")','o=At(0);xe(()=>{window.gpScreen?.(e==="preview"&&i?i.layout:e==="admin"?"admin":a?"form":"")},[e,i,a]);if(e==="admin")')
for(const script of [order,'public/delivery.js','public/booth-admin.js','public/site-visits.js'])execFileSync('node',['--check',script])

fs.copyFileSync('me-service.html','public/me-service.html')
fs.copyFileSync('me-templates.js','public/me-templates.js')
execFileSync('node',['--check','public/me-templates.js'])
await import('./search-pages.mjs')

// 검색용 정적 페이지에도 펜션 카테고리를 반영한다 (search-pages는 기존 14종만 읽음).
{
 const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
 const cards=pensions.map(v=>'<a href="/order.html?sample='+v.id+'#/homepage"><img src="'+esc(v.photo)+'" alt="'+esc(v.photoAlt)+'" width="500" height="320" loading="lazy"><b>펜션 · 풀빌라 홈페이지 견본</b><span>'+esc(v.structureLabel)+'</span></a>').join('')
  +[dealer,...framed].map(v=>'<a href="/order.html?sample='+v.id+'#/homepage"><img src="'+v.photo+'" alt="'+esc(v.photoAlt)+'" width="500" height="320" loading="lazy"><b>'+esc(v.category)+' 홈페이지 견본</b><span>'+esc(v.structureLabel)+'</span></a>').join('');
 const anchor='3D 행거 스와이프 쇼핑형 구조</span></a>';
 for(const file of ['public/examples.html','public/order.html','public/index.html']){
  let html=read(file);
  if(!html.includes(anchor))throw Error('Pension search anchor missing in '+file);
  html=html.replace(anchor,()=>anchor+cards)
   .replaceAll('견본 14종','견본 27종').replaceAll('견본 구조 14종','견본 구조 27종');
  write(file,html);
 }
 write(file,read(file).replaceAll('견본 구조 14종','견본 구조 27종'));
 for(const f of ['public/feed.xml','public/search/routes.js'])write(f,read(f).replaceAll('견본 14종','견본 27종').replaceAll('견본 구조 14종','견본 구조 27종'));
}

// 펜션 시안 SEO: sitemap(이미지 포함)·llms 반영 + canonical/OG/Twitter/구조화 데이터 보완 (딜러 시안은 noindex라 제외)
{
 const escA=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');

 const pensionUrls=['https://gujopick.com/pension/',...pensions.map(v=>'https://gujopick.com'+v.src)];
 let sm=read('public/sitemap.xml').replaceAll('견본 14종','견본 27종');
 for(const [i,u] of pensionUrls.entries())if(!sm.includes('<loc>'+u+'</loc>')){
  const v=pensions[i-1],img=v?v.photo:'https://gujopick.com/search/pension-homepage.jpg',ttl=v?v.name+' · '+v.structureLabel:'펜션 예약 홈페이지 시안 10종';
  sm=sm.replace('</urlset>','  <url><loc>'+u+'</loc><changefreq>monthly</changefreq><priority>0.8</priority><image:image><image:loc>'+escA(img)+'</image:loc><image:title>'+escA(ttl)+'</image:title></image:image></url>\n</urlset>');
 }
 write('public/sitemap.xml',sm);
 const pensionLlms='\n## 펜션 · 풀빌라 웹제작 견본\n\n- [펜션 예약 홈페이지 시안 10종](https://gujopick.com/pension/): 구조가 서로 다른 펜션·풀빌라 사이트제작 견본 10종. 사진·가격은 예시이며 실제 예약이 아닙니다.\n'
  +pensions.map(v=>'- ['+v.name+' · '+v.structureLabel+'](https://gujopick.com'+v.src+'): '+v.desc).join('\n')+'\n';
 for(const f of ['public/llms.txt','public/llms-full.txt']){
  let llms=read(f).replaceAll('견본 14종','견본 27종');
  if(!llms.includes('## 펜션 · 풀빌라 웹제작 견본'))llms+=pensionLlms;
  write(f,llms);
 }
 const targets=[['public/pension/index.html','https://gujopick.com/pension/','펜션 예약 홈페이지 시안 10종 | 구조픽','구조가 서로 다른 펜션·풀빌라 웹제작 견본 10종을 비교하세요. 달력 예약형·별장형·키즈형·한옥형 예약 화면과 금액 계산을 확인하세요. 사진·가격은 예시입니다.','https://gujopick.com/search/pension-homepage.jpg'],
  ...pensions.map(v=>['public'+v.src,'https://gujopick.com'+v.src,v.name+' · '+v.structureLabel+' | 구조픽',v.desc+' 사진·가격은 예시 템플릿입니다.',v.photo])];
 for(const [file,url,title,desc,img] of targets){
  let html=read(file);
  if(html.includes('rel="canonical"'))continue;
  // 제목·설명을 OG와 일치시켜 검색 결과 표기를 통일한다 (화면 디자인은 그대로)
  html=html.replace(/<title[^>]*>[\s\S]*?<\/title>/i,()=>'<title>'+escA(title)+'</title>')
   .replace(/<meta\s+name="description"[^>]*>/i,()=>'<meta name="description" content="'+escA(desc)+'">');
  const ld={'@context':'https://schema.org','@graph':[
   {'@type':'WebPage','@id':url+'#page',url,name:title,description:desc,inLanguage:'ko-KR',isPartOf:{'@id':'https://gujopick.com/#website'},primaryImageOfPage:{'@type':'ImageObject',url:img}},
   {'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'구조픽',item:'https://gujopick.com/'},{'@type':'ListItem',position:2,name:'펜션 견본 10종',item:'https://gujopick.com/pension/'},...(url.endsWith('/pension/')?[]:[{'@type':'ListItem',position:3,name:title,item:url}])]}]};
  const meta='<meta name="keywords" content="펜션 홈페이지 제작,풀빌라 홈페이지,펜션 예약 사이트,웹제작,사이트제작,구조픽"><meta name="author" content="구조픽"><meta name="application-name" content="구조픽"><meta name="apple-mobile-web-app-title" content="구조픽"><meta name="theme-color" content="#1b4fce"><link rel="alternate" hreflang="ko-KR" href="'+url+'"><link rel="alternate" hreflang="x-default" href="'+url+'"><link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="icon" href="/icon-192.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180"><link rel="manifest" href="/site.webmanifest"><link rel="alternate" type="application/rss+xml" title="구조픽 웹제작 안내" href="https://gujopick.com/feed.xml"><link rel="canonical" href="'+url+'"><meta name="robots" content="index,follow,max-image-preview:large">'
   +'<meta property="og:type" content="website"><meta property="og:site_name" content="구조픽"><meta property="og:locale" content="ko_KR"><meta property="og:url" content="'+url+'"><meta property="og:title" content="'+escA(title)+'"><meta property="og:description" content="'+escA(desc)+'"><meta property="og:image" content="'+escA(img)+'"><meta property="og:image:alt" content="'+escA(title)+'">'
   +'<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="'+escA(title)+'"><meta name="twitter:description" content="'+escA(desc)+'"><meta name="twitter:image" content="'+escA(img)+'">'
   +'<script type="application/ld+json">'+JSON.stringify(ld).replaceAll('<','\\u003c')+'</script>';
  if(!/<\/head>/i.test(html))throw Error('Pension head missing in '+file);
  write(file,html.replace(/<\/head>/i,()=>meta+'</head>'));
 }
}

function resolveMeHost(){
 const host=location.hostname.toLowerCase()
 if(location.pathname!=='/'||['gujopick.com','www.gujopick.com','localhost','127.0.0.1'].includes(host)||host.endsWith('.vercel.app')||location.protocol!=='https:')return
 document.documentElement.style.visibility='hidden'
 fetch('/api/me',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'host',d:{host}}),signal:AbortSignal.timeout(8000)})
 .then(r=>r.json()).then(r=>{
 if(!r.handle)throw Error()
 location.replace('/@'+encodeURIComponent(r.handle)+location.search+location.hash)
 }).catch(()=>location.replace('https://gujopick.com/me'))
}
write('public/index.html',read('public/index.html').replace('<head>',()=>'<head><script>('+resolveMeHost.toString()+')()</script>'))

execFileSync('node',['--check','public/tm.js'])
await import('./seo/finalize.mjs')

import {createHash} from 'node:crypto'
for(const name of ['photo','session']){
 const key='studio-'+name+'.js'
 const js=read('studio/'+name+'.js')
 write('public/'+key,js)
 write('public/menu-photo.html',read('public/menu-photo.html').replace('/'+key+'"','/'+key+'?v='+createHash('sha256').update(js).digest('hex').slice(0,12)+'"'))
}
const target='public/assets/index-vf1xhrg0.js'
const anchor='n(Zi,{title:"내 신청과 진행 상태"'
const main=read(target)
if(main.split(anchor).length!==2||!main.includes('포토 입금 확인'))throw Error('Missing studio links')
const mainNew=main.replace(anchor,'s("a",{href:"/menu-photo#/my",className:"block rounded-2xl bg-blue-600 p-4 text-center font-bold text-white",children:"포토 크레딧 충전 · 내 작업 →"}),'+anchor)
.replaceAll('10장 패키지와 월 구독은','10장·50장 팩은').replaceAll('월 50장까지 나눠 추가','50장까지 나눠 추가')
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
const projectLink='s("a",{href:"/projects.html",className:"mb-6 block rounded-2xl bg-blue-600 p-5 text-lg font-bold text-white",children:"셀프 홈페이지 만들기 · 신청 및 납품 관리 →"}),'
let linked=read(target)
for(const key of ['s("a",{href:"/tm.html"','s("a",{href:"/menu-photo#/my",className:"block rounded-2xl']){
 if(!linked.includes(key))throw Error('Project link target missing')
 linked=linked.replace(key,projectLink+key)
}
write(target,linked)
write('public/index.html',read('public/index.html').replace('index-vf1xhrg0.js?v='+v,'index-vf1xhrg0.js?v='+createHash('sha256').update(linked).digest('hex').slice(0,12)))
if(process.env.VERCEL_ENV==='preview'){
 for(const f of ['public/projects.js',target])execFileSync('node',['--check',f])
 for(const test of ['studio/projects-test.mjs','studio/self-test.mjs','studio/control-test.mjs','studio/production-test.mjs','studio/bank-test.mjs','guide/test.mjs','seo/check.mjs'])execFileSync('node',[test],{stdio:'inherit'})
}
write('public/tm.html',read('public/tm.html').replace(/tm\.js(?:\?v=\w+)?"/,'tm.js?v='+createHash('sha256').update(read('public/tm.js')).digest('hex').slice(0,12)+'"'))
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
 for(const f of ['index.html','order.html','projects.html','tm.html','menu-photo.html']){
  const path='public/'+f
  write(path,read(path).replace(/<head[^>]*>/i,'$&<meta http-equiv="Content-Security-Policy" content="connect-src \'self\'">'))
 }
}
if(process.env.VERCEL_ENV==='preview'){
 // No credentials or remote database in synthetic API tests.
 for(const suite of ['studio/ops-test.mjs','studio/ops-local-test.mjs','studio/restore-test.mjs','studio/launch-test.mjs']){
  execFileSync(process.execPath,[suite],{env:{PATH:process.env.PATH},stdio:'inherit'})
 }
}
fs.copyFileSync('studio/alerts-sw.js','public/alerts-sw.js')
// 고객 홈페이지 편집기, 견본 관리, 견본 사진. 목록은 studio/site/assets.mjs 한 곳에서 관리한다.
import {assets as makerAssets,photoModule} from './studio/site/assets.mjs'
execFileSync('node',['templates/pack.mjs','--check'],{stdio:'inherit'})
for(const [to,src] of Object.entries(makerAssets())){fs.mkdirSync('public/'+to.split('/').slice(0,-1).join('/'),{recursive:true});fs.copyFileSync(src,'public/'+to)}
write('public/maker/photo-process.mjs',photoModule())
if(process.env.VERCEL_ENV==='preview'){
 execFileSync(process.execPath,['--no-warnings','studio/site/test.mjs'],{env:{PATH:process.env.PATH},stdio:'inherit'})
 const {demo}=await import('./studio/site/demo.mjs');demo('public')
}
