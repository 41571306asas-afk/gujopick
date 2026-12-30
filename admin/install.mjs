// 관리자 화면을 영업·정산 화면과 같은 디자인으로 바꾸고 공용 메뉴를 붙인다. experience/install.mjs 보다 먼저 실행한다.
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
const read=f=>fs.readFileSync(f,'utf8'),write=(f,t)=>fs.writeFileSync(f,t),hash=s=>createHash('sha256').update(s).digest('hex').slice(0,12)
const file='public/assets/index-vf1xhrg0.js'
let js=read(file)
const swap=(a,b,n=1)=>{const c=js.split(a).length-1;if(c!==n)throw Error('Admin anchor '+c+' '+a.slice(0,60));js=js.replaceAll(a,()=>b)}
// 스타일 파일에 bg-blue-600 이 없어 흰 글자만 남던 버튼
swap('bg-blue-600','bg-[var(--accent)]',js.split('bg-blue-600').length-1)
// 메뉴에서 온 주소(?tab=applications#/admin)로 바로 열기
swap('[I,H]=y("dashboard")','[I,H]=y(()=>{let q=new URLSearchParams(location.search).get("tab");return["applications","members","revisions"].includes(q)?q:"dashboard"})')
const start=js.indexOf('n("div",{className:"min-h-screen bg-[var(--surface-alt)]",children:[n("div",{className:"mx-auto w-full max-w-[1240px] px-4 pb-24 pt-6 sm:px-6 sm:pt-8",children:[')
const body='n("div",{className:"mt-4",children:[I==="dashboard"&&n("div",{children:[',at=js.indexOf(body,start)
if(start<0||at<0||at-start>4000)throw Error('Missing admin shell')
js=js.slice(0,start)+'n("div",{className:"min-h-screen gpa",children:[(window.gpAdminTab=et,s("gp-admin-nav",{at:I,fresh:String(Oe?.newApps||0),edits:String(V.revisionRequests.filter((Q)=>Q.status==="new").length)})),n("div",{className:"gpa-w",children:['+js.slice(at)
// 첫 화면: 숫자, 직원별 실적, 자주 여는 화면
const dash=js.indexOf(body,start)+body.length,links=js.indexOf('s("gp-me-referrals",{})',dash)
const old=js.slice(dash,links)
if(links<0||old.length>3000||!old.includes('/projects.html')||!old.includes('/menu-photo#/admin'))throw Error('Missing admin dashboard')
const icon={doc:'M3.5 9h17M7.5 13h5M7.5 16h9M6.5 4.5h11a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3v-9a3 3 0 0 1 3-3z',phone:'M7.5 4h2l1.3 4-2 1.5a11 11 0 0 0 5.7 5.7l1.5-2 4 1.3v2A3.5 3.5 0 0 1 16.5 20 12.5 12.5 0 0 1 4 7.5 3.5 3.5 0 0 1 7.5 4z',photo:'M4 9a2 2 0 0 1 2-2h1.8l1.3-2h5.8l1.3 2H18a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM15.3 12.8a3.3 3.3 0 1 1-6.6 0 3.3 3.3 0 0 1 6.6 0z',wallet:'M3.5 10h17M15.5 14.5h1.5M6.5 6h11a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3z',chev:'m9.5 6 6 6-6 6'}
const svg=n=>'s("svg",{className:"ic",viewBox:"0 0 24 24","aria-hidden":!0,children:s("path",{d:"'+icon[n].replace(/(\.\d*?[1-9])0+(?=\D|$)/g,'$1')+'"})})'
const link=(href,name,note,i)=>'n("a",{href:"'+href+'",children:[s("span",{className:"gpa-tile",children:'+svg(i)+'}),n("span",{children:["'+name+'",s("small",{children:"'+note+'"})]}),'+svg('chev')+']})'
js=js.slice(0,dash)+'s("div",{className:"gpa-top",children:s("h2",{children:"대시보드"})}),s("div",{className:"gpa-stats",children:[["오늘 상담신청",Oe.todayApps,"applications"],["신규 신청",Oe.newApps,"applications"],["전체 회원",V.members.length,"members"],["수정 요청",V.revisionRequests.length,"revisions"]].map(([label,value,key])=>n("button",{type:"button",onClick:()=>et(key),children:[s("div",{children:label}),s("strong",{children:value})]},label))}),s("gp-me-brief",{}),s("gp-sales-brief",{}),n("div",{className:"gpa-links",children:['+
 [link('/projects.html','홈페이지 신청·납품','셀프 홈페이지 만들기 포함','doc'),link('/menu-photo#/admin','포토 입금 확인','결과물 관리','photo'),link('/tm.html','TM 영업관리','업체와 통화 기록','phone'),link('/sales.html#pay','인센티브 정산','월별 정산과 지급','wallet')].join(',')+']}),'+js.slice(links)
write(file,js);execFileSync('node',['--check',file])

const nav=read('admin/nav.js'),css=read('admin/panel.css'),navUrl='/admin-nav.js?v='+hash(nav),cssUrl='/admin-panel.css?v='+hash(css)
write('public/admin-nav.js',nav);write('public/admin-panel.css',css);execFileSync('node',['--check','public/admin-nav.js'])
const put=(f,a,b)=>{const t=read('public/'+f);if(t.split(a).length!==2)throw Error('Admin page '+f);write('public/'+f,t.replace(a,()=>b+a))}
// 메인 방문자에게는 받지 않게, 관리자 주소로 들어왔을 때만 불러온다.
put('index.html','</head>','<script>(()=>{let on;const go=()=>{if(on||location.hash!=="#/admin")return;on=1;const l=document.createElement("link"),s=document.createElement("script");l.rel="stylesheet";l.href="'+cssUrl+'";s.src="'+navUrl+'";document.head.append(l,s)};addEventListener("hashchange",go);go()})()</script>')
put('projects.html','</body>','<script src="'+navUrl+'" data-page="projects"></script>')
put('menu-photo.html','</body>','<script src="'+navUrl+'" data-page="photo"></script>')
put('maker-admin.html','</body>','<script src="'+navUrl+'" data-page="maker"></script>')
for(const f of ['tm','sales','ads','me-admin'])put(f+'.html','<script src="/'+f+'.js','<script src="'+navUrl+'"></script>')
console.log('Admin design installed')
