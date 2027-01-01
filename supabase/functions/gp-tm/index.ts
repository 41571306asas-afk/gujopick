import {gateway} from './sms.js'
Deno.serve(async req=>{
 const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}})
 if(req.method!=='POST')return reply({},405)
 try{
  const {op,p,sid,staff}=await req.json()
  if(typeof op!=='string'||!p||typeof p!=='object'||JSON.stringify(p).length>12000||
   ![sid,staff].every(x=>typeof x==='string'&&/^(?:[a-f0-9]{64})?$/.test(x)))return reply({},400)
  // All authorization (including expiring owner sessions) is enforced by the RPC.
  const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  if(['smsSetup','smsSend','smsOverview','smsStatus'].includes(op)){
   const db=async(action:string,d:unknown)=>{
    const r=await fetch(Deno.env.get('SUPABASE_URL')+'/rest/v1/rpc/gp_sms_private',{method:'POST',
     headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},
     body:JSON.stringify({action,d,sid,staff})})
    if(!r.ok)throw Error()
    return r.json()
   }
   // 저장해 둔 상태만 바로 답한다. 솔라피 수신거부 조회(smsOverview)는 몇 초 걸려서 화면이 뜬 뒤에 따로 부른다
   if(op==='smsStatus')return reply(await db('overview',{}))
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
  if(r.ok)return reply(await r.json())
 }catch{}
 return reply({error:'요청을 확인해 주세요.'},400)
})