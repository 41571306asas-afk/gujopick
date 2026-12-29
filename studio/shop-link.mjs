import {picker} from './site-commerce-picker.mjs'
import {getVercelOidcToken} from '@vercel/oidc'
// Fail closed without interrupting a published page if checkout is unavailable.
const cache=new Map()
export async function shopLink(o){
 if(process.env.VERCEL_ENV!=='production'||!o.profile||o.test||!o.paid||o.status!=='정식 운영'||!/^PJ-[a-f0-9-]{36}$/.test(o.receipt))return ''
 const source=o.receipt,old=cache.get(source)
 if(old?.until>Date.now())return old.html
 try{
  const token=await getVercelOidcToken()
  const res=await fetch('https://glwjgiqoozvvdztflwfp.supabase.co/functions/v1/gp-checkout',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({sid:'',p:{op:'store',source}}),signal:AbortSignal.timeout(1800),redirect:'error'})
  if(!res.ok)return ''
  const data=await res.json()
  const html=picker('shop',source,data.items||[])
  if(cache.size>=256)cache.delete(cache.keys().next().value)
  cache.set(source,{until:Date.now()+30000,html})
  return html
 }catch{return ''}
}
