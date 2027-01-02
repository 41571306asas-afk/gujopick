// 구조픽 파트너 모집 화면(/partner). 정산 비율을 정하기 전에는 운영 주소에 만들지 않는다.
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import path from 'node:path'
import {CARDS} from '../studio/showcase.mjs'
// 대표가 정하는 값. rate 는 사장님이 낸 99,000원에서 파트너에게 주는 비율(%), day 는 매달 정산하는 날, close 는 그달 정산에 넣는 마지막 결제일.
// 2027-01-02 대표 결정: 19일까지 결제된 금액을 매달 20일에 정산하고 비율은 30%. 건수가 늘면 40%로 올리기로 했으나 몇 건부터인지 정하지 않아 화면에는 적지 않는다.
export const PARTNER={rate:30,close:19,day:20}
const here=path.dirname(fileURLToPath(import.meta.url)),PRICE=99000
export function installPartner(root='public',{live=process.env.VERCEL_ENV==='production'}={}){
 const set=PARTNER.rate!==null&&PARTNER.day!==null;if(live&&!set){console.log('파트너 모집 화면은 정산 비율을 정한 뒤 연다');return false}
 const row=(a,b,no)=>`<div><dt>${a}</dt><dd${no?' class="no"':''}>${b}</dd></div>`,won=n=>n.toLocaleString('ko-KR')+'원'
 const pay=row('사장님이 내는 이용료',won(PRICE)+' 한 번')+(set?row('파트너 정산',won(Math.round(PRICE*PARTNER.rate/100))+' ('+PARTNER.rate+'%)'):row('파트너 정산','비율을 정해 주세요',1))+row('정산에 들어가는 결제','매달 '+PARTNER.close+'일까지')+row('정산하는 날','매달 '+PARTNER.day+'일')
 fs.mkdirSync(root+'/partner',{recursive:true});fs.cpSync(here+'/img',root+'/partner/img',{recursive:true});for(const f of ['page.css','page.js'])fs.copyFileSync(here+'/'+f,root+'/partner/'+f)
 fs.writeFileSync(root+'/partner.html',fs.readFileSync(here+'/page.html','utf8').replace('{{pay}}',pay).replace('{{count}}',Object.keys(CARDS).length).replace('{{robots}}',live?'index,follow':'noindex,nofollow'));return true
}
