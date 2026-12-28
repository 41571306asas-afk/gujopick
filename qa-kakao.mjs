import assert from 'node:assert/strict'
import handler from './api/kakao.js'
import {chromium} from 'playwright-core'
import fs from 'node:fs'
process.env.VERCEL_ENV='production'
const prod=process.env.LIVE==='yes'
const origin='https://gujopick.com'
async function call(method,body={},query={},cookie='',site=origin){
 const res={headers:{},code:200,setHeader(k,v){this.headers[k]=v},status(n){this.code=n;return this},json(o){this.data=o},end(){}}
 await handler({headers:{host:'gujopick.com',origin:site,cookie,'content-type':'application/json'},body,method,query},res)
 return res
}
const check=await call('GET',{},{status:'1'})
assert.equal(typeof check.data.enabled,'boolean')
console.log('unconfigured provider hidden',check.code)
const real=global.fetch
let last,fixture
global.fetch=async (url,opts)=>{
 last=JSON.parse(opts.body)
 return Response.json(last.intent==='start'?{url:'https://kauth.kakao.com/oauth/authorize?state='+last.state}:fixture)
}
assert.equal((await call('POST',{intent:'login'},{},'','https://other.invalid')).code,403)
assert.equal((await call('POST',{intent:'link'})).code,400)
const start=await call('POST',{intent:'login'})
const state=new URL(start.data.url).searchParams.get('state')
const cookie=start.headers['Set-Cookie'][0].split(';')[0]
assert.equal((await call('GET',{},{state:'bad',code:'x'},cookie)).headers.Location,'/?kakao=state#/login')
assert.match((await call('GET',{},{state,error:'access_denied'},cookie)).headers.Location,/cancel/)
fixture={session:'a'.repeat(64)}
const signed=await call('GET',{},{state,code:'example'},cookie)
assert.equal(signed.headers.Location,'/#/mypage')
assert(signed.headers['Set-Cookie'].some(x=>x.startsWith('__Host-gp=')&&x.includes('Secure; HttpOnly; SameSite=Lax')))
fixture={ticket:'b'.repeat(64)}
const reg=await call('GET',{},{state,code:'example'},cookie)
assert.equal(reg.headers.Location,'/?kakao=signup#/signup')
assert.equal((await call('POST',{intent:'signup'})).code,400)
fixture={session:'c'.repeat(64)}
assert.equal((await call('POST',{intent:'signup',agree:true},{},reg.headers['Set-Cookie'][1].split(';')[0])).data.success,true)
const sid='__Host-gp='+'9'.repeat(64)
const link=await call('POST',{intent:'link'},{},sid)
const l=new URL(link.data.url).searchParams.get('state'),lc=link.headers['Set-Cookie'][0].split(';')[0]
fixture={linked:true}
assert.equal((await call('GET',{},{state:l,code:'test'},lc)).headers.Location,'/?kakao=state#/login')
assert.equal((await call('GET',{},{state:l,code:'test'},lc+'; '+sid)).headers.Location,'/?kakao=linked#/mypage')
global.fetch=real
console.log('OAuth simulated callback, rejection, enrollment, link tests passed')
const browser=await chromium.launch({channel:'chrome'})
try{
 for(const width of [1440,390]){
 const page=await browser.newPage({viewport:{width,height:900}})
 page.setDefaultTimeout(11000)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message.slice(0,120)))
 if(!prod)await page.route('https://gujopick.com/**',async route=>{
 const url=new URL(route.request().url())
 if(url.pathname.startsWith('/api/'))return route.continue()
 let file='public'+(url.pathname==='/'?'/index.html':url.pathname)
 if(fs.existsSync(file)&&fs.statSync(file).isFile())return route.fulfill({path:file})
 return route.continue()
 })
 if(!prod)await page.route('**/api/kakao?status=1',r=>r.fulfill({json:{enabled:true,pending:true}}))
 await page.goto(origin+'/#/login',{waitUntil:'domcontentloaded'})
 await page.waitForSelector('form.gp-join input[type=email]')
 await page.waitForSelector('gp-kakao',{state:'attached'})
 if(prod){
 const config=await page.evaluate(()=>fetch('/api/kakao?status=1').then(r=>r.json()))
 assert.equal(typeof config.enabled,'boolean');console.log('provider enabled',config.enabled);if(config.enabled)await page.locator('gp-kakao button').first().waitFor();else assert.equal(await page.locator('gp-kakao button').count(),0)
 }else{
 await page.getByRole('button',{name:'카카오 로그인'}).first().waitFor()
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
 }
 await page.locator('form.gp-join input[type=email]').fill('demo@example.invalid')
 await page.locator('form.gp-join [type=submit]').click()
 await page.waitForSelector('form.gp-join input[type=password]')
 await page.goto(origin+'/?'+(prod?'test=signup':'kakao=signup')+'#/signup',{waitUntil:'domcontentloaded'})
 await page.waitForSelector('form.gp-join input[type=email]')
 if(!prod){await page.waitForSelector('dialog.gp-k-join[open]');await page.locator('dialog button[type=button]').click();await page.getByRole('button',{name:'카카오 로그인'}).first().waitFor()}
 assert.deepEqual(errors,[])
 if(prod){
 await page.locator('gp-kakao button').first().waitFor()
 await page.goto(origin+'/#/login',{waitUntil:'domcontentloaded'})
 let valid=false
 page.on('response',r=>{
 const u=new URL(r.url())
 if(u.hostname==='gujopick.com'&&u.pathname==='/api/kakao'&&r.request().method()==='POST') console.log('start status',width,r.status())
 if(u.hostname==='kauth.kakao.com'&&u.pathname==='/oauth/authorize'){
 valid=u.searchParams.get('redirect_uri')===origin+'/api/kakao'&&!!u.searchParams.get('state')&&!!u.searchParams.get('client_id')
 console.log('authorize',width,r.status(),'params valid',valid)
 }
 })
 try{
 await page.getByRole('button',{name:'카카오 로그인'}).first().click({noWaitAfter:true})
 await page.waitForURL(u=>u.hostname==='accounts.kakao.com',{waitUntil:'domcontentloaded',timeout:15000}).catch(()=>{})
 const visible=await page.locator('input[type=password]').first().isVisible().catch(()=>false)||await page.locator('input[type=password]').first().waitFor({timeout:5000}).then(()=>true,()=>false)
 const host=new URL(page.url()).hostname
 const koe=(await page.locator('body').innerText().catch(()=>'')).match(/KOE[0-9]+/)?.[0]
 console.log('Kakao result',width,host,'password field',visible,'error',koe||'none')
 if(!valid||!visible||host!=='accounts.kakao.com')process.exitCode=1
 }catch{console.log('login navigation failed',width);process.exitCode=1}
 }
 
 console.log('passed',width,prod?'live':'built site with mock configuration')
 await page.close()
 }
}finally{await browser.close()}