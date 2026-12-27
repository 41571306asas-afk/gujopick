{
 const p=gpProfile,x=globalThis.STORE
 x.name=gpSafe(p.shop||'우리 가게')
 delete x.logo
 x.notice=[gpSafe(p.tagline||p.industry||x.name),gpSafe(p.intro||p.hours||p.shop)]
 x.biz={owner:gpSafe(p.representative),num:p.registration,tel:gpSafe(p.phone),addr:gpSafe(p.address),hour:gpSafe(p.hours)}
 x.bt=gpSafe(p.tagline||p.industry||'추천 상품')
 x.bs=gpSafe(p.intro)
 if(gpCustom){
  const src=x.items
  x.items=gpLines.map((l,i)=>{
   const [name,amount,desc,category]=l.split('|').map(s=>s.trim()),base=src[i%src.length]
   const price=Number((amount||'').replace(/[,원\s]/g,''))
   return {n:gpSafe(name),p:Number.isSafeInteger(price)&&price>0?price:0,c:gpSafe(category||p.industry||'상품'),v:[['기본','#666666',gpPics[i%gpPics.length]||base.v[0][2]]],z:base.z||'top',d:gpSafe(desc||p.intro||name),m:'자세한 정보는 매장에 문의해 주세요.'}
  })
  x.cats=[...new Set(x.items.map(i=>i.c))]
  x.best=x.items.slice(0,8).map((_,i)=>i)
  x.hero={...x.hero,n:x.items[0].n,p:x.items[0].p,img:gpPics[0]}
  const title=document.querySelector('#hero h1')
  if(title)title.textContent=gpLines[0].split('|')[0]
 }
 if(gpPics.length)document.querySelectorAll('img[src^="/wear/p/"]').forEach((img,i)=>{
  img.src=gpPics[i%gpPics.length];img.alt=p.shop
 })
 const info=document.createElement('a')
 info.textContent=(p.shop||'매장')+' · 문의'
 info.href=p.kakao||'tel:'+p.phone.replace(/\D/g,'')
 info.style.cssText='position:fixed;right:12px;bottom:84px;z-index:80;background:#18191dcc;color:white;padding:8px 13px;border-radius:22px;font:600 13px system-ui;text-decoration:none'
 document.body.append(info)
}
