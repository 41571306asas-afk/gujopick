// who: 손님의 실제 주소와 우리 서버 서명(studio/visitor.mjs). 없으면 부르는 서버의 주소로 횟수를 센다
export async function account(payload,send=fetch,who=null){
 const register=payload.op==='register'
 for(let i=0;i<(register?2:1);i++){
  try{
   const r=await send('https://glwjgiqoozvvdztflwfp.supabase.co/functions/v1/gujopick',{method:'POST',headers:{'Content-Type':'application/json',...who?.headers},body:JSON.stringify(who?{...payload,ip:who.ip}:payload),signal:AbortSignal.timeout(register?9000:20000)})
   if(register&&[502,503,504].includes(r.status))throw Error('temporary')
   const d=await r.json()
   if(i&&(!r.ok||d.error))break
   return {status:r.status,ok:r.ok,d}
  }catch(e){
   if(!register)throw e
   console.warn('registration unavailable',i+1,e.name)
   if(!i)await new Promise(resolve=>setTimeout(resolve,350))
  }
 }
 return {status:503,ok:false,d:{error:'가입 결과를 확인할 수 없습니다. 입력한 이메일과 비밀번호로 먼저 로그인해 주세요.'}}
}
