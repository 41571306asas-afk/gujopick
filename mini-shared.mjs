export const origin='https://gujopick.com'
export const examples={
 minjun:{slug:'minjun',name:'김민준',en:'MINJUN',bio:'매일 쓰고 싶은 화면을 만들어요.',job:'프로덕트 디자이너',links:['https://gujopick.com/'],atlas:'/mini-minjun.webp'},
 yuna:{slug:'yuna',name:'정유나',en:'YUNA',bio:'커피 한 잔으로 동네를 이어요.',job:'바리스타',shop:'오후의 커피',industry:'카페',about:'오후 햇살이 드는 작은 로스터리예요. 직접 볶은 원두로 매일 다른 한 잔을 내립니다.',links:['https://gujopick.com/'],atlas:'/mini-yuna.webp'}
}
export const reserved=['minjun','yuna','admin','profile','gujopick','api','login','help','support','www','staff','official']
export const norm=s=>String(s||'').trim().normalize('NFC').toLowerCase()
export const valid=s=>/^[a-z0-9가-힣][a-z0-9가-힣_-]{0,19}$/.test(s)
export function clean(p){
 let out={}
 for(let [k,n] of Object.entries({slug:20,name:18,en:22,job:36,bio:65,shop:40,industry:24,about:160})){
  let v=typeof p[k]==='string'?p[k].trim():''
  if(v.length>n||/[<>\x00-\x1f\u202a-\u202e\u2066-\u2069]/.test(v))throw Error('입력 길이와 특수문자를 확인해 주세요.')
  out[k]=v
 }
 out.slug=norm(out.slug)
 if(!valid(out.slug)||reserved.includes(out.slug)||!out.name||!/^[A-Za-z][A-Za-z .'-]*$/.test(out.en)||!out.bio||!out.job||!!out.shop!==!!out.industry)throw Error('이름, 영문 이름, 소개, 하는 일과 주소를 확인해 주세요.')
 const handle=typeof p.instagram==='string'?p.instagram.trim():''
 out.instagram=handle.replace(/^@/,'')
 if(handle&&!/^(?!\.)(?!.*\.\.)(?!.*\.$)[A-Za-z0-9._]{1,30}$/.test(out.instagram))throw Error('인스타그램 아이디를 확인해 주세요. 링크 대신 영문, 숫자, 점, 밑줄로 입력해 주세요.')
 out.links=(p.links||[]).filter(Boolean).slice(0,3).map(v=>{
  let u;try{u=new URL(v)}catch{}
  if(!u||u.protocol!=='https:'||u.username||u.password||u.href.length>260)throw Error('https://로 시작하는 링크를 입력해 주세요.')
  return u.href
 })
 out.theme=['sky','rose','mint','night'].includes(p.theme)?p.theme:'sky'
 if(out.shop){
  out.phone=String(p.phone||'').replace(/[ -]/g,'')
  if(out.phone&&!/^0?\d{8,11}$/.test(out.phone))throw Error('매장 전화번호를 확인해 주세요.')
  for(const k of ['address','hours','price']){
   const value=String(p[k]||'').trim()
   if(value.length>100||/[<>\x00-\x1f]/.test(value))throw Error('매장 안내는 항목당 100자 이내로 적어 주세요.')
   out[k]=value
  }
  for(const k of ['book','chat']){
   if(!p[k])continue
   let u;try{u=new URL(p[k])}catch{}
   if(!u||u.protocol!=='https:'||u.username||u.password||u.href.length>350)throw Error('예약·상담 링크는 https://로 시작해야 해요.')
   if(k==='chat'&&!['pf.kakao.com','open.kakao.com'].includes(u.hostname))throw Error('카카오 채널 또는 오픈채팅 링크를 넣어 주세요.')
   if(k==='book'&&!/(^|\.)(naver\.com|naver\.me)$/.test(u.hostname))throw Error('네이버 예약 또는 플레이스 링크를 넣어 주세요.')
   out[k]=u.href
  }
 }
 return out
}
export function card(ctx,people,images,story,demo=false){
 const h=story?1920:1080,blue='#205afa'
 function text(s,x,y,size,max,color,font='MiniKR'){
  ctx.fillStyle=color;ctx.textAlign='center';ctx.font=size+'px '+font
  ctx.fillText(s,x,y,max)
 }
 ctx.fillStyle='#f2f6ff';ctx.fillRect(0,0,1080,h)
 text('GUJOPICK   /   MINI PROFILE',540,story?160:76,26,900,blue,'MiniTitle')
 text(people.map(p=>p.en.toUpperCase()).join(' + '),540,story?576:354,story?378:270,1006,blue,'MiniTitle')
 images.forEach((img,i)=>{
  const size=story?875:548,x=people.length===1?540:302+i*476,y=story?1190:770
  ctx.fillStyle='#1f39701c';ctx.beginPath();ctx.ellipse(x,y-14,size*.219,18,0,0,7);ctx.fill()
  ctx.drawImage(img,0,img.height/3,img.width/8,img.height/3,x-size/4,y-size,size/2,size)
 })
 text(people.map(p=>p.name).join('  +  '),540,story?1370:857,story?66:48,980,'#101828')
 const bio=people.map(p=>p.bio).join('  /  ')
 const lines=bio.match(/.{1,25}/gu)||[]
 lines.slice(0,story?4:2).forEach((line,i)=>text(line+(i===(story?3:1)&&lines.length>i+1?'…':''),540,(story?1460:913)+i*(story?56:39),story?40:33,975,'#35435d'))
 const url='gujopick.com/p/'+people.map(p=>p.slug).join('+')
 text(demo?'구조픽 미니 프로필 미리보기':url+' 에서 돌려보세요',540,story?1725:1006,story?40:29,985,blue)
 text('구조픽',540,story?1820:1056,story?46:32,400,blue)
}
