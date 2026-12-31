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
swap('[I,H]=y("dashboard")','[I,H]=y(()=>{let q=new URLSearchParams(location.search).get("tab");return["applications","members","revisions","scores","visits","plans"].includes(q)?q:"dashboard"})')
// 목록에서 상태를 바꿔도 예전 상태로 다시 저장되던 것: 저장은 한 박자 뒤에 하는데 그 사이 고르기 상자가 원래 값으로 돌아간다. 고른 값을 먼저 적어 둔다
swap('onChange:(C)=>re(()=>X.updateApplication({token:r,id:z.id,status:C.target.value,managerId:z.managerId,userId:z.userId,memo:z.memo,resultUrl:z.resultUrl,customerNote:z.customerNote}))','onChange:(C)=>{let Q=C.target.value;re(()=>X.updateApplication({token:r,id:z.id,status:Q,managerId:z.managerId,userId:z.userId,memo:z.memo,resultUrl:z.resultUrl,customerNote:z.customerNote}))}')
const start=js.indexOf('n("div",{className:"min-h-screen bg-[var(--surface-alt)]",children:[n("div",{className:"mx-auto w-full max-w-[1240px] px-4 pb-24 pt-6 sm:px-6 sm:pt-8",children:[')
const body='n("div",{className:"mt-4",children:[I==="dashboard"&&n("div",{children:[',at=js.indexOf(body,start)
if(start<0||at<0||at-start>4000)throw Error('Missing admin shell')
js=js.slice(0,start)+'n("div",{className:"min-h-screen gpa",children:[(window.gpAdminTab=et,window.gpAdminHome={data:V,steps:Ci,label:Tt,tab:et,status:(Q)=>{O(Q),v("all"),U("all"),m("")},add:()=>p({kind:"application"}),refresh:()=>o.refetch()},s("gp-admin-nav",{at:I,fresh:String(Oe?.newApps||0),edits:String(V.revisionRequests.filter((Q)=>Q.status==="new").length)})),n("div",{className:I==="dashboard"?"gpa-w wide":"gpa-w",children:['+js.slice(at)
// 첫 화면은 admin/home.js 가 그린다. 길게 이어지던 방문 통계, 추천 가입과 이용권은 메뉴 두 개로 나누고 상담신청 목록은 상담신청 메뉴에서만 보여 준다.
const dash=js.indexOf(body,start)+body.length-'n("div",{children:['.length,tail='s("gp-me-referrals",{}),s("gp-booth-report",{}),JR()]}),',links=js.indexOf(tail,dash)
const old=js.slice(dash,links)
if(links<0||old.length>3100||!old.includes('/projects.html')||!old.includes('/menu-photo#/admin'))throw Error('Missing admin dashboard')
const page=(id,title,note,tag,props='{}')=>'I==="'+id+'"&&n("div",{children:[n("div",{className:"mb-7",children:[s("h2",{children:"'+title+'"}),s("p",{className:"gpa-sub",children:"'+note+'"})]}),s("'+tag+'",'+props+')]}),'
js=js.slice(0,dash)+'s("gp-admin-home",{stamp:[V.applications.map((Q)=>Q.status).join(),V.members.length,V.revisionRequests.map((Q)=>Q.status).join()].join("|")}),'+page('visits','방문 통계','지금 접속한 사람, 들어온 곳, 화면별 방문과 실사네컷 이용을 봅니다.','gp-booth-report')+page('plans','추천·이용권','구조픽 ME 회원별 추천 가입과 이용권을 관리합니다.','gp-me-referrals')+page('scores','검색 성적표','월 구독 고객의 한 달 숫자를 적으면 고객 마이페이지에 나옵니다.','gp-admin-score','{stamp:V.performanceRecords.map((Q)=>Q.id+Q.updatedAt).join()}')+js.slice(links+tail.length)
write(file,js);execFileSync('node',['--check',file])

const nav=read('admin/nav.js'),home=read('admin/home.js'),score=read('admin/score.js'),css=read('admin/panel.css'),homeUrl='/admin-home.js?v='+hash(home),scoreUrl='/admin-score.js?v='+hash(score),navUrl='/admin-nav.js?v='+hash(nav),cssUrl='/admin-panel.css?v='+hash(css)
write('public/admin-nav.js',nav);write('public/admin-home.js',home);write('public/admin-score.js',score);execFileSync('node',['--check','public/admin-score.js']);execFileSync('node',['--check','public/admin-home.js']);write('public/admin-panel.css',css);execFileSync('node',['--check','public/admin-nav.js'])
const put=(f,a,b)=>{const t=read('public/'+f);if(t.split(a).length!==2)throw Error('Admin page '+f);write('public/'+f,t.replace(a,()=>b+a))}
// 메인 방문자에게는 받지 않게, 관리자 주소로 들어왔을 때만 불러온다.
put('index.html','</head>','<script>(()=>{let on;const go=()=>{if(on||location.hash!=="#/admin")return;on=1;const l=document.createElement("link");l.rel="stylesheet";l.href="'+cssUrl+'";document.head.append(l);for(const u of ["'+navUrl+'","'+homeUrl+'","'+scoreUrl+'"]){const s=document.createElement("script");s.async=false;s.src=u;document.head.append(s)}};addEventListener("hashchange",go);go()})()</script>')
put('projects.html','</body>','<script src="'+navUrl+'" data-page="projects"></script>')
put('menu-photo.html','</body>','<script src="'+navUrl+'" data-page="photo"></script>')
put('maker-admin.html','</body>','<script src="'+navUrl+'" data-page="maker"></script>')
for(const f of ['tm','sales','me-admin'])put(f+'.html','<script src="/'+f+'.js','<script src="'+navUrl+'"></script>')
console.log('Admin design installed')
