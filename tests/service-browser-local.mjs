import fs from 'node:fs'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright-core')
import {entries,hosts} from '../studio/service-domains.mjs'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',args:['--no-sandbox','--disable-gpu']})
const results=[]
try{
 const ctx=await browser.newContext({viewport:{width:390,height:844}})
 const hits=[]
 await ctx.addCookies([{name:'__Host-gp',value:'synthetic-session',url:'https://gujo.me/',secure:true,httpOnly:true,sameSite:'Lax'}])
 await ctx.route('**/*',async r=>{
  const req=r.request(),u=new URL(req.url()),host=u.hostname,path=u.pathname
  if(!['gujo.me',...hosts].includes(host))return r.abort()
  if(path.startsWith('/api/')){
   hits.push({host,path,method:req.method(),headers:await req.allHeaders()})
   const origin=req.headers().origin
   const h={'content-type':'application/json',...(origin?{'access-control-allow-origin':origin,'access-control-allow-credentials':'true','access-control-allow-methods':'GET, POST, OPTIONS','access-control-allow-headers':'Content-Type'}:{})}
   return r.fulfill({status:req.method()==='OPTIONS'?204:200,headers:h,body:JSON.stringify({user:null,ready:false,available:true})})
  }
  const n=host.split('.')[0],p=path==='/'?(entries[n]?.file||'/index.html'):path==='/me/editor'||path==='/me/dashboard'?'/me.html':path
  let file='public'+p
  if(!fs.existsSync(file)&&fs.existsSync(file+'.html'))file+='.html'
  if(!fs.existsSync(file)||!fs.statSync(file).isFile())return r.fulfill({status:404,body:'Not found'})
  if(['image','media','font'].includes(req.resourceType()))return r.abort()
  const type={html:'text/html',js:'text/javascript',mjs:'text/javascript',css:'text/css',json:'application/json'}[file.split('.').at(-1)]||'application/octet-stream'
  return r.fulfill({status:200,contentType:type,body:fs.readFileSync(file)})
 })
 const page=await ctx.newPage()
 for(const n of ['me','ad','photo','shop','dm','admin']){
  const errors=[];const err=e=>errors.push(e.message);page.on('pageerror',err)
  await page.goto('https://'+n+'.gujo.me/',{waitUntil:'domcontentloaded'})
  await page.waitForTimeout(500)
  const state=await page.evaluate(()=>({url:location.href,title:document.title,canonical:document.querySelector('link[rel=canonical]')?.href,h:document.body.innerText.trim().length,w:document.body.scrollWidth}))
  assert.equal(new URL(state.url).hostname,n+'.gujo.me');assert(state.h>10,n+' has no rendered content')
  if(n!=='admin')assert.equal(state.canonical,'https://'+n+'.gujo.me/')
  page.off('pageerror',err);results.push({n,...state,errors})
 }
 await page.goto('https://me.gujo.me/me/editor',{waitUntil:'domcontentloaded'})
 const before=hits.length
 await page.evaluate(()=>fetch('/api/account',{method:'POST',headers:{'Content-Type':'application/json'},body:'{"op":"getViewerAccess"}',credentials:'same-origin'}).then(r=>r.json()))
 assert(hits.slice(before).some(h=>h.host==='gujo.me'&&h.path==='/api/account'&&h.headers.cookie?.includes('__Host-gp=synthetic-session')))
 const before2=hits.length
 await page.evaluate(()=>fetch('/api/booth',{method:'POST',headers:{'Content-Type':'application/json'},body:'{"op":"activity"}',credentials:'omit'}).then(r=>r.json()))
 assert(hits.slice(before2).some(h=>h.host==='gujo.me'&&h.path==='/api/booth'&&!h.headers.cookie))
 console.log(JSON.stringify(results,null,2))
 assert(!results.some(x=>x.errors.length),JSON.stringify(results.filter(x=>x.errors.length)))
 console.log('PASS rendered service roots and actual browser host-only cookie forwarding with synthetic API')
}finally{await browser.close()}
