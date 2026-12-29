// 페이앱 연동(휴대폰결제). 구조픽이 아니라 판매자가 각자 가입한 페이앱 계정으로 받는다. 돈과 매출은 판매자에게 바로 간다.
// 규격: https://docs.payapp.kr/dev_center01.html (2026-12-30 확인). 시험 환경이 없어 프리뷰와 시험은 늘 모의로 돈다.
import {createHash,timingSafeEqual} from 'node:crypto'
import {preview} from '../studio/database.mjs'
const API='https://api.payapp.kr/oapi/v2'
export const mode=()=>preview?'mock':process.env.VERCEL_ENV==='production'?'live':'off'
// 답을 받지 못한 요청. 취소됐을 수도 있으므로 실패로 단정하지 않고 페이앱 알림을 기다린다.
export class Unknown extends Error{}
const text=(v,n=120)=>String(v??'').replace(/[\u0000-\u001f\u007f<>]/g,' ').trim().slice(0,n)
const stamp=(t=Date.now())=>new Date(t+32400000).toISOString().slice(0,19).replace(/\D/g,'')
export const sign=(userid,date,key)=>createHash('sha256').update(userid+date+key).digest('hex')
async function send(k,body){
 if(mode()==='mock'){const {reply}=await import('./payapp-mock.mjs');return reply(body,k)}
 if(mode()!=='live')throw new Unknown('페이앱을 쓸 수 없는 환경')
 let t
 try{const r=await fetch(API,{method:'POST',redirect:'error',headers:{'Content-Type':'application/x-www-form-urlencoded; charset=utf-8',Accept:'text/html,application/xhtml+xml,*/*'},body:new URLSearchParams(body).toString(),signal:AbortSignal.timeout(15000)});t=await r.text()}catch(e){throw new Unknown('페이앱 응답 없음 '+e.name)}
 const d=Object.fromEntries(new URLSearchParams(t.trim()));if(!['0','1'].includes(d.state))throw new Unknown('페이앱 응답 오류');return d
}
const inside=v=>{try{const u=new URL(v);u.protocol='https:';return /(^|\.)payapp\.kr$/.test(u.hostname)&&!u.username&&!u.port?u.href.slice(0,600):''}catch{return ''}}
// 결제창 주소 받기. 문자는 보내지 않고, 결제 수단은 휴대폰결제만 연다
export async function request(k,{goods,amount,phone,oid,order,hook,back}){
 const d=await send(k,{cmd:'payrequest',userid:k.userid,goodname:goods,price:String(amount),recvphone:phone,smsuse:'n',reqaddr:'0',openpaytype:'phone',feedbackurl:hook,checkretry:'y',var1:order,var2:oid,...(back?{returnurl:back,skip_cstpage:'y'}:{})})
 const url=inside(d.payurl),ok=d.state==='1'&&/^\d+$/.test(d.mul_no||'')&&!!url;return {ok,mul:ok?d.mul_no:'',url,msg:text(d.errorMessage),code:text(d.errno,10)}
}
// ready: 아직 결제하지 않은 요청만 거둔다. amount 가 없으면 전액, 있으면 그 금액만 취소한다
export async function cancel(k,{mul,memo,amount=0,ready=false}){
 const at=stamp(),d=await send(k,{cmd:'paycancel',userid:k.userid,linkkey:k.linkkey,mul_no:mul,cancelmemo:text(memo,60)||'취소',requestdate:at,hash:sign(k.userid,at,k.paykey),...(ready?{cancelmode:'ready'}:{}),partcancel:amount?'1':'0',...(amount?{cancelprice:String(amount)}:{})})
 return {ok:d.state==='1',msg:text(d.errorMessage),code:text(d.errno,10)}
}
const same=(a,b)=>{const x=Buffer.from(String(a||'')),y=Buffer.from(String(b||''));return x.length>0&&x.length===y.length&&timingSafeEqual(x,y)}
// 알림이 정말 페이앱에서 왔는지. 판매자와 페이앱만 아는 결제 KEY 로 만든 값이 맞아야 한다
export const genuine=(k,f)=>same(f.userid,k.userid)&&same(f.linkkey,k.linkkey)&&/^\d{14}$/.test(f.responsedate||'')&&same(String(f.hash||'').toLowerCase(),sign(k.userid,f.responsedate,k.paykey))
export const KIND={1:'신용카드',2:'휴대폰결제',6:'계좌이체',7:'가상계좌',15:'카카오페이',16:'네이버페이',21:'스마일페이',22:'위챗페이',23:'애플페이',24:'내통장결제',25:'토스페이'}
export const receipt=inside
export const when=v=>{const m=/^(\d{4})-?(\d\d)-?(\d\d)[ T]?(\d\d):?(\d\d):?(\d\d)/.exec(String(v||''));return m?new Date(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}+09:00`).toISOString():new Date().toISOString()}
