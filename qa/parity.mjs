import fs from 'node:fs'
import path from 'node:path'
import {createRequire} from 'node:module'
const get=createRequire(process.env.QA_DEPS||import.meta.url)
const {chromium}=get('playwright-core')
import sharp from 'sharp'
const cases=JSON.parse(fs.readFileSync('public/qa-paths.json','utf8')).map(([id,,url,made])=>[id,url,fs.readFileSync('public'+made,'utf8')])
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
 page.setDefaultTimeout(9000)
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
  await page.waitForFunction(()=>document.body?.innerText.trim().length>0&&!document.querySelector('#starting'),null,{timeout:12000})
  await page.waitForTimeout(350)
  if(!original&&id==='pension-01'){
   await page.waitForSelector('#amount',{state:'attached'})
   await page.evaluate(()=>{for(const cb of document.querySelectorAll('input[type=checkbox]'))cb.checked=false;for(const [id,v] of [['checkin','2027-05-01'],['checkout','2027-05-04'],['guests','3']]){const x=document.getElementById(id);x.value=v;x.dispatchEvent(new Event('change',{bubbles:true}))}})
   await page.waitForFunction(()=>document.querySelector('#amount')?.textContent.includes('625,000'))
  }
  if(!original&&id==='wear-hood')await page.waitForFunction(()=>document.querySelectorAll('#cs button').length===2&&document.querySelectorAll('#sz button').length===3)
  if(!original&&id==='wear-denim')await page.waitForFunction(()=>document.querySelectorAll('#sz button').length===3)
  if(!original&&id==='fashion')await page.waitForFunction(()=>document.querySelectorAll('#siz button').length===3)
  if(!original&&id==='bike'){
   await page.waitForSelector('#chips [data-k="1"]',{state:'attached'})
   await page.evaluate(()=>{document.querySelector('#chips [data-k="1"]').click();if(document.querySelectorAll('#list article').length!==1)throw Error('cc filter');document.querySelector('#chips [data-k="0"]').click()})
  }
  if(!original&&id==='stay'){
   await page.waitForSelector('#next',{state:'attached'})
   await page.evaluate(()=>document.querySelector('#next').click())
   await page.waitForFunction(()=>document.querySelector('#cal')?.textContent.includes('25만'))
  }
  const metric=await page.evaluate(()=>{
   const count=s=>document.querySelectorAll(s).length
   const buttons=[...document.querySelectorAll('button')].filter(x=>x.offsetWidth&&x.offsetHeight&&!x.closest('form,nav,header'))
   const pick=buttons.find(x=>/다음|넘기기|확대|돋보기|색상|상세|메뉴|보기|시작/.test(x.ariaLabel||x.textContent)&&!x.closest('a'))||buttons.find(x=>x.matches('[data-i],[data-c],[data-room],[aria-pressed]'))
   if(pick)pick.dataset.qaClick='1'
   return {chars:document.body.innerText.trim().length,sections:count('section'),buttons:buttons.length,media:count('video,canvas'),motion:document.getAnimations().length,overflow:document.documentElement.scrollWidth-innerWidth,action:pick?.id||pick?.ariaLabel||pick?.textContent?.trim().slice(0,18)}
  })
  metric.running=await page.evaluate(()=>document.getAnimations().filter(a=>a.playState==='running').length)
  const buf=await sharp(await page.screenshot({timeout:9000})).resize(16,16,{fit:'fill'}).greyscale().raw().toBuffer()
  metric.gray=Array.from(buf)
  await page.evaluate(()=>scrollTo(0,innerHeight*.8))
  await page.waitForTimeout(160)
  metric.changed=await page.evaluate(()=>{
   const el=document.querySelector('[data-qa-click]')
   if(!el||el.closest('form,a')||el.type==='submit'&&el.form)return null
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
