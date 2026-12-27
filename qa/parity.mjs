import fs from 'node:fs'
import path from 'node:path'
import {createRequire} from 'node:module'
const get=createRequire(process.env.QA_DEPS||import.meta.url)
const {chromium}=get('playwright-core')
import sharp from 'sharp'
import {styles,business,businessPage} from '../studio/self.mjs'
import {packages,industries,latest,media,styles as sheets} from '../templates/registry.mjs'
import {compose,matchIndustry} from '../studio/site/model.mjs'
import {renderPage} from '../studio/site/render.mjs'
import {fixtures} from '../studio/site/fixtures.mjs'
import {example,shown} from '../studio/site/demo.mjs'

const root=path.resolve('public')
const links=Object.values(JSON.parse(fs.readFileSync('public/qa-paths.json')))
const cases=styles.map(([id,title,industry],i)=>{
 const items=id==='bike'?'모델 A | 120만원 | 안내 | 2025 | 5000 | 125 | 정상,정상,정상,80%,70%,정상,없음,양호\n모델 B | 200만원 | 안내 | 2026 | 500 | 450':id==='stay'?'독채 | 190000 | 1박 | 250000':Array.from({length:6},(_,n)=>'상품 '+(n+1)+' | 85000 | 안내').join('\n')
 const p=business({template:id,industry,items,shop:'비교매장',representative:'시험대표',phone:'01000000000',registration:'0000000000',intro:'방문 안내',hours:'평일 10–18시'})
 return [id,JSON.parse(fs.readFileSync('public/qa-paths.json'))[id]||'',businessPage(p,{cover:'/tpl/media/pet-terrier.webp'})]
})
for(const id of Object.keys(latest)){
 const pkg=packages[id+'@'+latest[id]]
 if(!pkg.manifest.public)continue
 const f=fixtures.find(v=>v.id===({class:'pet',wave:'pet',mall:'phone',fork:'phone',gauge:'phone'}[id]||'hair'))
 const doc=example(compose(pkg,matchIndustry(industries,f.industry),{label:f.industry,info:f.info,data:shown(f.data)}))
 cases.push([id,links.find(l=>l.endsWith('-'+id+'/')),renderPage(doc,{css:sheets[doc.tpl.style],media})])
}
if(cases.length!==41||new Set(cases.map(c=>c[1])).size!==41||cases.some(x=>!x[1]))throw Error('Check gallery mapping '+cases.map(c=>c.slice(0,2)))
const packaged=process.env.QA_DEPS?get('@sparticuz/chromium'):null
const executablePath=packaged?await packaged.executablePath():process.env.TEST_CHROME
const browser=await chromium.launch({executablePath,args:[...(packaged?packaged.args.filter(x=>x!=='--single-process'):[]),'--no-sandbox','--disable-dev-shm-usage','--disable-webgl']})
const result=[]
for(const width of [390,1440])for(const [id,src,html] of cases){
 const row=[id,width]
 for(const original of [true,false]){
 const ctx=await browser.newContext({viewport:{width,height:width===390?844:900},hasTouch:width===390,serviceWorkers:'block'})
 const page=await ctx.newPage(),errors=[]
 page.setDefaultTimeout(4500)
 page.on('pageerror',e=>errors.push(e.message.slice(0,100)))
 await ctx.route('**/*',r=>{
  const u=new URL(r.request().url())
  if(u.origin!=='https://qa.local')return r.abort()
  if(u.pathname==='/made')return r.fulfill({body:html,contentType:'text/html; charset=utf-8'})
  const file=path.resolve(root,'.'+u.pathname+(u.pathname.endsWith('/')?'index.html':''))
  if(!file.startsWith(root+'/')||!fs.statSync(file,{throwIfNoEntry:false})?.isFile())return r.abort()
  if(file.endsWith('.mp4'))return r.abort()
  return r.fulfill({path:file,headers:{'Access-Control-Allow-Origin':'*'}})
 })
 try{
  await page.goto('https://qa.local'+(original?src:'/made'),{waitUntil:'domcontentloaded'})
  await page.waitForTimeout(330)
  if(!original&&id==='bike'){
   await page.waitForSelector('#chips [data-k="1"]',{state:'attached'})
   await page.evaluate(()=>{document.querySelector('#chips [data-k="1"]').click();if(document.querySelectorAll('#list article').length!==1)throw Error('cc filter');document.querySelector('#chips [data-k="0"]').click()})
  }
  if(!original&&id==='stay')await page.waitForFunction(()=>document.querySelector('#cal')?.textContent.includes('25만'))
  const metric=await page.evaluate(()=>{
   const count=s=>document.querySelectorAll(s).length
   const buttons=[...document.querySelectorAll('button')].filter(x=>x.offsetWidth&&x.offsetHeight&&!x.closest('form,nav,header'))
   const pick=buttons.find(x=>/다음|넘기기|확대|돋보기|색상|상세|메뉴|보기|시작/.test(x.ariaLabel||x.textContent)&&!x.closest('a'))||buttons.find(x=>x.matches('[data-i],[data-c],[data-room],[aria-pressed]'))
   if(pick)pick.dataset.qaClick='1'
   return {chars:document.body.innerText.trim().length,sections:count('section'),buttons:buttons.length,media:count('video,canvas'),motion:document.getAnimations().length,overflow:document.documentElement.scrollWidth-innerWidth,action:pick?.id||pick?.ariaLabel||pick?.textContent?.trim().slice(0,18)}
  })
  const buf=await sharp(await page.screenshot({timeout:5500})).resize(16,16,{fit:'fill'}).greyscale().raw().toBuffer()
  metric.gray=Array.from(buf)
  await page.evaluate(()=>scrollTo(0,innerHeight*.8))
  await page.waitForTimeout(160)
  metric.changed=await page.evaluate(()=>{
   const el=document.querySelector('[data-qa-click]')
   if(!el||el.closest('form'))return null
   const before=document.body.innerHTML
   el.click()
   return before!==document.body.innerHTML
  })
  await page.waitForTimeout(120)
  row.push({...metric,errors})
 }catch(e){row.push({errors:[...errors,e.message.slice(0,120)]})}
 await ctx.close()
 }
 const a=row[2],b=row[3]
 const diff=a.gray&&b.gray?Math.round(a.gray.reduce((v,x,i)=>v+Math.abs(x-b.gray[i]),0)/256):null
 delete a.gray;delete b.gray
 console.log('PAIR',id,width,JSON.stringify([a,b,diff]))
 result.push([...row,diff])
}
await browser.close()
fs.writeFileSync('public/qa-results.json',JSON.stringify(result))
console.log('TOTAL',result.length)
if(result.length!==82||result.some(([,w,a,b,d])=>d===null||!a.chars||!b.chars))throw Error('Incomplete gallery render')
