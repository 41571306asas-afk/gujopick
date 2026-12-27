import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
import {packages,latest,industries} from '../../templates/registry.mjs'
import {compose,switchTemplate} from '../../studio/site/model.mjs'
import {estimate,quoteConfig} from '../../studio/site/quote.mjs'
import {assignments} from './assignments.mjs'
import {bind,prepare} from './bind.mjs'
const pack=industries.find(x=>x.id==='phone')
const base=compose(packages['mall@'+latest.mall],pack,{info:{shop:'<b>가게</b>',phone:'010-0000-0000'}})
const config=quoteConfig({enabled:true,unit:'평',rate:5000,base:10000,limit:50,schedule:true,times:['10:00','16:00'],closed:['2028-01-02']})
const now=Date.parse('2028-01-01T03:00Z')
const v={units:'3',slot:'16:00',start:'2028-01-01'}
assert.equal(estimate(config,v,now).total,25000)
for(const patch of [{units:'3.5'},{units:51},{units:0},{slot:'10:00'},{slot:'15:00'},{start:'2027-12-31'},{start:'2028-01-02'}])assert(estimate(config,{...v,...patch},now).error)
assert.throws(()=>quoteConfig({...config,rate:-1}))
assert.throws(()=>quoteConfig({...config,times:['25:00']}))
assert.throws(()=>quoteConfig({...config,closed:['2028-02-30']}))
for(const {id,team} of assignments){
 const {doc}=prepare(team,{id,name:'예시',questions:[{k:'visit',label:'희망일',type:'date'}]},base)
 doc.quote=config
 const switched=switchTemplate(doc,packages['class@'+latest.class],pack)
 assert.deepEqual(switched.form,doc.form)
 assert.deepEqual(switched.quote,config)
 const {document}=parseHTML('<html><body><span data-field="info.shop"></span><a data-field="info.phone"></a><button data-field="items.0.name"></button><img data-field="items.0.image"></body></html>')
 const find=s=>document.querySelector(s)
 let hits=0
 find('button').addEventListener('click',()=>hits++)
 doc.data.items[0].image={src:'media:phone-iphone'}
 bind(document,doc,()=>'/tpl/media/phone-iphone-s.webp')
 assert.equal(find('span').children.length,0)
 assert.equal(find('span').textContent,doc.info.shop)
 assert.equal(find('a').getAttribute('href'),'tel:01000000000')
 assert.equal(find('img').getAttribute('src'),'/tpl/media/phone-iphone-s.webp')
 find('button').click()
 assert.equal(hits,1)
 assert.throws(()=>bind(document,doc,()=>'//other.invalid'))
 find('button').dataset.field='__proto__.name'
 assert.throws(()=>bind(document,doc))
}
console.log('PASS pricing, schedule, template switch, 41 isolated sample DOM fixtures')
