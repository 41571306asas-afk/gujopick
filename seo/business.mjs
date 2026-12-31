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
// 대표가 메인 푸터에서 고친 값은 public/foot.js 가 화면에서 덮어쓴다(저장: studio/foot.mjs). 처음에는 접어 둔다.
const details=`<details class="gp-company">
<summary><strong>${name.replace('(', ' (')}</strong><span class="gp-toggle">사업자 정보 <span class="gp-hide">접기</span><span class="gp-show">펼치기</span></span></summary>
<div class="gp-data"><span>대표자 <b>${owner}</b></span><span>사업자등록번호 <b>${number}</b></span><span>사업장 소재지 <b>${address}</b></span></div>
</details>`
export const css=`<style>
.gp-company-wrap{display:block;flex:0 0 100%;max-width:1024px;min-width:0;margin:auto}
details.gp-company{display:block;text-align:left;color:#526176;background:transparent;border:none;padding:0;margin:14px 0 7px;font:400 14px/1.75 "Pretendard","Apple SD Gothic Neo","Noto Sans KR",system-ui,sans-serif;letter-spacing:-.025em;word-break:keep-all}
.gp-company>summary{display:flex;align-items:center;flex-wrap:wrap;gap:0 20px;cursor:pointer;list-style:none;min-height:44px;padding:0;color:#18263d}
.gp-company>summary::-webkit-details-marker{display:none}
.gp-company>summary:focus-visible{outline:2px solid #2860dc;outline-offset:2px}
.gp-company>summary strong{font-size:16px;font-weight:700;letter-spacing:-.035em;color:inherit}
.gp-company .gp-toggle{display:inline-block;font-size:13px;font-weight:500;color:#36578c;white-space:nowrap;text-decoration:underline;text-underline-offset:4px;text-decoration-color:#afc0da}
.gp-company[open] .gp-show,.gp-company:not([open]) .gp-hide{display:none}
.gp-company .gp-data{display:flex;flex-wrap:wrap;gap:3px 0}
.gp-company .gp-data b{color:#34445f;font-weight:500}
.gp-company .gp-data>span:nth-child(2):before{content:"";display:inline-block;height:11px;width:1px;margin:0 13px;background:#c4cddb;vertical-align:middle}
.gp-company .gp-data>span:last-child{flex-basis:100%}
@media(max-width:560px){details.gp-company{font-size:13px}.gp-company>summary{justify-content:space-between;column-gap:6px}.gp-company>summary strong{font-size:14px}.gp-company .gp-toggle{font-size:12px}.gp-company .gp-data>span:nth-child(2):before{margin:0 8px}}
</style>`
export const footScript='<script defer src="/foot.js?v=1"></script>'
export const companyFooter='<div class="gp-company-wrap">'+details+'</div>'
export function updateLegal(text){
 return text.replace('</head>',()=>css+footScript+'</head>').replaceAll('사업자 정보와 계약 조건은 계약 시 계약서에 명시합니다.',operator+' · 대표자 '+owner+' · 사업자등록번호 '+number+' · 사업장 소재지 '+address+'. 세부 계약 조건은 계약서에 명시합니다.')
 .replaceAll('개인정보 관련 문의는 hello@gujopick.com','개인정보처리자는 '+name+'입니다. 개인정보 관련 문의는 hello@gujopick.com')
}
export function updateApp(text){
 return updateLegal(text)
 .replace(/n\("p",\{(className:"mt-3",)?children:\["상호 : 구조픽/g,'n("div",{$1children:["상호 : 구조픽')
 .replaceAll('"상호 : 구조픽 · 이메일 문의 "',()=> 's("div",{dangerouslySetInnerHTML:{__html:'+JSON.stringify(details)+'}}),"이메일 문의 "')
 .replaceAll(' · 사업자 정보는 계약 시 계약서에 명시합니다','')
}
export function updateCheckout(html){
 return updateLegal(html).replace('<footer>결제 문의',()=>'<footer>'+details+'결제 문의')
}
