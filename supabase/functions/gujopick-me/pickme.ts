import {hashSync} from 'npm:bcryptjs@3.0.2'
const businessKinds=['inquiry','subscribe','application','reservation','poll','goods','digital','vod','tip']
const bizProducts=['goods','digital','vod','tip']
function bizText(value:any,max:number,required=false){
 if(value==null)value=''
 if(typeof value!=='string'||value.length>max||/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(value)||(required&&!value.trim()))throw Error('Invalid field')
 return value.trim()
}
// 후원 금액. 화면(me.html의 tipPlan)과 같은 규칙이다
const tipMin=1000,tipMax=500000
const tipPlan=(x:any)=>({amounts:x.amounts?.length?x.amounts:x.price>=tipMin&&x.price<=tipMax?[x.price]:[3000,5000,10000],free:x.free!==false})
function cleanBusiness(b:any){
 if(!businessKinds.includes(b.kind))throw Error('Unknown kind')
 const x=b.data||{}, label=bizText(b.label,60,true)
 const data:any={description:bizText(x.description,360)}
 if(b.kind==='subscribe'){data.askName=x.askName===true;data.askPhone=x.askPhone===true}
 if(['inquiry','application','reservation'].includes(b.kind)){
  data.question=bizText(x.question,80)
  data.thanks=bizText(x.thanks,160)
  if(x.extra){if(!Array.isArray(x.extra)||x.extra.length>3)throw Error()
  data.extra=x.extra.map((q:any)=>bizText(q,60,true))}
 }
 if(['application','reservation','poll','goods','digital'].includes(b.kind)){
  const options=x.options||[]
  if(!Array.isArray(options)||options.length>12)throw Error('Invalid options')
  data.options=options.map((v:any)=>bizText(v,48,true))
  if(new Set(data.options).size!==options.length||(b.kind==='poll'&&options.length<2))throw Error('Check choices')
 }
 if(bizProducts.includes(b.kind)){
  if(!Number.isInteger(x.price)||x.price<0||x.price>99999999)throw Error('Check price')
  data.price=x.price
  if(x.promo){
   if(!/^[A-Z0-9_-]{2,20}$/.test(x.promo)||typeof x.promo!=='string'||!Number.isInteger(x.discount)||x.discount<1||x.discount>95||!x.price)throw Error()
   data.promo=x.promo;data.discount=x.discount
  }
  // 결제는 구조픽 결제창에서만 한다. 예전 초안에 남은 외부 결제 주소(x.url)는 저장하지 않는다
  if(x.photo){
   if(typeof x.photo!=='string'||x.photo.length>155000||!/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(x.photo))throw Error('Invalid photo')
   data.photo=x.photo
  }
 }
 // 상품 상세 화면: 사진 더 넣기, 정가, 자세한 설명, 배송과 환불 안내, 후기와 구매 수
 if(['goods','digital','vod'].includes(b.kind)){
  const more=x.photos??[];if(!Array.isArray(more)||more.length>5||more.some((p:any)=>typeof p!=='string'||p.length>155000||!/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(p)))throw Error('Invalid photo')
  if(more.length)data.photos=more
  if(x.was){if(!Number.isInteger(x.was)||x.was>99999999||x.was<=x.price||!x.price)throw Error('Check price');data.was=x.was}
  for(const [k,n] of [['detail',3000],['policy',800]] as const){const t=bizText(x[k],n);if(t)data[k]=t}
  if(x.sold===true)data.sold=true
  if(b.kind!=='goods'&&x.days!=null){if(!Number.isInteger(x.days)||x.days<1||x.days>3650)throw Error();data.days=x.days} // 산 뒤 자료를 볼 수 있는 날
 }
 if(['goods','digital','vod','reservation'].includes(b.kind)&&x.reviews===false)data.reviews=false
 if(b.kind==='tip'){
  const a=x.amounts??[];if(!Array.isArray(a)||a.length>4||new Set(a).size!==a.length||a.some((n:any)=>!Number.isInteger(n)||n<tipMin||n>tipMax))throw Error('Check amounts')
  data.amounts=[...a].sort((m,n)=>m-n);data.free=x.free!==false;data.wall=x.wall!==false;data.hideWon=x.hideWon===true
 }
 if(['goods','digital'].includes(b.kind)&&x.stock!=null){
  if(!Number.isInteger(x.stock)||x.stock<0||x.stock>999999)throw Error()
  data.stock=x.stock
 }
 if(b.kind==='reservation'&&x.price){if(!Number.isInteger(x.price)||x.price<1000||x.price>9999999)throw Error('Check price');data.price=x.price}
 if(b.kind==='reservation'&&x.capacity!=null){
  if(!Number.isInteger(x.capacity)||x.capacity<1||x.capacity>999)throw Error()
  const slots=(a:any)=>{if(!Array.isArray(a)||a.length>12||new Set(a).size!==a.length||a.some(t=>typeof t!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(t)))throw Error();return a}
  data.options=slots(data.options);data.capacity=x.capacity;data.group=x.group===true;data.dates={}
  const entries=Object.entries(x.dates||{})
  if(entries.length>60)throw Error()
  for(const [day,times] of entries){
   if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||new Date(day).toISOString().slice(0,10)!==day)throw Error()
   data.dates[day]=slots(times)
  }
  if(!data.options.length&&!Object.keys(data.dates).length)throw Error()
 }
 return {label,data}
}
function fulfillmentInput(d:any){
 if(!d||typeof d.id!=='string'||!/^[-0-9a-f]{36}$/.test(d.id)||!Number.isSafeInteger(d.rev)||d.rev<0||!['ready','sent','delivered','pickup','returned'].includes(d.state))throw Error()
 const carrier=bizText(d.carrier,32),tracking=bizText(d.tracking,40)
 if(/[\r\n\t]/.test(carrier)||!/^[a-zA-Z0-9-]{0,40}$/.test(tracking)||d.state==='sent'&&(!carrier||!tracking))throw Error()
 return {id:d.id,rev:d.rev,state:d.state,carrier,tracking}
}
function deliveryAddress(d:any){
 if(!d.address)return ''
 const address=bizText(d.address,180,true)
 if(address.length<5||/[\r\n\t]/.test(address))throw Error()
 return address
}
function cleanSubmission(b:any,d:any){
 if(!b||!businessKinds.includes(b.kind)||b.hidden||b.id!==d.block||d.consent!==true||typeof d.visitor!=='string'||!/^[a-f0-9]{32}$/.test(d.visitor))throw Error('Invalid request')
 const k=b.kind,poll=k==='poll',sub=k==='subscribe'
 const tip=k==='tip',name=poll||(sub&&!b.data?.askName)?'':bizText(d.name,36,!sub&&!tip)||(tip?'익명':'')
 const contact=poll?'':bizText(d.contact,120,true)
 const mail=/^[A-Za-z0-9._+\-]+@[A-Za-z0-9\-]+(?:\.[A-Za-z0-9\-]+)+$/.test(contact)
 if(!poll&&!mail&&(sub||!/^\+?[0-9 -]{8,22}$/.test(contact)||!/^\d{8,15}$/.test(contact.replace(/\D/g,''))))throw Error('Invalid contact')
 const x=b.data||{},choices=k==='reservation'&&x.capacity?(x.dates?.[d.date]??x.options):x.options,choice=choices?.length?bizText(d.choice,48,true):''
 if((choice||poll)&&!choices?.includes(choice))throw Error('Invalid choice')
 const qty=k==='goods'?d.qty:k==='digital'||(k==='reservation'&&x.group&&x.capacity)?(d.qty??1):1
 if(!Number.isInteger(qty)||qty<1||qty>99)throw Error('Invalid quantity')
 const coupon=x.promo?bizText(d.coupon,20).toUpperCase():''
 if(coupon&&coupon!==x.promo)throw Error()
 if(tip){const p=tipPlan(x),n=d.amount??p.amounts[0]??0;if(!Number.isInteger(n)||!p.amounts.includes(n)&&!(p.free&&n>=tipMin&&n<=tipMax))throw Error('Invalid amount');return {name,contact,message:bizText(d.message,60),note:bizText(d.note,200),choice:'',date:'',qty:1,amount:n,coupon:'',...(d.pay===true?{pay:true}:{})}}
 const amount=k==='reservation'?qty*(x.price||0):bizProducts.includes(k)?Math.floor(qty*x.price*(100-(coupon?x.discount:0))/100):0
 if(!Number.isSafeInteger(amount)||amount>999999999||amount<0)throw Error('Invalid amount')
 const date=k==='reservation'?bizText(d.date,10,true):''
 if(k==='reservation'){
  const today=new Date(Date.now()+32400000).toISOString().slice(0,10)
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||new Date(date).toISOString().slice(0,10)!==date||date<today||Date.parse(date)>Date.parse(today)+365*86400000)throw Error('Invalid date')
 }
 let message=(poll||sub)?'':bizText(d.message,500,['inquiry','application'].includes(k))
 if(sub&&x.askPhone&&d.phone){
  const tel=bizText(d.phone,22)
  if(!/^\+?[0-9 -]{8,22}$/.test(tel)||!/^\d{8,15}$/.test(tel.replace(/\D/g,'')))throw Error()
  message='전화번호 '+tel
 }
 if(x.extra?.length)message+='\n'+x.extra.map((q:string,i:number)=>q+' — '+bizText(d.answers?.[i],100,true)).join('\n')
 return {name,contact,message,choice,date,qty,amount,coupon,...(d.pay===true&&amount>0?{pay:true}:{}),...(k==='goods'&&d.address?{address:deliveryAddress(d)}:{})}
}

const cxLabel=['label','제목',48]
const cxTitle=['label','제목',48,'text',true]
const cxUrl=['url','https:// 링크',500,'url']
const cxPhone=['phone','전화번호',24,'tel']
const cxEmail=['email','이메일',120,'email']
const cxPhoto=['photo','사진',155000,'photo']
const cxBody=['body','내용',1200,'area']
const cxDate=['date','날짜·시간 (한국 시간)',16,'datetime-local']
const cxAlt=['alt','이미지 설명',100,'text',true]
const cxCaption=['body','설명',400,'area',true]
const cxDefs:Record<string,any[]>={
 fourFrame:['AI 네컷','▥',[cxTitle,['photo','공개할 네컷 이미지',155000,'photo']]],
 spinCard:['회전 캐릭터','◉',[cxTitle,['slug','공개 프로필 주소의 이름',40,'text']]],
 pageSearch:['페이지 검색','⌕',[['label','검색창 안내',48,'text',true]]],
 storefront:['스마트스토어','▩',[cxLabel,['url','네이버 스마트스토어 주소',500,'store'],cxCaption]],
 sponsor:['스폰서 배너','▰',[cxLabel,cxPhoto,cxUrl,['disclosure','광고주 및 대가 표시',140]]],
 affiliate:['제휴 링크','↗',[cxLabel,cxUrl,['disclosure','광고·수수료 고지',180,'area']]],
 group:['링크 모음','☷',[cxTitle,['layout','링크 배치',10,['목록','2열','3열','가로 넘김','큰 카드']]], [cxLabel,cxUrl,[...cxPhoto,true]],12],
 sns:['SNS 모음','＠',[cxTitle,['layout','모양',6,['아이콘','글자'],true]],[['network','채널',24,['Instagram','Threads','YouTube','TikTok','X','Facebook','LinkedIn','Pinterest','카카오톡','네이버 블로그','네이버 스토어','블로그','홈페이지','기타']],cxUrl],12],
 imageLink:['사진 링크','▧',[cxLabel,cxPhoto,cxUrl,cxAlt]],
 slider:['슬라이드','▥',[cxTitle,['auto','자동 넘김',6,['수동','3초','5초','8초']]],[cxPhoto,cxAlt,[...cxUrl,true]],6],
 beforeAfter:['전후 비교','◧',[cxTitle,['left','비교 전 사진',155000,'photo'],['right','비교 후 사진',155000,'photo'],cxAlt]],
 contact:['전화·문자','☎',[cxTitle,cxPhone,['method','연락 방식',12,['전화와 문자','전화만','문자만']]]],
 mail:['이메일','✉',[cxTitle,cxEmail,['subject','메일 제목',100,'text',true]]],
 kakao:['카카오톡','☏',[cxTitle,['url','카카오톡 채널 또는 오픈채팅 링크',500,'kakao']]],
 vcard:['연락처 저장','♧',[['label','이름',48],['org','회사·직함',80,'text',true],cxPhone,[...cxEmail,true],[...cxUrl,true]]],
 rich:['서식 있는 글','Aa',[cxTitle,['body','내용',3200,'rich']]],
 list:['목록','≣',[cxTitle,['mode','목록 모양',12,['체크','번호','점']],['body','줄바꿈으로 항목 구분',1200,'area']]],
 quote:['인용문','“',[['body','인용문',500,'area'],['by','출처',80,'text',true]]],
 notice:['공지사항','!', [cxLabel,cxBody,[...cxUrl,true]]],
 faq:['자주 묻는 질문','?', [cxTitle],[['question','질문',160],['answer','답변',800,'area']],12],
 copytext:['복사 버튼','⧉',[cxLabel,['body','복사할 내용',600,'area']]],
 space:['여백','↕',[['height','높이 (px)',3,'height'],['divider','구분선',8,['없음','실선','점선','물결','지그재그']]]],
 location:['지도·길찾기','⌖',[cxTitle,['address','주소·장소명',150],['mode','지도 서비스',12,['네이버 지도','카카오맵','Google 지도']],cxCaption]],
 hours:['영업시간','◷',[cxTitle,cxCaption],[['day','요일',24],['open','시작',5,'time'],['close','종료',5,'time']],10],
 countdown:['카운트다운','◴',[cxLabel,cxDate,['finish','종료 문구',64,'text',true]]],
 calendar:['일정 추가','▤',[cxLabel,cxDate,['end','종료 (한국 시간)',16,'datetime-local'],['place','장소',150,'text',true],cxCaption,['alarm','캘린더 알림 요청',12,['없음','10분 전','30분 전','60분 전','1440분 전']]]],
 timeline:['연혁·이력','╎',[cxTitle],[['when','시기',50],cxLabel,cxCaption],12],
 pdfShare:['공개 PDF 공유','⇩',[cxLabel,['pdf','누구나 다운로드 가능한 PDF · 최대 512KB',700000,'pdf']]],
 tiktok:['TikTok 영상','♪',[cxLabel,['url','TikTok 동영상 주소 · @아이디/video/번호',500,'tiktok']]],
 clips:['영상 모음','▷',[cxTitle,['layout','영상 배치',8,['목록','가로 넘김']],['auto','유튜브 재생',12,['클릭 재생','음소거 자동 재생']]],[cxLabel,cxUrl],8],
 musicList:['음악 목록','♫',[cxTitle],[cxLabel,cxUrl],12],
 attachment:['파일 링크','⇩',[cxLabel,cxUrl,['body','파일 형식·용량',80,'text',true]]],
 spotify:['Spotify','♫',[cxTitle,['url','곡·앨범·플레이리스트 URL',500,'spotify']]],
 soundcloud:['SoundCloud','☁',[cxTitle,['url','음원 페이지 URL',500,'soundcloud']]],
 audio:['오디오','♬',[cxLabel,['url','재생 가능한 HTTPS 오디오 URL',500,'url']]],
 vimeo:['Vimeo','▷',[cxTitle,['url','Vimeo 공개 영상 URL',500,'vimeo']]],
 movie:['영상 플레이어','▻',[cxTitle,['url','재생 가능한 HTTPS 영상 URL',500,'url']]],
 menuList:['메뉴판','≔',[cxTitle],[cxLabel,['price','가격·단위',40],cxCaption,[...cxPhoto,true]],12],
 statsBox:['숫자 카드','№',[cxTitle],[['metric','항목',40],['value','숫자·단위',30]],6],
 profileCard:['멤버 카드','◉',[['label','이름',48],cxPhoto,cxCaption,[...cxUrl,true]]],
 steps:['진행 과정','①',[cxTitle],[cxLabel,cxBody],10],
}
const contentKinds=Object.keys(cxDefs)
function cxSafeUrl(value:string,kind='url'){
 try{
  if(typeof value!=='string'||!/^https:\/\//i.test(value)||/[\s\\<>"\u0000-\u001f]/.test(value))return ''
  const u=new URL(value),h=u.hostname,part=u.pathname
  if(u.username||u.password||u.protocol!=='https:')return ''
  if(kind==='store'&&!['smartstore.naver.com','m.smartstore.naver.com','brand.naver.com','naver.me','shopping.naver.com'].includes(h))return ''
  if(kind==='spotify'&&(h!=='open.spotify.com'||!/^\/(?:intl-\w{2}\/)?(?:track|artist|album|playlist|episode|show)\/[a-zA-Z0-9]{10,32}\/?$/.test(part)))return ''
  if(kind==='soundcloud'&&(!['soundcloud.com','www.soundcloud.com','m.soundcloud.com'].includes(h)||!/^\/[A-Za-z0-9_-]+\/(?:sets\/)?[A-Za-z0-9_-]+\/?$/.test(part)))return ''
  if(kind==='vimeo'&&(!['vimeo.com','www.vimeo.com','player.vimeo.com'].includes(h)||!/^\/(?:video\/)?[0-9]{4,16}\/?$/.test(part)))return ''
  if(kind==='kakao'&&!['pf.kakao.com','open.kakao.com','talk.kakao.com','link.kakao.com'].includes(h))return ''
  return value
 }catch{return ''}
}
function cxRules(rule:any[],v:string){
 const [key,label,len,type,optional]=rule
 if(!v)return !!optional
 if(typeof v!=='string'||v.length>len||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v))return false
 if(!['rich','area'].includes(type)&&/[\r\n\t]/.test(v))return false
 if(Array.isArray(type))return type.includes(v)
 if(['spotify','soundcloud','url','vimeo','kakao','store'].includes(type))return !!cxSafeUrl(v,type)
 if(type==='tiktok')return /^https:\/\/(?:www\.)?tiktok\.com\/@[a-zA-Z0-9_.]+\/video\/[0-9]{10,24}\/?(?:\?[^\s]*)?$/.test(v)
 if(type==='money')return /^[1-9]\d{0,8}(?:\.\d{1,2})?$|^0\.\d{1,2}$/.test(v)&&Number(v)>0
 if(type==='pdf')return /^data:application\/pdf;base64,JVBERi0[A-Za-z0-9+/]+={0,2}$/.test(v)&&v.split(',')[1].length%4===0&&atob(v.split(',')[1]).length<=524288&&atob(v.split(',')[1]).trimEnd().endsWith('%%EOF')
 if(type==='photo')return /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(v)
 if(type==='height')return /^\d{1,3}$/.test(v)&&+v>=4&&+v<=240
 if(type==='tel')return /^\+?[\d() -]{6,24}$/.test(v)&&v.replace(/\D/g,'').length>=6
 if(type==='email')return /^[a-zA-Z0-9._+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(v)
 if(type==='time')return /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(v)
 if(type==='datetime-local')return /^[12]\d{3}-\d\d-\d\dT(?:[01]\d|2[0-3]):[0-5]\d$/.test(v)&&!isNaN(Date.parse(v+'+09:00'))
 return true
}
function cleanContent(b:any){
 const [name,icon,fields,items,limit]=cxDefs[b.kind]
 const parse=(rules:any[][],d:any)=>Object.fromEntries(rules.map(r=>{
  const [k,label,len,t]=r
  const val=d[k]??(Array.isArray(t)?t[0]:t==='height'?'24':'')
  if(typeof val!=='string'||!cxRules(r,val.trim()))throw Error(label)
  return [k,val.trim()]
 }))
 const data=parse(fields,b.data)
 if(items){
  if(!Array.isArray(b.data.items)||!b.data.items.length||b.data.items.length>limit)throw Error(name)
  data.items=b.data.items.map((x:any)=>parse(items,x))
 }
 if(b.kind==='calendar'&&data.end<=data.date)throw Error('종료 시간')
 if(b.kind==='spinCard'&&!/^[a-zA-Z0-9가-힣_-]+(?:\+[a-zA-Z0-9가-힣_-]+)?$/.test(data.slug))throw Error()
 return {data,label:data.label||name}
}

function cleanArtwork(v:any){
 if(!v||typeof v!=='object'||Array.isArray(v)||typeof v.phone!=='boolean'||!Array.isArray(v.stickers)||v.stickers.length>8)throw Error()
 function num(n:number,min:number,max:number){
  if(!Number.isFinite(n)||n<min||n>max)throw Error()
  return Math.round(n*100)/100
 }
 function pos(p:any,min:number,max:number){return {x:num(p.x,0,100),y:num(p.y,0,100),z:num(p.z,min,max)}}
 const stickers=v.stickers.map((p:any)=>{
  const base:any={...pos(p,4,90),r:num(p.r,-180,180)}
  if(p.kit==='point')base.kit='point' // 무료에서도 공개되는 기본 스티커
  if(typeof p.anchor!=='string'||!/^[a-zA-Z0-9_-]{0,64}$/.test(p.anchor))throw Error()
  const anchor=p.anchor
  if(typeof p.src==='string'&&p.src.length<=65000&&/^data:image\/(?:webp;base64,UklGR|png;base64,iVBORw0KGgo)[a-zA-Z0-9+/]+=*$/.test(p.src))return {...base,anchor,src:p.src}
  if(!['💛','💜','⚡','🌼','🍒','🎧','🦋','✨','🎀','🌈','🫧','🪩'].includes(p.glyph))throw Error()
  return {...base,anchor,glyph:p.glyph}
 })
 return {phone:v.phone,stickers,cover:pos(v.cover,100,300),back:pos(v.back,25,300)}
}
function cleanDesign(x:any) {
 const out:Record<string,unknown>={}
 if(x==null)return out
 if(typeof x!=='object'||Array.isArray(x))throw Error()
 const options={
  body:['system','book','sans','mono','round'],
  bg:['paper','wash','aura','picture'],
  mark:['star','none','logo'],
  markSize:['small','medium','large'],
  motion:['static','press','lift','shadow','sweep'],
  frame:['plain','round','print','arch'],
  grain:['none','dots','grid']
 }
 for(const [k,ok] of Object.entries(options)){
  if(x[k]==null)continue
  if(typeof x[k]!=='string'||!ok.includes(x[k]))throw Error()
  out[k]=x[k]
 }
 if(x.tint!=null){
  if(typeof x.tint!=='string'||!/^#[0-9a-f]{6}$/i.test(x.tint))throw Error()
  out.tint=x.tint
 }
 if(x.opacity!=null){
  if(!Number.isInteger(x.opacity)||x.opacity<10||x.opacity>85)throw Error()
  out.opacity=x.opacity
 }
 if(out.bg==='picture'){
  if(typeof x.picture!=='string'||x.picture.length>155000||!/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(x.picture))throw Error()
  out.picture=x.picture
 }
 if(out.mark==='logo'){
  if(typeof x.logo!=='string'||x.logo.length>65000||!/^data:image\/(?:webp;base64,UklGR|png;base64,iVBORw0KGgo)[A-Za-z0-9+/]+=*$/.test(x.logo))throw Error()
  out.logo=x.logo
 }
 return out
}

// style.look 검사. 화면 쪽 정의는 me-look.js. 모르는 값이 들어오면 저장을 막지 않고 그 항목만 버린다.
const lookChoice:Record<string,string[]>={
 scene:['star','aurora','firefly','city','rain','snow','sunset','sea','blossom','bubble','leaf','confetti'],
 fx:['none','beat','ring','shine','sway','hop'],
 shade:['none','soft','solid','press'],
 hero:['full','round','square','cover','text','edge'],
 act:['app','card','lock','plan','type','slot','run','globe','scoop','water','smash','develop','fridge','candle','pet','rest'],
 tone:['all','point','keep','flat'],
 font:['noto','plex','gothica','dodum','myeongjo','serif','batang','hahmlet','song','pen','gaegu','melody','gamja','poor','brush','single','jua','dohyeon','blackhan','bagel','gasoek','dongle','gugi','orbit','yeonsung','diphylleia']
}
function cleanLook(x:any){
 const out:Record<string,unknown>={}
 if(!x||typeof x!=='object'||Array.isArray(x))return out
 for(const [k,ok] of Object.entries(lookChoice))if(typeof x[k]==='string'&&ok.includes(x[k]))out[k]=x[k]
 if(typeof x.btnText==='string'&&/^#[0-9a-f]{6}$/i.test(x.btnText))out.btnText=x.btnText
 for(const [k,min,max] of [['radius',0,40],['depth',1,12]] as const)if(Number.isInteger(x[k])&&x[k]>=min&&x[k]<=max)out[k]=x[k]
 if(x.offer&&/^b[a-f0-9]{12}$/.test(x.offer.id)&&['all','biz'].includes(x.offer.who))out.offer={id:x.offer.id,who:x.offer.who}
 // 연출에서 고객이 바꾼 문구, 모양, 숫자, 그림. 무엇이 있는지는 me-acts.js가 정하고 여기서는 안전한 값인지만 본다
 if(out.act&&x.set&&typeof x.set==='object'&&!Array.isArray(x.set)){
  const set:Record<string,unknown>={}
  for(const [k,v] of Object.entries(x.set).slice(0,24)){
   if(!/^[a-z]{1,6}\d?$/.test(k))continue
   if(typeof v==='boolean')set[k]=v
   else if(typeof v==='number'){if(Number.isInteger(v)&&v>=0&&v<=999)set[k]=v}
   else if(typeof v!=='string'||!v)continue
   else if(k==='cut'){if(v.length<=65000&&/^data:image\/(?:webp;base64,UklGR|png;base64,iVBORw0KGgo)[A-Za-z0-9+/]+=*$/.test(v))set[k]=v}
   else if(k==='path'){if(/^\d{1,3},\d{1,3}(?: \d{1,3},\d{1,3}){5,79}$/.test(v))set[k]=v}
   else if(v.length<=60&&!/[\u0000-\u001F\u007F]/.test(v)&&v.trim())set[k]=v.trim()
  }
  if(Object.keys(set).length)out.set=set
 }
 // 블록 하나에만 준 값. me는 프로필
 if(x.only&&typeof x.only==='object'&&!Array.isArray(x.only)){
  const only:Record<string,unknown>={}
  for(const [id,o] of Object.entries(x.only as Record<string,any>).slice(0,61)){
   if(id!=='me'&&!/^b[a-f0-9]{12}$/.test(id)||!o||typeof o!=='object')continue
   const one:Record<string,unknown>={}
   for(const k of ['btn','btnText','ink'])if(typeof o[k]==='string'&&/^#[0-9a-f]{6}$/i.test(o[k]))one[k]=o[k]
   for(const [k,ok] of Object.entries({shape:['line','pill','soft','square','outline'],shade:lookChoice.shade,fx:lookChoice.fx,font:['base',...lookChoice.font]}))if(typeof o[k]==='string'&&ok.includes(o[k]))one[k]=o[k]
   for(const [k,min,max] of [['radius',0,40],['depth',1,12],['w',20,100],['h',40,300],['z',50,250],['x',0,100]] as const)if(Number.isInteger(o[k])&&o[k]>=min&&o[k]<=max)one[k]=o[k]
   if(Object.keys(one).length)only[id]=one
  }
  if(Object.keys(only).length)out.only=only
 }
 return out
}

// 구조픽이 예시로 쓰는 주소
const showcase=['harin','doyun','mono','bunjive','runday','loopla','mongreek','janwol','gyeolseung','shim','meongsalon','mulnat','seolhwa','ohunesi']
// 프리미엄 이용권. 확인하지 못하면 꺼진 것으로 본다
async function premium(mode:string,sid:string,h:string,d:unknown={}):Promise<any>{
 const k=env('SUPABASE_SERVICE_ROLE_KEY')
 try{return await jsonCall(env('SUPABASE_URL')+'/rest/v1/rpc/gp_me_premium',{method:'POST',headers:{apikey:k,Authorization:'Bearer '+k,'Content-Type':'application/json'},body:JSON.stringify({op:mode,sid,h,d})})}catch{return {on:false,fail:true}}
}

const answer=(d:unknown)=>Response.json(d,{headers:{'Cache-Control':'no-store'}})

const env=(k:string)=>Deno.env.get(k)||''
const graph='https://graph.instagram.com'
const callback=env('SUPABASE_URL')+'/functions/v1/gujopick-me?oauth=instagram'
const platformOrigin=(host:unknown)=>host==='gujo.me'?'https://gujo.me':'https://gujopick.com'
const instagramState=(state:string,host:unknown)=>host==='gujo.me'?'me.'+state:state
const instagramReturn=(raw:string)=>({host:raw.startsWith('me.')?'gujo.me':'gujopick.com',state:raw.startsWith('me.')?raw.slice(3):raw})
const igApp=env('ME_IG_APP_ID'),igSecret=env('ME_IG_APP_SECRET'),igVerify=env('ME_IG_VERIFY')
const igReady=!!(igApp&&igSecret&&igVerify) // disabled until Meta review and token storage setup
const opaque=()=>crypto.randomUUID().replaceAll('-','')+crypto.randomUUID().replaceAll('-','')
async function jsonCall(url:string,init:RequestInit={}){
 const r=await fetch(url,{...init,signal:AbortSignal.timeout(6500)})
 if(!r.ok)throw Error('provider')
 return await r.json()
}
async function sys(op:string,d:any,service='gp_me_tools'){
 const k=env('SUPABASE_SERVICE_ROLE_KEY')
 return jsonCall(env('SUPABASE_URL')+'/rest/v1/rpc/'+service,{method:'POST',headers:{apikey:k,Authorization:'Bearer '+k,'Content-Type':'application/json'},body:JSON.stringify({op,d,sid:'',h:'',v:0})})
}
async function instagram(req:Request,url:URL){
 const q=url.searchParams
 const hook=q.get('webhook')||''
 let signing=igSecret,verify=igVerify,limit=''
 if(/^[0-9a-f-]{36}$/.test(hook)){
  const cfg=await sys('igHook',{hook})
  if(!cfg?.secret)throw Error()
  const plain=JSON.parse(await protect(cfg.secret,cfg.uid+'/hook',true))
  signing=plain.secret;verify=plain.verify;limit=cfg.uid
 }else if(hook||!igReady)return new Response('Integration unavailable',{status:503})
 if(!limit&&['deauthorize','delete'].includes(q.get('oauth')||'')){
  // Meta 심사에 필요한 주소. 서명된 요청이 오면 그 계정의 연결과 규칙을 지운다
  if(req.method!=='POST'||Number(req.headers.get('content-length'))>20000)return new Response(null,{status:405})
  const [sig,body]=String(new URLSearchParams(await req.text()).get('signed_request')||'').split('.')
  const mac=await crypto.subtle.importKey('raw',new TextEncoder().encode(igSecret),{name:'HMAC',hash:'SHA-256'},false,['verify'])
  if(!sig||!body||!await crypto.subtle.verify('HMAC',mac,unb64u(sig),new TextEncoder().encode(body)))return new Response(null,{status:403})
  const uid=String(JSON.parse(new TextDecoder().decode(unb64u(body))).user_id||'');if(!/^\d{1,32}$/.test(uid))return new Response(null,{status:400})
  await more('igForget',{uid})
  const code=(await sign(igSecret,'delete:'+uid)).slice(0,16)
  return Response.json({url:'https://gujo.me/privacy',confirmation_code:code})
 }
 if(!limit&&req.method==='GET'&&q.get('oauth')==='instagram'){
  const {host,state}=instagramReturn(q.get('state')||''),code=q.get('code')||''
  const params=new URLSearchParams({state:/^[a-f0-9-]{36}$/.test(state)?state:'',code:code.length<=4096&&!q.has('error')?code:''})
  return new Response(null,{status:303,headers:{'Cache-Control':'no-store','Referrer-Policy':'no-referrer',Location:platformOrigin(host)+'/me/dashboard?tab=growth#igReturn='+params}})
 }
 if(req.method==='GET'&&q.get('hub.mode')==='subscribe'&&q.get('hub.verify_token')===verify)return new Response(q.get('hub.challenge'))
 const raw=await req.arrayBuffer(),sig=req.headers.get('x-hub-signature-256')||''
 if(!/^sha256=[a-f0-9]{64}$/.test(sig)||raw.byteLength>250000)return new Response(null,{status:403})
 const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(signing),{name:'HMAC',hash:'SHA-256'},false,['verify'])
 const bytes=Uint8Array.from(sig.slice(7).match(/../g)!,k=>parseInt(k,16))
 if(!await crypto.subtle.verify('HMAC',key,bytes,raw))return new Response(null,{status:403})
 const event=JSON.parse(new TextDecoder().decode(raw))
 for(const e of event.entry||[])for(const c of e.changes||[]){
  const value=c.value,uid=String(e.id)
  if(limit&&limit!==uid)continue
  if(c.field!=='comments'||!value?.id||!value?.media?.id||!value.text||value.parent_id||String(value.from?.id)===uid||!/^\d+$/.test(uid))continue
  const rec={uid,source:limit?hook:'official',comment:String(value.id),media:String(value.media.id),text:String(value.text).slice(0,2500)}
  const m=await sys('igMatch',rec)
  if(!m.token)continue
  try{
   const sent=await jsonCall(graph+'/'+uid+'/messages',{method:'POST',headers:{Authorization:'Bearer '+await protect(m.token,uid,true),'Content-Type':'application/json'},body:JSON.stringify({recipient:{comment_id:rec.comment},message:{text:m.message}})})
   if(sent.message_id){
    await sys('igSent',{uid,comment:rec.comment})
    if(m.publicReply&&/^\d+$/.test(rec.comment))await jsonCall(graph+'/'+rec.comment+'/replies',{method:'POST',headers:{Authorization:'Bearer '+await protect(m.token,uid,true),'Content-Type':'application/json'},body:JSON.stringify({message:m.publicReply})})
   }
  }catch{}
 }
 return new Response('EVENT_RECEIVED')
}
async function domainRPC(action:string,info:any={},session_id='',handle_id=''){
 const k=env('SUPABASE_SERVICE_ROLE_KEY')
 return jsonCall(env('SUPABASE_URL')+'/rest/v1/rpc/gp_me_domains',{method:'POST',headers:{apikey:k,Authorization:'Bearer '+k,'Content-Type':'application/json'},body:JSON.stringify({action,info,session_id,handle_id})})
}
const firstDomain='me-first.gujopick.com'
function normalizeDomain(input:string,first=false){
 if(first&&input===firstDomain)return firstDomain
 const raw=bizText(input,300,true).trim().toLowerCase().replace(/^https?:\/\//,'').replace(/\/?$/,'').replace(/\.$/,'')
 if(/[\s/@:#?%\\]/.test(raw))throw Error()
 const host=new URL('https://'+raw).hostname
 if(host.length>253||!/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:[a-z]{2,63}|xn--[a-z0-9-]{2,59})$/.test(host)||/(^|\.)(gujo\.me|gujopick\.com|vercel\.app|supabase\.co|localhost|internal|local|invalid|test|example|resellze\.com)$/.test(host))throw Error()
 return host
}
async function checkTLS(host:string){
 // Pin the destination to Vercel's edge. SNI and certificate validation use the customer's hostname.
 let socket:any
 let expired=false
 const check=async()=>{
  socket=await Deno.connect({hostname:'216.150.1.1',port:443})
  if(expired){socket.close();return false}
  socket=await Deno.startTls(socket,{hostname:host,alpnProtocols:['http/1.1']})
  await socket.write(new TextEncoder().encode('GET /me/editor HTTP/1.1\r\nHost: '+host+'\r\nAccept-Encoding: identity\r\nConnection: close\r\n\r\n'))
  let body='';const buf=new Uint8Array(4096),dec=new TextDecoder()
  while(body.length<24576){
   const n=await socket.read(buf);if(!n)break
   body+=dec.decode(buf.subarray(0,n),{stream:true})
   if(/^HTTP\/1\.[01] 200 /.test(body)&&body.includes('구조픽 ME'))return true
  }
  return false
 }
 let id:any
 try{return await Promise.race([check(),new Promise<boolean>(res=>{id=setTimeout(()=>res(false),6500)})])}
 finally{expired=true;clearTimeout(id);try{socket?.close()}catch{}}
}
async function vercelDomain(host:string,token:string,verify=false){
 const path='https://api.vercel.com/v9/projects/gujopick/domains/'+host
 const headers={Authorization:'Bearer '+token,'Content-Type':'application/json'}
 const req=(url:string,opt:RequestInit={})=>fetch(url,{headers,redirect:'error',signal:AbortSignal.timeout(5000),...opt})
 let r=await req(path)
 if(r.status===404&&verify)r=await req('https://api.vercel.com/v10/projects/gujopick/domains',{method:'POST',body:JSON.stringify({name:host})})
 if(r.status===409)return {status:'conflict'}
 if([401,403,404].includes(r.status))return {status:'operator'}
 if(!r.ok)return {status:'retry'}
 let entry=await r.json()
 if(entry.name!==host||entry.redirect||entry.gitBranch||entry.customEnvironmentId)return {status:'conflict'}
 if(!entry.verified&&verify){
  const result=await req(path+'/verify',{method:'POST'})
  if(result.ok)entry=await result.json()
 }
 if(!entry.verified){
  const v=entry.verification?.find((v:any)=>v.type==='TXT')
  return {status:'verify',note:v?'TXT · '+v.domain+' → '+v.value:''}
 }
 return {status:'registered'}
}
async function domainStatus(job:any){
 const host=normalizeDomain(job.domain,job.site==='bd46de78-06fa-481a-b719-560c896498ff')
 const dns=async(name:string,type:string)=>(await jsonCall('https://dns.google/resolve?type='+type+'&name='+encodeURIComponent(name))).Answer||[]
 const proof=await dns('_gujopick.'+host,'TXT')
 if(!proof.some((a:any)=>a.type===16&&a.name.toLowerCase().replace(/\.$/,'')==='_gujopick.'+host&&a.data.replaceAll('"','')==='gp-me='+job.proof))return {status:'txt'}
 const token=env('ME_VERCEL_TOKEN')
 if(!token)return {status:'operator'}
 const reg=await vercelDomain(host,token,true)
 if(reg.status!=='registered')return reg
 const addr=await dns(host,'A')
 // Edge addresses vary by resolver and location. Validate the actual alias instead of comparing independent DNS responses.
 const target='9c7496c890c09c0b.vercel-dns-016.com'
 const canonical=(v:string)=>v.toLowerCase().replace(/\.$/,'')
 const alias=addr.find((a:any)=>a.type===5&&canonical(a.name)===host)
 const records=addr.filter((a:any)=>a.type===1)
 if(alias){
  if(canonical(alias.data)!==target||!records.length)return {status:'dns'}
 }else if(!records.length||!records.every((a:any)=>canonical(a.name)===host&&a.data==='216.150.1.1'))return {status:'dns'}
 try{return {status:await checkTLS(host)?'live':'tls'}}catch{return {status:'tls'}}
}
async function domainRun(ticket:string){
 const job=await domainRPC('claim',{ticket})
 if(!job?.domain)return answer({ok:false})
 let result:any
 try{result=await domainStatus(job)}catch{result={status:'retry'}}
 await domainRPC('finish',{...job,...result})
 return answer({ok:true})
}
async function sign(key:string,text:string){
 const enc=new TextEncoder()
 const k=await crypto.subtle.importKey('raw',enc.encode(key),{name:'HMAC',hash:'SHA-256'},false,['sign'])
 return [...new Uint8Array(await crypto.subtle.sign('HMAC',k,enc.encode(text)))].map(n=>n.toString(16).padStart(2,'0')).join('')
}
async function commerce(op:string,d:any,tool:any){
 const key=bizText(d.key,160,true),secret=bizText(d.secret,240,true)
 if(!/^[\w.-]+$/.test(key)||!secret)throw Error()
 if(op==='smartImport'){
  const store=bizText(d.store,80,true)
  if(!/^[a-z0-9_-]+$/i.test(store)||!Number.isInteger(d.page)||d.page<1||d.page>1000||!/^\$2[aby]\$0[4-9]\$[./A-Za-z0-9]{22}$/.test(secret))throw Error()
  
  const timestamp=String(Date.now()),client_secret_sign=btoa(hashSync(key+'_'+timestamp,secret))
  const base='https://api.commerce.naver.com/external/v1/'
  const auth=await jsonCall(base+'oauth2/token',{method:'POST',body:new URLSearchParams({client_id:key,timestamp,client_secret_sign,grant_type:'client_credentials',type:'SELF'})})
  if(!auth.access_token)throw Error()
  const list=await jsonCall(base+'products/search',{method:'POST',headers:{Authorization:'Bearer '+auth.access_token,'Content-Type':'application/json'},body:JSON.stringify({page:d.page,size:30,productStatusTypes:['SALE']})})
  const rows=(list.contents||[]).flatMap((x:any)=>x.channelProducts||[]).filter((p:any)=>p.statusType==='SALE'&&/^\d+$/.test(p.channelProductNo)&&(!p.channelServiceType||p.channelServiceType==='STOREFARM')).map((p:any)=>({label:String(p.name||p.channelProductNo).slice(0,48),body:p.salePrice?Number(p.salePrice).toLocaleString('ko-KR')+'원':'',url:'https://smartstore.naver.com/'+store+'/products/'+p.channelProductNo}))
  return answer({rows})
 }
 if(op==='coupangLinks'){
  if(!Array.isArray(d.urls)||!d.urls.length||d.urls.length>10)throw Error()
  const coupangUrls=d.urls.map((u:string)=>{
   const x=new URL(u)
   if(x.protocol!=='https:'||!['www.coupang.com','m.coupang.com','coupang.com'].includes(x.hostname)||x.username||x.password||x.port||u.length>500)throw Error()
   return x.href
  })
  const date=new Date().toISOString().replace(/[-:]/g,'').slice(2,15)+'Z'
  const path='/v2/providers/affiliate_open_api/apis/openapi/v1/deeplink'
  const sig=await sign(secret,date+'POST'+path)
  const ret=await jsonCall('https://api-gateway.coupang.com'+path,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'CEA algorithm=HmacSHA256, access-key='+key+', signed-date='+date+', signature='+sig},body:JSON.stringify({coupangUrls})})
  if(ret.rCode!=='0'||ret.data?.length!==coupangUrls.length)throw Error()
  return answer({rows:ret.data.map((r:any,i:number)=>{
   const url=new URL(r.shortenUrl||r.shortUrl||r.landingUrl)
   if(url.protocol!=='https:'||!url.hostname.endsWith('.coupang.com')||url.username||url.password)throw Error()
   return {label:'쿠팡 추천 상품 '+(i+1),url:url.href,disclosure:'이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.'}
  })})
 }
 if(op==='alimSend'){
  const {pfId,templateId,from,variables,id,status}=d
  if(!/^[a-f0-9-]{36}$/.test(id)||![pfId,templateId].every(s=>/^[a-zA-Z0-9_-]{5,80}$/.test(s))||!/^0\d{7,10}$/.test(from)||!variables||Array.isArray(variables)||typeof variables!=='object'||Object.keys(variables).length>15||!Object.entries(variables).every(([k,v])=>/^#\{[^{}]{1,35}\}$/.test(k)&&typeof v==='string'&&v.length<=200))throw Error()
  const claim=await tool('notifyClaim',{id,status})
  if(claim.error)return answer(claim)
  const to=String(claim.phone).replace(/[- ]/g,'')
  if(!/^01[016789]\d{7,8}$/.test(to)||to!==d.to)throw Error()
  const date=new Date().toISOString(),salt=opaque(),signature=await sign(secret,date+salt)
  const res=await jsonCall('https://api.solapi.com/messages/v4/send-many/detail',{method:'POST',headers:{Authorization:'HMAC-SHA256 apiKey='+key+', date='+date+', salt='+salt+', signature='+signature,'Content-Type':'application/json'},body:JSON.stringify({messages:[{type:'ATA',to,from,kakaoOptions:{pfId,templateId,variables,disableSms:true}}]})})
  if(!res.groupInfo?.groupId||res.failedMessageList?.length)throw Error()
  return answer({group:res.groupInfo.groupId})
 }
 throw Error()
}
async function protect(value:string,uid:string,open=false){
 const enc=new TextEncoder(),config=await sys('secretKey',{})
 if(!/^[a-f0-9]{64}$/.test(config?.value))throw Error()
 const k=await crypto.subtle.importKey('raw',Uint8Array.from(config.value.match(/../g),(s:string)=>parseInt(s,16)),{name:'AES-GCM'},false,['encrypt','decrypt'])
 const data=open?Uint8Array.from(atob(value),c=>c.charCodeAt(0)):enc.encode(value)
 const iv=open?data.slice(0,12):crypto.getRandomValues(new Uint8Array(12))
 const params={name:'AES-GCM',iv,additionalData:enc.encode(uid)}
 if(open)return new TextDecoder().decode(await crypto.subtle.decrypt(params,k,data.slice(12)))
 return btoa(String.fromCharCode(...iv,...new Uint8Array(await crypto.subtle.encrypt(params,k,data))))
}

const revenueOps=['revenue','adNew','adState','plan']
function revenueFields(op:string,d:any){
 if(op==='revenue')return {}
 if(op==='adState'){
  if(!/^[a-f0-9-]{36}$/.test(d.id)||!['void','confirmed','paid'].includes(d.state))throw Error()
  return {id:d.id,state:d.state,ref:bizText(d.ref,60,d.state==='paid')}
 }
 const block=bizText(d.block,13,true)
 if(!/^b[a-f0-9]{12}$/.test(block))throw Error()
 if(op==='plan'){
  if(typeof d.price!=='string'||!/^price_[A-Za-z0-9]{1,100}$/.test(d.price))throw Error()
  return {block,price:d.price}
 }
 for(const str of [d.starts,d.ends])if(!/^20\d\d-\d\d-\d\d$/.test(str)||new Date(str).toISOString().slice(0,10)!==str)throw Error()
 if(d.ends<d.starts||!Number.isInteger(d.gross)||d.gross<1||d.gross>999999999||!Number.isInteger(d.bps)||d.bps<0||d.bps>10000)throw Error()
 return {block,advertiser:bizText(d.advertiser,60,true),starts:d.starts,ends:d.ends,gross:d.gross,bps:d.bps}
}
// Only signed events from seller-owned endpoints. No API key, card data or customer email.
function cycleFields(e:any){
 const s=e.data?.object
 if(e.livemode!==true||!/^evt_[A-Za-z0-9]+$/.test(e.id)||!Number.isSafeInteger(e.created))return
 const base={event:e.id,at:e.created}
 if(e.type==='customer.subscription.deleted'&&s?.object==='subscription'&&/^sub_[A-Za-z0-9]+$/.test(s.id))return {...base,type:'ended',sub:s.id}
 if(!['invoice.paid','invoice.payment_failed'].includes(e.type)||s?.object!=='invoice'||s.currency!=='krw'||!/^in_[A-Za-z0-9]+$/.test(s.id))return
 const sub=s.parent?.subscription_details?.subscription||s.subscription
 const line=s.lines?.data?.[0],price=line?.pricing?.price_details?.price||line?.price?.id
 if(s.lines?.has_more||s.lines?.data?.length!==1||!/^price_[A-Za-z0-9]+$/.test(price)||!/^sub_[A-Za-z0-9]+$/.test(sub)||!Number.isSafeInteger(line?.period?.end))return
 const paid=e.type==='invoice.paid'
 if(paid&&(s.status!=='paid'||!Number.isSafeInteger(s.amount_paid)||s.amount_paid<0))return
 return {...base,sub,price,until:line.period.end,invoice:s.id,type:paid?'paid':'failed',amount:paid?s.amount_paid:0}
}

function billingReady(){
 return env('ME_PLATFORM_ENABLED')==='yes'&&/^price_[A-Za-z0-9]+$/.test(env('ME_PLATFORM_PRICE'))&&/^whsec_/.test(env('ME_PLATFORM_SIGNING'))&&/^[a-f0-9-]{36}$/.test(env('ME_PLATFORM_HOOK'))&&/^(sk|rk)_live_/.test(env('ME_PLATFORM_KEY'))
}
async function accountBilling(op:string,account:any,host:unknown){
 const manage=op==='billingManage',owner=account.owner,customer=account.plan?.customer
 if(!owner||!billingReady()||(manage?!customer:account.plan?.ongoing))return {error:'현재 구독 설정과 결제 연결 상태를 확인하세요.'}
 const back=platformOrigin(host)+'/me/dashboard?tab=growth'
 const headers:Record<string,string>={Authorization:'Bearer '+env('ME_PLATFORM_KEY'),'Content-Type':'application/x-www-form-urlencoded'}
 const params=new URLSearchParams()
 if(manage){params.set('customer',customer);params.set('return_url',back)}
 else{
  const price=env('ME_PLATFORM_PRICE')
  headers['Idempotency-Key']='me-'+owner+'-'+price+'-'+Math.floor(Date.now()/3600000)
  params.set('mode','subscription');params.set('line_items[0][price]',price);params.set('line_items[0][quantity]','1')
  params.set('subscription_data[metadata][me_owner]',owner)
  params.set('success_url',back);params.set('cancel_url',back)
  if(customer)params.set('customer',customer)
 }
 const result=await jsonCall('https://api.stripe.com/v1/'+(manage?'billing_portal':'checkout')+'/sessions',{method:'POST',headers,body:params})
 if(new URL(result.url).origin!==(manage?'https://billing.stripe.com':'https://checkout.stripe.com'))throw Error()
 return {url:result.url}
}

async function stripeEvent(req:Request,hook:string){
 const bad=()=>new Response(null,{status:400})
 if(!/^[a-f0-9-]{36}$/.test(hook)||req.method!=='POST'||Number(req.headers.get('content-length'))>300000)return bad()
 const parts=(req.headers.get('stripe-signature')||'').split(',').map(v=>v.trim())
 const t=parts.find(v=>v.startsWith('t='))?.slice(2)
 if(!t||!/^\d+$/.test(t)||Math.abs(Date.now()/1000-Number(t))>300)return bad()
 const raw=await req.text()
 if(raw.length>300000)return bad()
 const platform=hook===env('ME_PLATFORM_HOOK')&&!!env('ME_PLATFORM_SIGNING')
 const cfg=platform?{secret:env('ME_PLATFORM_SIGNING'),site:''}:await sys('paymentKey',{hook})
 if(!cfg?.secret)return bad()
 const enc=new TextEncoder()
 const key=await crypto.subtle.importKey('raw',enc.encode(platform?cfg.secret:await protect(cfg.secret,cfg.site+'/stripe',true)),{name:'HMAC',hash:'SHA-256'},false,['verify'])
 let ok=false
 for(const p of parts.filter(p=>/^v1=[0-9a-f]{64}$/.test(p)).slice(0,4)){
  const sig=Uint8Array.from(p.slice(3).match(/../g)!,h=>parseInt(h,16))
  if(await crypto.subtle.verify('HMAC',key,sig,enc.encode(t+'.'+raw)))ok=true
 }
 if(!ok)return bad()
 const e=JSON.parse(raw),s=e.data?.object
 const cycle=cycleFields(e)
 if(platform){
  const owner=s?.parent?.subscription_details?.metadata?.me_owner||s?.subscription_details?.metadata?.me_owner||s?.metadata?.me_owner
  if(cycle&&/^cus_[a-zA-Z0-9]+$/.test(s.customer)&&(cycle.type==='ended'||(cycle.price===env('ME_PLATFORM_PRICE')&&/^[a-f0-9-]{36}$/.test(owner)&& (cycle.type!=='paid'||cycle.amount>0)))){
   await sys('billingEvent',{...cycle,customer:s.customer,owner:/^[a-f0-9-]{36}$/.test(owner)?owner:null})
  }
  return new Response(null,{status:204})
 }
 if(e.livemode===true&&['checkout.session.completed','checkout.session.async_payment_succeeded'].includes(e.type)&&s?.object==='checkout.session'&&s.mode==='payment'&&s.status==='complete'&&s.payment_status==='paid'&&['usd','jpy'].includes(s.currency)&&Number.isSafeInteger(s.amount_total)&&s.amount_total>0&&/^cs_live_[A-Za-z0-9]+$/.test(s.id)&&/^plink_[A-Za-z0-9]+$/.test(s.payment_link)){
  await sys('fxPaid',{hook,cipher:cfg.secret,session:s.id,link:s.payment_link,ccy:s.currency,amount:s.amount_total})
 }
 if(cycle)await sys('cycle',{...cycle,hook,cipher:cfg.secret},'gp_me_revenue')
 if(s?.mode!=='subscription'&&e.livemode===true&&['checkout.session.completed','checkout.session.async_payment_succeeded'].includes(e.type)&&s?.object==='checkout.session'&&s.status==='complete'&&s.payment_status==='paid'&&s.currency==='krw'&&Number.isSafeInteger(s.amount_total)&&s.amount_total>0&&/^cs_live_[A-Za-z0-9]+$/.test(s.id)&&/^plink_[A-Za-z0-9]+$/.test(s.payment_link)&&/^[0-9a-f-]{36}$/.test(s.client_reference_id)){
  const out=await sys('settle',{hook,cipher:cfg.secret,session:s.id,link:s.payment_link,ref:s.client_reference_id,amount:s.amount_total})
  if(out?.error)throw Error()
 }
 return new Response(null,{status:204})
}
async function alertOwner(id:string){
 const cfg=await sys('alertTake',{id})
 if(!cfg?.secret)return
 let result='check'
 try{
  const {key,secret,from,to,pfId,templateId}=JSON.parse(await protect(cfg.secret,cfg.site+'/alert',true))
  const date=new Date().toISOString(),salt=opaque(),signature=await sign(secret,date+salt)
  const headers={Authorization:'HMAC-SHA256 apiKey='+key+', date='+date+', salt='+salt+', signature='+signature,'Content-Type':'application/json'}
  const r=await jsonCall('https://api.solapi.com/messages/v4/send-many/detail',{method:'POST',headers,body:JSON.stringify({messages:[{type:'ATA',to,from,kakaoOptions:{pfId,templateId,disableSms:true,variables:{'#{항목}':cfg.label}}}]})})
  if(r.groupInfo?.groupId&&!r.failedMessageList?.length)result='accepted'
 }catch{}
 await sys('alertDone',{id,result})
}
async function sellerConfig(op:string,d:any,tool:any){
 const {site}=await tool('ownerSite')
 if(!site)throw Error()
 if(op==='offerSet'){
  const block=bizText(d.block,13,true)
  if(!/^b[0-9a-f]{12}$/.test(block))throw Error()
  if(d.off===true)return answer(await tool(op,{block}))
  const link=bizText(d.link,100,true)
  if(!/^plink_[A-Za-z0-9]+$/.test(link))throw Error()
  const payload:any={block,link}
  if(d.target){
   const u=new URL(bizText(d.target,500,true))
   if(u.username||u.password||u.protocol!=='https:'||u.href.length>500)throw Error()
   payload.target=u.href
  }
  return answer(await tool(op,payload))
 }
 if(d.off===true)return answer(await tool(op,{}))
 if(op==='stripeSet'){
  const secret=bizText(d.secret,180,true)
  if(!/^whsec_[a-zA-Z0-9]{16,}$/.test(secret))throw Error()
  return answer(await tool(op,{cipher:await protect(secret,site+'/stripe')}))
 }
 const a:any={}
 for(const k of ['key','secret','from','to','pfId','templateId'])a[k]=bizText(d[k],200,true)
 if(!/^[\w.-]+$/.test(a.key)||!/^0\d{7,10}$/.test(a.from)||!/^01[016789]\d{7,8}$/.test(a.to)||![a.pfId,a.templateId].every(v=>/^[\w-]{5,80}$/.test(v)))throw Error()
 return answer(await tool(op,{cipher:await protect(JSON.stringify(a),site+'/alert')}))
}

// ── 새로 연 기능(기기 알림, 페이앱, 서버 메일)이 쓰는 DB 함수
async function more(op:string,d:any={},sid='',h=''){
 const k=env('SUPABASE_SERVICE_ROLE_KEY')
 return jsonCall(env('SUPABASE_URL')+'/rest/v1/rpc/gp_me_more',{method:'POST',headers:{apikey:k,Authorization:'Bearer '+k,'Content-Type':'application/json'},body:JSON.stringify({op,d,sid,h,v:0})})
}
const b64u=(a:Uint8Array)=>btoa(String.fromCharCode(...a)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
const unb64u=(t:string)=>Uint8Array.from(atob(t.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
const join=(...a:Uint8Array[])=>{const o=new Uint8Array(a.reduce((n,x)=>n+x.length,0));let i=0;for(const x of a){o.set(x,i);i+=x.length}return o}
const bytes=(t:string)=>new TextEncoder().encode(t)
const sha=async(t:string)=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes(t)))].map(n=>n.toString(16).padStart(2,'0')).join('')

// ── 새 접수 기기 알림(Web Push). 열쇠는 처음 쓸 때 서버가 만들어 금고에 넣는다. 사람이 만지지 않는다
let pushJwk:any
async function pushKey(){
 if(pushJwk)return pushJwk
 let v=(await more('pushKey')).value
 if(!v){
  const pair=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']) as CryptoKeyPair
  const {x,y,d}=await crypto.subtle.exportKey('jwk',pair.privateKey)
  v=(await more('pushKey',{value:JSON.stringify({x,y,d})})).value
 }
 return pushJwk=JSON.parse(v)
}
const pushPublic=(k:any)=>b64u(join(Uint8Array.of(4),unb64u(k.x),unb64u(k.y)))
function pushHost(raw:string){
 const u=new URL(raw)
 if(u.protocol!=='https:'||u.username||u.password||u.port||raw.length>1500||!(['fcm.googleapis.com','updates.push.services.mozilla.com','web.push.apple.com'].includes(u.hostname)||u.hostname.endsWith('.notify.windows.com')||u.hostname.endsWith('.push.apple.com')))throw Error()
 return u
}
// RFC 8291: 받는 기기만 풀 수 있게 잠근다. 알림 회사도 내용을 볼 수 없다
async function pushBody(dev:any,text:string){
 const ua=unb64u(dev.p256dh),secret=unb64u(dev.auth),salt=crypto.getRandomValues(new Uint8Array(16))
 const pair=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']) as CryptoKeyPair
 const own=new Uint8Array(await crypto.subtle.exportKey('raw',pair.publicKey))
 const peer=await crypto.subtle.importKey('raw',ua,{name:'ECDH',namedCurve:'P-256'},false,[])
 const shared=new Uint8Array(await crypto.subtle.deriveBits({name:'ECDH',public:peer},pair.privateKey,256))
 const hkdf=async(ikm:Uint8Array,salt:Uint8Array,info:Uint8Array,n:number)=>new Uint8Array(await crypto.subtle.deriveBits({name:'HKDF',hash:'SHA-256',salt,info},await crypto.subtle.importKey('raw',ikm,'HKDF',false,['deriveBits']),n*8))
 const ikm=await hkdf(shared,secret,join(bytes('WebPush: info\0'),ua,own),32)
 const cek=await hkdf(ikm,salt,bytes('Content-Encoding: aes128gcm\0'),16),nonce=await hkdf(ikm,salt,bytes('Content-Encoding: nonce\0'),12)
 const sealed=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv:nonce},await crypto.subtle.importKey('raw',cek,'AES-GCM',false,['encrypt']),join(bytes(text),Uint8Array.of(2))))
 return join(salt,Uint8Array.of(0,0,16,0,65),own,sealed)
}
async function pushSend(devices:any[],message:any){
 if(!devices?.length)return {ok:0,gone:0}
 const jwk=await pushKey(),pub=pushPublic(jwk)
 const key=await crypto.subtle.importKey('jwk',{kty:'EC',crv:'P-256',...jwk},{name:'ECDSA',namedCurve:'P-256'},false,['sign'])
 const gone:string[]=[];let ok=0
 await Promise.all(devices.map(async dev=>{
  try{
   const u=pushHost(dev.endpoint),head=b64u(bytes('{"alg":"ES256","typ":"JWT"}'))+'.'+b64u(bytes(JSON.stringify({aud:u.origin,exp:Math.floor(Date.now()/1000)+43200,sub:'https://gujo.me/'})))
   const jwt=head+'.'+b64u(new Uint8Array(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},key,bytes(head))))
   const res=await fetch(u,{method:'POST',redirect:'error',headers:{TTL:'43200',Urgency:'high','Content-Encoding':'aes128gcm','Content-Type':'application/octet-stream',Authorization:'vapid t='+jwt+', k='+pub},body:await pushBody(dev,JSON.stringify(message)),signal:AbortSignal.timeout(6000)})
   if(res.ok)ok++;else if([404,410].includes(res.status))gone.push(dev.id);else console.warn('push',res.status)
   await res.body?.cancel()
  }catch(e){console.warn('push',(e as Error).name)}
 }))
 if(gone.length)await more('pushGone',{ids:gone})
 return {ok,gone:gone.length}
}
const pushWords:Record<string,string>={inquiry:'새 문의가 왔어요',reservation:'새 예약 요청이 왔어요',goods:'새 주문이 왔어요',digital:'새 주문이 왔어요',vod:'새 주문이 왔어요',tip:'새 후원이 왔어요',application:'새 신청서가 왔어요',subscribe:'소식 구독자가 늘었어요',guest:'방명록에 새 글이 있어요'}
async function pushLetter(id:string,title=''){
 const t=await more('pushTargets',{id})
 const say=title||pushWords[t.kind]||'새 접수가 왔어요',body=[t.name,t.label].filter(Boolean).join(', ')
 const got=await pushSend(t.devices,{title:say,body,h:t.handle,tag:id})
 // 휴대폰 알림이 한 대에도 닿지 않으면 가입한 이메일로 알린다. 손님 이름과 연락처, 내용은 메일에 적지 않는다
 if(!got.ok&&t.mail)await letterMail(id,t.mail,say,body,t.handle)
}
async function letterMail(id:string,to:string,say:string,body:string,handle:string){
 if(!mailReady()||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to))return
 const link='https://gujo.me/me/dashboard?tab=inbox&h='+encodeURIComponent(handle||'')
 const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env('RESEND_API_KEY'),'Content-Type':'application/json','Idempotency-Key':'letter-'+id},body:JSON.stringify({from:'구조픽 ME <'+mailFrom+'>',to:[to],subject:(say+': '+body).replace(/[\r\n]/g,' ').slice(0,90),text:[say+'.',body,'','손님 연락처와 내용은 접수함에서 볼 수 있어요.',link,'','휴대폰으로 바로 알림을 받으려면 관리 화면에서 알림을 켜 주세요.','','발송: 구조픽 ME, 애디랩컴퍼니'].join('\n')}),signal:AbortSignal.timeout(8000)})
 if(!r.ok)console.warn('letter mail',r.status);await r.body?.cancel()
}

// ── 페이앱: 판매자 본인 계정으로 결제받고, 결제 통보를 확인해 접수와 자료를 자동으로 처리한다
const payHome=()=>env('SUPABASE_URL')+'/functions/v1/gujopick-me?payapp='
async function payCall(params:Record<string,string>){
 const r=await fetch('https://api.payapp.kr/oapi/apiLoad.html',{method:'POST',redirect:'error',headers:{'Content-Type':'application/x-www-form-urlencoded; charset=utf-8'},body:new URLSearchParams(params),signal:AbortSignal.timeout(7000)})
 if(!r.ok)throw Error('payapp')
 return new URLSearchParams(await r.text())
}
function payLink(raw:string|null){
 const u=new URL(String(raw||'').replace(/^http:/,'https:'))
 if(u.protocol!=='https:'||!(u.hostname==='payapp.kr'||u.hostname.endsWith('.payapp.kr'))||u.username||u.password)throw Error('payapp')
 return u.href
}
const payPhone=(v:string)=>{const n=String(v||'').replace(/\D/g,'');return /^01[016789]\d{7,8}$/.test(n)?n:'01000000000'}
const payOpenKey=async(cipher:string,site:string)=>JSON.parse(await protect(cipher,site+'/payapp',true))
async function payStart(o:any){
 const key=await payOpenKey(o.secret,o.site)
 const q=await payCall({cmd:'payrequest',userid:key.userid,goodname:o.label,price:String(o.amount),recvphone:payPhone(o.contact),memo:'구조픽 ME 주문',smsuse:'n',checkretry:'y',var1:o.ref,var2:'order',feedbackurl:payHome()+o.hook,returnurl:'https://gujo.me/'+encodeURIComponent(o.handle)+'?paid=1'})
 if(q.get('state')!=='1')throw Error('payapp')
 return payLink(q.get('payurl'))
}
async function payEnd(key:any,rebill:string){
 const requestdate=new Date(Date.now()+32400000).toISOString().replace(/\D/g,'').slice(0,14)
 const q=await payCall({cmd:'rebillCancel',userid:key.userid,rebill_no:rebill,linkkey:key.linkkey,requestdate,hash:await sha(key.userid+requestdate+key.requestkey)})
 return q.get('state')==='1'
}
async function payEvent(req:Request,hook:string){
 const no=()=>new Response('FAIL',{status:400})
 if(req.method!=='POST'||!/^[a-f0-9-]{36}$/.test(hook)||Number(req.headers.get('content-length'))>30000)return no()
 const raw=await req.text();if(raw.length>30000)return no()
 const f=new URLSearchParams(raw),g=(k:string)=>f.get(k)||''
 const cfg=await more('payKey',{hook});if(!cfg.secret)return no()
 const key=await payOpenKey(cfg.secret,cfg.site)
 // 연동 KEY와 VALUE가 모두 맞고, 서명이 있으면 서명까지 맞아야 받아들인다
 if(g('userid')!==key.userid||g('linkkey')!==key.linkkey||g('linkval')!==key.linkval)return no()
 if(g('hash')&&g('hash').toLowerCase()!==await sha(key.userid+g('responsedate')+key.requestkey))return no()
 const state=g('pay_state'),mul=g('mul_no'),ref=g('var1'),amount=g('price').replace(/\D/g,''),base={hook,cipher:cfg.secret,mul,amount}
 if(!/^\d{1,20}$/.test(mul))return no()
 if(['4','99'].includes(state)&&g('var2')==='join'&&/^[a-f0-9-]{36}$/.test(ref)&&/^\d{1,20}$/.test(g('rebill_no')))await more('joinPaid',{...base,ref,rebill:g('rebill_no'),type:state==='4'?'paid':'failed'})
 else if(state==='4'&&/^[a-f0-9-]{36}$/.test(ref)){
  const out=await more('payPaid',{...base,ref})
  if(out.id&&!out.again)EdgeRuntime.waitUntil(more('payTargets',{id:out.id}).then((t:any)=>pushSend(t.devices,{title:'결제가 완료됐어요',body:[t.label,Number(amount).toLocaleString('ko-KR')+'원'].join(', '),h:t.handle,tag:out.id})).catch(()=>{}))
 }
 else if(['9','64','70','71'].includes(state))await more('payBack',{...base,part:['70','71'].includes(state)?'yes':'no'})
 return new Response('SUCCESS',{headers:{'Content-Type':'text/plain'}})
}

// ── 단체 메일. 발송 키(RESEND_API_KEY)와 보내는 주소(ME_MAIL_FROM)가 있으면 구조픽이 직접 보낸다
const mailFrom=env('ME_MAIL_FROM'),mailReady=()=>!!env('RESEND_API_KEY')&&/^[^\s@<>]+@[^\s@<>]+\.[a-z]+$/i.test(mailFrom)
const byeSign=async(id:string)=>(await sign((await sys('secretKey',{})).value,'bye:'+id)).slice(0,32)
async function byeOpen(token:string){const [id,sig]=String(token).split('.');if(!/^[a-f0-9-]{36}$/.test(id)||!sig||sig!==await byeSign(id))throw Error();return id}
async function mailRun(ticket:string){
 if(!mailReady())return answer({ok:false})
 const m=await more('mailTake',{ticket});if(!m.id)return answer({ok:false})
 let sent=0,failed=0
 const who=String(m.name||'구조픽 ME').replace(/["<>\r\n]/g,'')
 for(let i=0;i<m.to.length;i+=100){
  const part=m.to.slice(i,i+100)
  const list=await Promise.all(part.map(async(t:any)=>{
   const token=t.id+'.'+await byeSign(t.id),link='https://gujo.me/me/editor#bye='+token
   return {from:'"'+who+'" <'+mailFrom+'>',to:[t.mail],subject:m.title,...(m.reply?{reply_to:m.reply}:{}),text:m.body+'\n\n'+'-'.repeat(20)+'\n'+who+' gujo.me/'+m.handle+'\n이 페이지에서 소식 받기를 신청하셔서 보내 드려요.\n그만 받으려면 '+link+'\n\n발송 대행: 구조픽 ME, 애디랩컴퍼니\n서울특별시 강남구 역삼로 512, 5층 2535호, hello@gujopick.com',headers:{'List-Unsubscribe':'<'+env('SUPABASE_URL')+'/functions/v1/gujopick-me?bye='+token+'>','List-Unsubscribe-Post':'List-Unsubscribe=One-Click'}}
  }))
  try{
   const r=await fetch('https://api.resend.com/emails/batch',{method:'POST',headers:{Authorization:'Bearer '+env('RESEND_API_KEY'),'Content-Type':'application/json','Idempotency-Key':m.id+'-'+i},body:JSON.stringify(list),signal:AbortSignal.timeout(20000)})
   if(r.ok)sent+=part.length;else{failed+=part.length;console.warn('mail',r.status)}
   await r.body?.cancel()
  }catch{failed+=part.length}
 }
 await more('mailDone',{id:m.id,sent,failed})
 return answer({ok:true})
}
async function slipMail(m:any){
 if(!mailReady()||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m.to||'')||!/^[a-f0-9]{64}$/.test(m.token||''))return {ok:false}
 const shop=String(m.shop||'구조픽 ME').replace(/["<>\r\n]/g,''),link='https://gujo.me/me-order.html#receipt='+m.token,s=m.seller||{},line=(k:string,v:any)=>v?k+': '+String(v).replace(/[\r\n]/g,' '):null // null인 줄은 빼고, 빈 문자열은 문단 사이로 둔다
 const body=[m.kind==='tip'?shop+'에게 후원금을 보냈어요. 고맙습니다.':'결제가 끝났어요. 고맙습니다.','',line(m.kind==='tip'?'후원':'주문',m.label),line('선택',m.choice),line('금액',Number(m.amount).toLocaleString('ko-KR')+'원'),line('이용일',m.use),'',m.files?'자료 받기와 주문 내용 보기':'주문 내용과 환불 요청',link,'이 주소를 아는 사람은 누구나 열 수 있으니 다른 사람에게 보내지 마세요.','','판매자',line('이름',shop),line('대표자',s.boss),line('사업자등록번호',s.biz),line('연락처',s.tel),line('이메일',s.email),'','상품과 환불은 판매자가 책임져요. 구조픽은 통신판매중개자로 거래 당사자가 아니에요.','발송: 구조픽 ME, 애디랩컴퍼니'].filter(v=>v!==null).join('\n')
 const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env('RESEND_API_KEY'),'Content-Type':'application/json','Idempotency-Key':'slip-'+m.token.slice(0,32)},body:JSON.stringify({from:'"'+shop+'" <'+mailFrom+'>',to:[m.to],...(s.email?{reply_to:s.email}:{}),subject:(m.kind==='tip'?'후원해 주셔서 고맙습니다: ':m.files?'자료를 받아 보세요: ':'결제가 끝났어요: ')+String(m.label||'').replace(/[\r\n]/g,' ').slice(0,60),text:body}),signal:AbortSignal.timeout(9000)})
 if(!r.ok)console.warn('slip mail',r.status);await r.body?.cancel()
 return {ok:r.ok}
}
const moreOps=['pushInfo','pushOn','pushOff','pushTest','moreInfo','paySet','fileSet','joinPlan','joinLook','joinStart','joinView','joinCancel','joinStop','byeView']
async function moreRun(op:string,d:any,sid:string,h:string){
 const ask=(o:string,x:any={})=>more(o,x,sid,h)
 if(op==='pushInfo')return answer({...await ask('pushMine'),key:pushPublic(await pushKey())})
 if(op==='pushOn'){
  const endpoint=pushHost(bizText(d.endpoint,1500,true)).href,p256dh=bizText(d.p256dh,100,true),auth=bizText(d.auth,40,true)
  if(unb64u(p256dh).length!==65||unb64u(auth).length!==16)throw Error()
  return answer(await ask(op,{endpoint,p256dh,auth,label:bizText(d.label,40)}))
 }
 if(op==='pushOff')return answer(await ask(op,{id:bizText(d.id,36),endpoint:bizText(d.endpoint,1500)}))
 if(op==='pushTest'){
  const t=await ask(op);if(t.login)return answer(t)
  return answer(await pushSend(t.devices,{title:'알림이 켜졌어요',body:'새 접수가 오면 이렇게 알려 드릴게요.',h,tag:'test'}))
 }
 if(op==='moreInfo')return answer({...await ask(op),mail:mailReady()})
 if(op==='paySet'){
  if(d.off===true)return answer(await ask(op,{}))
  const key:any={}
  for(const k of ['userid','linkkey','linkval','requestkey'])key[k]=bizText(d[k],200,true)
  const site=(await ask('moreSite')).site;if(!site)return answer(await ask('moreInfo'))
  // 없는 정기결제를 해지해 보고, 권한 오류가 나면 값이 틀린 것이다. 결제는 일어나지 않는다
  const requestdate=new Date(Date.now()+32400000).toISOString().replace(/\D/g,'').slice(0,14)
  const q=await payCall({cmd:'rebillCancel',userid:key.userid,rebill_no:'0',linkkey:key.linkkey,requestdate,hash:await sha(key.userid+requestdate+key.requestkey)})
  if(['70060','70010'].includes(q.get('errno')||''))return answer({error:'페이앱 아이디나 연동 KEY가 맞지 않아요. 페이앱 판매자 관리자의 설정, 연동 정보에서 다시 복사해 주세요.'})
  return answer(await ask(op,{cipher:await protect(JSON.stringify(key),site+'/payapp')}))
 }
 if(op==='fileSet'||op==='joinPlan'){
  const block=bizText(d.block,13,true);if(!/^b[a-f0-9]{12}$/.test(block))throw Error()
  if(op==='joinPlan'){
   if(d.off===true)return answer(await ask(op,{block}))
   if(!Number.isInteger(d.amount)||d.amount<1000||d.amount>1000000)return answer({error:'금액은 1,000원부터 100만원까지 정할 수 있어요.'})
   return answer(await ask(op,{block,amount:d.amount}))
  }
  if(d.off===true)return answer(await ask(op,{block}))
  const u=new URL(bizText(d.target,1000,true));if(u.protocol!=='https:'||u.username||u.password)throw Error()
  return answer(await ask(op,{block,target:u.href}))
 }
 if(op==='joinLook'){if(!/^b[a-f0-9]{12}$/.test(d.block))throw Error();return answer(await more('joinOpen',{block:d.block,look:'yes'},'',h))}
 if(op==='joinStart'){
  if(d.consent!==true||!/^b[a-f0-9]{12}$/.test(d.block)||!/^[a-f0-9]{32}$/.test(d.visitor))throw Error()
  const name=bizText(d.name,36,true),phone=String(d.phone||'').replace(/\D/g,'')
  if(!/^01[016789]\d{7,8}$/.test(phone))return answer({error:'휴대폰 번호를 확인해 주세요.'})
  const receipt=opaque(),j=await more('joinOpen',{block:d.block,name,phone,visitor:d.visitor,receipt},'',h)
  if(j.error)return answer(j)
  try{
   const key=await payOpenKey(j.secret,j.site),now=new Date(Date.now()+32400000),day=now.getUTCDate(),end=new Date(now);end.setUTCFullYear(end.getUTCFullYear()+5)
   const back=payHome()+j.hook
   const q=await payCall({cmd:'rebillRegist',userid:key.userid,goodname:j.label,goodprice:String(j.amount),recvphone:phone,rebillCycleType:'Month',rebillCycleMonth:String(Math.min(day,28)),rebillExpire:end.toISOString().slice(0,10),smsuse:'n',memo:'구조픽 ME 멤버십',var1:j.id,var2:'join',feedbackurl:back,failurl:back,returnurl:'https://gujo.me/'+encodeURIComponent(j.handle)+'?paid=join'})
   if(q.get('state')!=='1'||!/^\d{1,20}$/.test(q.get('rebill_no')||''))throw Error()
   const url=payLink(q.get('payurl'))
   if(!(await more('joinSet',{id:j.id,rebill:q.get('rebill_no')})).ok)throw Error()
   return answer({url,receipt})
  }catch{return answer({error:'결제창을 열지 못했어요. 판매자에게 문의해 주세요.'})}
 }
 if(op==='joinView'||op==='joinCancel'){
  if(!/^[a-f0-9]{64}$/.test(d.token))throw Error()
  if(op==='joinView')return answer(await more('joinInfo',{token:d.token}))
  const j=await more('joinInfo',{token:d.token,secret:'yes'})
  if(j.error||j.state==='ended')return answer(j.error?j:{ok:true})
  if(!j.rebill||!j.cipher||!await payEnd(await payOpenKey(j.cipher,j.site),j.rebill))return answer({error:'지금은 해지하지 못했어요. 잠시 후 다시 하거나 판매자에게 문의해 주세요.'})
  await more('joinEnd',{id:j.id});return answer({ok:true})
 }
 if(op==='joinStop'){
  const j=await ask('joinFind',{id:bizText(d.id,36,true)});if(j.error||j.login)return answer(j)
  if(j.state!=='ended'&&(!j.rebill||!j.cipher||!await payEnd(await payOpenKey(j.cipher,j.site),j.rebill)))return answer({error:'페이앱에서 해지하지 못했어요. 페이앱 관리자에서 확인해 주세요.'})
  await more('joinEnd',{id:j.id});return answer({ok:true})
 }
 if(op==='byeView')return answer(await more('bye',{id:await byeOpen(d.token),do:d.do===true?'yes':'no'}))
 throw Error()
}

const reviewOps=['item','reviewSum','reviewLook','reviewSlip','reviewWrite','reviewDrop','reviewDesk','reviewReply','reviewHide']
const sellerOps=['alertSet','stripeSet','offerSet','stripeInit']
const extraOps=[...moreOps,...reviewOps,'studioInfo','campaign','billingStart','billingManage',...sellerOps,'smartImport','coupangLinks','alimSend','planMail','cancelMail','mailClaim','igDirect','settings','host','domainSet','domainVerify','tag','sheet','sheetRead','igPosts','igComplete','igRule','igStart','igOff','receipt','withdraw','redeem','grant']
Deno.serve(async req=>{
 const endpoint=new URL(req.url)
 if(endpoint.searchParams.has('stripe'))return stripeEvent(req,endpoint.searchParams.get('stripe')||'').catch(()=>new Response(null,{status:500}))
 if(endpoint.searchParams.has('payapp'))return payEvent(req,endpoint.searchParams.get('payapp')||'').catch(()=>new Response('FAIL',{status:500}))
 if(endpoint.searchParams.has('bye'))return req.method==='POST'?byeOpen(endpoint.searchParams.get('bye')||'').then(id=>more('bye',{id,do:'yes'})).then(()=>new Response('OK')).catch(()=>new Response(null,{status:400})):new Response(null,{status:303,headers:{Location:'https://gujo.me/me/editor#bye='+encodeURIComponent(endpoint.searchParams.get('bye')||'')}})
 if(endpoint.searchParams.has('oauth')||endpoint.searchParams.has('webhook'))return instagram(req,endpoint).catch(()=>new Response('Error',{status:400}))
 try {
 if(req.method!=='POST'||Number(req.headers.get('content-length'))>1600000)return answer({error:'요청을 확인해 주세요.'})
 const {op,sid,h='',d={},v=0,ticket}=await req.json()
 if(op==='domainWorker'&&typeof ticket==='string'&&/^[0-9a-f-]{36}$/.test(ticket))return await domainRun(ticket)
 if(op==='mailWorker'&&typeof ticket==='string'&&/^[0-9a-f-]{36}$/.test(ticket))return await mailRun(ticket)
 // 정산 함수(gp-settle)가 돈 소식을 알릴 때만 쓴다. 서버끼리만 아는 키가 맞아야 한다
 if(op==='notify'){
  if(!req.headers.get('x-gp-inside')||req.headers.get('x-gp-inside')!==env('SUPABASE_SERVICE_ROLE_KEY'))return new Response(null,{status:403})
  return answer(await pushSend(d.devices,{title:String(d.title||'').slice(0,60),body:String(d.body||'').slice(0,120),h:String(d.h||''),tab:d.tab==='growth'?'growth':'inbox',tag:'settle'}))
 }
 if(op==='slipMail'){ // 결제한 손님에게 주문 확인과 자료 받는 주소를 보낸다. 정산 함수만 부를 수 있다
  if(!req.headers.get('x-gp-inside')||req.headers.get('x-gp-inside')!==env('SUPABASE_SERVICE_ROLE_KEY'))return new Response(null,{status:403})
  return answer(await slipMail(d))
 }
 if(op==='domainDemo'){
 const token=env('ME_VERCEL_TOKEN')
 const host='test-me.gujopick.com'
 const state=token?(await vercelDomain(host,token)).status:'operator'
 let tls=false
 try{tls=await checkTLS(host)}catch{}
 return answer({state,tls})
 }
 if(typeof h!=='string'||h.length>20||!Number.isSafeInteger(v)||v<0||!d||typeof d!=='object'||Array.isArray(d))throw Error()
 if(!h&&!['pushInfo','pushOn','pushOff','pushTest','joinView','joinCancel','byeView','stats','mine','host','receipt','withdraw','redeem','sheetRead','mailClaim','premium','reviewSlip','reviewWrite','reviewDrop'].includes(op))throw Error()
 if(![...revenueOps,...extraOps,'premium','capacity','history','version','inbox','board','team','stage','fulfill','submit','stats','view','click','read','mine','check','save','hide','remove'].includes(op)||typeof sid!=='string'||sid.length>64)throw Error()
 if(['board','submit','view','click','read','check','save'].includes(op)&&(!/^[a-z0-9가-힣][a-z0-9가-힣_-]{1,19}$/.test(h)||['admin','gujopick','official','help','support','sample','staff','me','demo','구조픽','관리자','login','api',...showcase].includes(h)))return answer({error:'사용할 수 없는 주소예요.'})
 const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
 async function rpc(action:string,data:unknown,version:number,service='gp_me'){
 const r=await fetch(Deno.env.get('SUPABASE_URL')+'/rest/v1/rpc/'+service,{method:'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({op:action,sid,h,d:data,v:version}),signal:AbortSignal.timeout(13500)})
 if(!r.ok)throw Error('rpc')
 return r.json()
 }

 if(op==='premium'){
  if(!['mine','list','find','give'].includes(d.mode))throw Error()
  const p:any={}
  if(d.mode==='find')p.q=bizText(d.q,60,true)
  if(d.mode==='give'){
   if(!/^[a-f0-9-]{36}$/.test(d.member)||!Number.isInteger(d.months)||d.months<0||d.months>24)throw Error()
   if(d.tier!=null&&!['plus','premium'].includes(d.tier))throw Error()
   p.tier=d.tier||'premium';p.member=d.member;p.months=d.months;p.note=bizText(d.note,80)
  }
  const r=await premium(d.mode,sid,h,p)
  return answer(r.fail?{error:'이용권 정보를 불러오지 못했어요.'}:r)
 }
 if(revenueOps.includes(op))return answer(await rpc(op,revenueFields(op,d),0,'gp_me_revenue'))
 if(extraOps.includes(op)){
  const tool=(action:string,data:any={})=>rpc(action,data,0,'gp_me_tools')
  if(moreOps.includes(op))return await moreRun(op,d,sid,h)
  if(op==='item'){ // 상품 상세 화면을 열 때만 사진 여러 장과 긴 설명을 보낸다
   if(!/^b[a-f0-9]{12}$/.test(d.block))throw Error()
   return answer({b:(await rpc('form',{block:d.block},0)).b||null})
  }
  if(reviewOps.includes(op)){
   const ask=(o:string,x:any={})=>rpc(o,x,0,'gp_me_reviews')
   const page=Number.isInteger(d.page)&&d.page>=0&&d.page<=500?d.page:0
   if(op==='reviewSum')return answer(await ask('sum'))
   if(op==='reviewDesk')return answer(await ask('desk',{page}))
   if(op==='reviewLook'){if(!/^b[a-f0-9]{12}$/.test(d.block))throw Error();return answer(await ask('look',{block:d.block,page}))}
   if(op==='reviewReply'||op==='reviewHide'){if(!/^[a-f0-9-]{36}$/.test(d.id))throw Error();return answer(await ask(op==='reviewReply'?'reply':'hide',op==='reviewReply'?{id:d.id,text:bizText(d.text,300)}:{id:d.id,on:d.on===true}))}
   if(typeof d.token!=='string'||!/^[a-f0-9]{64}$/.test(d.token))throw Error()
   if(op!=='reviewWrite')return answer(await ask(op==='reviewSlip'?'slip':'drop',{token:d.token}))
   if(!Number.isInteger(d.stars)||d.stars<1||d.stars>5||d.consent!==true)throw Error()
   const out=await ask('write',{token:d.token,stars:d.stars,body:bizText(d.body,500,true),name:bizText(d.name,24)||'구매자'})
   if(out.noticeId){EdgeRuntime.waitUntil(pushLetter(out.noticeId,'새 후기가 올라왔어요').catch(()=>{}));delete out.noticeId}
   return answer(out)
  }
  const slug=normalizeDomain
  if(op==='host'&&d.host==='test-me.gujopick.com')return answer({handle:'demo'})
  if(op==='host')return answer(await tool('host',{host:slug(d.host,true)}))
  if(['mailClaim','sheetRead','receipt','withdraw','redeem'].includes(op)){
   if(!/^[a-f0-9]{64}$/.test(d.token)||typeof d.token!=='string')throw Error()
   return answer(await tool(op,{token:d.token}))
  }
  const channel=d.channel||''
  if(typeof channel!=='string'||channel&&!/^\d{1,32}$/.test(channel))throw Error()
  if(op==='studioInfo')return answer({...await tool(op),billingAvailable:false})
  if(op==='campaign'){
   if(d.remove===true)return answer(await tool(op,{remove:true}))
   const keywords=bizText(d.tags,180,true).split(',').map((a:string)=>a.trim()).filter(Boolean)
   const today=new Date(Date.now()+32400000).toISOString().slice(0,10)
   if(!keywords.length||keywords.length>10||keywords.some((v:string)=>v.length>30)||!Number.isSafeInteger(d.budget)||d.budget<1||d.budget>999999999||!/^20\d\d-\d\d-\d\d$/.test(d.expires)||new Date(d.expires).toISOString().slice(0,10)!==d.expires||d.expires<today||Date.parse(d.expires)>Date.parse(today)+90*86400000)throw Error()
   return answer(await tool(op,{keywords,budget:d.budget,title:bizText(d.title,60,true),expires:d.expires}))
  }
  if(op==='billingStart')return answer({error:'이용권 자동 결제는 아직 열리지 않았어요.'})
  if(op==='billingManage')return answer(await accountBilling(op,await tool('billingOwner'),d.platformHost))
  const status=await tool('settings',{channel})
  if(status.error)return answer(status)
  if(['smartImport','coupangLinks','domainVerify'].includes(op)){
   const level=(await premium('mine',sid,h)).level||0
   if(level<(op==='domainVerify'?2:1))return answer({error:op==='domainVerify'?'개인 도메인은 프리미엄 전용이에요.':'상품 가져오기는 플러스부터 사용할 수 있어요.'})
  }
  if(op==='stripeInit')return answer(await tool('stripeInit'))
  if(sellerOps.includes(op))return await sellerConfig(op,d,tool)
  if(op==='igDirect'){
   try{
    const token=bizText(d.token,2500,true),secret=bizText(d.secret,160,true),verify=opaque()
    if(!/^[a-zA-Z0-9_-]{10,}$/.test(token)||!/^[a-f0-9]{32}$/i.test(secret))throw Error()
    const headers={Authorization:'Bearer '+token}
    const account=await jsonCall(graph+'/me?fields=user_id,username',{headers})
    const uid=String(account.user_id)
    if(!/^\d+$/.test(uid)||!account.username||account.username.toLowerCase()!==String(d.username).toLowerCase())throw Error()
    const sub=await jsonCall(graph+'/'+uid+'/subscribed_apps',{method:'POST',headers,body:new URLSearchParams({subscribed_fields:'comments'})})
    if(!sub.success)throw Error()
    const saved=await tool(op,{uid,name:account.username,cipher:await protect(token,uid),secret:await protect(JSON.stringify({secret,verify}),uid+'/hook')})
    if(!saved.hook)return answer({error:saved.error||'연결을 저장하지 못했어요.'})
    return answer({verify,callback:env('SUPABASE_URL')+'/functions/v1/gujopick-me?webhook='+saved.hook})
   }catch{return answer({error:'프로 계정 아이디와 Instagram 로그인 토큰, 댓글·메시지 권한을 확인하세요.'})}
  }
  if(op==='planMail'){
   const due=Date.parse(d.due)
   if(!Number.isFinite(due)||due<Date.now()+300000||due>Date.now()+29*86400000||!Array.isArray(d.ids)||!d.ids.length||d.ids.length>100||!d.ids.every((v:any)=>typeof v==='string'&&/^[0-9a-f-]{36}$/.test(v)))return answer({error:'5분 이후부터 29일 이내, 1회 100명까지 예약할 수 있어요.'})
   const token=opaque(),r=await tool(op,{due:new Date(due).toISOString(),ids:d.ids,title:bizText(d.title,100,true),token})
   // 발송 키가 있으면 본문까지 받아 구조픽이 직접 보낸다. 없으면 예전처럼 고객 구글에서 보낸다
   if(r.ok&&mailReady()&&d.body){
    const reply=bizText(d.reply,120);if(reply&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(reply))throw Error()
    if((await more('mailSet',{token,body:bizText(d.body,5000,true),reply},sid,h)).ok)return answer({ok:true,server:true})
   }
   return answer(r.ok?{token}:r)
  }
  if(op==='cancelMail')return answer(await tool(op,{id:bizText(d.id,36,true)}))
  if(['smartImport','coupangLinks','alimSend'].includes(op)){
   try{return await commerce(op,d,tool)}catch{return answer({error:op==='alimSend'?'접수 결과가 불확실해요. 재발송 전 SOLAPI 내역을 확인하세요.':'인증 정보·상품 주소·API 권한과 허용 IP를 확인하세요.'})}
  }
  if(op==='settings')return answer({...status,domainCheck:status.domain?await domainRPC('status',{},sid,h):{},igReady:igReady||!!status.hook,oauthReady:igReady,mail:mailReady(),domainReady:!!env('ME_VERCEL_TOKEN')})
  if(op==='domainSet'){
   try{return answer(await tool(op,{host:d.host===''?'':slug(d.host,h==='me-first'&&Date.now()<Date.parse('2026-12-30T00:00:00+09:00'))}))}catch{return answer({error:'본인 소유 도메인만 입력하세요. 경로나 포트는 제외해 주세요.'})}
  }
  if(op==='domainVerify')return answer(await domainRPC('refresh',{},sid,h))
  if(op==='sheet'||op==='grant'){
   const token=opaque(),p:any={}
   if(op==='grant'){
    if(!/^[a-f0-9-]{36}$/.test(d.id))throw Error()
    p.id=d.id
    if(d.target){
     const u=new URL(bizText(d.target,1000,true))
     if(u.protocol!=='https:'||u.username||u.password)throw Error()
     p.target=u.href
    }
   }
   if(d.target||op==='sheet'&&d.issue===true)p.token=token
   const result=await tool(op,p)
   return answer({...result,token:result.error?undefined:p.token})
  }
  if(op==='tag'){
   if(!/^[a-f0-9-]{36}$/.test(d.id)||!Array.isArray(d.tags)||d.tags.length>8)throw Error()
   return answer(await tool('tag',{id:d.id,tags:d.tags.map((t:string)=>bizText(t,18,true))}))
  }
  if(op==='igOff')return answer(await tool(op,{channel}))
  if(op==='igComplete'){
   if(!igReady||typeof d.state!=='string'||!/^[a-f0-9-]{36}$/.test(d.state))throw Error()
   const state=d.state,code=bizText(d.code,4096,true)
   const checked=await tool('igValidate',{state})
   if(!checked.ok)return answer({error:'인증 요청이 만료됐어요. 같은 창에서 다시 시작하세요.'})
   try{
    const form=new FormData()
    for(const [k,v] of Object.entries({client_id:igApp,client_secret:igSecret,grant_type:'authorization_code',redirect_uri:callback,code}))form.set(k,v)
    const short=await jsonCall('https://api.instagram.com/oauth/access_token',{method:'POST',body:form})
    if(!short.access_token)throw Error()
    const long=await jsonCall(graph+'/access_token?'+new URLSearchParams({grant_type:'ig_exchange_token',client_secret:igSecret,access_token:short.access_token}))
    if(typeof long.access_token!=='string'||!long.access_token||!Number.isSafeInteger(long.expires_in)||long.expires_in<60)throw Error()
    const headers={Authorization:'Bearer '+long.access_token}
    const account=await jsonCall(graph+'/me?fields=user_id,username',{headers})
    const uid=String(account.user_id),name=bizText(account.username,60,true)
    if(!/^\d{1,32}$/.test(uid))throw Error()
    const sub=await jsonCall(graph+'/'+uid+'/subscribed_apps',{method:'POST',headers,body:new URLSearchParams({subscribed_fields:'comments'})})
    if(!sub.success)return answer({error:'댓글 수신 권한을 허용한 뒤 다시 연결하세요.'})
    const result=await tool('igFinish',{state,uid,name,cipher:await protect(long.access_token,uid),seconds:long.expires_in})
    return answer(result.ok?{ok:true,name,channel:result.channel}:result)
   }catch{return answer({error:'Instagram 연결에 실패했어요. 프로페셔널 계정과 댓글·메시지 권한을 확인하세요.'})}
  }
  if(op==='igPosts'){
   const auth=await tool('igAuth',{channel})
   if(!auth.uid||!auth.token||Date.parse(status.expiry)<=Date.now())return answer({error:'계정을 다시 연결하세요.'})
   try{
    const list=await jsonCall(graph+'/'+auth.uid+'/media?fields=id,permalink,caption,media_type&limit=100',{headers:{Authorization:'Bearer '+await protect(auth.token,auth.uid,true)}})
    const items=(list.data||[]).filter((r:any)=>/^https:\/\/(www\.)?instagram\.com\/(p|reel)\/[A-Za-z0-9_-]+\/?$/.test(r.permalink)).slice(0,100).map((r:any)=>({url:r.permalink,title:String(r.caption||r.media_type||'게시물').slice(0,70)}))
    return answer({items})
   }catch{return answer({error:'최근 게시물을 불러오지 못했어요. Instagram 연결을 확인하세요.'})}
  }

  if(op==='igStart'){
   if(!igReady)throw Error()
   const state=(await tool(op)).state
   if(!state)throw Error()
   return answer({state,url:'https://www.instagram.com/oauth/authorize?'+new URLSearchParams({enable_fb_login:'0',force_authentication:'1',client_id:igApp,redirect_uri:callback,response_type:'code',scope:'instagram_business_basic,instagram_business_manage_comments,instagram_business_manage_messages',state:instagramState(state,d.platformHost)})})
  }
  if(op==='igRule'){
   const rid=d.rid||crypto.randomUUID()
   if(typeof rid!=='string'||!/^([0-9a-f-]{36}|legacy)$/.test(rid))throw Error()
   if(d.remove===true)return answer(await tool(op,{rid,channel,remove:'yes'}))
   const allComments=d.allComments===true,publicReply=bizText(d.publicReply,300)
   const keyword=allComments?'전체 댓글':bizText(d.keyword,48,true),message=bizText(d.message,700,true),post=bizText(d.post,240,true).split('?')[0]
   if(!/^https:\/\/(www\.)?instagram\.com\/(p|reel)\/[A-Za-z0-9_-]+\/?$/.test(post))throw Error()
   const rule:any={channel,rid,post,keyword,message,allComments,publicReply,enabled:d.enabled===true}
   if(rule.enabled){
    if((!igReady&&!status.hook)||!status.account||Date.parse(status.expiry)<=Date.now())return answer({error:'인스타그램 연결이 필요해요.'})
    const auth=await tool('igAuth',{channel})
    rule.uid=auth.uid
    const list=await jsonCall(graph+'/'+auth.uid+'/media?fields=id,permalink&limit=100',{headers:{Authorization:'Bearer '+await protect(auth.token,auth.uid,true)}})
    const short=(s:string)=>s.split('?')[0].split('/').filter(Boolean).at(-1)
    rule.media=list.data?.find((r:any)=>r.permalink&&short(r.permalink)===short(post))?.id
    if(!rule.media)return answer({error:'연결한 계정의 최근 게시물 주소를 확인해 주세요.'})
   }
   return answer(await tool(op,rule))
  }
  throw Error()
 }
 if(op==='capacity'){
  if(!/^b[a-f0-9]{12}$/.test(d.block))throw Error()
  return answer(await rpc(op,{block:d.block,date:bizText(d.date,10)},0))
 }
 if(op==='history'||op==='version')return answer(await rpc(op,{},v))
 if(op==='submit'){
 if(!/^b[a-f0-9]{12}$/.test(d.block)||d.consent!==true||!/^[a-f0-9]{32}$/.test(d.visitor)||JSON.stringify(d).length>4000)throw Error()
 const details=await rpc('form',{block:d.block},0)
 if(!details.b)return answer({error:'현재 접수할 수 없는 항목이에요.'})
 const payload=details.b.kind==='guest'?{name:bizText(d.name,36,true),message:bizText(d.message,350,true),contact:'',choice:'',date:'',qty:1,amount:0}:cleanSubmission(details.b,d)
 const receipt=['subscribe','vod','digital','goods','reservation','tip'].includes(details.b.kind)?opaque():undefined
 const result=await rpc('submit',{visitor:d.visitor,block:d.block,payload,receipt},details.rev)
 if(result.noticeId){
  // 바로 결제로 이어지는 주문은 결제가 끝난 뒤에 알린다(pay/market.mjs). 결제창만 열었다 닫은 사람 때문에 알림이 오지 않는다
  const paying=(payload as any).pay===true
  if(!paying&&['inquiry','application','goods','vod','digital','reservation'].includes(details.b.kind))EdgeRuntime.waitUntil(alertOwner(result.noticeId).catch(()=>{}))
  if(!paying)EdgeRuntime.waitUntil(pushLetter(result.noticeId).catch(()=>{}))
  // 판매자가 페이앱을 연결해 두었으면 서버가 계산한 금액 그대로 결제창을 만든다
  if(bizProducts.includes(details.b.kind)&&(payload as any).amount>=1000)try{const o=await more('payOpen',{id:result.noticeId});if(o.ref){result.pay=await payStart(o);delete result.ref}}catch{result.payFail=true}
  delete result.noticeId
 }
 return answer({...result,receipt:result.ok?receipt:undefined,amount:(payload as any).amount})
 }
 if(op==='board')return answer(await rpc('board',{block:bizText(d.block,13,true)},0))
 if(op==='fulfill')return answer(await rpc('fulfill',fulfillmentInput(d),0))
 if(op==='stage'){
 if(!['new','active','done','cancelled','delete'].includes(d.status)||!/^[-0-9a-f]{36}$/.test(d.id))throw Error()
 return answer(await rpc('stage',{id:d.id,status:d.status},0))
 }
 if(op==='team'){
 const action:any={mode:d.mode||'list'}
 if(d.mode==='give'){
 if(!['editor','analyst'].includes(d.level))throw Error()
 action.level=d.level;action.handle=bizText(d.handle,20,true)
 }
 if(d.mode==='drop'){if(!/^[-0-9a-f]{36}$/.test(d.member))throw Error();action.member=d.member}
 return answer(await rpc('team',action,0))
 }
 const clean:Record<string,unknown>={}
 const metrics=['stats','view','click'].includes(op)
 if(metrics&&op!=='stats'){
 if(!/^[0-9a-f]{32}$/.test(d.visitor)||typeof d.channel!=='string'||d.channel.length>15||typeof d.link!=='string'||d.link.length>35)throw Error()
 if(op==='view'){
   clean.city=typeof d.city==='string'&&/^[\p{L}\p{M} .'-]{1,60}$/u.test(d.city)?d.city.trim():''
   clean.device=['모바일','태블릿','PC','로봇'].includes(d.device)?d.device:'미상'
  }
 Object.assign(clean,{visitor:d.visitor,channel:d.channel,link:d.link,country:/^[A-Z]{2}$/.test(d.country||'')?d.country:'',campaign:/^[a-z0-9가-힣_-]{1,48}$/i.test(d.campaign||'')?d.campaign:''})
 }
 if(op==='save'){
 if(!sid)return answer({login:true})
 if(!['mag','minimal','night'].includes(d.theme)||!d.name?.trim()||!d.en?.trim()||!d.photo)throw Error()
 for(const [k,n] of Object.entries({theme:10,name:25,en:36,job:45,bio:240,city:35,tags:80,ig:30})){
 if(typeof d[k]!=='string'||d[k].length>n)throw Error()
 clean[k]=d[k].trim()
 }
 if(d.ig&&!/^[a-zA-Z0-9._]{1,30}$/.test(d.ig))throw Error()
 const cfg=d.config||{}
 clean.config={title:bizText(cfg.title,65),summary:bizText(cfg.summary,160),index:cfg.index===true,
 ga:/^G-[0-9A-Z]{6,20}$/.test(cfg.ga||'')?cfg.ga:'',meta:/^[0-9]{5,24}$/.test(cfg.meta||'')?cfg.meta:'',tt:/^[A-Z0-9]{10,32}$/.test(cfg.tt||'')?cfg.tt:''}
 if(!Array.isArray(d.gallery)||d.gallery.length>6||!Array.isArray(d.links)||d.links.length>5)throw Error()
 for(const x of [d.photo,...d.gallery])if(typeof x!=='string'||!/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(x))throw Error()
 clean.photo=d.photo;clean.gallery=d.gallery
 clean.links=d.links.map(({label,url})=>{if(typeof label!=='string'||!label.trim()||label.length>28||typeof url!=='string'||url.length>500||new URL(url).protocol!=='https:')throw Error();return {label,url:new URL(url).href}})
 if(d.blocks!=null){
 if(!Array.isArray(d.blocks)||d.blocks.length>60)throw Error()
 const ids=new Set(),singles=new Set()
 clean.blocks=d.blocks.map((b:any)=>{
 if(![...contentKinds,...businessKinds,'guest','about','gallery','social','title','text','link','line','photo','video'].includes(b.kind)||!/^b[a-f0-9]{12}$/.test(b.id)||ids.has(b.id))throw Error()
 ids.add(b.id)
 const block:any={kind:b.kind,id:b.id,hidden:!!b.hidden}
 if(b.page)block.page=bizText(b.page,18,true)
 block.pin=!!b.pin
 for(const k of ['from','until'])if(b[k]){
 if(!Number.isSafeInteger(b[k])||b[k]<1||b[k]>9999999999999)throw Error()
 block[k]=b[k]
 }
 if(block.from&&block.until&&block.from>=block.until)throw Error()
 if(contentKinds.includes(b.kind))return {...block,...cleanContent(b)}
 if(businessKinds.includes(b.kind))return {...block,...cleanBusiness(b)}
 if(b.kind==='guest')return {...block,label:bizText(b.label||'방명록',40,true)}
 if(['about','gallery','social'].includes(b.kind)){if(singles.has(b.kind))throw Error();singles.add(b.kind)}
 if(['title','text','link'].includes(b.kind)){
 if(typeof b.label!=='string'||!b.label.trim()||b.label.length>({link:40,title:80,text:600}[b.kind]||40))throw Error()
 block.label=b.label.trim()
 }
 if(b.kind==='link'){
 const u=new URL(b.url)
 if(typeof b.url!=='string'||b.url.length>500||u.protocol!=='https:'||u.username||u.password)throw Error()
 block.url=u.href
 if(['small','medium','large'].includes(b.card))block.card=b.card
 if(b.note)block.note=bizText(b.note,120)
 if(b.emphasis===true)block.emphasis=true
 if(b.src){if(!cxRules(['src','사진',155000,'photo'],b.src))throw Error();block.src=b.src}
 }
 if(b.kind==='video'){if(!/^[a-zA-Z0-9_-]{11}$/.test(b.video))throw Error();block.video=b.video}
 if(b.kind==='photo'){if(typeof b.src!=='string'||!/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(b.src))throw Error();block.src=b.src}
 return block
 })
 const s=d.style||{},st:Record<string,unknown>={}
 for(const k of ['paper','ink','pop'])if(s[k]){if(!/^#[0-9a-f]{6}$/i.test(s[k]))throw Error();st[k]=s[k]}
 for(const [k,values] of Object.entries({font:['base','serif','sans','poster'],shape:['line','pill','soft','square','outline'],align:['left','center','right'],size:['sm','md','lg'],gap:['tight','normal','wide'],grid:['1','2','3','strip','mosaic','stack'],position:['top','center','bottom']})){
 if(!values.includes(s[k]))throw Error();st[k]=s[k]
 }
 if(s.icon){
  if(typeof s.icon!=='string'||s.icon.length>65000||!/^data:image\/(?:webp;base64,UklGR|png;base64,iVBORw0KGgo)[A-Za-z0-9+/]+=*$/.test(s.icon))throw Error()
  st.icon=s.icon
 }
 if(s.hideBadge===true)st.hideBadge=true
 if(s.badge)st.badge=bizText(s.badge,24)
 if(s.extra)st.extra=cleanDesign(s.extra)
 if(s.artwork!=null)st.artwork=cleanArtwork(s.artwork)
 if(s.look)st.look=cleanLook(s.look)
 clean.style=st
 }
 if(JSON.stringify(clean).length>1500000) return answer({error:'파일 용량이 커요. 사진이나 PDF를 줄여 주세요.'})
 }
 const out=await rpc(op,clean,v,metrics?'gp_me_metrics':'gp_me')
 // Public plan filtering runs in gp_me for read, form and submit.
 if(op==='mine'&&!out.login){const p=await premium('mine',sid,out.handle||h);out.premium={level:p.level||0,ownLevel:p.ownLevel||0,on:p.on===true,until:p.until||null}}

 if(op==='read'&&out.doc?.blocks){
 const doc=out.doc
 doc.blocks=doc.blocks.filter((b:any)=>!b.hidden&&(!b.from||b.from<=Date.now())&&(!b.until||b.until>Date.now()))
 const visible=new Set(doc.blocks.map((b:any)=>b.kind))
 if(!visible.has('gallery'))doc.gallery=[]
 if(!visible.has('social'))doc.ig=''
 if(!visible.has('about')){doc.bio='';doc.tags=''}
 doc.links=[]
 // 첫 화면은 가볍게 둔다. 뺀 사진과 설명은 상세 화면을 열 때 item으로 받는다
 for(const b of doc.blocks)if(b.data&&(b.data.photos||b.data.detail||b.data.policy)){b.data.more=true;delete b.data.photos;delete b.data.detail;delete b.data.policy}
 }
 return answer(out)
 }catch(e){return answer({error:e instanceof Error&&e.message==='rpc'?'저장소 연결을 확인해 주세요.':'입력한 정보와 링크를 확인해 주세요.'})}
})
