import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createRequire} from 'node:module'
import {resolve,extname} from 'node:path'
import {packages,latest} from './templates/registry.mjs'
if(process.env.VERCEL_ENV!=='preview')throw Error('QA preview only')
const {matchIndustry}=await import('./studio/site/model.mjs')
const {industries}=await import('./templates/registry.mjs')
for(const [q,id] of Object.entries({'펜션':'stay','팬션':'stay','가평 독채 풀빌라':'stay','미용실':'hair','헤어샵':'hair','헤어숍':'hair','마트':'retail','슈퍼마켓':'retail','사무실':'company','애견샵':'pets','애견미용실':'pet','스마트폰':'phone','중고노트북매입':'phone','알수없는업종':'general'})){
 if(matchIndustry(industries,q).id!==id)throw Error('Mismatch '+q)
}
console.log('Industry aliases pass')
const dir='/tmp/gp-qa'
execFileSync('npm',['install','--prefix',dir,'--ignore-scripts','--no-audit','--no-fund','playwright-core@1.49.1'],{stdio:'inherit',env:{PATH:process.env.PATH,HOME:'/tmp'}})
const req=createRequire(dir+'/index.js'),chromium={args:['--no-sandbox'],executablePath:()=>'/usr/bin/google-chrome'}
const browser=await req('playwright-core').chromium.launch({args:[...chromium.args,'--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],executablePath:await chromium.executablePath(),env:{HOME:'/tmp',PATH:process.env.PATH,LD_LIBRARY_PATH:process.env.LD_LIBRARY_PATH||''}})
const pages=[]
for(const path of fs.readdirSync('public',{recursive:true})){
 if(!path.endsWith('.html'))continue
 const id=fs.readFileSync('public/'+path,'utf8').match(/<body[^>]* data-gp-(?:sample|demo)="([^"]+)"/)?.[1]
 if(id)pages.push([path,id])
}
console.log('SAMPLES',pages.length)
if(new Set(pages.map(p=>p[1])).size!==41)throw Error('41 required')
let failures=0
for(const w of [390,1440]){
const ctx=await browser.newContext({isMobile:w===390,hasTouch:w===390})

await ctx.route('**/*',async r=>{
 const a=r.request(),u=new URL(a.url())
 if(u.hostname!=='qa.local'||!['document','script','stylesheet','image','fetch','xhr'].includes(a.resourceType()))return r.abort()
 const f=resolve('public','.'+u.pathname+(u.pathname.endsWith('/')?'index.html':''))
 if(!f.startsWith(resolve('public')+'/')||!fs.existsSync(f))return r.abort()
 await r.fulfill({path:f,headers:{'Access-Control-Allow-Origin':'*'},contentType:({'.mjs':'application/javascript','.js':'application/javascript','.html':'text/html','.css':'text/css'})[extname(f)]||'text/plain'})
})
 const p=await ctx.newPage()

 await p.setViewportSize({width:w,height:860})
 p.setDefaultTimeout(10000)
 let errors=[]
 p.on('console',msg=>{if(msg.type()==='error'&&!msg.text().includes('Failed to load'))errors.push(msg.text().slice(0,150))});p.on('pageerror',e=>errors.push(e.message.slice(0,95)))
 let ok=0
 for(const [path,id] of pages.filter(x=>['dealer-3d','supercar','detailing','phone-gauge'].includes(x[1]))){
  errors=[]
  try{
   await p.goto('https://qa.local/'+path.replace(/index\.html$/,''),{waitUntil:'domcontentloaded'})
   await p.waitForSelector('.gp-direct')
   const good=await p.evaluate(()=>{
    const btn=[...document.querySelectorAll('.gp-tools button')]
    return btn.length===4&&btn.every((b,i)=>{
     const r=b.getBoundingClientRect()
     return r.x>=0&&r.right<=innerWidth+0.5&&r.height>=38&&r.top>=0&&r.bottom<=62&&(!i||btn[i-1].getBoundingClientRect().right<=r.x+.1)&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
    })
   })
   if(!good)throw Error('bounds '+await p.locator('.gp-tools button').evaluateAll(bs=>bs.map(b=>[b.textContent,b.offsetLeft,b.offsetWidth])))
   const press=w===390?'tap':'click'
   const mode=path.startsWith('sites/')
   const industry= id.startsWith('pension-')||id==='stay'?'펜션':id==='phone-gauge'?'마트':id==='hair-look'?'헤어숍':id==='hair-towns'?'사무실':id==='bike'?'바이크':id==='supercar'?'슈퍼카':id==='detailing'?'세차':id==='dealer-3d'?'중고차':id==='hair-panels'?'애견샵':'미용실'
   if(w===390){await p.locator('.gp-bgb')[press]();await p.locator('.gp-industry')[press]()}
   else await p.locator('.gp-direct')[press]()
   await p.fill('#ind',industry)
   const msg=await p.innerText('#as')
   const target=({'헤어숍':'헤어샵','미용실':'헤어샵','사무실':'기업','애견샵':'용품점'})[industry]||industry
   if(!msg.includes(target)&&!['바이크','슈퍼카','세차','중고차'].includes(industry))throw Error('bad match '+msg)
   await p.locator('[data-next]')[press]()
   await p.fill('input[name=shop]','QA Store')
   await p.waitForFunction(()=>document.querySelector('.viewport iframe')?.srcdoc.includes('QA Store'))
   for(const [size,width] of [['pc',1366],['mobile',390]]){
    await p.locator('[data-size='+size+']').click()
    if(await p.locator('.viewport iframe').evaluate(i=>i.offsetWidth)!==width)throw Error('wrong width')
   }
   await p.locator('[data-full]').click()
   await p.waitForSelector('.expanded')
   await p.locator('[data-full]').click()
   const iframe=p.frameLocator('.viewport iframe')
   await iframe.locator('body').waitFor({state:'attached'})
   if(mode){
    const a=iframe.locator(id==='phone-gauge'?'[data-ask-now]:visible':'a[href^="#"]:visible').first()
    if(id==='phone-gauge'){
      await a.waitFor({state:'attached'})
      await a.evaluate(a=>a.click())
      await p.waitForTimeout(650)
      if(!await a.evaluate(a=>{const y=document.querySelector(a.getAttribute("href"))?.getBoundingClientRect()?.top;return Number.isFinite(y)&&y<innerHeight}))throw Error('inquiry scroll')
    }
    if(id!=='phone-gauge'&&await a.count()){await a.evaluate(a=>a.click());await p.waitForTimeout(120)}
    if(p.frames()[1]?.url()!=='about:srcdoc'&&!p.frames()[1]?.url().startsWith('about:srcdoc#'))throw Error('escaped preview '+p.frames()[1]?.url())
    if(!(await iframe.locator('body').innerText()).includes('QA Store'))throw Error('template failed')
   }else{
    await iframe.locator('body').evaluate(()=>new Promise(r=>setTimeout(r,170)))
    if(id==='dealer-3d'){
     await iframe.locator('body.lit').waitFor({state:'attached',timeout:19000})
     await iframe.locator('#goIn').evaluate(b=>b.click())
     console.log('WebGL Hall',w,await iframe.locator('#gl').evaluate(c=>[c.width,c.height]))
    }
    if(await iframe.locator('#starting').count())throw Error('renderer not mounted')
    const profile=await p.locator('.viewport iframe').evaluate(i=>JSON.parse(new DOMParser().parseFromString(i.srcdoc,'text/html').getElementById('gp-payload').textContent).profile)
    if(profile.template!==id||!profile.items||!profile.tagline)throw Error('seed '+id)
    await p.locator('[data-next]')[press]()
    await p.waitForSelector('form[data-action=selfPublish] input[name=shop]')
    if(await p.inputValue('form[data-action=selfPublish] input[name=shop]')!=='QA Store')throw Error('prefill')
    await p.click('[data-expand]');await p.click('[data-device="1366"]');await p.click('[data-device="390"]');await p.click('#sheet [data-close]')
   }
   if(errors.length)console.log('WARN',id,errors.slice(0,3))
   ok++
  }catch(e){console.log('DIAG',await p.evaluate(()=>[document.querySelector('input[name=shop]')?.value,document.querySelector('.viewport iframe')?.srcdoc.slice(0,240),document.querySelector('.toast')?.innerText]));console.log('FAIL',w,id,p.url(),e.message.slice(0,178),errors.slice(0,3));failures++;if(failures>6)throw e}
 }
 console.log('DIRECT PASS',w,ok,'/41')
 
}
await browser.close()
if(failures)throw Error('Failed '+failures)
