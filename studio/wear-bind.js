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
   const [name,amount,desc,category,sizes,colors,discount]=l.split('|').map(s=>s.trim()),base=src[i%src.length]
   const price=Number((amount||'').replace(/[,원\s]/g,''))
   const list=v=>(v||'').split(',').map(s=>s.trim()).filter(Boolean).slice(0,16)
   const zs=list(sizes).map(gpSafe)
   const swatches=new Map(Object.entries({블랙:'#161616',화이트:'#ffffff',아이보리:'#f7f2e6',크림:'#fff2cf',그레이:'#929292',네이비:'#19294c',카키:'#686b42',베이지:'#dac4a8',블루:'#2962b6',레드:'#b82026',핑크:'#f4baca'}))
   const variants=list(colors).map(c=>[gpSafe(c),swatches.get(c)||'#666666',gpPics[i%gpPics.length]||base.v[0][2]])
   return {s:/^[1-9][0-9]?$/.test(discount)?Number(discount):0,...(zs.length?{zs}:{}),n:gpSafe(name),p:Number.isSafeInteger(price)&&price>0?price:0,c:gpSafe(category||p.industry||'상품'),v:variants.length?variants:[['기본','#666666',gpPics[i%gpPics.length]||base.v[0][2]]],z:zs.length&&base.z==='one'?'top':base.z||'top',d:gpSafe(desc||p.intro||name),m:'자세한 정보는 매장에 문의해 주세요.'}
  })
  x.cats=[...new Set(x.items.map(i=>i.c))]
  x.best=x.items.slice(0,8).map((_,i)=>i)
  x.hero={...x.hero,n:x.items[0].n,p:gpSale(x.items[0]),img:gpPics[0]}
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
