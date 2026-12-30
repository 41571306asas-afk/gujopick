import {PDFDocument,GlobalFonts} from '@napi-rs/canvas'
import {readdirSync} from 'node:fs'
import path from 'node:path'
let ready=false
export function pdf(doc){
 if(!ready){
  const dir=path.join(process.cwd(),'node_modules/@fontsource/noto-sans-kr/files')
  for(const f of readdirSync(dir))if(f.includes('-400-normal')&&f.endsWith('.woff2'))GlobalFonts.registerFromPath(path.join(dir,f))
  ready=true
 }
 const title=doc.accepted?'계약 확인서':'견적서'
 const file=new PDFDocument({title:'구조픽 '+title})
 let c,y,num=0
 function page(){
  if(c)file.endPage()
  c=file.beginPage(595,842);num++
  c.fillStyle='#2359cf';c.fillRect(44,44,20,20)
  c.font='15px "Noto Sans KR"';c.fillText('구조픽',74,60)
  c.font='10px "Noto Sans KR"';c.fillText((doc.test?'시험용  /  ':'')+'GUJOPICK     '+num,410,60)
  c.fillStyle='#1a2436';c.font='26px "Noto Sans KR"';c.fillText(title,44,117)
  c.font='10px "Noto Sans KR"';c.fillText(doc.receipt,44,144)
  c.fillStyle='#d9e2f1';c.fillRect(44,162,507,1);y=195
 }
 function write(label,value){
  if(y>709)page()
  c.font='10px "Noto Sans KR"';c.fillStyle='#305aab';c.fillText(label,44,y);y+=21
  const flush=line=>{
   if(y>775)page()
   c.font='12px "Noto Sans KR"';c.fillStyle='#192738';c.fillText(line,44,y);y+=19
  }
  c.font='12px "Noto Sans KR"'
  for(const text of String(value).split(/\r?\n/)){
   let line=''
   for(const ch of text){if(c.measureText(line+ch).width>498){flush(line);line=''}line+=ch}
   flush(line)
  }
  y+=14
 }
 const time=t=>new Date(t).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'})+' KST'
 page()
 write('고객 및 서비스',doc.shop+'  /  '+doc.service+'  /  '+doc.email)
 write('견적 발행일',time(doc.quote.date))
 write('최종 금액',doc.quote.price.toLocaleString('ko-KR')+'원  ·  할인 '+(doc.quote.discount||0).toLocaleString('ko-KR')+'원  ·  '+(doc.quote.terms?.startsWith('셀프 홈페이지')?'직접 편집':'수정 '+doc.quote.limit+'회'))
 if(Number.isInteger(doc.choice))write(doc.single?'시안':'선택 시안',doc.single?'고객 확인 완료':(doc.choice+1)+'안')
 write('작업 범위 및 합의 조건',doc.quote.terms)
 if(doc.accepted)write('고객 동의 기록',time(doc.accepted)+'  /  '+(doc.signer?'입력 서명  '+doc.signer:'온라인 동의'))
 if(doc.fingerprint)write('문서 확인값',doc.fingerprint)
 file.endPage()
 return file.close()
}
