// 첫 화면 시연. 카페 견본 하나에 업종만 바꿔 넣은 실제 시안을 만든다. 고객에게 나가는 화면과 같은 렌더러를 쓰고 검색에는 나오지 않는다.
import fs from 'node:fs'
import {original} from '../studio/site/originals.mjs'
import {composeOrig} from '../studio/site/orig-model.mjs'
import {render,csp} from '../studio/site/orig-render.mjs'
import {understand,trades} from '../studio/site/trade.mjs'
import {clearPrices} from '../studio/site/honest.mjs'
export const LIVE='cafe'
export const DEMO=[['cafe','카페','커피'],['laptop','중고노트북매입','최신 노트북'],['dogcafe','애견카페','강아지와 카페 공간'],['phonestore','휴대폰 매장','최신 휴대폰']]
const SPOT=`addEventListener('message',e=>{const k=e.data&&e.data.gpSpot;if(typeof k!=='string')return;const x=k&&document.getElementById(k);scrollTo({top:x?x.getBoundingClientRect().top+scrollY-60:0,behavior:'smooth'})})`
export function live(out){
 const t=original(LIVE),policy=csp(t,'demo').replace(/sandbox [^;]*; /,'').replace(/ frame-ancestors [^;]*;/,''),made=[]
 fs.mkdirSync(out+'/live',{recursive:true})
 for(const [id,label,photo] of DEMO){
  const {pack}=understand(label);if(!pack)throw Error('Missing demo trade '+label)
  const doc=clearPrices(composeOrig(t,{label,info:{shop:'우리 가게',phone:'02-000-0000',address:'서울 중구 세종대로 110',hours:'매일 10:00–19:00'},pack}),pack,t)
  fs.writeFileSync(`${out}/live/${id}.html`,render(t,doc,{nonce:'demo',head:`<meta http-equiv="Content-Security-Policy" content="${policy}"><meta name="robots" content="noindex,nofollow"><script nonce="demo">${SPOT}</script>`}))
  made.push({id,label,photo,items:pack.vocab.items,action:pack.vocab.action})
 }
 return made
}
export const tradeCount=()=>trades().length
