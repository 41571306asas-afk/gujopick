// 세무사에게 줄 자료. 그 달(또는 그 해)에 실제로 보낸 파트너 정산과 직원 인센티브를 사람마다 모은다.
// 주민등록번호는 저장하지 않으므로 빈 칸으로 두고, 세무사에게 직접 알려 주게 한다.
import {xlsx} from '../shop/sheet.mjs'
const reg=v=>String(v||'').replace(/^(\d{3})(\d\d)(\d{5})$/,'$1-$2-$3'),tel=v=>String(v||'').replace(/^(01\d|02|0\d\d)(\d{3,4})(\d{4})$/,'$1-$2-$3')
const col=i=>String.fromCharCode(65+i),sum=(R,from,n)=>['합계',...Array(from-1).fill(''),...Array.from({length:n},(_,i)=>({f:`SUM(${col(from+i)}2:${col(from+i)}${R.length})`,v:R.slice(1).reduce((a,r)=>a+(Number(r[from+i])||0),0)}))]
const next=(k,m,d)=>{const [y,n]=k.split('-').map(Number),t=new Date(Date.UTC(y,n-1+m,d));return t.getUTCFullYear()+'년 '+(t.getUTCMonth()+1)+'월 '+t.getUTCDate()+'일'}
export function taxBook(k,rows){
 const year=k.length===4,by=new Map();for(const r of rows){const x=by.get(r.staff)||{...r,c:0,gross:0,tax:0,local:0,net:0,last:''};x.c++;for(const f of ['gross','tax','local','net'])x[f]+=Number(r[f]);if(r.on>x.last)x.last=r.on;by.set(r.staff,x)}
 const P=[...by.values()].filter(x=>x.net||x.gross).sort((a,b)=>b.gross-a.gross),who=x=>x.partner?'파트너':'직원'
 const A=[['이름','주민등록번호 (직접 적기)','구분','연락처',year?'지급 횟수':'지급일','지급총액','소득세','지방소득세','뗀 세금 합계','실제로 보낸 금액'],...P.filter(x=>x.kind!=='biz').map(x=>[x.name,'',who(x),tel(x.phone),year?x.c:{d:x.last},x.gross,x.tax,x.local,x.tax+x.local,x.net])]
 const B=[['상호','사업자등록번호','이름','연락처',year?'지급 횟수':'지급일','보낸 금액 (세금계산서 합계금액)'],...P.filter(x=>x.kind==='biz').map(x=>[x.bizName,reg(x.bizNo),x.name,tel(x.phone),year?x.c:{d:x.last},x.net])]
 const C=[['지급일','이름','구분','개인·사업자','정산일','받은 계좌','지급총액','소득세','지방소득세','실제로 보낸 금액'],...rows.map(r=>[{d:r.on},r.name,who(r),r.kind==='biz'?'사업자':'개인',{d:r.period},r.bank,Number(r.gross),Number(r.tax),Number(r.local),Number(r.net)])]
 for(const [R,from,n] of [[A,5,5],[B,5,1],[C,6,4]])if(R.length>1)R.push(sum(R,from,n))
 const N=[['이 자료의 기준'],[(year?k+'년':k.replace('-','년 ')+'월')+'에 실제로 보낸 돈입니다. 구조픽 영업·정산 화면에서 지급 처리한 기록으로 만들었습니다.'],
  ['개인에게 보낸 돈은 소득세와 그 10%인 지방소득세를 떼고 보냈습니다. 10원 미만은 버렸습니다.'],['2027년 1월 1일 이후 보낸 돈은 2.2%(소득세 2%, 지방소득세 0.2%)가 기본이고, 세무사가 3.3%로 알려 준 사람은 그렇게 계산했습니다.'],
  ['사업자에게는 세금을 떼지 않았습니다. 보낸 금액만큼 세금계산서를 받았는지 확인하세요.'],['주민등록번호는 구조픽에 저장하지 않습니다. 신고에 필요하니 본인에게 받아 세무사에게 직접 전하세요.'],[''],
  ...(year?[['연간 지급명세서는 보통 다음 해 3월 10일까지 냅니다.']]:[['원천세 신고와 납부는 보통 다음 달 10일('+next(k,1,10)+')까지입니다.'],['사업소득 간이지급명세서는 보통 다음 달 마지막 날('+next(k,2,0)+')까지입니다.'],['마감일이 쉬는 날이면 다음 영업일로 미뤄집니다.']]),['신고하기 전에 세무사에게 확인하세요.']]
 return xlsx([{name:'개인 (원천징수)',width:[16,25,10,17,13,15,12,13,14,18],rows:A,total:A.length>1},{name:'사업자 (세금계산서)',width:[24,18,16,17,13,32],rows:B,total:B.length>1},{name:'보낸 내역',width:[13,16,10,13,13,34,15,12,13,18],rows:C,total:C.length>1},{name:'안내',width:[110],rows:N,plain:true}])
}
