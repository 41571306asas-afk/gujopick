const hex=buf=>Array.from(new Uint8Array(buf),v=>v.toString(16).padStart(2,'0')).join('')
const enc=s=>new TextEncoder().encode(s)
async function rpc(method,data){
 const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
 const r=await fetch(Deno.env.get('SUPABASE_URL')+'/rest/v1/rpc/'+method,{method:'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(4000)})
 if(!r.ok)throw Error('gateway')
 return r.json()
}
// 솔라피는 등록한 주소에서 온 요청만 받아서 서울 서버(public/gp-seoul.py)를 거쳐 보낸다
export async function sol(c,path,body,method){
 const date=new Date().toISOString(),salt=crypto.randomUUID().replaceAll('-','')
 const key=await crypto.subtle.importKey('raw',enc(c.secret),{name:'HMAC',hash:'SHA-256'},false,['sign'])
 const signature=hex(await crypto.subtle.sign('HMAC',key,enc(date+salt)))
 const auth='HMAC-SHA256 apiKey='+c.key+', date='+date+', salt='+salt+', signature='+signature
 const task=await rpc('gp_seoul_enqueue',{payload:{path,body,auth,...(method?{method}:{})}})
 if(!task)throw Error('offline')
 const until=Date.now()+15000
 while(Date.now()<until){
  await new Promise(resolve=>setTimeout(resolve,450))
  const r=await rpc('gp_seoul_read',{task})
  if(!r)continue
  if(!r.ok)throw Error('provider')
  return r.value
 }
 throw Error('timeout')
}
async function denied(c){
 const numbers=[]
 let startKey=''
 for(let i=0;i<40;i++){
  const q=new URLSearchParams({senderNumber:c.from,limit:'100'})
  if(startKey)q.set('startKey',startKey)
  const page=await sol(c,'/iam/v1/black/?'+q)
  if(!Array.isArray(page.blackList))throw Error()
  for(const row of page.blackList){
   const num=String(row.recipientNumber).replaceAll('-','')
   if(!/^0\d{8,10}$/.test(num))throw Error()
   numbers.push(num)
  }
  startKey=page.nextKey
  if(!startKey)return numbers
 }
 throw Error()
}
export async function gateway(op,p,db){
 const info=await db('overview',{})
 if(info.error)return info
 if(op==='smsSetup'){
  if(p.off==='yes')return db('configure',{off:'yes'})
  const c={key:p.key,secret:p.secret,from:p.from}
  let step="발신번호 API"
  try{
   const ids=await sol(c,'/senderid/v1/numbers/active')
   const arr=Array.isArray(ids)?ids:ids?.data??ids?.senderIds??ids?.senderNumbers
   if(!Array.isArray(arr))return {error:'발신번호 목록 형식 오류'}
   const match=arr.some(x=>{
    const phone=typeof x==='string'?x:x?.status==='ACTIVE'?x.phoneNumber:''
    return typeof phone==='string'&&phone.replace(/-/g,'')===c.from
   })
   if(!match)return {error:'솔라피 활성 발신번호와 등록 번호 불일치'}
   step='차단 목록 API'
   const numbers=await denied(c)
   step='설정 저장'
   const r=await db('configure',c)
   return r.error?r:db('sync',{from:c.from,numbers})
  }catch(e){return {error:step+' 확인 실패 · '+(['offline','timeout','provider','gateway'].includes(e.message)?e.message:'응답 확인 필요')}}
 }
 if(!info.enabled)return op==='smsOverview'?info:{error:'솔라피 미연결'}
 const c=await db('credentials',{})
 if(!c?.key||!c.secret)return {error:'솔라피 설정을 확인하세요.'}
 try{
  const numbers=await denied(c)
  const result=await db('sync',{from:c.from,numbers})
  if(result.error)throw Error()
 }catch{return {error:'수신거부 조회 실패 · 발송을 중단했습니다.'}}
 if(op==='smsOverview'){
  await Promise.allSettled(c.pending.map(async gid=>{
   const r=await sol(c,'/messages/v4/list?groupId='+encodeURIComponent(gid))
   const item=Object.values(r.messageList).find(x=>x.groupId===gid)
   const code=String(item?.statusCode)
   if(/^[45]\d{3}$/.test(code))await db('receipt',{gid,state:code==='4000'?'전송 성공':'실패 '+code})
  }))
  return db('overview',{})
 }
 if(op!=='smsSend')throw Error()
 const body='(광고) 구조픽 '+c.from+'\n요청하신 홈페이지 제작 안내입니다. 직접 만들어 보고 하루 무료로 열어 본 뒤, 마음에 들 때만 결제하세요. 제작비 99,000원 한 번, 월 이용료는 없습니다.\nhttps://gujo.me\n무료수신거부 080-500-4233'
 const r=await db('reserve',{id:p.id,version:p.version,from:c.from,body})
 if(r.error)return r
 if(!r.job||!/^010\d{8}$/.test(r.to))throw Error()
 try{
  const reply=await sol(c,'/messages/v4/send-many/detail',{messages:[{type:'LMS',from:c.from,to:r.to,subject:'(광고) 구조픽 '+c.from,text:body}]})
  const gid=reply.groupInfo?.groupId
  const state=reply.failedMessageList?.length?'접수 실패':gid&&Array.isArray(reply.failedMessageList)?'접수':'결과 미확인'
  await db('finish',{job:r.job,gid,state})
  return {state}
 }catch{return {state:'결과 미확인 · 재발송 전 솔라피에서 확인하세요.'}}
}
