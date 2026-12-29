// 페이플 정산지급대행(판매자 계좌로 보내기). 규격: https://docs.payple.kr/v2/hub-payout, /v2/ref/response-code (2026-12-30 확인)
// 페이플은 등록한 고정 주소에서 온 요청만 받는다. 운영 요청은 서울 서버(public/gp-seoul.py)를 거쳐 나간다.
import {randomBytes} from 'node:crypto'
import {mode} from './payple.mjs'
import {relay} from './market-db.mjs'
const env=process.env
const id=()=>env.PAYPLE_HUB_CST_ID||env.PAYPLE_CST_ID||'mock',key=()=>env.PAYPLE_HUB_CUST_KEY||env.PAYPLE_CUST_KEY||'mock'
// 보냈는지 알 수 없는 실패. 실패로 단정하고 다시 보내면 두 번 나갈 수 있다
export class Unsure extends Error{}
async function post(path,body,token){
 if(mode()==='mock'){const {hub}=await import('./hub-mock.mjs');return hub(path,body)}
 if(!['live','test'].includes(mode()))throw Error('payple off')
 let r
 try{r=await relay({hub:mode(),path,body,auth:token?'Bearer '+token:''})}catch(e){throw e.sent===false?e:new Unsure(path+' '+e.message)}
 if(!r||typeof r!=='object'||!r.result)throw new Unsure(path+' 응답 오류')
 return r
}
async function ask(path,body={}){
 const base={cst_id:id(),custKey:key()}
 let t
 // 토큰을 못 받은 것은 아무 일도 일어나지 않은 확실한 실패다
 try{t=await post('/oauth/token',{...base,code:randomBytes(5).toString('hex')})}catch{return {result:'TOKEN',message:'페이플에 연결하지 못했어요.'}}
 if(!t.access_token)return {result:String(t.result||'TOKEN'),message:String(t.message||'페이플 인증 실패')}
 return post(path,{...base,...body},t.access_token)
}
const out=r=>({ok:r.result==='A0000',code:String(r.result).slice(0,20),msg:String(r.message||'').slice(0,120)})
// 예금주 확인. 돌려받은 계좌 키로만 보내므로 계좌번호는 우리가 갖고 있지 않는다
export async function account({bank,num,kind,info,sub}){
 const r=await ask('/inquiry/real_name',{bank_code_std:bank,account_num:num,account_holder_info_type:kind,account_holder_info:info,sub_id:sub})
 return {...out(r),key:r.billing_tran_id,holder:String(r.account_holder_name||'').trim(),bankName:String(r.bank_name||'').trim()}
}
export async function remain(){const r=await ask('/account/remain'),n=Number(r.remain_amt);return {...out(r),won:Number.isFinite(n)?n:0}}
export async function queue({key,amount,sub,distinct,print='구조픽ME'}){const r=await ask('/transfer/request',{billing_tran_id:key,tran_amt:String(amount),sub_id:sub,distinct_key:distinct,print_content:print});return {...out(r),grp:r.group_key}}
export async function waiting(grp){const r=await ask('/request/result/group_key',{group_key:grp});return {...out(r),list:Array.isArray(r.list)?r.list:[]}}
export async function run(grp){return out(await ask('/transfer/execute',{group_key:grp,billing_tran_id:'ALL',execute_type:'NOW',...(mode()==='test'?{webhook_url:'https://gujo.me/api/settle?hook=transfer'}:{})}))}
export async function drop(grp){return out(await ask('/transfer/execute',{group_key:grp,billing_tran_id:'ALL',execute_type:'CANCEL'}))}
export async function result(distinct){const r=await ask('/transfer/result',{distinct_key:distinct});return {...out(r),none:['D0102','D0113','D0132'].includes(r.result),distinct:r.distinct_key,tran:r.api_tran_id,amount:Number(r.tran_amt),key:r.billing_tran_id,at:r.api_tran_dtm}}
// 계좌 문제로 실패한 코드. 이 계좌 키는 다시 쓸 수 없어 판매자가 계좌를 다시 확인해야 한다
export const badAccount=c=>['A0002','A0009','R0102','R0103'].includes(c)
// 아직 결과가 안 정해진 코드
export const pending=c=>['A0001','A0007','A0999'].includes(c)
