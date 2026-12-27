// Only the server constructs internal receive/finish requests and selects the line.
const enc = s => new TextEncoder().encode(s)
const unconfigured = {error:'1555 문자함 연결 대기 중입니다.'}
export function ready(c) {
 return Boolean(c.account && c.secret && c.url && c.key && /^1555\d{4}$/.test(c.line))
}
export async function receive(req,c,db){
 if(!ready(c)) return new Response(null,{status:503})
 const raw=await req.text()
 if(raw.length>64000) return new Response(null,{status:413})
 const fields=new URLSearchParams(raw)
 const f=Object.fromEntries(fields)
 const data=c.url+Object.keys(f).sort().map(k=>k+f[k]).join('')
 const key=await crypto.subtle.importKey('raw',enc(c.secret),{name:'HMAC',hash:'SHA-256'},false,['verify'])
 const signature=req.headers.get('x-signature')||''
 if(!/^[A-Za-z0-9+/]{43}=$/.test(signature)||fields.size!==Object.keys(f).length||
    !await crypto.subtle.verify('HMAC',key,Uint8Array.from(atob(signature),ch=>ch.charCodeAt(0)),enc(data))||
    f.AccountId!==c.account) return new Response(null,{status:403})
 const phone=(f.From||'').replace(/^\+82/,'0').replaceAll('-','')
 const to=(f.To||'').replace(/^\+82/,'').replaceAll('-','')
 if(f.Status==='received' && f.Direction==='inbound' && to===c.line && /^01[016789]\d{7,8}$/.test(phone)){
  if(!f.MessageId||!Number.isFinite(Date.parse(f.Timestamp)))return new Response(null,{status:400})
  const body=[f.Subject,f.Body,Number(f.NumMedia)>0?'[첨부파일 있음]':''].filter(Boolean).join('\n')
  await db('receive',{phone,mid:f.MessageId,body,created:f.Timestamp})
 }
 return new Response(null,{status:204})
}
export async function mailbox(op,p,c,db,send=fetch){
 if(!ready(c)) return unconfigured
 if(op==='mailList') return db(op,{phone:p.phone||'',before:p.before||''})
 const body=typeof p.body==='string'?p.body.trim():''
 if(op!=='mailReply'||!Number.isSafeInteger(p.id)||!body||body.length>1000||body.includes('(광고)'))
  return {error:'고객 문의에 대한 답장만 1~1,000자로 입력해 주세요.'}
 const job=await db(op,{id:p.id,body})
 if(!job.to||!job.job) return job
 try{
  const res=await send('https://api.koreaaitel.com/v1/accounts/'+encodeURIComponent(c.account)+'/messages',{
   method:'POST',headers:{Authorization:'Bearer '+c.key,'Content-Type':'application/json'},
   body:JSON.stringify({From:c.line,To:job.to,Body:body}),signal:AbortSignal.timeout(8000)})
  const out=await res.json()
  if(res.ok&&out.messageId&&out.status!=='failed'){
   await db('mailFinish',{job:job.job,mid:out.messageId})
   return {state:'접수'}
  }
 }catch{}
 return {state:'결과 미확인'}
}
