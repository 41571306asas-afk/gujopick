// Pure calculation, embedded verbatim in a published page and repeated on the server.
export function estimate(q,v={},now=Date.now()){
 const today=new Date(now+32400000).toISOString().slice(0,10)
 const date=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s
 const rows=[]
 let n=['number','string'].includes(typeof v.units)&&/^[0-9]{1,3}$/.test(v.units)?Number(v.units):NaN
 if(q.unit==='박'){
  if(!date(v.start)||!date(v.end)||v.start<today||v.end<=v.start)return {error:'오늘 이후의 입실일과 그 다음 날 이후의 퇴실일을 선택해 주세요.'}
  n=(Date.parse(v.end)-Date.parse(v.start))/86400000
  if(q.closed.some(d=>v.start<=d&&d<v.end))return {error:'예약이 불가능한 날짜가 포함되어 있습니다.'}
  rows.push(['입실일',v.start],['퇴실일',v.end])
 }else if(q.schedule){
  if(!date(v.start)||v.start<today||q.closed.includes(v.start))return {error:'오늘부터 예약 가능한 날짜를 선택해 주세요.'}
  rows.push(['희망일',v.start])
  if(q.times.length){
   if(!q.times.includes(v.slot)||v.start===today&&v.slot<=new Date(now+32400000).toISOString().slice(11,16))return {error:'예약 가능한 시간을 선택해 주세요.'}
   rows.push(['희망 시간',v.slot])
  }
 }
 if(!Number.isInteger(n)||n<1||n>q.limit)return {error:'1~'+q.limit+q.unit+' 범위로 선택해 주세요.'}
 const total=q.base+n*q.rate
 rows.push(['수량',n+q.unit])
 if(total)rows.push(['예상 금액',total.toLocaleString('ko-KR')+'원'])
 return {total,rows}
}
export function quoteConfig(q){
 if(!q?.enabled)return null
 const invalid=msg=>{throw Object.assign(Error(msg),{status:400})}
 const num=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max?v:invalid('단가·기본료는 0~1억 원, 최대 수량은 1~999 사이의 정수로 입력해 주세요.')
 const list=(a,n,ok)=>{
  if(!Array.isArray(a)||a.length>n||!a.every(s=>typeof s==='string'&&ok(s)))invalid('시간은 09:00 형식으로 최대 48개, 휴무일은 2027-01-01 형식으로 최대 366개 입력해 주세요.')
  return [...new Set(a)].sort()
 }
 if(!['박','회','평','명','개','시간'].includes(q.unit))invalid('단위를 선택해 주세요.')
 return {enabled:true,unit:q.unit,base:num(q.base,0,1e8),rate:num(q.rate,0,1e8),limit:num(q.limit,1,999),schedule:q.schedule===true,
 times:list(q.times,48,s=>/^([01]\d|2[0-3]):[0-5]\d$/.test(s)),
 closed:list(q.closed,366,s=>/^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s)}
}
