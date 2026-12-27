import {randomBytes,scrypt,timingSafeEqual} from 'node:crypto'
import {promisify} from 'node:util'
import {check,digest} from './workflow.mjs'
import {read,change,preview} from './database.mjs'
const derive=promisify(scrypt),random=()=>randomBytes(32).toString('hex')
const cookie='__Host-gp-qa'
const sid=req=>(req.headers.cookie||'').match(/(?:^|; *)__Host-gp-qa=([a-f0-9]{64})(?:;|$)/)?.[1]
export async function identity(req){
 if(preview){
  if(!sid(req))return null
  const {value}=await read('session-'+digest(sid(req)))
  return value?.until>Date.now()?value.user:null
 }
 const session=(req.headers.cookie||'').match(/(?:^|; *)__Host-gp=([a-f0-9]{64})(?:;|$)/)?.[1]
 if(!session)return null
 const r=await fetch('https://glwjgiqoozvvdztflwfp.supabase.co/functions/v1/gujopick',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'getViewerAccess',sid:session,p:{}}),signal:AbortSignal.timeout(15000)})
 if(!r.ok)throw Error('Session unavailable')
 const {user,isOwner}=await r.json()
 return user?.id?{id:String(user.id),role:isOwner===true?'owner':'customer',email:user.email,shopName:user.shopName,phone:user.phone}:null
}
export async function qaAuth(req,res,b){
 check(preview,'프리뷰 전용입니다.',403)
 const clear=()=>res.setHeader('Set-Cookie',cookie+'=; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=0')
 if(b.op==='logout'){
  if(sid(req))await change(()=>({value:{until:0}}),'session-'+digest(sid(req)))
  clear();return {}
 }
 // 시험 입장: 비밀번호 없이 새 시험 고객으로 하루 동안 들어간다. 프리뷰에서만 되고(맨 위 확인), 늘 고객 권한이다.
 if(b.op==='guest'){
  const user={email:'guest-'+random().slice(0,10)+'@example.invalid',id:random(),shopName:'',phone:'',role:'customer'},token=random()
  await change(()=>({value:{user,until:Date.now()+86400000}}),'session-'+digest(token))
  res.setHeader('Set-Cookie',cookie+'='+token+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=86400')
  return {user}
 }
 const email=String(b.email||'').trim().toLowerCase()
 check(/^[a-z0-9._+-]{2,55}@example\.invalid$/.test(email),'시험용 주소만 사용하세요. 예시 shop@example.invalid')
 check(typeof b.password==='string'&&b.password.length>=8&&b.password.length<=100,'시험용 비밀번호를 8자 이상 입력하세요.')
 const key='qa-'+digest(email)
 const {value}=await read(key)
 if(b.op==='register'){
  const salt=random(),hash=(await derive(b.password,salt,64)).toString('hex')
  const user={email,id:random(),shopName:String(b.shopName||'').slice(0,60),phone:'',role:process.env.GP_QA_OWNER&&digest(email)===process.env.GP_QA_OWNER?'owner':'customer'}
  await change(old=>{check(!old,'이미 사용 중입니다.');return {value:{user,salt,hash}}},key)
 }else{
  check(value&&timingSafeEqual(await derive(b.password,value.salt,64),Buffer.from(value.hash,'hex')),'로그인 정보를 확인하세요.')
 }
 const user=(await read(key)).value.user
 const token=random()
 await change(()=>({value:{user,until:Date.now()+3600000}}),'session-'+digest(token))
 res.setHeader('Set-Cookie',cookie+'='+token+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=3600')
 return {user}
}

