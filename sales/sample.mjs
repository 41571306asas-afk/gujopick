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
// 파트너 예시. 계산은 db/partners.sql 과 같은 규칙으로 여기서 한다(한 기간 10건 이상이면 모두 40%, 개인은 2.2%)
const went=(list,biz)=>{const n=list.filter(x=>x.amount&&x.refunded<x.amount).length,rate=n>=10?40:30,items=list.map(x=>({...x,rate,points:Math.floor((x.amount-x.refunded)*rate/100)})),gross=items.reduce((a,x)=>a+x.points,0),tax=biz?0:Math.floor(gross*2/1000)*10,local=Math.floor(tax/100)*10;return {n,items,gross,tax,local,net:gross-tax-local}}
const deal=(shop,way,amount,ago,given=false,refunded=0)=>({at:iso(ago),product:way==='hub'?'웹플랫폼':'홈페이지',way,amount,refunded,given,shop:given?shop:shop[0]+'**',earned:true,reason:''})
const DEALS={P0001:[deal('온빵집','trade',99000,.3),deal('달빛미용실','sample',99000,1.2,true),deal('숲펜션','url',199000,2.1),deal('바른정비','trade',99000,3.4,true),deal('해든필라테스','sample',99000,4.2),deal('연남로스터리','trade',99000,5.3),deal('골목분식','sample',99000,6.1)],
 P0002:[deal('동네장터','hub',990000,.8),...['가온세탁','나래네일','다솜꽃집','라온카페','마루헬스','바다횟집','사랑치과','아름공방','자람학원'].map((s,i)=>deal(s,'sample',99000,1+i*.6,i%3===0))]}
const mate=(id,biz)=>{const w=went(DEALS[id]||[],biz);return {payday:payday(),from:month(payday(),-1),to:date(Date.parse(payday())-86400000),count:w.n,gross:w.gross,carry:0,percent:biz?0:2.2,tax:w.tax,local:w.local,net:w.net,rule:{low:30,high:40,many:10},link:id==='P0001'?'examp4ek':'examp5ek',clicks:id==='P0001'?86:214,joined:id==='P0001'?19:41,paidOut:id==='P0001'?PAST.net:0}}
const mates=()=>[{staff:'P0003',state:'wait',kind:'person',name:'예시 신청자',phone:'01000000003',email:'example3@example.com',bank:'카카오뱅크',account:'0000000000003',holder:'예시 신청자',biz_no:'',biz_name:'',percent:null,agreed:iso(.2),made:iso(.2)},
 {staff:'P0001',state:'on',began:true,kind:'person',name:'예시 파트너',phone:'01000000001',email:'example1@example.com',bank:'국민은행',account:'00000000000001',holder:'예시 파트너',biz_no:'',biz_name:'',percent:null,agreed:iso(40),made:iso(40),now:mate('P0001')},
 {staff:'P0002',state:'on',began:true,kind:'biz',name:'두번째 파트너',phone:'01000000002',email:'example2@example.com',bank:'농협은행',account:'0000000000002',holder:'예시디자인',biz_no:'0000000000',biz_name:'예시디자인',percent:null,agreed:iso(12),made:iso(12),now:mate('P0002',true)}]
// 2026년까지 정산일이 오는 것은 소득세 3%, 2027년부터 2%
const cutOf=(n,day)=>{const tax=Math.floor(n*(day<'2027'?3:2)/1000)*10,local=Math.floor(tax/100)*10;return {tax,local,net:n-tax-local,paid:n-tax-local}}
const PAST={staff:'P0001',id:31,period:payday(-1),from:payday(-2),to:date(Date.parse(payday(-1))-86400000),payable:148500,carry:0,...cutOf(148500,payday(-1)),state:'paid',on:payday(-1)},DUE={staff:'P0002',id:32,period:payday(-1),from:payday(-2),to:PAST.to,payable:59400,carry:0,tax:0,local:0,net:59400,state:'draft',paid:0,on:null}
const pastItems=n=>Array.from({length:n},(_,i)=>({...deal(['온빵집','숲펜션','바른정비','새봄꽃집','한밭공방'][i],'sample',99000,34+i,i===1),rate:30,points:29700}))
// 보고서 예시: 위의 예시 결제와 같은 숫자에, 가입만 한 손님과 결제 전 주문을 더한다
function report(p){
 const inside=at=>{const d=date(Date.parse(at)+32400000);return d>=(p.from||'2000')&&d<=(p.to||'2999')},id=(s,x)=>s+'-'+x,NAMES={P0001:['온빵집','달빛미용실','숲펜션','바른정비','해든필라테스','연남로스터리','골목분식'],P0002:['동네장터','가온세탁','나래네일','다솜꽃집','라온카페','마루헬스','바다횟집','사랑치과','아름공방','자람학원']},SRC=['kakao','instagram','blog','sms','qr','naver']
 const people=[['0000','예시 직원',false,128],['0001','두번째 직원',false,58],['0002','새 직원',false,0],['P0001','예시 파트너',true,86],['P0002','두번째 파트너',true,214]].map(([id,label,partner,clicks])=>({id,label,partner,gone:false,clicks})),customers=[],orders=[]
 const add=(staff,shop,i,at,o,more={})=>{const member=id(staff,shop);if(!customers.some(c=>c.id===member&&c.staff===staff))customers.push({staff,id:member,via:o?.given?'give':'link',source:o?.given?'give':SRC[i%6],host:SRC[i%6]==='blog'?'blog.naver.com':'',at:iso((Date.now()-Date.parse(at))/864e5+.6),state:'active',shop,name:'예시 손님',phone:'0100000'+String(1000+i),fresh:true,stage:'결제 완료',...more});if(o)orders.push({key:member+orders.length,member,staff,shop,refunded:0,paid:true,label:'결제 완료',given:false,rate:null,points:0,note:'',receipt:'PJ-EXAMPLE-'+(200+orders.length),way:null,at,...o})}
 for(const s of ['P0001','P0002'])went(DEALS[s]).items.forEach((o,i)=>add(s,NAMES[s][i],i,o.at,{product:o.product,way:o.way,amount:o.amount,given:o.given,rate:o.rate,points:o.points}))
 add('P0001','새봄꽃집',2,iso(36),{product:'홈페이지',way:'sample',amount:99000,rate:30,points:29700});add('P0001','하늘세탁',3,iso(37),{product:'홈페이지',way:'sample',amount:99000,refunded:99000,label:'전액 환불',rate:30,points:0})
 add('P0001','한밭공방',4,iso(.5),{product:'홈페이지',way:'sample',amount:99000,paid:false,label:'입금 확인 전'},{stage:'결제 전'});add('P0001','푸른약국',0,iso(.9),{product:'홈페이지',way:'trade',amount:99000,paid:false,label:'무료 공개 중'},{stage:'결제 전'});add('P0001','소담국수',1,iso(2.4),null,{stage:'만드는 중'});add('P0001','미소치과',5,iso(3.1),null,{stage:'가입'})
 for(const s of ['0000','0001'])for(const r of rows(s))if(r.kind!=='refund')add(s,r.shop,r.id%6,r.at,{product:r.product,amount:r.amount,rate:r.rate,points:r.points})
 orders.push({key:'walk',member:'walk',staff:'',shop:'우연상회',product:'홈페이지',way:'trade',amount:99000,refunded:0,at:iso(1.7),paid:true,label:'결제 완료',given:false,rate:null,points:0,note:'',receipt:'PJ-EXAMPLE-300'})
 const mine=x=>!p.staff||x.staff===p.staff,O=orders.filter(o=>mine(o)&&inside(o.at)).sort((a,b)=>b.at.localeCompare(a.at)),near=p.from>date(Date.parse(iso(25)))
 return {sample:true,people:people.filter(x=>!p.staff||x.id===p.staff).map(x=>({...x,clicks:near?Math.round(x.clicks/3):x.clicks})),customers:customers.filter(c=>mine(c)&&(inside(c.at)||O.some(o=>o.member===c.id))).map(c=>({...c,fresh:inside(c.at)})).sort((a,b)=>b.at.localeCompare(a.at)),orders:O}
}
function partner(op,p,from){
 if(op==='me'){
  const q=new URL(from||'http://x/').searchParams,base={sample:true,owner:false,email:'example1@example.com',percent:2.2,start:{name:'',phone:''},partner:null};if(q.has('new'))return base
  const x=mates().find(m=>m.staff===(q.has('full')?'P0002':'P0001')),biz=x.kind==='biz',at={state:x.state,kind:x.kind,name:x.name,phone:x.phone,bank:x.bank,account:'••••••••'+x.account.slice(-4),holder:x.holder,bizNo:x.biz_no,bizName:x.biz_name}
  return {...base,partner:q.has('wait')?{...at,state:'wait'}:{...at,now:x.now,items:went(DEALS[x.staff],biz).items.sort((a,b)=>b.at.localeCompare(a.at)),statements:[biz?DUE:PAST]}}
 }
 if(op==='report')return report(p)
 if(op==='board')return {sample:true,partners:mates(),statements:[DUE,PAST],reviews:[{member:'z',shop:'두번가입상회',name:'예시 손님',staff:'P0001',why:'같은 전화번호로 먼저 가입한 회원이 있음',at:iso(1)}],months:[payday(-1).slice(0,7)]}
 if(op==='sheet')return {items:pastItems(String(p.id)==='31'?5:2)}
 if(op==='tax')return {rows:[{staff:'P0001',name:'예시 파트너',partner:true,kind:'person',phone:'01000000001',bizNo:'',bizName:'',bank:'국민은행 00000000000001 예시 파트너',period:PAST.period,on:PAST.on,gross:PAST.payable,tax:PAST.tax,local:PAST.local,net:PAST.net},{staff:'0000',name:'예시 직원',partner:false,kind:'person',phone:'',bizNo:'',bizName:'',bank:'',period:PAST.period,on:PAST.on,gross:300000,...cutOf(300000,PAST.on)},{staff:'P0002',name:'두번째 파트너',partner:true,kind:'biz',phone:'01000000002',bizNo:'0000000000',bizName:'예시디자인',bank:'농협은행 0000000000002 예시디자인',period:PAST.period,on:PAST.on,gross:59400,tax:0,local:0,net:59400}]}
 return {error:'예시 화면에서는 저장되지 않습니다.'}
}
export function answer(op,p,from){
 if(op.startsWith('partner.'))return partner(op.slice(8),p||{},from)
 const owner=/[?&]as=owner/.test(from)||!/\/sales(\.html)?(\?|#|$)/.test(from),sheets=[sheet(3,1,owner?'draft':'confirmed'),sheet(2,2,'paid')],who=owner&&share[p?.staff]!=null?p.staff:'0000'
 if(op==='me'&&!owner)return {sample:true,who:'예시 직원',summary:summary(),holds:holds(),statements:sheets}
 if(op==='me')return {sample:true,owner:true,who:'예시 대표',partnerTodo:3,staff:team(),holds:holds(),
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
