import {createCipheriv,createDecipheriv,randomBytes} from 'node:crypto'
import {check,digest} from './workflow.mjs'
import {change,read} from './database.mjs'
const scope='https://www.googleapis.com/auth/webmasters.readonly'
const params=()=>({client_id:process.env.GP_GSC_ID,client_secret:process.env.GP_GSC_SECRET,redirect_uri:process.env.GP_GSC_REDIRECT})
const key=()=>Buffer.from(process.env.GP_GSC_VAULT||'','base64')
export const configured=()=>Object.values(params()).every(Boolean)&&key().length===32
const slot=user=>'gsc-'+digest(user.id)
export function seal(id,token){
 const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key(),iv)
 cipher.setAAD(Buffer.from(id))
 return Buffer.concat([iv,cipher.update(token,'utf8'),cipher.final(),cipher.getAuthTag()]).toString('base64')
}
export function unseal(id,box){
 const bytes=Buffer.from(box,'base64')
 const dec=createDecipheriv('aes-256-gcm',key(),bytes.subarray(0,12))
 dec.setAAD(Buffer.from(id));dec.setAuthTag(bytes.subarray(-16))
 return Buffer.concat([dec.update(bytes.subarray(12,-16)),dec.final()]).toString('utf8')
}
export async function credential(user){
 if(!configured()||user.role!=='owner')return null
 const id=slot(user),{value}=await read(id)
 return value?.token?unseal(id,value.token):null
}
export async function google(req,res,user){
 const {client_id,client_secret,redirect_uri}=params()
 check(user?.role==='owner'&&configured(),'관리자 연결 설정이 필요합니다.',403)
 const id=slot(user)
 const uri=new URL(redirect_uri)
 check(uri.protocol==='https:'&&uri.host===req.headers.host&&uri.pathname==='/api/search-console')
 const cookie='__Host-gp-google'
 const set=(v,age)=>res.setHeader('Set-Cookie',cookie+'='+v+'; Path=/; Max-Age='+age+'; SameSite=Lax; HttpOnly; Secure')
 if(req.method==='POST'){
  check(req.headers.origin===uri.origin&&req.headers['content-type']?.startsWith('application/json'),'올바르지 않은 요청입니다.',403)
  if(req.body?.unlink===true){
   await change(()=>({value:{}}),id);set('',0);return res.json({unlinked:true})
  }
  const state=randomBytes(32).toString('hex')
  await change(prev=>({value:{token:prev?.token,hash:digest(state),until:Date.now()+600000}}),id)
  set(state,600)
  const qs=new URLSearchParams({client_id,redirect_uri,scope,state,response_type:'code',access_type:'offline',prompt:'consent'})
  return res.json({url:'https://accounts.google.com/o/oauth2/v2/auth?'+qs})
 }
 const {state,code}=req.query
 const stored=req.headers.cookie?.split(';').map(c=>c.trim()).find(v=>v.startsWith(cookie+'='))?.slice(cookie.length+1)
 check(req.method==='GET'&&state&&stored===state&&typeof code==='string','인증을 다시 시작하세요.',403)
 await change(prev=>{
  check(prev?.hash===digest(state)&&prev.until>Date.now(),'만료된 요청입니다.',403)
  return {value:{token:prev.token}}
 },id)
 set('',0)
 const r=await fetch('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({client_id,client_secret,redirect_uri,code,grant_type:'authorization_code'}),signal:AbortSignal.timeout(12000)})
 const grant=await r.json()
 check(r.ok&&grant.refresh_token&&grant.scope?.split(' ').includes(scope),'검색 데이터 조회 동의가 필요합니다.')
 await change(prev=>{check(!prev?.hash);return {value:{token:seal(id,grant.refresh_token)}}},id)
 return res.redirect(303,'/menu-photo#/admin')
}
