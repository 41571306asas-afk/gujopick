const {chromium}=require('playwright-core'), ch=require('@sparticuz/chromium'), fs=require('node:fs'), assert=require('node:assert/strict')
;(async()=>{
const b=await chromium.launch({args:ch.args,executablePath:await ch.executablePath(),headless:true,env:{HOME:'/tmp',PATH:process.env.PATH,LD_LIBRARY_PATH:process.env.LD_LIBRARY_PATH||''}})
try{
const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1,locale:'ko-KR'})
p.setDefaultTimeout(6500)
let html=fs.readFileSync('me.html','utf8'),published,errors=[]
p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
const base='https://gujopick.com'
await p.route('**/*',r=>{
 const u=new URL(r.request().url())
 if(u.pathname==='/me/editor'||u.pathname==='/@testmobile')return r.fulfill({body:u.pathname==='/me/editor'?html:published,contentType:'text/html; charset=utf-8'})
 if(u.pathname==='/api/me')return r.fulfill({json:{login:true}})
 if(u.pathname.endsWith('.js'))return r.fulfill({body:'',contentType:'application/javascript'})
 return r.abort()
})
const c=await p.context().newCDPSession(p)
async function drag(x,y,dx,dy){
for(let i=0;i<=9;i++){await c.send('Input.dispatchTouchEvent',{type:i===0?'touchStart':i===9?'touchEnd':'touchMove',touchPoints:i===9?[]:[{x:x+i*dx/8,y:y+i*dy/8,id:1}]});await p.waitForTimeout(35)}
}

const tap=async s=>{const e=p.locator(s).first();await e.evaluate(n=>n.scrollIntoView({block:'center',inline:'center',behavior:'instant'}));await e.tap();await p.waitForTimeout(120)}
const rect=s=>p.locator(s).first().boundingBox()
await p.goto(base+'/me/editor')
await p.waitForFunction(()=>!document.getElementById('builder').inert)
await tap('#meNav [data-target=design]');await tap('#artOpen')
await tap('#artLibrary button:nth-child(3)')
const dec='#artViewport .artDecal'
let u=await rect(dec)
await drag(u.x+u.width/2,u.y+u.height/2,57,65)
let moved=await rect(dec)
console.log('drag',u,moved)
assert.ok(moved.x-u.x>25&&moved.y-u.y>25,'sticker did not move')
await p.locator('#artSliders [data-key=r]').evaluate(t=>{t.value=22;t.dispatchEvent(new Event('input',{bubbles:true}))})
const file={name:'shape.png',mimeType:'image/png',buffer:Buffer.from(await p.evaluate(()=>{let c=document.createElement('canvas');c.width=c.height=128;let ctx=c.getContext('2d');ctx.fillStyle='#582cee';ctx.fillRect(0,0,128,128);ctx.fillStyle='white';ctx.fillRect(32,32,64,64);return c.toDataURL().split(',')[1]}),'base64')}

async function upload(selector){
 const [fc]=await Promise.all([p.waitForEvent('filechooser'),tap(selector)])
 await fc.setFiles(file);await p.waitForFunction(()=>!document.getElementById('artDone').disabled);await p.waitForTimeout(350)
}
await upload('#artBgFile')
const bg='#artViewport .artBack'
const view=await rect('#artViewport'),old=await rect(bg)
await drag(view.x+80,view.y+115,46,65)
const after=await rect(bg)
console.log('bg',old,after)
assert.ok(after.x-old.x>20&&after.y-old.y>22,'background did not move')
await tap('#artScroll')
assert.equal(await p.locator('#artScroll').getAttribute('aria-pressed'),'true')
assert.equal(await p.locator('#artViewport .site').evaluate(el=>getComputedStyle(el).touchAction),'pan-y')
await tap('#artMove')
await upload('#artFile')
assert.equal(await p.locator(dec).count(),2)
await tap('#artDone')
await tap('#design .meConfig summary')
await p.locator('#brandIcon').setInputFiles(file)
await p.waitForFunction(()=>JSON.parse(localStorage.getItem('gp-me-new-draft')||'{}').doc?.style?.icon)
const doc=await p.evaluate(()=>JSON.parse(localStorage.getItem('gp-me-new-draft')).doc)
assert.equal(doc.style.artwork.stickers.length,2)
assert.equal(doc.style.artwork.stickers[0].r,22)
assert.ok(doc.style.artwork.back.x>50)
assert.ok(doc.style.icon.startsWith('data:image/png;base64,'))
doc.name='모바일 테스트';doc.en='Studio';doc.photo=doc.style.icon
doc.bio='Illustration and covers';doc.blocks=[{id:'b000000000001',kind:'about'}]
published=html.replace('<body>',()=>'<body><script id="gpDocument" type="application/json">'+JSON.stringify(doc)+'</script>')
await p.goto(base+'/@testmobile')
await p.waitForSelector('#meTabIcon',{state:'attached'})
const icon=await p.evaluate(async()=>{const im=new Image();im.src=document.querySelector('#meTabIcon').href;await im.decode();return [im.width,im.height]})
assert.deepEqual(icon,[64,64])
for(const width of [390,320,430]){
 await p.setViewportSize({width,height:844})
 await p.waitForTimeout(160)
 const size=await p.evaluate(()=>[document.documentElement.scrollWidth,innerWidth,document.querySelectorAll('.artDecal').length,document.querySelector('.artShare').getBoundingClientRect().width])
 console.log('mobile',size)
 assert.ok(size[0]<=size[1]&&size[2]===2&&size[3]>=44)
 const shot=await p.screenshot({type:'png'})
 assert.ok(shot.length>1000)
}
assert.deepEqual(errors,[])
console.log('Mobile Chromium touch, background, icon and layout tests passed')
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})