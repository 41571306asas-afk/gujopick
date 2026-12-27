import {check} from './workflow.mjs'
export function paymentKeys(){
 const {TOSS_CLIENT_KEY:clientKey,TOSS_SECRET_KEY:secret}=process.env
 return /^test_ck_/.test(clientKey)&&/^test_sk_/.test(secret)?{clientKey,secret}:null
}
export async function confirm(o,b,call=fetch){
 const keys=paymentKeys()
 check(keys&&o&&o.paymentId&&o.paymentId===b.orderId&&Number(b.amount)===(o.price||o.pay)&&b.paymentKey,'결제 정보를 확인해 주세요.')
 const amount=o.price||o.pay
 const r=await call('https://api.tosspayments.com/v1/payments/confirm',{method:'POST',headers:{Authorization:'Basic '+Buffer.from(keys.secret+':').toString('base64'),'Content-Type':'application/json','Idempotency-Key':o.paymentId},body:JSON.stringify({paymentKey:b.paymentKey,orderId:o.paymentId,amount}),signal:AbortSignal.timeout(18000)})
 const d=await r.json()
 check(r.ok&&d.status==='DONE'&&d.orderId===o.paymentId&&d.paymentKey===b.paymentKey&&d.totalAmount===amount&&d.currency==='KRW','결제 승인을 확인하지 못했습니다.')
 return {op:'confirmed',id:o.receipt,paymentId:o.paymentId,amount,method:'토스 테스트'}
}
