import {mailbox,receive,ready} from './inbox.js'
import {gateway} from './sms.js'
Deno.serve(async req=>{
 const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}})
 if(req.method!=='POST')return reply({},405)
 try{
  const env=(k:string)=>Deno.env.get('KAT_'+k)||''
  const c={line:env('LINE'),account:env('ACCOUNT'),key:env('KEY'),url:env('WEBHOOK_URL'),secret:env('WEBHOOK_SIGNING_SECRET')}
  const mail=(sid:string,staff:string)=>async(op:string,p:Record<string,unknown>)=>{
   const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
   const r=await fetch(Deno.env.get('SUPABASE_URL')+'/rest/v1/rpc/gp_tm_mail',{method:'POST',
    headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},
    body:JSON.stringify({op,d:{...p,line:c.line},sid,staff}),signal:AbortSignal.timeout(5000)})
   if(!r.ok)throw Error()
   return r.json()
  }
  if(req.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded'))
   return await receive(req,c,mail('',''))
  const {op,p,sid,staff}=await req.json()
  if(typeof op!=='string'||!p||typeof p!=='object'||JSON.stringify(p).length>12000||
   ![sid,staff].every(x=>typeof x==='string'&&/^(?:[a-f0-9]{64})?$/.test(x)))return reply({},400)
  if(op==='mailList'||op==='mailReply')return reply(await mailbox(op,p,c,mail(sid,staff)))
  // All authorization (including expiring owner sessions) is enforced by the RPC.
  const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  if(['smsSetup','smsSend','smsOverview'].includes(op)){
   const db=async(action:string,d:unknown)=>{
    const r=await fetch(Deno.env.get('SUPABASE_URL')+'/rest/v1/rpc/gp_sms_private',{method:'POST',
     headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},
     body:JSON.stringify({action,d,sid,staff})})
    if(!r.ok)throw Error()
    return r.json()
   }
   if(op==='smsSetup'){
    const auth=await db('overview',{})
    if(!auth.owner)return reply({error:'대표 전용입니다.'})
   }
   return reply(await gateway(op,p,db))
  }
  if(['config','sent'].includes(op))return reply({error:'최신 영업관리 화면을 이용하세요.'})
  const r=await fetch(Deno.env.get('SUPABASE_URL')+'/rest/v1/rpc/gp_tm_v1',{method:'POST',
   headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},
   body:JSON.stringify({op,p,sid,staff})})
  if(r.ok){
   const data=await r.json()
   if(op==='list'&&data?.rows&&ready(c))data.inbox=c.line
   return reply(data)
  }
 }catch{}
 return reply({error:'요청을 확인해 주세요.'},400)
})
