import fs from 'node:fs'
import {wearKeys} from './self.mjs'
const read=p=>fs.readFileSync(p,'utf8')
export function makeWear(dir){
 // Compile the actual gallery sources, never execute code from a customer document.
 const paint=read('paint.js').split('\n').slice(4,46).join('\n')
 if(!paint.includes('function paint(root)'))throw Error('Review background integration')
 fs.writeFileSync(dir+'/site-color.js',`(()=>{const back=()=>null;\n${paint}\ncolor=JSON.parse(document.querySelector('#gp-payload').textContent).profile.background
 if(color)addEventListener('DOMContentLoaded',()=>requestAnimationFrame(()=>requestAnimationFrame(()=>paint(document.body))),{once:true})})()`)
 for(const [key,slug] of Object.entries(wearKeys)){
  const raw=read('wear/'+slug+'.html')
  const css=[...raw.matchAll(/<style[^>]*>([\s\S]*?)<\/style>|<link[^>]*shop\.css[^>]*>/g)].map(x=>x[1]||read('wear/shop.css')).join('\n')
  const body=raw.split('<body>')[1].split('</body>')[0]
  const scripts=[]
  const markup=body.replace(/<script(?: src="(.*?)")?>([\s\S]*?)<\/script>/g,(_,src,js)=>{
   if(src==='theme.js')scripts.push(read('studio/wear-bind.js'),read('wear/theme.js').replace('set(d?.bg||vb,d?.ac)','set(gpProfile.background||d?.bg||vb,d?.ac)'))
   else if(src==='shop.js')scripts.push(read('wear/shop.js').replace("src=k=>k.startsWith('data:')?k:`p/\${k}.webp`","src=k=>gpPhoto(k)").replace("B.mail||'제0000-서울-0000호'","B.mail||'—'").replace("B.addr||'서울시 예시구 견본로 1'","B.addr||''").replace(/B.hour\|\|'[^']*'/,"B.hour||''").replace('상품, 가격, 사업자 정보는 예시이고 주문은 접수되지 않습니다.','체험 주문은 접수되거나 결제되지 않습니다.'))
   else if(src)throw Error(src)
   else scripts.push(js)
   return ''
  }).replaceAll('src="p/','src="/wear/p/')
  if(!scripts[0].startsWith('globalThis.STORE=')||!scripts.some(s=>s.includes('src=k=>gpPhoto(k)')))throw Error('Review '+key)
  const binding=read('studio/wear-start.js')
  let code=scripts.join('\n;\n')
  if(slug==='hood')code=code.replace('let ci=0,sz=',`if(gpCustom){
    const item=STORE.items[0]
    C.splice(0,C.length,...item.v.map(v=>v.slice(0,2)))
    if(item.zs){
     for(const k of Object.keys(Z))delete Z[k]
     for(const k of item.zs)Object.defineProperty(Z,k,{enumerable:true,configurable:true,value:['—','—','—']})
    }
   }
   let ci=0,sz=`).replace("sz='L',open", "sz=STORE.items[0].zs?.[0]||'L',open")
   .replace('ci=(i+3)%3','ci=(i+C.length)%C.length').replace('k===ci','k===ci%I.length')
  if(slug==='mono')code=code.replace('const IT=',`if(gpCustom)for(const [j,rows] of [T,B].entries())rows.forEach((_,i)=>{const item=STORE.items[(i*2+j)%STORE.items.length];rows[i]=[item.n,gpSale(item),item.v[0][0]]})
const IT=`).replaceAll('src="p/t${i}.webp"','src="${gpPhoto("t"+i)}"').replaceAll('src="p/b${i}.webp"','src="${gpPhoto("b"+i)}"')
  if(slug==='mono')code=code.replace("let size='L'", "let size=gpCustom&&STORE.items[0].zs?.[0]||'L'").replace('size=b.dataset.s;', 'size=gpSafe(b.dataset.s);').replace("['M','L','XL','2XL'].map(s=>", "(gpCustom&&STORE.items[0].zs||['M','L','XL','2XL']).map(s=>")
  if(slug==='denim')code=code.replace("n:'카펜터 데님',p:[69000,75000,82000][ct]","n:STORE.hero.n,p:gpCustom?STORE.hero.p:[69000,75000,82000][ct]").replace("const TX=","if(gpCustom)CT.forEach(v=>v[2]=SHOP.won(STORE.hero.p));const TX=")
  if(slug==='denim')code=code.replace('sz=31;', "sz=gpCustom&&STORE.items[0].zs?.[0]||31;")
   .replace('[28,29,30,31,32,33,34,36].map', '(gpCustom&&STORE.items[0].zs||[28,29,30,31,32,33,34,36]).map')
   .replace('sz=+b.dataset.s;', 'sz=gpCustom&&STORE.items[0].zs?gpSafe(b.dataset.s):+b.dataset.s;')
   .replace("k:'df'+ct","k:STORE.hero?.img||'df'+ct")
  if(slug==='knit')code=code.replace("q?q[5]:null", "gpCustom?[['상품 설명',i.d],['색상',i.v.map(x=>x[0]).join(', ')],['사이즈',i.zs?.join(', ')||'문의']]:q?q[5]:null")
  if(slug==='tailor')code=code.replace("k:'b_chino'", "k:STORE.hero.img||'b_chino'").replace('베이지, 기장', '${gpCustom?STORE.items[0].v[0][0]:"베이지"}, 기장').replaceAll('src="p/hc${i}.webp"','src="${gpPhoto("hc"+i)}"')
  const bundle='(()=>{\n'+binding.replace('/*CSS*/',()=>JSON.stringify(css)).replace('/*HTML*/',()=>JSON.stringify(markup))+'\n'+code+'\n})();'
  fs.writeFileSync(dir+'/wear-'+slug+'.js',bundle)
 }
}
