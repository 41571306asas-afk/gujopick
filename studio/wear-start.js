const {profile:gpProfile,images:gpImages}=JSON.parse(document.getElementById('gp-payload').textContent)
const gpStyle=document.createElement('style')
gpStyle.textContent=/*CSS*/
document.head.append(gpStyle)
document.body.innerHTML=/*HTML*/
const gpSafe=s=>String(s||'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const gpPics=['cover','second','third','fourth','fifth','space'].map(k=>gpImages[k]).filter(Boolean)
const gpPhoto=k=>{
 if(k.startsWith('/')||k.startsWith('data:'))return k
 const n=Number(k.match(/\d+$/)?.[0]||0)
 if(gpPics.length){
  if(/^[tb]\d+$/.test(k))return gpPics[(2*n+Number(k.startsWith('b')))%gpPics.length]
  return gpPics[n%gpPics.length]
 }
 return '/wear/p/'+k+'.webp'
}
const gpCustom=Boolean(gpProfile.items.trim())
const gpLines=gpProfile.items.split('\n').filter(l=>l.trim())


const gpSale=item=>item.s?Math.round(item.p*(1-item.s/100)/100)*100:item.p
