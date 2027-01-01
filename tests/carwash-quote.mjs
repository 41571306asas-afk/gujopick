// node tests/carwash-quote.mjs — 제작·저장 후 포지의 실제 견적 스크립트까지 실행
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext,Script} from 'node:vm'
import {rules} from '../originals/auto/index.mjs'
import {understand} from '../studio/site/trade.mjs'
import {ranked} from '../studio/site/pick.mjs'
import {composeOrig,normalizeOrig,fit,reviewOrig} from '../studio/site/orig-model.mjs'
import {naming} from '../studio/site/orig-names.mjs'
import {data,render} from '../studio/site/orig-render.mjs'
import {boot} from '../studio/site/orig-runtime.mjs'
const tpl={kind:'orig',...JSON.parse(readFileSync(new URL('../originals/dist/detailing.json',import.meta.url),'utf8'))}
tpl.auto=rules(tpl.id,tpl)
const info={shop:'세차 테스트',address:'인천 서구',phone:'02-000-0000'}
const prices={'외부 세차':25000,'실내 세차':50000,'광택':200000,'유리막 코팅':350000,'휠 세척':30000}
for(const term of ['세차','세차장','손세차','셀프 세차','스팀세차','출장세차','인천 디테일링','디테일링','카 디테일링','디테일링샵','디테일링 스튜디오','자동차 디테일링','자동차 광택','카워시','카케어']){
 const {pack,label}=understand(term)
 assert.equal(pack.id,'carcare',term)
 assert.equal(ranked(pack)[0],'detailing',term)
 const doc=composeOrig(tpl,{pack,label,info}),saved=fit(normalizeOrig(JSON.parse(JSON.stringify(doc))),tpl)
 assert.deepEqual(saved,doc)
 assert.equal(naming(tpl,saved).listOn('colors'),false)
 assert.equal(naming(tpl,saved).listOn('jobs'),true)
 assert(reviewOrig(saved,tpl,{paid:true}).facts.some(x=>x.key==='jobs'))
 assert.deepEqual(saved.l.jobs.map(x=>x[0]).sort(),Object.keys(prices).sort())
 assert.equal(saved.l.jobs[0][0],term==='자동차 광택'?'광택':'외부 세차',term)
 for(const job of saved.l.jobs)assert.deepEqual(job[2].map(n=>n*10000),Array(3).fill(prices[job[0]]))
}
for(const w of ['카센터','엔진오일','자동차 정비'])assert.equal(understand(w).pack.id,'autocare')
const make=term=>composeOrig(tpl,{...understand(term),info}),wash=make('세차'),old=structuredClone(wash)
delete old.auto.x
for(const other of [old,make('랩핑'),composeOrig(tpl,{info,asis:true})]){
 const html=render(tpl,other,{test:1})
 assert(!html.includes('const washPrice='))
 assert(html.includes("$('#colorLabel').hidden=k!==1"))
}
class Field{
 constructor(){this.style={};this.children=[];this.options=[];this.selectedIndex=0}
 set innerHTML(v){this.html=v;this.options=[...v.matchAll(/<option[^>]*>([^<]*)<\/option>/g)].map(m=>m[1])}
 get value(){return this.options[this.selectedIndex]||''}
 setAttribute(k,v){this[k]=v}
 append(x){this.children.push(x)}
 querySelector(){return this.button??=new Field()}
 showModal(){}
 close(){}
}
function run(doc){
 const params={test:1,image:s=>'/'+s},html=render(tpl,doc,params)
 for(const s of html.matchAll(/<script(.*?)>([\s\S]*?)<\/script>/g))if(!s[1].includes('application/ld+json'))new Script(s[2])
 const js=html.slice(html.indexOf('const colors=$gp.l('),html.indexOf('function times(){'))
 assert(js.includes('const washPrice='))
 const fields={},$=s=>fields[s]??=new Field(),model=$('#model'),service=$('#service')
 model.innerHTML=html.match(/<select id="model">(.*?)<\/select>/)[1]
 assert.deepEqual(model.options,['세단 · 쿠페','중형 SUV','대형 SUV'])
 const document={addEventListener(){},createElement(){return new Field()},querySelectorAll:q=>$(q.split(' ')[0]).children}
 const ctx={window:{addEventListener(){}},document,location:{},history:{pushState(){},replaceState(){}},$,D:data(tpl,doc,params)}
 runInNewContext('('+boot.toString()+')(D);const $gp=window.$gp;'+js+'\nupdate()',ctx,{timeout:1500})
 assert.equal(service.selectedIndex,0)
 assert.deepEqual(service.options,doc.l.jobs.map(j=>j[0]))
 assert.equal($('#chooseColor').disabled,true)
 assert.equal($('#colorLabel').hidden,true)
 const verify=(i,m)=>{
  const j=doc.l.jobs[i],summary=model.options[m]+' · '+j[0],amount=Math.round(j[2][m]*10000).toLocaleString('ko-KR')+'원'
  assert.equal($('#summary').textContent,summary)
  assert.equal($('#total').textContent,amount)
  assert.equal($('#bookingSummary').textContent,summary+' · '+amount)
  assert.equal($('#shade').textContent,j[0])
  assert.equal($('#palette').children[i]['aria-pressed'],true)
 }
 for(const [i,name] of service.options.entries()){
  service.selectedIndex=i;service.onchange()
  for(let m=0;m<3;m++){
   model.selectedIndex=m;model.onchange();verify(i,m)
   $('#palette').children[i].onclick();$('#paintQuote').onclick();verify(i,m)
   $('#services').children[i].button.onclick();verify(i,m)
  }
 }
 for(const b of $('#cards').children){
  b.onclick();$('#caseQuote').onclick()
  verify(service.selectedIndex,model.selectedIndex)
  assert($('#spec').textContent.endsWith($('#total').textContent))
 }
}
run(wash)
const edit=structuredClone(wash)
edit.l.jobs.reverse();edit.l.jobs[0][2]=[3.5,4,4.5]
run(fit(edit,tpl))
console.log('PASS 세차 추천, 5개 작업 × 3개 차종, 상단 선택·견적·사례·예약 요약과 가격 편집')
