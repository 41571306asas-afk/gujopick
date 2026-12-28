import fs from 'node:fs'
import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
const h=fs.readFileSync('me.html','utf8')
const slice=(a,b)=>{const i=h.indexOf(a),j=h.indexOf(b,i);assert(i>=0&&j>i);return h.slice(i,j)}
new Function(slice('<script>','</script><script defer').slice(8))
const code="const bizProducts=['goods','digital','vod','tip'];"+slice('const bizWon=', 'function share(url)')+slice('function bizHref','function bizCheckout')+slice('function cxDownload','let cxClock')
const {document}=parseHTML('<html><body><div id="dialogContent"></div><div id="error"></div></body></html>')
const $=id=>id==='modal'?{close(){}}:document.getElementById(id)
let saved,changed=false,ics
const modal=(_,html)=>{$('dialogContent').innerHTML=html}
const api=async(op,{h,d})=>{assert.equal(op,'fulfill');assert.equal(h,'demo');saved=d;return {shipping:{...d,rev:d.rev+1}}}
const url=class extends URL{static createObjectURL(blob){ics=blob;return 'blob:test'}}
const {billDraft,shippingText,calendarDownload,shipmentPanel,billPanel}=new Function('document','$','api','modal','esc','URL','setTimeout','blocks','bizMail',code+';return {billDraft,shippingText,calendarDownload,shipmentPanel,billPanel}')(document,$,api,modal,String,url,()=>{},[],()=>false)
assert.match(billDraft('정상','12500','https://example.org/pay'),/12,500/)
for(const link of ['http://example.org','javascript:alert(1)','https://user:pass@example.org',''])assert.throws(()=>billDraft('qa','30',link))
for(const n of ['0','1.5','-1','1000000000',''])assert.throws(()=>billDraft('qa',n,'https://example.org'))
assert.equal(shippingText(null),'')
assert.equal(shippingText({state:'sent',carrier:'qa',tracking:'001'}),'배송 중 · qa · 001')
const row={id:'abc',label:'상품',amount:1000}
billPanel(row)
assert.equal(String($('billTotal').value),'1000')
$('billLink').value='https://example.org'
$('billNext').onclick()
assert.ok($('draftSms').getAttribute('href').startsWith('sms:'))
assert.ok($('draftMail').getAttribute('href').startsWith('mailto:'))
shipmentPanel(row,'demo',()=>{changed=true})
$('shipSave').onclick && await $('shipSave').onclick()
assert.equal(saved.rev,0)
assert.ok(changed)
assert.equal(row.shipping.rev,1)
const r={label:'테스트',date:'2027-01-01',choice:'00:30'}
calendarDownload(r)
assert.match(await ics.text(),/DTSTART:20261231T153000Z/)
calendarDownload({...r,choice:'오전'})
assert.match(await ics.text(),/DTSTART;VALUE=DATE:20270101/)
console.log('ME commerce checks passed')
const salesBy=new Function('bizProducts',slice('function salesBy','function salesBreakdown')+';return salesBy')(['goods','digital','vod','tip'])
const order={kind:'goods',block:'test',label:'상품',qty:2,amount:4000,created:'2026-11-30T15:00:00Z'}
const orders=[{...order,settled:true},{...order,status:'active'},{...order,status:'cancelled',settled:true},{...order,kind:'reservation'}]
assert.deepEqual(salesBy(orders,'day'),[{label:'2026-12-01',count:2,qty:4,cancel:1,request:8000,paid:4000,manual:4000,returned:0}])
assert.equal(salesBy(orders,'month')[0].label,'2026-12')
assert.equal(salesBy(orders,'product')[0].label,'상품')
