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
write(order,read(order).replaceAll('열두 가지','열세 가지'));
execFileSync('node',['--check',order]);







addContact(order,'function kR({sampleId:e,onSampleChange:t,productionMethod:i,onProductionMethodChange:r}){let[a,n]=V(""),[o,l]=V("")','function kR({sampleId:e,onSampleChange:t,productionMethod:i,onProductionMethodChange:r}){const gpMini=new URLSearchParams(window.location.search);xe(()=>{if(gpMini.has("miniShop"))setTimeout(()=>document.getElementById("apply")?.scrollIntoView(),250)},[]);let[a,n]=V((gpMini.get("miniShop")||"").slice(0,40)),[o,l]=V((gpMini.get("miniIndustry")||"").slice(0,24))');
execFileSync('node',['--check',order]);
await import('./mini-export.mjs');
