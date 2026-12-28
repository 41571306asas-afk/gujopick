// 구조픽 · 구조픽 ME 공식 로고(2026-12-28 지정). 파비콘, 앱 아이콘, 머리글·바닥글 로고가 모두 brand/ 의 파일을 쓴다.
// 흰 배경에는 바탕을 뺀 누끼(mark.webp), 파비콘과 앱 아이콘에는 파란 바탕이 있는 원본을 쓴다.
import fs from 'node:fs'
import {createHash} from 'node:crypto'
export const version=createHash('sha256').update(['favicon.svg','mark.webp','icon-512.png'].map(f=>createHash('sha256').update(fs.readFileSync('brand/'+f)).digest('hex')).join()).digest('hex').slice(0,8)
export const mark='/brand/mark.webp?v=1'
export const links='<link rel="icon" href="/favicon.ico?v='+version+'" sizes="48x48"><link rel="icon" href="/favicon.svg?v='+version+'" type="image/svg+xml"><link rel="icon" href="/icon-192.png?v='+version+'" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="/apple-touch-icon.png?v='+version+'" sizes="180x180">'

export function files(out='public'){
 fs.mkdirSync(out+'/brand',{recursive:true})
 for(const f of ['mark.webp','logo.png','logo-cutout.png'])fs.copyFileSync('brand/'+f,out+'/brand/'+f)
 for(const f of ['favicon.svg','favicon.ico','apple-touch-icon.png','icon-192.png','icon-512.png','icon-maskable-512.png'])fs.copyFileSync('brand/'+f,out+'/'+f)
}

// 이미 묶인 화면 코드에서 옛 네모 로고를 그리는 부분만 새 로고로 바꾼다.
export function bundles(main,order){
 const swap=(file,list)=>{
  let js=fs.readFileSync(file,'utf8')
  for(const [start,end,next] of list){
   const a=js.indexOf(start),b=js.indexOf(end,a+start.length)
   if(a<0||b<0||b-a>1400||js.indexOf(start,a+1)>=0)throw Error('Logo anchor '+start)
   js=js.slice(0,a)+next+js.slice(b)
  }
  fs.writeFileSync(file,js)
 }
 swap(main,[
  ['n("span",{className:"grid shrink-0 grid-cols-2 gap-[3px]","aria-hidden":"true"','s("span",{className:`text-[20px] font-extrabold','s("img",{src:"'+mark+'",width:30,height:30,alt:"",className:"h-[30px] w-[30px] shrink-0"}),'],
  ['function nR({block:e=8}){','function lR(','function nR({block:e=8}){let r=e*3.4;return s("img",{src:"'+mark+'",width:r,height:r,alt:"",style:{width:r,height:r},className:"shrink-0"})}']
 ])
 swap(order,[['function xp({size:e=34,dark:t=!1,className:i=""}){','function jg(','function xp({size:e=34,className:i=""}){return s("img",{src:"'+mark+'",width:e,height:e,alt:"구조픽 로고",style:{width:e,height:e},className:`shrink-0 ${i}`})}']])
}

// 옛 로고가 한 곳이라도 남으면 빌드를 멈춘다. 고객이 쓰는 예전 묶음(originals)은 구조픽 화면이 아니라 제외한다.
export function verify(out='public'){
 const old=[/viewBox=.{0,3}0 0 48 48.{0,80}8e99a9/i,/#97a1b3"\/?>/,/logo-pick/,/viewBox="0 0 20 20" aria-hidden="true"><rect x="1" y="1" width="8"/,/class=\\?"blocks\\?"/,/%238e99a9/i]
 const left=[]
 for(const f of fs.readdirSync(out,{recursive:true})){
  if(!/\.(html|js)$/.test(f)||/^(originals|maker|order-|showroom-)/.test(f))continue
  const t=fs.readFileSync(out+'/'+f,'utf8')
  if(old.some(x=>x.test(t)))left.push(f)
 }
 if(left.length)throw Error('Old logo left in '+left.join(', '))
 console.log('PASS 공식 로고')
}
