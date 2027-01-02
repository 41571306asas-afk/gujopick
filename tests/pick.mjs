// 그 업종을 보고 만든 견본이 있으면, 업종을 적었을 때 추천 앞쪽(네 번째 안)에 나와야 한다. 새 견본을 올리고 추천 순서에 넣는 것을 잊지 않게 한다.
import {ranked} from '../studio/site/pick.mjs'
import {trade} from '../studio/site/trade.mjs'
import {wordsOf} from '../seo/words.mjs'
import {CARDS} from '../studio/showcase.mjs'
const by=new Map(),bad=[]
for(const id of Object.keys(CARDS)){let t='';try{t=wordsOf(id).trade}catch{}if(t&&trade(t))by.set(t,[...(by.get(t)||[]),id])}
for(const [t,L] of by)if(!L.some(id=>ranked(trade(t)).slice(0,4).includes(id)))bad.push(t+': '+L.join(', ')+' 가운데 하나도 앞에 나오지 않음')
for(const [t] of by)for(const id of ranked(trade(t)))if(!CARDS[id])bad.push(t+': 없는 견본 '+id)
if(bad.length){console.error('추천 순서(studio/site/pick.mjs)에 넣을 견본이 있습니다.\n'+bad.join('\n'));process.exit(1)}
console.log('PASS 업종 추천 '+by.size+'개 업종')
