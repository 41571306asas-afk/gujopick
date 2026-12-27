export async function health(send=fetch){
 const pages=['/','/insights','/robots.txt','/sitemap.xml','/llms.txt','/feed.xml']
 const errors=[]
 const [home,guide,robots,map,llms,feed]=await Promise.all(pages.map(async path=>{
  try{
   const r=await send('https://gujopick.com'+path,{redirect:'error',signal:AbortSignal.timeout(7500)})
   if(r.status!==200)throw Error()
   return await r.text()
  }catch{errors.push(path);return ''}
 }))
 if(!home.includes('구조픽'))errors.push('메인')
 if(!guide.includes('가이드'))errors.push('가이드')
 if(!robots.includes('https://gujopick.com/sitemap.xml'))errors.push('사이트맵 안내')
 if(!feed.includes('<item>')&&!feed.includes('<entry>'))errors.push('피드')
 const urls=Array.from(map.matchAll(/<loc>([^<]+)<\/loc>/g),r=>r[1])
 if(!urls.length||urls.length!==new Set(urls).size||urls.some(u=>!u.startsWith('https://gujopick.com/')||/\/(projects\.html|tm\.html|admin|api\/)/.test(u)))errors.push('사이트맵')
 const missing=urls.filter(u=>!llms.includes(u+')')).length
 if(missing)errors.push('llms.txt 누락')
 return {time:new Date().toISOString(),pages:urls.length,guides:urls.filter(u=>u.includes('/insights/')).length,missing,errors}
}
export function updateHealth(s,status){
 const old=s.audit.filter(e=>e.op==='health').at(-1)
 const changed=!old?status.errors.length>0:old.errors.slice().sort().join('|')!==status.errors.slice().sort().join('|')
 s.audit.push({op:'health',...status})
 return {changed}
}
