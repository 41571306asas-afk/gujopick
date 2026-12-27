import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createRequire} from 'node:module'
import {resolve,extname} from 'node:path'
import {packages,latest} from './templates/registry.mjs'
if(process.env.VERCEL_ENV!=='preview')throw Error('QA preview only')
const dir='/tmp/gp-qa'
execFileSync('npm',['install','--prefix',dir,'--ignore-scripts','--no-audit','--no-fund','playwright-core@1.49.1'],{stdio:'inherit',env:{PATH:process.env.PATH,HOME:'/tmp'}})
const req=createRequire(dir+'/index.js'),chromium={args:['--no-sandbox'],executablePath:()=>'/usr/bin/google-chrome'}
const browser=await req('playwright-core').chromium.launch({args:[...chromium.args,'--disable-gpu'],executablePath:await chromium.executablePath(),env:{HOME:'/tmp',PATH:process.env.PATH,LD_LIBRARY_PATH:process.env.LD_LIBRARY_PATH||''}})
const pages=[]
for(const path of fs.readdirSync('public',{recursive:true})){
 if(!path.endsWith('.html'))continue
 const id=fs.readFileSync('public/'+path,'utf8').match(/<body[^>]* data-gp-(?:sample|demo)="([^"]+)"/)?.[1]
 if(id)pages.push([path,id])
}
console.log('SAMPLES',pages.length)
if(new Set(pages.map(p=>p[1])).size!==41)throw Error('41 required')
for(let i=0;i<36;i++){
 const page=await fetch('https://gujopick.com/maker.html',{cache:'no-store'})
 if((await page.text()).includes('industry42'))break
 if(i===35)throw Error('waiting for release')
 await new Promise(r=>setTimeout(r,5000))
}
let failures=0
for(const w of [390]){
const ctx=await browser.newContext({isMobile:w===390,hasTouch:w===390})
const resources=new Map()
await ctx.route('**/*',async r=>{
 const a=r.request(),u=new URL(a.url())
 if(u.hostname!=='gujopick.com'||a.method()!=='GET'||u.pathname.startsWith('/api/')||!['document','script','stylesheet'].includes(a.resourceType()))return r.abort()
 try{
 const key=u.pathname+u.search
 if(!resources.has(key))resources.set(key,r.fetch({timeout:18000,maxRedirects:0}))
 const response=await resources.get(key)
 if(!response.ok()){failures++;console.log('HTTP',response.status(),u.pathname)}
 await r.fulfill({response})
 }catch{await r.abort().catch(()=>{})}
})
 const p=await ctx.newPage()

 await p.setViewportSize({width:w,height:860})
 p.setDefaultTimeout(8000)
 let errors=[]
 p.on('pageerror',e=>errors.push(e.message.slice(0,95)))
 let ok=0
 for(const [path,id] of pages){
  errors=[]
  try{
   await p.goto('https://gujopick.com/'+path.replace(/index\.html$/,''),{waitUntil:'domcontentloaded'})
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
   if(path.startsWith('sites/')){
    await p.locator('.gp-bgb')[press]()
    const link=p.locator('.gp-industry')
    await link.waitFor({state:'visible'})
    await link[press]()
    await p.waitForSelector('#ind')
    if(await p.inputValue('#ind')||!(await p.innerText('h1')).includes('어떤 업종'))throw Error('industry picker')
    await p.goto('https://gujopick.com/'+path.replace(/index\.html$/,''),{waitUntil:'domcontentloaded'})
   }
   await p.locator('.gp-direct')[press]()
   if(path.startsWith('wear/')){
    await p.waitForSelector('#sel',{state:'attached'})
    const shop=path.split('/').pop().split('.')[0]
    if(await p.inputValue('#sel')!==shop)throw Error('wear id')
    await p.waitForFunction(shop=>document.querySelector('#fr')?.src.includes('/'+shop+'.html'),shop)
    await p.waitForFunction(()=>!!window.GPEDIT?.base)
    await p.click('[data-t=shop]')
    await p.fill('[data-p=name]','QA Store')
    await p.waitForFunction(()=>window.GPEDIT.draft.name==='QA Store')
   }else if(path.startsWith('sites/')){
    const key=id.split('-')[1],title=packages[key+'@'+latest[key]].manifest.title
    await p.fill('#ind','중고노트북매입')
    await p.locator('[data-next]')[press]()
    await p.fill('input[name=shop]','QA Store')
    if(await p.innerText('form strong')!==title)throw Error('site id')
    await p.waitForFunction(()=>document.querySelector('form iframe')?.srcdoc.includes('QA Store'))
    const html=await p.locator('form iframe').getAttribute('srcdoc')
    const doc=await p.evaluate(()=>new DOMParser().parseFromString(document.querySelector('form iframe').srcdoc,'text/html').body.innerText)
    if(!doc.includes('매입')||!doc.includes('노트북'))throw Error('Missing industry copy')
    console.log('AUTO',id,w)
    if(!html.includes('노트북')||!html.includes('매입')||!html.includes('macbook')||html.includes('헤어샵'))throw Error('industry content '+[html.includes('노트북'),html.includes('매입'),html.includes('macbook'),html.includes('헤어샵')])
   }else{
    const f='form[data-action=selfPublish]'
    await p.fill(f+' input[name=shop]','QA Store')
    if(await p.inputValue(f+' select[name=template]')!==id)throw Error('legacy id')
    await p.waitForFunction(id=>{const s=document.querySelector('.builder iframe')?.srcdoc;return s?.includes('QA Store')&&s.includes('"template":"'+id+'"')},id)
   }
   ok++
  }catch(e){console.log('FAIL',w,id,p.url(),e.message.slice(0,178),errors.slice(0,3));failures++;if(failures>2)throw e}
 }
 console.log('DIRECT PASS',w,ok,'/41')
 
}
await browser.close()
if(failures)throw Error('Failed '+failures)
