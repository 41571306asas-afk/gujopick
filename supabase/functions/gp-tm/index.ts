Deno.serve(async req=>{
 const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}})
 if(req.method!=='POST')return reply({},405)
 try{
  const {op,p,sid,staff}=await req.json()
  if(typeof op!=='string'||!p||typeof p!=='object'||JSON.stringify(p).length>12000||
   ![sid,staff].every(x=>typeof x==='string'&&/^(?:[a-f0-9]{64})?$/.test(x)))return reply({},400)
  // All authorization (including expiring owner sessions) is enforced by the RPC.
  const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  const r=await fetch(Deno.env.get('SUPABASE_URL')+'/rest/v1/rpc/gp_tm_v1',{method:'POST',
   headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},
   body:JSON.stringify({op,p,sid,staff})})
  if(r.ok)return reply(await r.json())
 }catch{}
 return reply({error:'요청을 확인해 주세요.'},400)
})