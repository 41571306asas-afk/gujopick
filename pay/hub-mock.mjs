// 모의 정산지급대행. 프리뷰와 시험에서만 쓴다. 문서의 주소, 이름, 응답 코드를 그대로 따른다.
import {randomUUID} from 'node:crypto'
import {preview} from '../studio/database.mjs'
import {Unsure} from './hub.mjs'
export const bank=globalThis.GP_MOCK_BANK??={won:0,accounts:new Map(),waiting:[],done:new Map(),group:null,faults:{}}
export async function hub(path,b){
 if(!preview)throw Error('모의 이체는 운영에서 쓸 수 없습니다.')
 const m=bank,say=(result,message='',more={})=>({result,message,cst_id:'mock',...more}),fault=k=>{const f=m.faults[k];if(f){delete m.faults[k];return f}}
 if(path==='/oauth/token')return fault('token')?say('T0310','등록되지 않은 IP'):say('T0000','ok',{access_token:'mock'})
 if(path==='/inquiry/real_name'){
  if(/^0+$/.test(b.account_num))return say('A0009','계좌를 찾을 수 없습니다.')
  const k='mk'+randomUUID();m.accounts.set(k,{num:b.account_num});return say('A0000','처리 성공',{billing_tran_id:k,account_holder_name:'김판매',bank_name:'모의은행'})
 }
 if(path==='/account/remain')return say('A0000','',{remain_amt:String(m.won-m.waiting.reduce((n,x)=>n+Number(x.tran_amt),0))})
 if(path==='/transfer/request'){
  const f=fault('queue');if(f==='lost')throw new Unsure('queue')
  if(!m.accounts.has(b.billing_tran_id))return say('R0102','실명인증 정보 없음')
  if(Number(b.tran_amt)>m.won-m.waiting.reduce((n,x)=>n+Number(x.tran_amt),0))return say('R0130','이체금액이 정산금액을 초과')
  m.group??='G'+randomUUID();m.waiting.push({group_key:m.group,distinct_key:b.distinct_key,billing_tran_id:b.billing_tran_id,tran_amt:b.tran_amt,sub_id:b.sub_id})
  if(f==='late')throw new Unsure('queue')
  return say('A0000','',{group_key:m.group,distinct_key:b.distinct_key})
 }
 const rows=m.waiting.filter(x=>x.group_key===b.group_key)
 if(path==='/request/result/group_key')return rows.length?say('A0000','',{list:rows,count:String(rows.length)}):say('D0132','없음')
 if(path==='/transfer/execute'){
  if(!rows.length)return say('R0142','대기 건 없음')
  m.waiting=m.waiting.filter(x=>x.group_key!==b.group_key)
  if(b.execute_type==='CANCEL'){m.group=null;return say('A0000','취소')}
  if(fault('refuse')){m.waiting.push(...rows);return say('R0160','실행금액이 정산금액을 초과')}
  m.group=null;const lost=fault('run')
  if(lost==='never')throw new Unsure('run')
  for(const x of rows){
   if(m.done.has(x.distinct_key))throw Error('같은 입금이 두 번 실행됐다 '+x.distinct_key)
   const bad=/9$/.test(m.accounts.get(x.billing_tran_id).num)?'A0009':fault('slow')?'A0001':'A0000'
   m.done.set(x.distinct_key,{result:bad,message:bad==='A0000'?'처리 성공':bad==='A0001'?'처리 중':'계좌 해지',distinct_key:x.distinct_key,billing_tran_id:x.billing_tran_id,tran_amt:x.tran_amt,api_tran_id:randomUUID(),api_tran_dtm:'20270115101500'});if(bad==='A0000')m.won-=Number(x.tran_amt)
  }
  if(lost==='lost')throw new Unsure('run')
  return say('A0000','접수')
 }
 if(path==='/transfer/result'){const x=m.done.get(b.distinct_key);if(!x)return say('D0102','이체 정보 없음');const now={...x};if(x.result==='A0001'&&x.seen){x.result=now.result='A0000';m.won-=Number(x.tran_amt)}x.seen=true;return now}
 throw Error('모의 허브에 없는 주소 '+path)
}
