import {day} from './cycles.mjs'
import {qa} from './ops.mjs'
import {started} from './site/plans.mjs'
const need=(ok,msg)=>{if(!ok)throw Object.assign(Error(msg),{status:409})}
const clean=(v,n=100)=>String(v??'').trim().slice(0,n)
const money=n=>Number.isSafeInteger(n)&&n>=0&&n<=1e9
const valid=d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&day(Date.parse(d))===d
const groups=[
 ['카페 커피 디저트 베이커리 빵집 라떼 로스터리 브런치','오늘의 커피와 디저트','메뉴 보기','#784630','cafe-main-nq5npgc7.jpg'],
 ['식당 음식 맛집 요리 한식 배달 분식 피자 치킨 고기 메뉴','한눈에 보는 우리 메뉴','주문 문의','#a13a24','store-food-09849vay.jpg'],
 ['미용실 헤어 네일 피부 뷰티 헤어샵 메이크업 속눈썹','나에게 어울리는 스타일','방문 예약','#973d67'],
 ['학원 영어 교육 공부 교습 수학 과외 입시','나에게 맞는 수업 찾기','상담 신청','#214ab0'],
 ['필라테스 요가 헬스 피티 운동 체육관','내 몸에 맞는 운동','수업 문의','#146452'],
 ['펜션 숙소 풀빌라 호텔 스테이 캠핑 여행','머무르는 시간','객실 문의','#17615a'],
 ['쇼핑몰 상품 판매 패션 브랜드 제품 의류 상세페이지','제품을 자세히 만나보세요','구매 문의','#342d57']
]
// Nearest centroid on character bigrams. Never infer prices, reviews or opening hours.
const grams=s=>new Set(s.toLowerCase().split(/[^a-z가-힣0-9]+/).flatMap(w=>Array.from({length:Math.max(w.length-1,0)},(_,i)=>w.slice(i,i+2))))
const training=groups.map(([s])=>grams(s))
export function generate(o){
 const input=grams(o.shop+' '+o.request)
 const ranked=training.map((g,i)=>({i,score:[...g].filter(x=>input.has(x)).length/Math.sqrt(g.size*Math.max(input.size,1))})).sort((x,y)=>y.score-x.score)
 const [,title,cta,color,img]=ranked[0].score?groups[ranked[0].i]:['','서비스 안내','상담 문의','#2156b7']
 const keywords=o.shop+' '+o.request
 const file=/네일/.test(keywords)?'nail-main-a0zp1pey.jpg':/미용실|헤어/.test(keywords)?'hair-main-f5w61w1r.jpg':/필라테스/.test(keywords)?'pilates-main-h7pve6ta.jpg':/헬스|피티/.test(keywords)?'gym-main-gvragqwr.jpg':/베이커리|빵집/.test(keywords)?'bakery-main-2enp5bs6.jpg':img
 const hero=file?'/assets/'+file:''
 const category=ranked[0].score?['커피와 디저트','주문 안내','스타일 상담','수업 안내','운동 프로그램','객실 안내','상품 정보'][ranked[0].i]:'이용 안내'
 const hints=['라떼','아메리카노','케이크','크루아상','브런치','디저트','예약','포장','배달','상담','방문','수업','가격표','객실','오시는 길'].filter(k=>o.request.includes(k))
 const subtitle=hints.length>1?hints.slice(0,3).join(' · '):category
 return {one:o.shop,subtitle,headline:title,cta,color,hero,detail:'',price:'',target:'',layout:0}
}
export function draft(b,o,s,u){
 const d={}
 for(const k of ['one','subtitle','headline','cta','color','price','target','detail'])d[k]=clean(b[k],k==='detail'?600:k==='target'?500:90)
 need(d.one&&d.headline&&d.cta&&/^#[0-9a-f]{6}$/i.test(d.color),'제목과 색상, 버튼을 확인하세요.')
 need(!d.target||/^https:\/\/[^\s]+$/i.test(d.target)||/^tel:[0-9+-]+$/.test(d.target),'버튼에는 HTTPS 주소나 전화번호를 사용하세요.')
 d.layout=Number(b.layout)===1?1:0
 d.hero=o.draft?.hero??generate(o).hero
 if(b.file){
  need(s.files.some(f=>f.id===b.file&&f.uid===u.id&&!f.removing&&!f.deleted),'사진을 다시 올려 주세요.')
  d.hero=b.file
 }
 return d
}
export function configure(o,b,now){
 const due=clean(b.due,12),domain=clean(b.domain,150),until=clean(b.expiry,12)
 need((!due||valid(due))&&(!until||valid(until)),'날짜를 확인하세요.')
 need(!domain||/^(?:[a-z0-9][a-z0-9-]*\.)+[a-z]{2,}$/i.test(domain),'도메인은 주소만 입력하세요.')
 const [ai,outside,hosting,minutes,hourly]=['ai','outside','hosting','minutes','hourly'].map(k=>b[k])
 need([ai,outside,hosting,minutes,hourly].every(money)&&minutes<=600000&&hourly<=1000000,'원가와 시간을 확인하세요.')
 const labor=Math.round(minutes*hourly/60)
 o.production={due,domain,expiry:until,host:clean(b.host,80),stage:clean(b.stage,15),ai,outside,hosting,minutes,hourly,labor,cost:ai+outside+hosting+labor,booked:o.production?.booked||now}
 need(['준비','프리뷰','운영','중지'].includes(o.production.stage),'배포 단계를 확인하세요.')
}
const iso=d=>!d?'':d.length===10?d:day(Date.parse(d))
const open=o=>!['완료','취소됨'].includes(o.status)
export const cost=o=>o.production?.cost??o.staff?.cost??0
export const renewals=o=>(o.plan?.bills||[]).reduce((n,b)=>n+b.price,0)
export function report(s,test,today=day(),month=today.slice(0,7)){
 need(/^\d{4}-(0[1-9]|1[012])$/.test(month),'조회 월을 확인하세요.')
 const rows=s.orders.filter(x=>['photo','service'].includes(x.kind)&&qa(x)===test)
 const projects=rows.filter(x=>x.kind==='service')
 const credits=s.creditOrders.filter(x=>qa(x)===test)
 const inMonth=d=>iso(d).startsWith(month)
 const r={month,today,test,paid:0,returned:0,todayNet:0,cost:0,ai:0,overhead:0,ads:0,mrr:0,renewals:0,unpaid:0,pending:0,late:0,soon:0,revisions:0,missing:0,first:0,unknown:0,alerts:[],trend:Array(new Date(Date.UTC(+month.slice(0,4),+month.slice(5),0)).getUTCDate()).fill(0),expenses:[]}
 const cash=(when,n)=>{
  if(!when){r.unknown++;return}
  const d=iso(when)
  if(d===today)r.todayNet+=n
  if(!inMonth(d))return
  if(n>=0)r.paid+=n;else r.returned-=n
  r.trend[+d.slice(-2)-1]+=n
 }
 const first=new Map()
 const paid=(o,t,n)=>{cash(t,n);if(t&&(!first.has(o.uid)||first.get(o.uid)>iso(t)))first.set(o.uid,iso(t))}
 for(const p of credits){
  if(p.paid)paid(p,p.paidAt,p.price)
  for(const a of s.audit)if(a.op==='transfer'&&a.receipt===p.receipt)cash(a.date,-a.amount)
 }
 const alert=(o,reason,d)=>r.alerts.push({id:o.receipt,shop:o.shop||'포토',reason,date:d||''})
 for(const o of rows){
  const p=o.production
  if(open(o)&&o.status!=='납품 확인'){
   if(['제작 중','접수됨','시안 확정','수정 요청'].includes(o.status))r.pending++
   if(o.status==='수정 요청'){r.revisions++;alert(o,'수정 요청',p?.due)}
   if(p?.due&&p.due<today){r.late++;alert(o,'납기 초과',p.due)}
   else if(p?.due&&Date.parse(p.due)-Date.parse(today)<=3*86400000){r.soon++;alert(o,'납기 임박',p.due)}
   else if(!o.profile&&!p?.due&&o.paid){r.missing++;alert(o,'납기 미등록')}
  }
  if(o.kind!=='service')continue
  if(o.paid)paid(o,o.paid,o.quote.price)
  if(o.status==='입금 대기')r.unpaid+=o.quote.price
  for(const b of o.plan?.bills||[]){cash(b.date,b.price);for(const x of b.refunds||[])cash(x.date,-x.amount)}
  const refunds=o.refundHistory||[]
  for(const x of refunds)cash(x.date,-x.amount)
  if((o.refund||0)>refunds.reduce((a,x)=>a+x.amount,0))r.unknown++
  if(started(o,today)&&o.status!=='취소됨'&&!o.plan.stop){
   if(o.plan.end>=today)r.mrr+=o.plan.price
   if(o.plan.request)r.unpaid+=o.plan.price
   if((Date.parse(o.plan.end)-Date.parse(today))/86400000<=7)alert(o,'갱신 확인',o.plan.end)
  }
  if(p?.expiry&&p.stage!=='중지'&&Date.parse(p.expiry)-Date.parse(today)<=30*86400000)alert(o,'도메인·호스팅 만료 확인',p.expiry)
  if(inMonth(p?.booked||o.date)){r.cost+=cost(o);r.ai+=p?.ai||0}
  if(o.paid&&inMonth(o.paid)&&!p&&!o.staff?.cost)r.unknown++
 }
 for(const x of s.audit.filter(a=>a.op==='expense'&&a.test===test&&inMonth(a.date))){
  r.expenses.push({label:x.label,amount:x.amount,date:x.date,ad:x.ad})
  r.overhead+=x.amount;if(x.ad)r.ads+=x.amount
 }
 r.first=[...first.values()].filter(inMonth).length
 r.cac=r.first?Math.round(r.ads/r.first):null
 const cohort=projects.filter(x=>inMonth(x.date))
 r.leads=cohort.length;r.won=cohort.filter(x=>x.accepted).length
 const renew=projects.filter(x=>x.plan&&(!x.plan.tier||x.plan.bills.length)).flatMap(o=>[...(o.plan.bills||[]).filter(b=>!b.tier||b.previous!==b.date).map(b=>({at:b.previous,yes:true})),{at:o.plan.end,yes:false}]).filter(x=>x.at&&inMonth(x.at)&&x.at<=today)
 r.renewals=renew.filter(x=>x.yes).length;r.eligible=renew.length
 r.profit=r.paid-r.returned-r.cost-r.overhead
 r.alerts.sort((a,b)=>a.date.localeCompare(b.date))
 return r
}
