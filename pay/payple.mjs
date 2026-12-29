// 페이플 국내 카드 연동. 규격: https://docs.payple.kr/v2/card-app, /v2/card-bill, /v2/recon-tx (2026-12-28 확인)
// 키는 Vercel 환경변수에만 둔다. 화면에 나가는 것은 clientKey 하나다.
const env=process.env
const hosts={
 live:{pay:'https://cpay.payple.kr',api:'https://api-v2.payple.kr'},
 test:{pay:'https://democpay.payple.kr',api:'https://demo-api-v2.payple.kr'}
}
// 운영은 라이브 키, 프리뷰는 테스트 키만 받는다. 섞이면 꺼진 것으로 본다. 프리뷰에 키가 없으면 모의 결제로 돈다.
export function mode(){
 const ready=env.PAYPLE_CST_ID&&env.PAYPLE_CUST_KEY&&env.PAYPLE_CLIENT_KEY&&env.PAYPLE_REFUND_KEY
 if(env.VERCEL_ENV==='production')return ready&&env.PAYPLE_MODE==='live'?'live':'off'
 if(env.VERCEL_ENV==='preview'||!env.VERCEL&&env.GP_TEST_DB)return ready&&env.PAYPLE_MODE==='test'?'test':'mock'
 return 'off'
}
export const script=()=>mode()==='mock'?'':hosts[mode()].pay+'/js/v1/payment.js'
export const clientKey=()=>mode()==='mock'?'mock':env.PAYPLE_CLIENT_KEY
const day=t=>new Date(t+32400000).toISOString().slice(0,10).replaceAll('-','')
// 결과를 알 수 없는 실패(시간 초과, 깨진 응답). 승인됐을 수도 있으므로 실패로 단정하지 않는다.
export class Unknown extends Error{}
async function send(url,body,ms=25000){
 if(mode()==='mock'){const {reply}=await import('./mock.mjs');return reply(new URL(url),body)}
 let r,d
 try{
  // Referer 가 페이플에 등록한 도메인과 다르면 AUTH0004 로 거절된다.
  r=await fetch(url,{method:'POST',redirect:'error',headers:{'Content-Type':'application/json','Cache-Control':'no-cache',Referer:env.PAYPLE_REFERER||'https://gujo.me'},body:JSON.stringify(body),signal:AbortSignal.timeout(ms)})
  d=JSON.parse(await r.text())
 }catch(e){throw new Unknown('페이플 응답 없음 '+e.name)}
 if(!d||typeof d!=='object')throw new Unknown('페이플 응답 오류')
 return d
}
const base=k=>(mode()==='mock'?hosts.test:hosts[mode()])[k]
async function auth(extra){
 let d
 // 인증만 실패한 것은 결제가 일어나지 않은 확실한 실패다.
 try{d=await send(base('pay')+'/php/auth.php',{cst_id:env.PAYPLE_CST_ID||'mock',custKey:env.PAYPLE_CUST_KEY||'mock',...extra},12000)}catch{return {error:{code:'AUTH',msg:'페이플에 연결하지 못했습니다.'}}}
 if(d.result!=='success')return {error:{code:String(d.result_code||d.PCD_PAY_CODE||'AUTH').slice(0,20),msg:String(d.result_msg||'페이플 인증 실패').slice(0,120)}}
 return {PCD_CST_ID:d.cst_id,PCD_CUST_KEY:d.custKey,PCD_AUTH_KEY:d.AuthKey}
}
const text=(v,n=60)=>String(v??'').slice(0,n)
const receipt=v=>{try{const u=new URL(v);return u.protocol==='https:'&&/(^|\.)payple\.kr$/.test(u.hostname)?u.href.slice(0,600):''}catch{return ''}}
const when=v=>{const m=/^(\d{4})-?(\d\d)-?(\d\d)[ T]?(\d\d):?(\d\d):?(\d\d)/.exec(String(v||''));return m?new Date(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}+09:00`).toISOString():new Date().toISOString()}
const result=d=>({ok:d.PCD_PAY_RST==='success',code:text(d.PCD_PAY_CODE,20),msg:text(d.PCD_PAY_MSG,120),oid:d.PCD_PAY_OID,total:Number(d.PCD_PAY_TOTAL),paidAt:when(d.PCD_PAY_TIME),card:text(d.PCD_PAY_CARDNAME,20),num:text(d.PCD_PAY_CARDNUM,24),no:text(d.PCD_PAY_CARDAUTHNO,20),receipt:receipt(d.PCD_PAY_CARDRECEIPT)})
// 이미 처리 중이거나 처리된 거래라는 응답은 실패로 보지 않고 조회로 확인한다.
const doubt=['PCCF0007','PCCF0014','PCCF0015','SPCD0014','SPCD1000']
const settle=d=>{const r=result(d);if(!r.ok&&doubt.includes(r.code))throw new Unknown(r.code);return r}
export const confirm=async(key,req)=>settle(await send(base('api')+'/api/v1/payments/cards/approval/confirm',{PCD_CST_ID:env.PAYPLE_CST_ID||'mock',PCD_CUST_KEY:env.PAYPLE_CUST_KEY||'mock',PCD_AUTH_KEY:key,PCD_PAY_REQKEY:req}))
// 카드번호를 넣는 결제(PCD_CARD_VER 01). 승인 주소와 필요한 값이 앱카드와 다르다: https://docs.payple.kr/v2/card-pwd (2026-12-30 확인)
// 이때 페이플이 카드 등록값(PCD_PAYER_ID)을 함께 만든다. 손님은 회원이 아니므로 결제가 끝나면 부르는 쪽에서 drop으로 바로 지운다
export const confirmNumber=async(key,req,payer)=>settle(await send(base('pay')+'/php/PayCardConfirmAct.php?ACT_=PAYM',{PCD_CST_ID:env.PAYPLE_CST_ID||'mock',PCD_CUST_KEY:env.PAYPLE_CUST_KEY||'mock',PCD_AUTH_KEY:key,PCD_PAY_REQKEY:req,PCD_PAYER_ID:payer}))
export async function charge({payer,no,oid,goods,amount,email}){
 const a=await auth({PCD_PAY_TYPE:'card',PCD_SIMPLE_FLAG:'Y'});if(a.error)return {ok:false,...a.error}
 return settle(await send(base('pay')+'/php/SimplePayCardAct.php?ACT_=PAYM',{...a,PCD_PAY_TYPE:'card',PCD_PAYER_ID:payer,PCD_PAYER_NO:no,PCD_PAY_GOODS:goods,PCD_PAY_TOTAL:String(amount),PCD_PAY_OID:oid,PCD_SIMPLE_FLAG:'Y',PCD_PAY_ISTAX:'Y',...(email?{PCD_PAYER_EMAIL:email}:{})}))
}
export async function cancel({oid,paidAt,amount}){
 const a=await auth({PCD_PAYCANCEL_FLAG:'Y'});if(a.error)return {ok:false,...a.error}
 const d=await send(base('pay')+'/php/account/api/cPayCAct.php',{...a,PCD_REFUND_KEY:env.PAYPLE_REFUND_KEY||'mock',PCD_PAYCANCEL_FLAG:'Y',PCD_PAY_OID:oid,PCD_PAY_DATE:day(Date.parse(paidAt)),PCD_REFUND_TOTAL:String(amount)})
 return {ok:d.PCD_PAY_RST==='success',code:text(d.PCD_PAY_CODE,20),msg:text(d.PCD_PAY_MSG,120)}
}
// 거래내역(발생일 기준). PCD_PAY_AMOUNT 는 처음 결제한 금액, PCD_PAY_TOTAL 은 지금 남은 금액이다.
export async function history(from,to,oid){
 const a=await auth({PCD_PAYCHK_LIST_FLAG:'Y'});if(a.error)throw new Unknown(a.error.code)
 const out=[];let last
 for(let i=0;i<8;i++){
  if(i)await new Promise(r=>setTimeout(r,1100)) // 1초에 한 번, 2분에 20번까지
  const d=await send(base('pay')+'/php/PayChkActList.php',{...a,PCD_PAYCHK_LIST_FLAG:'Y',PCD_START_DATE:day(from),PCD_END_DATE:day(to),PCD_PAY_TYPE:'card',PCD_DATE_TYPE:'EVENT_DATE',PCD_LIMIT:'500',...(oid?{PCD_PAY_OID:oid}:{}),...(last?{PCD_LASTKEY:last}:{})})
  if(d.PCD_PAY_CODE==='PCHK0002')return out
  if(d.PCD_PAY_CODE!=='PCHK0000'||!Array.isArray(d.PCD_DATA?.PCD_CONTENT))throw new Unknown(text(d.PCD_PAY_CODE,20))
  for(const x of d.PCD_DATA.PCD_CONTENT)out.push({...result({...x,PCD_PAY_RST:'success'}),total:Number(x.PCD_PAY_AMOUNT),left:Number(x.PCD_PAY_TOTAL),state:text(x.PCD_PAY_STATE,20)})
  if(!d.PCD_DATA.PCD_HAS_MORE)return out
  last=d.PCD_DATA.PCD_LASTKEY
 }
 throw new Unknown('조회 건수가 많습니다.')
}
export async function find(oid,since){
 const rows=await history(Date.parse(since)-86400000,Date.now()+3600000,oid)
 return rows.find(x=>x.oid===oid)||null
}
export async function member(payer){
 const a=await auth({PCD_PAY_WORK:'PUSERINFO'});if(a.error)return {ok:false,...a.error}
 const d=await send(base('pay')+'/php/cPayUser/api/cPayUserAct.php?ACT_=PUSERINFO',{...a,PCD_PAYER_ID:payer})
 return {ok:d.PCD_PAY_RST==='success'&&d.PCD_PAYER_ID===payer,code:text(d.PCD_PAY_CODE,20),msg:text(d.PCD_PAY_MSG,120),card:text(d.PCD_PAY_CARDNAME,20),num:text(d.PCD_PAY_CARDNUM,24)}
}
export async function drop(payer){
 const a=await auth({PCD_PAY_WORK:'PUSERDEL'});if(a.error)return {ok:false,...a.error}
 const d=await send(base('pay')+'/php/cPayUser/api/cPayUserAct.php?ACT_=PUSERDEL',{...a,PCD_PAYER_ID:payer})
 return {ok:d.PCD_PAY_RST==='success',code:text(d.PCD_PAY_CODE,20)}
}
