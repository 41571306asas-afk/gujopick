import fs from 'node:fs'
import path from 'node:path'
import {createRequire} from 'node:module'
const get=createRequire(process.env.QA_DEPS||import.meta.url)
const {chromium}=get('playwright-core')
import sharp from 'sharp'
const root=path.resolve('public')
const cases=JSON.parse(fs.readFileSync('public/qa-paths.json','utf8')).map(([id,,url,made])=>[id,url,fs.readFileSync('public'+made,'utf8')])
if(cases.length!==41||new Set(cases.map(c=>c[1])).size!==41||cases.some(x=>!x[1]))throw Error('Check gallery mapping '+cases.map(c=>c.slice(0,2)))
const packaged=process.env.QA_DEPS?get('@sparticuz/chromium'):null
const executablePath=packaged?await packaged.executablePath():process.env.TEST_CHROME
const browser=await chromium.launch({executablePath,args:[...(packaged?packaged.args.filter(x=>x!=='--single-process'):[]),'--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-accelerated-video-decode']})
const result=[]
const fontDir=process.env.QA_SHOTS+'/node_modules/@fontsource/noto-sans-kr'
const font=fs.existsSync(fontDir+'/400.css')?fs.readFileSync(fontDir+'/400.css','utf8').replaceAll('./files/','https://qa.local/qa-font/')+'\nbody,button,input,select,textarea{font-family:"Noto Sans KR",sans-serif}':''
for(const width of [390,1440])for(const [id,src,html] of cases){
 const row=[id,width]
 for(const original of [true,false]){
 const ctx=await browser.newContext({viewport:{width,height:width===390?844:900},isMobile:width===390,hasTouch:width===390,serviceWorkers:'block'})
 const page=await ctx.newPage(),errors=[]
 page.setDefaultTimeout(9000)
 page.on('pageerror',e=>errors.push(e.message.slice(0,100)))
 await ctx.route('**/*',r=>{
  const u=new URL(r.request().url())
  if(/^\/qa-font\/[a-z0-9-]+\.woff2?$/.test(u.pathname))return r.fulfill({path:fontDir+'/files/'+path.basename(u.pathname)})
  if(u.origin!=='https://qa.local')return r.abort()
  if(u.pathname==='/made')return r.fulfill({body:html,contentType:'text/html; charset=utf-8'})
  const file=path.resolve(root,'.'+u.pathname+(u.pathname.endsWith('/')?'index.html':''))
  if(!file.startsWith(root+'/')||!fs.statSync(file,{throwIfNoEntry:false})?.isFile())return r.abort()
  if(file.endsWith('.mp4')){
   const size=fs.statSync(file).size,m=/bytes=(\d+)-(\d*)/.exec(r.request().headers().range||'')
   if(m){const a=Number(m[1]),b=Math.min(size-1,m[2]?Number(m[2]):size-1,a+2097151)
    if(a>b)return r.fulfill({status:416})
    const fd=fs.openSync(file,'r'),body=Buffer.alloc(b-a+1)
    try{fs.readSync(fd,body,0,body.length,a)}finally{fs.closeSync(fd)}
    return r.fulfill({status:206,body,headers:{'Content-Type':'video/mp4','Accept-Ranges':'bytes','Content-Range':'bytes '+a+'-'+b+'/'+size,'Access-Control-Allow-Origin':'*'}})
   }
  }
  return r.fulfill({path:file,headers:{'Access-Control-Allow-Origin':'*'}})
 })
 try{
  await page.goto('https://qa.local'+(original?src:'/made'),{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>document.body?.innerText.trim().length>0,null,{timeout:12000})
  if(font)await page.addStyleTag({content:font})
  await page.waitForTimeout(250)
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
  await page.waitForTimeout(['bike','detailing','supercar','dealer-3d'].includes(id)?1250:130)
  const shot=await page.screenshot({timeout:15000})
  if(process.env.QA_SHOTS)await sharp(shot).resize(width===390?180:400).jpeg({quality:72}).toFile(process.env.QA_SHOTS+'/'+id+'-'+width+'-'+Number(!original)+'.jpg')
  metric.video=await page.evaluate(async()=>{
   const v=[...document.querySelectorAll('video')],before=v.map(x=>x.currentTime)
   if(v.length)await new Promise(r=>setTimeout(r,420))
   return v.map((x,i)=>[x.readyState,x.error?.code||0,x.currentTime>before[i],x.videoWidth])
  })
  if(id==='supercar'){
   await page.evaluate(()=>{document.querySelector('#studio')?.scrollIntoView();document.querySelector('#swatches button:last-child')?.click()})
   await page.waitForTimeout(2400)
  }
  metric.gl=await page.evaluate(()=>[...document.querySelectorAll('canvas')].filter(c=>c.width&&c.height).map(c=>[c.width,c.height,!!c.getContext('webgl2')||!!c.getContext('webgl')]))
  if(width===390&&await page.locator('[data-qa-click]').count()){
   try{await page.locator('[data-qa-click]').first().tap({timeout:1300});metric.tap=true}catch{metric.tap=false}
   await page.evaluate(()=>document.querySelector('[data-qa-click]')?.removeAttribute('data-qa-click'))
  }
  const buf=await sharp(shot).resize(16,16,{fit:'fill'}).greyscale().raw().toBuffer()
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
 if(process.env.QA_SHOTS&&(result.length%4===0||result.length===82)){
  const n=Math.floor((result.length-1)/4),file=process.env.QA_SHOTS+'/batch'+n+'.json'
  fs.writeFileSync(file+'.tmp',JSON.stringify(result.slice(n*4)));fs.renameSync(file+'.tmp',file)
 }
}
await browser.close()
fs.writeFileSync('public/qa-results.json',JSON.stringify(result))
console.log('TOTAL',result.length)
if(result.length!==82||result.some(([,w,a,b,d])=>d===null||!a.chars||!b.chars))throw Error('Incomplete gallery render')
