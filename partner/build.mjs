// 구조픽 파트너 모집 화면(/partner). 정산 비율을 정하기 전에는 운영 주소에 만들지 않는다.
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import path from 'node:path'
import {CARDS} from '../studio/showcase.mjs'
import {WAYS} from '../studio/site/price.mjs'
// 대표가 정하는 값. rate 는 사장님이 낸 99,000원에서 파트너에게 주는 비율(%), day 는 매달 정산하는 날, close 는 그달 정산에 넣는 마지막 결제일.
// 2027-01-02 대표 결정: 19일까지 결제된 금액을 매달 20일에 정산하고 비율은 30%.
// 한 정산 기간(지난달 20일~이달 19일)에 10건 이상 결제되면 그달은 모든 건을 40%로 정산한다. more.from 은 그 건수, more.rate 는 그때의 비율.
export const PARTNER={rate:30,more:{from:10,rate:40},close:19,day:20}
const here=path.dirname(fileURLToPath(import.meta.url))
// 파트너에게 적립하는 상품. 금액은 판매가 파일을 그대로 읽는다.
const GOODS=[['홈페이지',WAYS.trade.price],['참고 사이트로 만든 홈페이지',WAYS.url.price],['웹플랫폼',WAYS.hub.price]]
export function installPartner(root='public',{live=process.env.VERCEL_ENV==='production'}={}){
 const set=PARTNER.rate!==null&&PARTNER.day!==null;if(live&&!set){console.log('파트너 모집 화면은 정산 비율을 정한 뒤 연다');return false}
 const won=n=>n.toLocaleString('ko-KR')+'원',cut=(n,p)=>won(Math.floor(n*p/100)),row=(a,b)=>`<div><dt>${a}</dt><dd>${b}</dd></div>`
 const pay=set?`<thead><tr><th scope="col">사장님이 내는 금액</th><th scope="col">한 건에 ${PARTNER.rate}%</th><th scope="col">${PARTNER.more.from}건 이상 ${PARTNER.more.rate}%</th></tr></thead><tbody>${GOODS.map(([t,n])=>`<tr><th scope="row">${t}<b>${won(n)}</b></th><td data-h="한 건에 ${PARTNER.rate}%">${cut(n,PARTNER.rate)}</td><td data-h="${PARTNER.more.from}건 이상 ${PARTNER.more.rate}%">${cut(n,PARTNER.more.rate)}</td></tr>`).join('')}</tbody>`:''
 const rule=row('정산에 들어가는 결제',`지난달 ${PARTNER.close+1}일 ~ 이달 ${PARTNER.close}일`)+row('정산하는 날','매달 '+PARTNER.day+'일')
 fs.mkdirSync(root+'/partner',{recursive:true});fs.cpSync(here+'/img',root+'/partner/img',{recursive:true});for(const f of ['page.css','page.js','my.html','my.css','my.js'])fs.copyFileSync(here+'/'+f,root+'/partner/'+f)
 fs.writeFileSync(root+'/partner.html',fs.readFileSync(here+'/page.html','utf8').replace('{{pay}}',pay).replace('{{rule}}',rule).replace('{{when}}',`매달 ${PARTNER.day}일에 모아서 보내 드려요. 정산 기간 한 달 동안 ${PARTNER.more.from}건 이상 결제되면 그달은 첫 건부터 모두 ${PARTNER.more.rate}%로 계산합니다.`).replace('{{count}}',Object.keys(CARDS).length).replace('{{robots}}',live?'index,follow':'noindex,nofollow'));return true
}
