// Contract preparation only. Not wired to public routes. No network calls.
// Source: https://docs.payple.kr/v2/card-app
import {check} from './workflow.mjs'
const need=(ok,message)=>check(ok,message,409)
const nonempty=(v,max)=>typeof v==='string'&&v.length>0&&v.length<=max
const orderId=v=>typeof v==='string'&&/^[A-Za-z0-9_.-]{1,64}$/.test(v)
const amount=v=>Number.isSafeInteger(v)&&v>0&&v<=1000000000
const exactAmount=(value,expected)=>/^[0-9]{1,10}$/.test(String(value))&&Number(value)===expected
const endpoint='https://demo-api-v2.payple.kr/api/v1/payments/cards/approval/confirm'
// Only test configuration is supported until certification. A separate
// production adapter and a reconciler are required before enabling charges.
export function prepareAppCard({order,amount:won,goods,clientKey,returnPath}){
 need(orderId(order)&&amount(won)&&nonempty(goods,80)&&nonempty(clientKey,128),'결제 정보가 준비되지 않았습니다.')
 need(typeof returnPath==='string'&&/^\/api\/payple\/result\/[a-z0-9-]{36}$/.test(returnPath),'승인 복귀 경로를 확인하세요.')
 return {script:'https://democpay.payple.kr/js/v1/payment.js',parameters:{clientKey,PCD_PAY_TYPE:'card',PCD_PAY_WORK:'CERT',PCD_CARD_VER:'02',PCD_PAY_GOODS:goods,PCD_PAY_TOTAL:won,PCD_PAY_OID:order,PCD_RST_URL:'https://gujo.me'+returnPath}}
}
// Browser-provided authentication results are NOT a successful payment.
// Before even preparing a confirm request, compare the stored order and amount.
export function prepareConfirm({order,amount:won,auth,cstId,custKey}){
 need(orderId(order)&&amount(won)&&auth?.PCD_PAY_RST==='success'&&auth.PCD_PAY_CODE==='0000'&&auth.PCD_PAY_OID===order&&exactAmount(auth.PCD_PAY_TOTAL,won),'주문번호 또는 인증 금액이 일치하지 않습니다.')
 need(nonempty(cstId,12)&&nonempty(custKey,255)&&nonempty(auth.PCD_AUTH_KEY,8192)&&nonempty(auth.PCD_PAY_REQKEY,255),'파트너 인증값이 준비되지 않았습니다.')
 return {url:endpoint,method:'POST',headers:{'content-type':'application/json',Referer:'https://gujo.me'},body:{PCD_CST_ID:cstId,PCD_CUST_KEY:custKey,PCD_AUTH_KEY:auth.PCD_AUTH_KEY,PCD_PAY_REQKEY:auth.PCD_PAY_REQKEY}}
}
