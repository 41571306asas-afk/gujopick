import fs from 'node:fs'
import {styles,business,businessPage,wearKeys} from './studio/self.mjs'
import {latest,packages} from './templates/registry.mjs'
export function pairs(samples){
 const list=[]
 for(const [id,name,industry] of styles){
  const sample=samples.find(x=>x.id===id)
  const apparel=Object.hasOwn(wearKeys,id)
  const items=id==='bike'?['도심형 | 120만원 | 출퇴근용 | 2025 | 5000 | 125 | 정상,정상,정상,80%,70%,정상,없음,양호','투어링 | 320만원 | 장거리용 | 2026 | 900 | 500']:id==='stay'?['독채 | 190000 | 1박 | 250000']:id.startsWith('pension')?['가든 | 180000 | 정원 전망 | 220000 | 2 | 4 | 15000','포레스트 | 220000 | 숲 전망 | 260000 | 2 | 6 | 20000','테라스 | 250000 | 가족 객실 | 300000 | 4 | 8 | 20000','바비큐 | 30000 | 1회','조식 | 20000 | 1회']:id==='dealer-3d'?['296 | 가격 문의 | 차량 전시 | 레드']:id==='car'?['세단 | 36000000 | 점검 예시 | 세단 | 2024 | 30000km | 전기 | 81,82,83,84,85']:apparel?Array.from({length:8},(_,i)=>name+' '+(i+1)+' | 80000 | 소재 안내 | '+(i%2?'하의':'상의')+' | S,M,L | 화이트,블랙 | 10'):Array.from({length:5},(_,i)=>industry+' '+(i+1)+' | 35,000원 | 상세 안내')
  const profile=business({template:id,industry,shop:'테스트 매장',representative:'시험대표',registration:'0000000000',phone:'01000000000',intro:'견본 비교용 가상 매장입니다.',tagline:industry,items:items.join('\n'),hours:'매일 10시 – 18시',address:'서울 강남구',highlights:'3 | 개 | 객실 수\n2 | 명 | 기준 인원\n4 | 명 | 최대 인원\n1 | 층 | 안내 데스크'})
  const img=typeof sample.photo==='string'&&sample.photo.startsWith('/')?sample.photo:'/tpl/media/hair-room.webp'
  fs.writeFileSync('public/compare-'+id+'.html',businessPage(profile,apparel?{}:{cover:img,second:img,third:img}))
  list.push([id,name,sample.url,'/compare-'+id+'.html'])
 }
 for(const [id,version] of Object.entries(latest)){
  const m=packages[id+'@'+version].manifest
  if(!m.public)continue
  const sample=samples.find(x=>x.url.endsWith('-'+id+'/'))
  list.push([id,sample.name,sample.url,'/template-demo/'+id+'-'+({class:'pet',wave:'pet',mall:'phone',fork:'phone',gauge:'phone'}[id]||'hair')+'.html'])
 }
 for(const [id,,a,b] of list)for(const url of [a,b])if(!fs.existsSync('public'+url))throw Error('Missing comparison page: '+id+' '+url)
 fs.writeFileSync('public/qa-paths.json',JSON.stringify(list))

}


import path from 'node:path'
import {createRequire} from 'node:module'
const get=createRequire('/tmp/gp-qa/index.js')
const {chromium}=get('playwright-core')
import sharp from 'sharp'
import {samples as paths} from './public/maker/links.mjs'
import {demo} from './studio/site/demo.mjs'
demo('public')
pairs(Object.entries(paths).map(([id,url])=>({id,url,name:id,photo:'/tpl/media/hair-curl.webp'})))
const root=path.resolve('public')
const cases=JSON.parse(fs.readFileSync('public/qa-paths.json','utf8')).map(([id,,url,made])=>[id,url,fs.readFileSync('public'+made,'utf8')])
if(cases.length!==41||new Set(cases.map(c=>c[1])).size!==41||cases.some(x=>!x[1]))throw Error('Check gallery mapping '+cases.map(c=>c.slice(0,2)))
const packaged=process.env.QA_DEPS?get('@sparticuz/chromium'):null
const executablePath=packaged?await packaged.executablePath():'/usr/bin/google-chrome'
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
  await page.waitForFunction(()=>document.body?.innerText.trim().length>0,null,{timeout:4500})
  await page.waitForTimeout(225)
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
