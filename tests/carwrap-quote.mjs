// node tests/carwrap-quote.mjs — 제작 화면과 동일한 업종 판정, 견본 정렬, 구성·저장·렌더링
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {rules} from '../originals/auto/index.mjs'
import {understand} from '../studio/site/trade.mjs'
import {ranked} from '../studio/site/pick.mjs'
import {composeOrig,fit,normalizeOrig,reviewOrig} from '../studio/site/orig-model.mjs'
import {rowsOf,render} from '../studio/site/orig-render.mjs'

const tpl={kind:'orig',...JSON.parse(readFileSync(new URL('../originals/dist/detailing.json',import.meta.url),'utf8'))}
tpl.auto=rules(tpl.id,tpl)
const info={shop:'랩핑 테스트',address:'서울 중구 세종대로 110',phone:'02-000-0000'}
for(const input of ['자동차 랩핑','자동차랩핑','랩핑','자동차 래핑','래핑','자동차 썬팅','틴팅','자동차 PPF']){
 const {pack,label}=understand(input)
 assert.equal(pack.id,'carwrap',input)
 assert.equal(ranked(pack)[0],'detailing',input)
 const doc=composeOrig(tpl,{pack,label,info})
 const saved=fit(normalizeOrig(JSON.parse(JSON.stringify(doc))),tpl)
 assert.deepEqual(saved,doc,'저장 후 다시 열기')
 const colors=rowsOf(tpl,saved,'colors').map(row=>row[0])
 const jobs=rowsOf(tpl,saved,'jobs')
 assert.deepEqual(colors,tpl.l.colors.rows.map(row=>row[0]))
 assert(!colors.some(name=>jobs.some(row=>row[0]===name)))
 assert.equal(jobs[0][0],'디테일링 세차')
 assert.equal(jobs[1][0],'전체 랩핑','원본 색상표가 연결된 시공')
 for(const item of pack.items){
  const rows=jobs.filter(row=>row[0]===item.name)
  assert.equal(rows.length,1,item.name)
  assert.deepEqual(rows[0][2].map(n=>n*10000),Array(3).fill(item.won),item.name)
 }
 const check=reviewOrig(saved,tpl,{paid:true})
 assert.equal(check.left.length,0)
 assert(check.facts.some(item=>item.key==='jobs'),'가격 확인 유지')
 const html=render(tpl,saved,{test:1})
 assert.match(html,/랩핑 색상<select id="chooseColor"/)
 assert.match(html,/차종<select id="model"/)
 assert.match(html,/시공 항목<select id="service"/)
 assert.doesNotMatch(html,/측후면 썬팅 · (전체 랩핑|전면 썬팅)/)
}
for(const [input,id] of [['중고 노트북 매입','gauge'],['네일샵','nail'],['미용실','hair'],['카페','cafe'],['세차','detailing']]){
 assert.equal(ranked(understand(input).pack)[0],id,input)
}
assert.deepEqual(rowsOf(tpl,composeOrig(tpl,{info,asis:true}),'jobs')[1][2],[280,330,390],'원본 차급별 가격 유지')
console.log('PASS 랩핑 시안 추천·시공·색상·차종·가격·저장, 원본과 다른 업종 유지')
