import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createRequire} from 'node:module'
import {randomUUID} from 'node:crypto'
import {original} from '../studio/site/originals.mjs'
import {composeOrig} from '../studio/site/orig-model.mjs'
import {render} from '../studio/site/orig-render.mjs'
import {catalog} from '../studio/site/catalog.mjs'
import {compose} from '../studio/site/model.mjs'
import {renderPage} from '../studio/site/render.mjs'
import {packages,latest,styles,industries,media} from '../templates/registry.mjs'
import {picker,pickerScript} from '../studio/site-commerce-picker.mjs'
process.env.GP_TEST_DB=':memory:'
if(process.env.VERCEL)throw Error('isolated only')
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright-core')
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',args:['--no-sandbox','--disable-gpu']})
const project='PJ-'+randomUUID(),rows=(await catalog()).filter(x=>x.engine===2&&(!process.env.QA_FILTER||new RegExp(process.env.QA_FILTER).test(x.id))),results=[]
const origin='https://test.invalid',assetDir=process.env.QA_ASSET_DIR||'public'
const finals=['.book-submit','#mBtn','.submit','#bookBtn','#reserveBtn','#bbBtn','.submit-btn','.submit-btn','#bookSubmit','#sheetSubmit']
try{
 for(let i=0;i<rows.length;i+=4)await Promise.all(rows.slice(i,i+4).map(async r=>{
  const p=await browser.newPage({viewport:{width:390,height:844}});let html,doc,t,label='',item,service,errors=[],choice='크림, M',stage='render'
  const isP=/^pension-/.test(r.id),wear=/^(fashion|wear-)/.test(r.id)
  const renderSite=tail=>r.source==='orig'?render(t,doc,{nonce:'qa',lead:'/lead',image:()=>'',sample:true,tail}):renderPage(doc,{css:styles[doc.tpl.style],media,paid:true,nonce:'qa',lead:'/lead',image:()=>''}).replace('</body>',tail+'</body>')
  try{
   if(r.source==='orig'){t=original(r.id);doc=composeOrig(t,{info:{shop:'시험 업체'}});label=isP?t.l.ROOMS.rows[0].name:wear?t.l['STORE.items'].rows[0].n:''}
   else{doc=compose(packages[r.id+'@'+latest[r.id]],industries[0],{info:{shop:'시험 업체'}});label=doc.data.items[0]?.name}
   html=renderSite('')
   await p.route('**/*',async q=>{
    const u=new URL(q.request().url());if(u.origin!==origin)return q.abort()
    if(u.pathname==='/site')return q.fulfill({contentType:'text/html',body:html})
    if(u.pathname==='/checkout.html')return q.fulfill({contentType:'text/html',body:'<h1>canonical checkout</h1>'})
    const f=assetDir+u.pathname;return /\.m?js$/.test(u.pathname)&&fs.existsSync(f)?q.fulfill({path:f,contentType:'application/javascript'}):q.abort()
   })
   await p.goto(origin+'/site',{waitUntil:'domcontentloaded'});await p.waitForTimeout(300)
   // Select a real rendered native card label, not a manufactured demo DOM.
   if(wear){
    await p.goto(origin+'/site#/p/0',{waitUntil:'domcontentloaded'});await p.locator('.sh-by [data-n]').waitFor({timeout:5000})
    const color=(await p.locator('[data-v="0"]').first().innerText()).trim(),sizes=p.locator('.sh-op [data-z]')
    choice=color+', '+(await sizes.count()?await sizes.first().getAttribute('data-z'):t.l['STORE.items'].rows[0].o)
   }
   if(r.id==='supercar')label=await p.locator('#fModel option').first().innerText()
   if(r.id==='bike')label=(await p.locator('#f-bike option').first().innerText()).replace(/, [^,]+만 원$/,'')
   if(r.id==='detailing')label=await p.locator('#service option').first().innerText()
   if(!label)label=await p.evaluate(()=>[...document.querySelectorAll('h3,h4,h5,strong,b,[class*="name"],[class*="Name"],h2')].filter(x=>!x.closest('nav,header,footer,button,a')&&x.getClientRects().length).map(x=>(x.innerText||'').trim()).find(x=>x.length>2&&x.length<35)||'등록한 실제 상품')
   item={id:randomUUID(),label,price:12345,available:5,options:[choice]}
   service={id:randomUUID(),label,enabled:true,kind:isP||r.id==='stay'?'stay':'appointment',price:23456}
   html=renderSite(picker('shop',project,[item],origin)+picker('booking',project,[service],origin)+pickerScript('qa',r.id))
   p.on('pageerror',e=>errors.push(e.message));await p.goto(origin+'/site',{waitUntil:'domcontentloaded'});await p.waitForTimeout(350)
   assert(await p.evaluate(()=>typeof window.$gpCommerce?.cart==='function'),'adapter boot')
   if(r.id==='bike'){await p.goto(origin+'/site#stock',{waitUntil:'domcontentloaded'});await p.waitForTimeout(900)}
   let mode='picker fallback'
   // Exact card links can be both product and reservation. Click actual native card
   // link, and separately verify the other destination with the shared selector.
   const native=p.locator('[data-gp-native-kind=shop],[data-gp-native-bound=shop],[data-gp-catalog-kind=shop]').first()
   if(await native.count()&&r.id!=='bike'){stage='card'
    const direct=await native.getAttribute('data-gp-catalog-kind');await native.press('Enter',{timeout:5000});await p.waitForURL('**/checkout.html?**',{timeout:7000});assert.equal(new URL(p.url()).searchParams.get('item'),item.id);mode=direct?'inline real catalog':'native card';await p.goto(origin+'/site',{waitUntil:'domcontentloaded'})
   }
   if(r.id==='bike'){await p.goto(origin+'/site#ask',{waitUntil:'domcontentloaded'});await p.locator('[data-gp-bike-product]').click({force:true});await p.waitForURL('**/checkout.html?**',{timeout:5000});assert.equal(new URL(p.url()).searchParams.get('item'),item.id);mode='native bike product';await p.goto(origin+'/site',{waitUntil:'domcontentloaded'})}
   if(isP){
    const ix=Number(r.id.slice(-2))-1
    if(ix===9){await p.locator('#floatBook').click({force:true});await p.waitForTimeout(700)}
    if(ix===0){await p.locator('#guestName').fill('시험');await p.locator('#guestPhone').fill('01000000000')}
    const b=p.locator(finals[ix]).first();await b.scrollIntoViewIfNeeded({timeout:5000});await b.press('Enter',{timeout:5000})
    await p.waitForURL('**/checkout.html?**',{timeout:5000})
    const u=new URL(p.url());assert.equal(u.searchParams.get('service'),service.id);assert.match(u.searchParams.get('date'),/^\d{4}-\d{2}-\d{2}$/);assert(u.searchParams.get('end')>u.searchParams.get('date'));mode='native calendar';await p.goto(origin+'/site',{waitUntil:'domcontentloaded'})
   }else if(wear){
    await p.goto(origin+'/site#/p/0',{waitUntil:'domcontentloaded'})
    const sizes=p.locator('.sh-op [data-z]');if(await sizes.count())await sizes.first().click({force:true})
    await p.locator('.sh-by [data-n]').click({force:true})
    await p.waitForURL('**/checkout.html?**',{timeout:5000})
    assert.deepEqual(JSON.parse(new URL(p.url()).searchParams.get('nativeCart')),[{id:item.id,qty:1,choice}]);mode+=' + native buy button';await p.goto(origin+'/site',{waitUntil:'domcontentloaded'})
   }else if(['supercar','bike','detailing','stay'].includes(r.id)){stage='native booking'
    const future=new Date(Date.now()+7*86400000).toISOString().slice(0,10)
    if(r.id==='supercar'){
     await p.locator('#fName').fill('시험');await p.locator('#fPhone').fill('01000000000');await p.locator('#fDate').fill(future)
     await p.locator('#applyForm button[type=submit]').press('Enter')
    }else if(r.id==='bike'){
     await p.goto(origin+'/site#ask',{waitUntil:'domcontentloaded'})
     await p.locator('#kind button').nth(1).click({force:true});await p.locator('#f-tel').fill('01000000000')

     await p.locator('#send').click({force:true})
    }else if(r.id==='detailing'){
     await p.locator('#service').selectOption({index:0});const day=new Date(Date.now()+2*86400000);while([0,1].includes(day.getUTCDay()))day.setUTCDate(day.getUTCDate()+1)
     await p.locator('#book input[type=date]').fill(day.toISOString().slice(0,10));await p.locator('#time').selectOption({index:1})
     await p.locator('#book button.cta').click({force:true})
    }else{
     await p.locator('#cal button:not([disabled])').first().press('Enter');await p.locator('#send').click({force:true})
    }
    await p.waitForURL('**/checkout.html?**',{timeout:5000});const u=new URL(p.url())
    assert.equal(u.searchParams.get('service'),service.id);assert.match(u.searchParams.get('date'),/^\d{4}-\d{2}-\d{2}$/)
    if(r.id!=='stay')assert.match(u.searchParams.get('time'),/^\d{2}:\d{2}$/)
    mode+=' + native booking';await p.goto(origin+'/site',{waitUntil:'domcontentloaded'})
   }
   await p.locator('[data-gp-picker=booking] summary').click({force:true});await p.locator('[data-gp-service]').click({force:true});await p.waitForURL('**/checkout.html?**',{timeout:5000});assert.equal(new URL(p.url()).searchParams.get('service'),service.id)
   results.push({id:r.id,mode,errors:errors.slice(0,2)});console.log('PASS',r.id,mode,errors.length?'page errors '+errors.slice(0,2).join('; '):'')
  }catch(e){results.push({id:r.id,fail:e.message,errors});console.log('FAIL',r.id,stage,e.message.slice(0,180),errors.slice(0,2),await p.evaluate(()=>({url:location.href,pickers:[...document.querySelectorAll('[data-gp-picker]')].map(x=>[x.open,x.innerText.slice(0,250)]),values:[...document.querySelectorAll('form input,form select')].map(x=>[x.id,x.value,x.validity.valid]).slice(-12),summary:document.querySelector('#sum,#bookingSummary')?.innerText})).catch(()=>null))}
  finally{await p.close();fs.writeFileSync('/tmp/native-commerce-results.json',JSON.stringify(results,null,2))}
 }))
 assert.equal(results.filter(x=>x.fail).length,0)
 console.log('PASS',results.length,'templates')
}finally{await browser.close()}
