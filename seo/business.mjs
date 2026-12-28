// Public registration fields only. Keep service names and individual storefronts separate.
export const business={
 name:'애디랩컴퍼니(ADDYLAB Company)',
 owner:'최주희',
 number:'608-36-41838',
 address:'서울특별시 강남구 역삼로 512, 5층 2535호(대치동, 인테크빌딩)'
}
const {name,owner,number,address}=business
const operator='구조픽 운영사 '+name
// All markup is generated at build time from the fixed registration fields above.
const details=`<span class="gp-company" role="group" aria-label="구조픽 사업자 정보">
<span class="gp-company-id"><span class="gp-company-mark"><svg width="26" height="26" viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M2 27 14 5h5L7 27Z" fill="#fff"/><path d="M17 13 25 27h5L20 8Z" fill="#b5ddff"/><path d="M10 27 16 16l3 5-3 6Z" fill="#fff"/></svg></span><span><span class="gp-company-caption">구조픽 운영사</span><strong>${name.split('(')[0]}</strong><span class="gp-company-en">${name.split('(')[1].slice(0,-1)}</span></span></span>
<span class="gp-company-data"><span><span>대표자</span>${owner}</span><span><span>사업자등록번호</span>${number}</span><span><span>사업장 소재지</span><span>${address}</span></span></span></span>`
const css=`<style>
.gp-company{isolation:isolate;position:relative;display:flex;box-sizing:border-box;overflow:hidden;align-items:center;justify-content:flex-start;gap:clamp(24px,5vw,74px);width:100%;margin:20px auto 16px;padding:28px 32px;border-radius:20px;background:radial-gradient(ellipse at 0 0,#1e407c,transparent 54%),linear-gradient(114deg,#102445,#0c1931 73%,#142f64);font:500 14px/1.6 "Pretendard","Apple SD Gothic Neo","Noto Sans KR",system-ui,sans-serif;text-align:left;letter-spacing:-.025em;color:#f4f8ff;word-break:keep-all;overflow-wrap:anywhere;container-type:inline-size}
.gp-company:after{content:"";position:absolute;z-index:-1;pointer-events:none;width:182px;height:182px;right:-122px;top:-115px;transform:rotate(32deg);border-radius:40px;box-shadow:0 0 0 14px #498bff35,0 0 0 30px #498bff23,0 0 0 49px #498bff15}
.gp-company-id{display:flex;align-items:center;gap:16px;flex-shrink:0}
.gp-company-mark{display:grid;place-items:center;border-radius:16px;width:52px;height:52px;background:linear-gradient(140deg,#5399ff,#1b57fc);box-shadow:inset 0 1px 1px #ffffff50,0 7px 18px #06163255}
.gp-company-id strong{display:block;font-weight:750;color:white;letter-spacing:-.045em;font-size:21px;line-height:1.45}
.gp-company-caption,.gp-company-en{display:block;color:#b9d4ff;font-size:12px;letter-spacing:0}
.gp-company-en{letter-spacing:.05em;color:#c9d6ee}
.gp-company-data{display:grid;gap:6px;padding-left:clamp(22px,4vw,55px);border-left:1px solid #ffffff30;font-variant-numeric:tabular-nums}
.gp-company-data>span{display:grid;grid-template-columns:100px 1fr;gap:16px}
.gp-company-data>span>span:first-child{color:#b3c8eb;font-size:13px}
.gp-company-wrap{display:block;width:100%;flex:0 0 100%;max-width:1024px;margin:auto}
@media(max-width:820px){.gp-company{flex-direction:column;align-items:stretch;gap:18px;padding:22px 20px;border-radius:17px;font-size:13px}.gp-company-data{border-left:none;border-top:1px solid #ffffff30;padding:16px 0 0;gap:9px}.gp-company-data>span{grid-template-columns:85px 1fr;gap:10px}.gp-company-data>span>span:first-child{font-size:12px}.gp-company-id strong{font-size:19px}.gp-company-mark{width:46px;height:46px;border-radius:14px}}
</style>`
export const companyFooter='<span class="gp-company-wrap">'+details+'</span>'
export function updateLegal(text){
 return text.replace('</head>',()=>css+'</head>').replaceAll('사업자 정보와 계약 조건은 계약 시 계약서에 명시합니다.',operator+' · 대표자 '+owner+' · 사업자등록번호 '+number+' · 사업장 소재지 '+address+'. 세부 계약 조건은 계약서에 명시합니다.')
 .replaceAll('개인정보 관련 문의는 hello@gujopick.com','개인정보처리자는 '+name+'입니다. 개인정보 관련 문의는 hello@gujopick.com')
}
export function updateApp(text){
 return updateLegal(text).replaceAll('"상호 : 구조픽 · 이메일 문의 "',()=> 's("span",{dangerouslySetInnerHTML:{__html:'+JSON.stringify(details)+'}}),"이메일 문의 "')
 .replaceAll(' · 사업자 정보는 계약 시 계약서에 명시합니다','')
}
export function updateCheckout(html){
 return updateLegal(html).replace('<footer>결제 문의',()=>'<footer>'+details+'결제 문의')
}
