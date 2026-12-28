// 프리뷰 배포에서만 쓰는 예시. 운영 DB를 읽지 않으며 이름, 금액, 비율은 모두 지어낸 값이다.
const now=()=>Date.now(),iso=d=>new Date(now()-d*86400000).toISOString()
const kst=()=>new Date(now()+32400000),date=t=>new Date(t).toISOString().slice(0,10)
function payday(add=0){const x=kst(),m=x.getUTCMonth()+(x.getUTCDate()>=20?1:0)+add;return date(Date.UTC(x.getUTCFullYear(),m,20))}
const month=(d,n)=>{const x=new Date(d);x.setUTCMonth(x.getUTCMonth()+n);return date(x)}
const rule={low:30,high:40,upto:50,again:10,vat:true,days:30}
const shops=[['온빵집','홈페이지',99000],['달빛미용실','홈페이지',99000],['숲펜션','홈페이지',99000],['바른정비','홈페이지',99000],['온빵집','월 관리',19900],['연남로스터리','로고',220000],['달빛미용실','추가 기능',59000],['해든필라테스','홈페이지',99000]]
const point=(n,r)=>Math.floor(n*10*r/1100)
const every=()=>shops.map(([shop,product,amount],i)=>{const first=!['월 관리','추가 기능'].includes(product),rate=first?rule.low:rule.again;return {id:90-i,at:iso(i*.7+.1),kind:first?'first':'repeat',rate,points:point(amount,rate),period:payday(),reason:'',shop,receipt:'PJ-EXAMPLE-'+(90-i),product,amount,nth:first?31-i:null,stage:'open',status:'적립 완료'}}).concat({id:70,at:iso(1.5),kind:'refund',rate:rule.low,points:-point(49500,rule.low),period:payday(),reason:'고객 환불',shop:'하늘세탁',receipt:'PJ-EXAMPLE-12',product:'홈페이지',amount:99000,nth:null,stage:'open',status:'취소 및 차감'})
// 예시 직원 세 사람: 0000은 전부, 0001은 일부, 0002는 아직 실적 없음
const rows=(id='0000')=>every().filter((r,i)=>id==='0000'||id==='0001'&&i%3===1).map(r=>id==='0000'||!r.nth?r:{...r,nth:r.nth-17}).sort((a,b)=>b.at.localeCompare(a.at))
const holds=()=>[{key:'x',at:iso(.4),shop:'새봄꽃집',receipt:'PJ-EXAMPLE-91',product:'영상',amount:330000,kind:'repeat',rate:rule.again,why:'외주비 확인',cost:null,staff:'0000'}]
function summary(id){const r=rows(id),sum=r.reduce((n,x)=>n+x.points,0);return {payday:payday(),from:month(payday(),-1),to:date(Date.parse(payday())-86400000),expected:sum,carry:0,balance:sum,paidOut:712400,firstNow:r.filter(x=>x.kind==='first').length,repeatNow:r.filter(x=>x.kind==='repeat').reduce((n,x)=>n+x.points,0),count:31,rule,rate:rule.low,holds:1,link:{code:'examp2ek',hits:128},funnel:{clicks:128,joined:52,applied:47,started:18,paid:31}}}
const sheet=(id,i,state)=>{const payable=728400-i*91000,tax=Math.floor(payable*(payday(-i)>='2027-01-01'?2:3)/1000)*10,local=Math.floor(tax/100)*10;return {id,staff:'0000',label:'예시 직원',period:payday(-i),from:payday(-i-1),to:date(Date.parse(payday(-i))-86400000),plus:payable+13500,minus:-13500,carry_in:0,payable,carry_out:0,tax,local_tax:local,net:payable-tax-local,state,note:'',paid:state==='paid'?payable-tax-local:0,payouts:state==='paid'?[{id:1,amount:payable-tax-local,date:payday(-i),memo:'계좌 이체'}]:[],items:rows()}}
// 유입 경로 예시: 클릭 128, 가입 52, 결제 31에 맞춘 값
const from=[['kakao',52,24,15],['sms',31,14,9],['instagram',18,6,3],['blog',11,4,2],['qr',7,3,2],['naver',4,1,0],['direct',5,0,0]]
function sources(p,k){
 const all=[3,5,2,6,4,7,9,3,5,8,4,6,11,7,5,3,6,8,4,5,7,10],b=p.to<date(now())?p.to:date(kst()),list=all.map((clicks,i)=>({day:date(Date.parse(date(kst()))-(all.length-1-i)*86400000),clicks})).filter(d=>d.day>=p.from&&d.day<=b),share=k*list.reduce((n,d)=>n+d.clicks,0)/128
 if(k!==1)list.forEach(d=>d.clicks=Math.round(d.clicks*k))
 return {days:list,rows:from.map(([source,c,j,k])=>({source,clicks:Math.round(c*share),joined:Math.round(j*share),applied:Math.round(j*.9*share),paid:Math.round(k*share),spent:Math.round(k*share)*99000})).filter(r=>r.clicks),
  recent:[['kakao','','온빵집','결제',1],['sms','한밭공방','','방문',1],['instagram','','','방문',1],['blog','','달빛미용실','결제',0],['kakao','','숲펜션','가입',1],['qr','','골목분식','신청',1],['web','','','방문',0]].map(([source,lead,shop,state,m],i)=>({at:iso(i*.45+.05),source,host:source==='blog'?'blog.naver.com':source==='web'?'example.com':'',mobile:!!m,staff:'0000',lead,shop,state})).filter(r=>r.at.slice(0,10)>=p.from)}
}
const people=()=>shops.slice(0,4).concat([['맑은치과상담','',0],['동네책방','',0]]).map(([shop,,n],i)=>({id:'e'+i,shop,name:'예시 고객',phone:'010-0000-000'+i,joined:iso(i+1),state:'active',via:'link',source:['kakao','blog','sms','kakao','instagram','qr'][i],host:i===1?'blog.naver.com':'',call:'관심',next:i===4?'2026-12-28T15:00':'',deal:n?'입금 완료':'상담',memo:'',spent:n,applied:i===5?[]:[{at:iso(i+.9),services:['homepage'],status:n?'completed':'new'}],stage:n?'결제 완료':i===4?'제작 신청':'가입'}))
// 직원별 보기 예시
const share={'0000':1,'0001':.45,'0002':0},part=(id,list)=>list.filter((_,i)=>id==='0000'||id==='0001'&&i%2===0)
const team=()=>[['0000','예시 직원'],['0001','두번째 직원'],['0002','새 직원']].map(([id,label])=>{const k=share[id],s=summary(id),n=v=>Math.round(v*k);return {id,label,left:null,phone:'',email:'',ready:!!k,...s,paidOut:n(s.paidOut),count:n(s.count),holds:id==='0000'?1:0,link:k?{code:id==='0000'?'examp2ek':'examp3ek',hits:n(s.link.hits)}:null,funnel:Object.fromEntries(Object.entries(s.funnel).map(([a,v])=>[a,n(v)]))}})
export function answer(op,p,from){
 const owner=/[?&]as=owner/.test(from)||!/\/sales(\.html)?(\?|#|$)/.test(from),sheets=[sheet(3,1,owner?'draft':'confirmed'),sheet(2,2,'paid')],who=owner&&share[p?.staff]!=null?p.staff:'0000'
 if(op==='me'&&!owner)return {sample:true,who:'예시 직원',summary:summary(),holds:holds(),statements:sheets}
 if(op==='me')return {sample:true,owner:true,who:'예시 대표',staff:team(),holds:holds(),
  reviews:[{member:'a',shop:'두번가입상회',name:'예시 고객',staff:'0000',why:'같은 전화번호로 먼저 가입한 회원이 있음',at:iso(1)}],candidates:[{member:'b',shop:'골목분식',name:'예시 고객',phone:'010-0000-0009',joined:iso(.6),staff:'0000',lead:'c',leadName:'골목분식 본점'}],
  statements:sheets,policies:[{id:1,staff:null,...rule}],products:[['홈페이지',1,0],['로고',1,1],['영상',1,1],['메뉴 사진',0,0],['월 관리',0,0],['광고',0,1]].map(([name,a,b])=>({name,first:!!a,cost:!!b,active:true})),links:[],
  audit:[{id:1,act:'인센티브율 변경',target:'전체',reason:'첫 등록',before:null,after:rule,at:iso(20)}],errors:[]}
 if(op==='ledger')return {rows:rows(who)}
 if(op==='customers')return {rows:part(who,people()),guests:who==='0000'?[{at:iso(.3),source:'qr',host:'',shop:'골목분식',name:'예시 고객',phone:'010-0000-0009',services:['homepage'],status:'new'}]:[],visits:who!=='0000'?[]:[{shop:'한밭공방',phone:'010-0000-0010',last:iso(.2),hits:2,call:'자료 요청',next:''}]}
 if(op==='sources'){const d=sources(p,share[who]);return {...d,recent:part(who,d.recent).map(r=>({...r,staff:who}))}}
 if(op==='sheet')return sheets.find(x=>x.id===p.id)||{error:'정산서를 찾을 수 없습니다.'}
 if(op==='leads')return {rows:[{id:'00000000-0000-0000-0000-000000000000',name:'한밭공방',phone:'01000000010',code:'examp2ek'}]}
 if(op==='leadLink')return {code:'examp2ek'}
 if(op==='members')return {rows:[]}
 return {error:'예시 화면에서는 저장되지 않습니다.'}
}
