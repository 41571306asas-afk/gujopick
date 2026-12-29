// Browser UI only. Fixture is isolated; SQL ledger is tested independently.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createRequire} from 'node:module'
import {randomUUID} from 'node:crypto'
import {picker,pickerScript} from '../studio/site-commerce-picker.mjs'
if(process.env.VERCEL)throw Error('isolated only')
const {chromium}=createRequire(import.meta.url)('playwright-core')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',args:['--no-sandbox','--disable-gpu']})
const project='PJ-'+randomUUID(),item={id:randomUUID(),label:'실제 테스트 상품',price:12000,available:8,rev:1,options:['검정, M']},other={id:randomUUID(),label:'품절',price:5000,available:0,rev:1}
try{
 const p=await browser.newPage({viewport:{width:390,height:844}}),errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.route('**/*',async r=>{
  const u=new URL(r.request().url())
  if(u.hostname!=='test.invalid')return r.abort()
  if(u.pathname==='/site')return r.fulfill({contentType:'text/html; charset=utf-8',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">'+picker('shop',project,[item,other],'https://test.invalid')+pickerScript('test')})
  if(u.pathname==='/api/checkout'){
   const data=r.request().postDataJSON()
   assert.equal(data.op,'store');assert.equal(data.source,project)
   return r.fulfill({json:{items:[item,other],fee:0,threshold:0}})
  }
  const f='public'+u.pathname
  if(!fs.existsSync(f)||!fs.statSync(f).isFile())return r.fulfill({status:404,body:'missing'})
  return r.fulfill({contentType:u.pathname.endsWith('.js')?'text/javascript':u.pathname.endsWith('.html')?'text/html':'application/octet-stream',body:fs.readFileSync(f)})
 })
 await p.goto('https://test.invalid/site')
 await p.locator('[data-gp-picker] summary').click({timeout:5000})
 assert.equal(await p.locator('[data-gp-product]').count(),1)
 await p.locator('[data-gp-qty]').fill('3')
 await p.getByText('주문서로',{exact:true}).click()
 await p.getByRole('heading',{name:'실제 테스트 상품'}).waitFor()
 assert.equal(await p.locator('#qty input').inputValue(),'3')
 await p.getByText('상품 금액 36,000원',{exact:true}).waitFor()
 await p.getByRole('button',{name:'장바구니 담기',exact:true}).click()
 await p.getByRole('heading',{name:'장바구니',exact:true}).waitFor()
 assert.equal(await p.locator('#goods input').inputValue(),'3')
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 assert.deepEqual(errors,[])
 const incoming=encodeURIComponent(JSON.stringify([{id:item.id,qty:2,choice:'검정, M'}]))
 await p.goto('https://test.invalid/checkout.html?shop='+project+'&nativeCart='+incoming)
 await p.getByRole('heading',{name:'주문 상품 확인'}).waitFor()
 await p.getByRole('button',{name:'선택한 상품으로 주문서 계속'}).click()
 await p.getByRole('heading',{name:'장바구니',exact:true}).waitFor()
 assert.equal(await p.locator('#goods input').inputValue(),'2')
 await p.getByText('검정, M 12,000원',{exact:true}).waitFor()
 const invalid=encodeURIComponent(JSON.stringify([{id:item.id,qty:99,choice:'검정, M'}]))
 await p.goto('https://test.invalid/checkout.html?shop='+project+'&nativeCart='+invalid)
 await p.getByText('선택한 상품, 옵션 또는 재고가 변경되었습니다. 실제 상품을 다시 선택해 주세요.',{exact:true}).waitFor()
 assert.deepEqual(errors,[])
 console.log('PASS native cart exact option, quantity, stale inventory rejection')
 console.log('PASS actual Chromium mobile: catalog item ID + quantity from published selector through checkout and cart; sold-out hidden')
}finally{await browser.close()}
