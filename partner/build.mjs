// 구조픽 파트너 모집 화면(/partner). 정산 비율을 정하기 전에는 운영 주소에 만들지 않는다.
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import path from 'node:path'
import {CARDS} from '../studio/showcase.mjs'
// 대표가 정하는 값. rate 는 사장님이 낸 99,000원에서 파트너에게 주는 비율(%), day 는 매달 정산하는 날, close 는 그달 정산에 넣는 마지막 결제일.
// 2027-01-02 대표 결정: 19일까지 결제된 금액을 매달 20일에 정산하고 비율은 30%.
// 한 정산 기간(지난달 20일~이달 19일)에 10건 이상 결제되면 그달은 모든 건을 40%로 정산한다. more.from 은 그 건수, more.rate 는 그때의 비율.
export const PARTNER={rate:30,more:{from:10,rate:40},close:19,day:20}
const here=path.dirname(fileURLToPath(import.meta.url)),PRICE=99000
export function installPartner(root='public',{live=process.env.VERCEL_ENV==='production'}={}){
 const set=PARTNER.rate!==null&&PARTNER.day!==null;if(live&&!set){console.log('파트너 모집 화면은 정산 비율을 정한 뒤 연다');return false}
 const row=(a,b,no)=>`<div><dt>${a}</dt><dd${no?' class="no"':''}>${b}</dd></div>`,won=n=>n.toLocaleString('ko-KR')+'원',cut=p=>won(Math.round(PRICE*p/100))+' ('+p+'%)'
 const pay=row('사장님이 내는 이용료',won(PRICE)+' 한 번')+(set?row('파트너가 한 건에 받는 돈',cut(PARTNER.rate))+row('한 달 '+PARTNER.more.from+'건 이상이면',cut(PARTNER.more.rate)):row('파트너 정산','비율을 정해 주세요',1))+row('정산에 들어가는 결제','매달 '+PARTNER.close+'일까지')+row('정산하는 날','매달 '+PARTNER.day+'일')
 fs.mkdirSync(root+'/partner',{recursive:true});fs.cpSync(here+'/img',root+'/partner/img',{recursive:true});for(const f of ['page.css','page.js'])fs.copyFileSync(here+'/'+f,root+'/partner/'+f)
 fs.writeFileSync(root+'/partner.html',fs.readFileSync(here+'/page.html','utf8').replace('{{pay}}',pay).replace('{{when}}',`지난달 ${PARTNER.close+1}일부터 이달 ${PARTNER.close}일까지 결제된 금액을 이달 ${PARTNER.day}일에 보내 드려요. 그 한 달 동안 ${PARTNER.more.from}건 이상 결제되면 그달은 모든 건을 ${PARTNER.more.rate}%로 정산합니다.`).replace('{{count}}',Object.keys(CARDS).length).replace('{{robots}}',live?'index,follow':'noindex,nofollow'));return true
}
