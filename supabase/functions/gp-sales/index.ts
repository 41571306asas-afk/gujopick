// 영업 링크와 인센티브 장부. 누가 무엇을 할 수 있는지는 모두 DB 함수(gp_sales)가 세션으로 확인한다.
Deno.serve(async req=>{
 const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}})
 if(req.method!=='POST')return reply({},405)
 try{
  const {op,p,sid,staff}=await req.json()
  if(typeof op!=='string'||op.length>30||!p||typeof p!=='object'||JSON.stringify(p).length>12000||
   ![sid,staff].every(x=>typeof x==='string'&&/^(?:[a-f0-9]{64})?$/.test(x)))return reply({},400)
  const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  const r=await fetch(Deno.env.get('SUPABASE_URL')+'/rest/v1/rpc/gp_sales',{method:'POST',
   headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},
   body:JSON.stringify({op,p,sid,staff})})
  const data=await r.json()
  if(r.ok)return reply(data)
  // P0001 은 DB 함수가 사람에게 보여 주려고 쓴 안내문이다. 나머지 오류 내용은 밖으로 내보내지 않는다.
  if(data.code==='P0001')return reply({error:data.message})
  console.error('sales',data.code)
 }catch{}
 return reply({error:'입력 내용을 확인해 주세요.'},400)
})
