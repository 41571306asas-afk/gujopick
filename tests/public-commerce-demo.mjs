import assert from 'node:assert/strict'
import fs from 'node:fs'
import {randomUUID} from 'node:crypto'
import {createRequire} from 'node:module'
process.env.GP_TEST_DB=':memory:'
const {demoShopAction, demoBookingAction,purgePublicDemo}=await import('../studio/public-demo.mjs')
const {products,services,DEMO_SHOP,DEMO_STAY}=await import('../studio/demo-catalog.mjs')
const {read}=await import('../studio/database.mjs')
const {original,originals}=await import('../studio/site/originals.mjs')
const {composeOrig}=await import('../studio/site/orig-model.mjs')
const {render}=await import('../studio/site/orig-render.mjs')
const {buildPublicDemo}=await import('../studio/public-demo-pages.mjs')
const checkoutHandler=(await import('../api/checkout.js')).default,projectsHandler=(await import('../api/projects.js')).default
const token='a'.repeat(64),base={source:DEMO_SHOP,channel:'shop',demoToken:token},bbase={project:DEMO_STAY,demoToken:token}
const p=products[0],items=[{id:p.id,qty:2,choice:p.options[0]}],q=await demoShopAction({...base,op:'quote',items}),key=randomUUID(),req={...base,op:'request',items,key,amount:q.amount,expected:q.lines,consent:true}
const first=await demoShopAction(req);assert.equal((await demoShopAction(req)).id,first.id)
assert.equal((await demoShopAction({...base,op:'store'})).items[0].available,8)
await assert.rejects(demoShopAction({...req,key:randomUUID(),amount:1}))
const other={...base,demoToken:'b'.repeat(64)};assert.equal((await demoShopAction({...other,op:'demoList'})).orders.length,0)
assert.equal((await demoShopAction({...other,op:'store'})).items[0].available,10)
const date=new Date(Date.now()+7*86400000).toISOString().slice(0,10),end=new Date(Date.now()+8*86400000).toISOString().slice(0,10),bk={...bbase,service:services[0].id,date,end}
const quote=await demoBookingAction({...bk,action:'booking.quote'});assert.equal(quote.amount,180000)
const booking=await demoBookingAction({...bk,action:'booking.request',amount:quote.amount,key:randomUUID(),consent:true,contact:'SHOULD NOT STORE'})
assert(!booking.reservation.contact);assert.equal((await demoBookingAction({...bk,action:'booking.quote'})).available,0)
assert.equal((await demoShopAction({...base,op:'demoList'})).bookings[0].id,booking.reservation.id)
assert.equal((await read()).value.orders.length,0)
await purgePublicDemo(Date.now()+86400001);assert.equal((await demoShopAction({...base,op:'demoList'})).orders.length,0)
let count=0
for(const x of originals()){const t=original(x.id);if(!t)continue;const page=render(t,composeOrig(t),{powered:true,sample:true});assert.equal((page.match(/data-gp-powered/g)||[]).length,1,x.id);count++}
console.log('PASS isolated persistent order/booking, idempotency, stock, quote validation, visitor isolation, expiry, '+count+' template footers')
buildPublicDemo()
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright-core')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',args:['--no-sandbox','--disable-gpu']})
try{
 const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.route('**/*',async r=>{
  const u=new URL(r.request().url())
  if(u.origin!=='https://test.invalid')return r.abort()
  if(u.pathname.startsWith('/api/')){
   let status=200,json;await (u.pathname==='/api/checkout'?checkoutHandler:projectsHandler)({method:'POST',headers:{origin:u.origin,host:u.host,'content-type':'application/json'},body:r.request().postDataJSON()},{setHeader(){},status(n){status=n;return this},json(d){json=d;return this}});return r.fulfill({status,json})
  }
  const f=['public','../gujo-native-commerce/public'].map(root=>root+u.pathname).find(x=>fs.existsSync(x)&&fs.statSync(x).isFile())
  if(!f)return r.abort()
  return r.fulfill({path:f,contentType:/\.m?js$/.test(f)?'application/javascript':f.endsWith('.html')?'text/html; charset=utf-8':f.endsWith('.webp')?'image/webp':undefined})
 })
 await page.goto('https://test.invalid/wear/commerce-demo.html#/p/0',{waitUntil:'domcontentloaded'})
 await page.locator('.sh-by [data-n]').waitFor();await page.locator('.sh-op [data-z]').first().click({force:true});await page.locator('.sh-by [data-n]').click({force:true})
 await page.waitForURL('**/checkout.html?**')
 await page.getByRole('button',{name:'선택한 상품으로 주문서 계속'}).click()
 await page.getByRole('button',{name:'주문서 확인',exact:true}).click()
 await page.locator('#agree').check();await page.getByRole('button',{name:'주문 요청 보내기'}).click()
 await page.getByRole('heading',{name:'주문 요청을 접수했어요'}).waitFor()
 await page.goto('https://test.invalid/checkout.html?demoHistory=1');await page.getByText(/접수번호 DEMO-/).waitFor()
 await page.goto('https://test.invalid/pension/commerce-demo.html',{waitUntil:'domcontentloaded'})
 await page.locator('#checkin').fill(date);await page.locator('#checkout').fill(end)
 await page.locator('.book-submit').press('Enter');await page.waitForURL('**/checkout.html?**')
 await page.locator('[name=consent]').check();await page.getByRole('button',{name:'예약 요청',exact:true}).click()
 await page.getByText(/예약번호 /).waitFor()
 await page.goto('https://test.invalid/checkout.html?demoHistory=1');await page.getByText(/접수번호 DEMO-/).waitFor();await page.getByText(/접수번호 [a-f0-9]{8}-/).waitFor()
 console.log('PASS native shop purchase and stay calendar through real isolated API, receipt reload; browser errors:',errors)
 assert.deepEqual(errors,[])
}finally{await browser.close()}
