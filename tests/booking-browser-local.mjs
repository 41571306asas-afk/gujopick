import fs from 'node:fs'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {randomUUID,randomBytes} from 'node:crypto'
if(process.env.VERCEL)throw Error('isolated only')
process.env.GP_TEST_DB=':memory:'
const {chromium}=createRequire(import.meta.url)('playwright-core')
const {change}=await import('../studio/database.mjs')
const {digest}=await import('../studio/workflow.mjs')
const {default:projects}=await import('../api/projects.js')
globalThis.fetch=()=>{throw Error('External calls are prohibited')}
const project='PJ-'+randomUUID()
const user=id=>({id,role:'customer',email:id+'@example.invalid'})
await change(s=>{s.orders.push({kind:'service',receipt:project,uid:'seller',test:true,profile:{shop:'시험'},shop:'예약 시험점',paid:new Date().toISOString(),status:'정식 운영'});return {}})
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',args:['--no-sandbox','--disable-gpu']})
const errors=[]
async function pageFor(id,width,height){
 const ctx=await browser.newContext({viewport:{width,height}})
 const token=randomBytes(32).toString('hex')
 await change(()=>({value:{user:user(id),until:Date.now()+3600000}}),'session-'+digest(token))
 await ctx.addCookies([{name:'__Host-gp-qa',value:token,url:'https://test.invalid/',secure:true,httpOnly:true}])
 await ctx.route('**/*',async route=>{
  const req=route.request(),u=new URL(req.url())
  if(u.hostname!=='test.invalid')return route.abort()
  if(u.pathname==='/api/projects'){
   let code=200,body,headers={}
   const res={setHeader(k,v){headers[k]=v},status(n){code=n;return this},json(x){body=JSON.stringify(x);return this},send(x){body=x;return this},end(){return this}}
   await projects({method:req.method(),body:req.postDataJSON(),headers:{host:u.hostname,origin:u.origin,'content-type':'application/json',cookie:(await req.allHeaders()).cookie},query:{}},res)
   return route.fulfill({status:code,headers:{...headers,'content-type':'application/json'},body})
  }
  const file='public'+u.pathname
  if(!fs.existsSync(file)||!fs.statSync(file).isFile())return route.fulfill({status:404,body:'missing'})
  return route.fulfill({contentType:u.pathname.endsWith('.js')?'text/javascript':u.pathname.endsWith('.html')?'text/html':'application/octet-stream',body:fs.readFileSync(file)})
 })
 const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept())
 return p
}
try{
 const seller=await pageFor('seller',1280,900),buyer=await pageFor('buyer',390,844)
 await seller.goto('https://test.invalid/checkout.html?manageBooking='+project)
 await seller.getByRole('button',{name:'예약 상품 추가'}).click()
 await seller.locator('[name=label]').fill('헤어 커트')
 await seller.locator('[name=price]').fill('30000')
 await seller.locator('[name=enabled]').check()
 await seller.getByRole('button',{name:'저장',exact:true}).click()
 await seller.getByRole('heading',{name:'헤어 커트'}).waitFor()
 const date=new Date(Date.now()+3*86400000).toISOString().slice(0,10)
 const {bookingAction}=await import('../studio/booking.mjs'),{picker,pickerScript}=await import('../studio/site-commerce-picker.mjs')
 const state=await bookingAction(user('seller'),{action:'booking.list',project})
 await buyer.route('https://test.invalid/test-selected',route=>route.fulfill({contentType:'text/html; charset=utf-8',body:picker('booking',project,state.services,'https://test.invalid')+pickerScript('test')}))
 await buyer.goto('https://test.invalid/test-selected')
 await buyer.locator('[data-gp-picker] summary').click({timeout:5000})
 await buyer.locator('[data-gp-date]').fill(date)
 await buyer.locator('[data-gp-time]').fill('10:00')
 await buyer.getByText('일정 확인 및 예약',{exact:true}).click()
 await buyer.locator('[name=time] option[value="10:00"]').waitFor({state:'attached'})
 await buyer.waitForFunction(()=>document.querySelector('[name=time]').value==='10:00')
 assert.equal(await buyer.locator('[name=date]').inputValue(),date)
 await buyer.locator('[name=contact]').fill('test@example.invalid')
 await buyer.locator('[name=consent]').check()
 await buyer.getByRole('button',{name:'예약 요청',exact:true}).click()
 await buyer.getByText('헤어 커트 · 예약 요청',{exact:true}).waitFor()
 await buyer.getByRole('button',{name:'결제 예정 내역 확인'}).click()
 await buyer.getByText('헤어 커트 · '+date+' 10:00 · 30,000원 · 카드 결제 준비 중',{exact:true}).waitFor()
 await seller.reload()
 await seller.getByRole('button',{name:'확정',exact:true}).click()
 await seller.getByText('헤어 커트 · 확정',{exact:true}).waitFor()
 await buyer.reload()
 await buyer.getByText('헤어 커트 · 확정',{exact:true}).waitFor()
 assert(await buyer.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await buyer.getByRole('button',{name:'취소',exact:true}).click()
 await buyer.getByText('헤어 커트 · 취소',{exact:true}).waitFor()
 assert.deepEqual(errors,[])
 console.log('PASS real Chromium seller desktop / buyer mobile booking create, select, submit, confirm, cancel with actual isolated API')
}finally{await browser.close()}
