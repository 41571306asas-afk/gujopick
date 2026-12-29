import fs from 'node:fs'
import {original} from './site/originals.mjs'
import {composeOrig} from './site/orig-model.mjs'
import {render} from './site/orig-render.mjs'
import {picker,pickerScript} from './site-commerce-picker.mjs'
import {products,services,DEMO_SHOP,DEMO_STAY} from './demo-catalog.mjs'
const banner='<style>[hidden]{display:none!important}#gp-law [data-gp-ask]{display:none!important}</style><aside style="all:revert;position:fixed;bottom:10px;left:10px;z-index:2147483647;background:#17263d;color:white;padding:10px 14px;border-radius:10px;font:600 12px/1.5 system-ui;max-width:70vw">공개 체험 · 실결제/배송 없음<br><a style="color:white;text-decoration:underline" href="/commerce-demo.html">체험 홈</a> · <a style="color:white;text-decoration:underline" href="/checkout.html?demoHistory=1">접수 내역</a></aside>'
export function buildPublicDemo(){
 for(const [id,dir,kind,source,items,shop] of [['fashion','wear','shop',DEMO_SHOP,products,'모노 옷장'],['pension-01','pension','booking',DEMO_STAY,services,'솔결 스테이']]){
  const t=original(id);if(!t)throw Error('Missing demo template '+id)
  let page=render(t,composeOrig(t,{info:{shop}}),{nonce:'public-demo',sample:true,powered:true,tail:banner+picker(kind,source,items,'')+pickerScript('public-demo',id)})
  if(kind==='booking')page=page.replace('</body>','<script nonce="public-demo">for(const id of ["guestName","guestPhone","guestMemo","guests"]){const x=document.getElementById(id);if(x){x.closest(".field").hidden=true;x.disabled=true}}document.querySelector(".opts")?.closest(".field")?.setAttribute("hidden","");document.querySelectorAll(".opt").forEach(x=>x.disabled=true);document.querySelector(".book-submit").textContent="체험 예약 신청하기";document.querySelectorAll("[data-gp-ask]").forEach(x=>x.hidden=true)</script></body>')
  fs.mkdirSync('public/'+dir,{recursive:true});fs.writeFileSync('public/'+dir+'/commerce-demo.html',page)
 }
}
