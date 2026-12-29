import {hashSync} from 'npm:bcryptjs@3.0.2'
const businessKinds=['inquiry','subscribe','application','reservation','poll','goods','digital','vod','tip']
const bizProducts=['goods','digital','vod','tip']
function bizText(value:any,max:number,required=false){
 if(value==null)value=''
 if(typeof value!=='string'||value.length>max||/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(value)||(required&&!value.trim()))throw Error('Invalid field')
 return value.trim()
}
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
  if(x.url){
   const url=new URL(bizText(x.url,500,true))
   if(url.protocol!=='https:'||url.username||url.password||url.href.length>500)throw Error('Invalid checkout link')
   data.url=url.href
  }
  if(x.photo){
   if(typeof x.photo!=='string'||x.photo.length>155000||!/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(x.photo))throw Error('Invalid photo')
   data.photo=x.photo
  }
 }
 if(['goods','digital'].includes(b.kind)&&x.stock!=null){
  if(!Number.isInteger(x.stock)||x.stock<0||x.stock>999999)throw Error()
  data.stock=x.stock
 }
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
 const name=poll||(sub&&!b.data?.askName)?'':bizText(d.name,36,!sub)
 const contact=poll?'':bizText(d.contact,120,true)
 const mail=/^[A-Za-z0-9._+\-]+@[A-Za-z0-9\-]+(?:\.[A-Za-z0-9\-]+)+$/.test(contact)
 if(!poll&&!mail&&(sub||!/^\+?[0-9 -]{8,22}$/.test(contact)||!/^\d{8,15}$/.test(contact.replace(/\D/g,''))))throw Error('Invalid contact')
 const x=b.data||{},choices=k==='reservation'&&x.capacity?(x.dates?.[d.date]??x.options):x.options,choice=choices?.length?bizText(d.choice,48,true):''
 if((choice||poll)&&!choices?.includes(choice))throw Error('Invalid choice')
 const qty=k==='goods'?d.qty:k==='digital'||(k==='reservation'&&x.group&&x.capacity)?(d.qty??1):1
 if(!Number.isInteger(qty)||qty<1||qty>99)throw Error('Invalid quantity')
 const coupon=x.promo?bizText(d.coupon,20).toUpperCase():''
 if(coupon&&coupon!==x.promo)throw Error()
 const amount=bizProducts.includes(k)?Math.floor(qty*x.price*(100-(coupon?x.discount:0))/100):0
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
 return {name,contact,message,choice,date,qty,amount,coupon,...(k==='goods'&&d.address?{address:deliveryAddress(d)}:{})}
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
 membership:['정기 멤버십','✧',[cxLabel,['price','금액 및 청구 주기',60],['body','혜택 및 해지 방법',400],['url','판매자 정기결제 링크',500,'url'],['portal','구독 관리·해지 포털',500,'url',true]]],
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
 globalShop:['해외 판매 링크','◎',[cxLabel,[...cxPhoto,true],['currency','표시 통화',3,['USD','JPY']],['amount','판매 가격 · 엔화는 정수로 입력',12,'money'],['url','판매자의 외부 결제 URL',500,'url'],cxCaption]],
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
 if(b.kind==='globalShop'&&data.currency==='JPY'&&data.amount.includes('.'))throw Error('엔화 가격')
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
 act:['lock','plan','type','slot','run','globe','scoop','water','smash','develop','fridge','candle','pet','rest'],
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

const sellerOps=['alertSet','stripeSet','offerSet','stripeInit']
const extraOps=['studioInfo','campaign','billingStart','billingManage',...sellerOps,'smartImport','coupangLinks','alimSend','planMail','cancelMail','mailClaim','igDirect','settings','host','domainSet','domainVerify','tag','sheet','sheetRead','igPosts','igComplete','igRule','igStart','igOff','receipt','withdraw','redeem','grant']
Deno.serve(async req=>{
 const endpoint=new URL(req.url)
 if(endpoint.searchParams.has('stripe'))return stripeEvent(req,endpoint.searchParams.get('stripe')||'').catch(()=>new Response(null,{status:500}))
 if(endpoint.searchParams.has('oauth')||endpoint.searchParams.has('webhook'))return instagram(req,endpoint).catch(()=>new Response('Error',{status:400}))
 try {
 if(req.method!=='POST'||Number(req.headers.get('content-length'))>1600000)return answer({error:'요청을 확인해 주세요.'})
 const {op,sid,h='',d={},v=0,ticket}=await req.json()
 if(op==='domainWorker'&&typeof ticket==='string'&&/^[0-9a-f-]{36}$/.test(ticket))return await domainRun(ticket)
 if(op==='domainDemo'){
 const token=env('ME_VERCEL_TOKEN')
 const host='test-me.gujopick.com'
 const state=token?(await vercelDomain(host,token)).status:'operator'
 let tls=false
 try{tls=await checkTLS(host)}catch{}
 return answer({state,tls})
 }
 if(typeof h!=='string'||h.length>20||!Number.isSafeInteger(v)||v<0||!d||typeof d!=='object'||Array.isArray(d))throw Error()
 if(!h&&!['stats','mine','host','receipt','withdraw','redeem','sheetRead','mailClaim','premium'].includes(op))throw Error()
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
   return answer(r.ok?{token}:r)
  }
  if(op==='cancelMail')return answer(await tool(op,{id:bizText(d.id,36,true)}))
  if(['smartImport','coupangLinks','alimSend'].includes(op)){
   try{return await commerce(op,d,tool)}catch{return answer({error:op==='alimSend'?'접수 결과가 불확실해요. 재발송 전 SOLAPI 내역을 확인하세요.':'인증 정보·상품 주소·API 권한과 허용 IP를 확인하세요.'})}
  }
  if(op==='settings')return answer({...status,domainCheck:status.domain?await domainRPC('status',{},sid,h):{},igReady:igReady||!!status.hook,oauthReady:igReady,domainReady:!!env('ME_VERCEL_TOKEN')})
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
 const receipt=['subscribe','vod','digital','goods','reservation'].includes(details.b.kind)?opaque():undefined
 const result=await rpc('submit',{visitor:d.visitor,block:d.block,payload,receipt},details.rev)
 if(result.noticeId){
  if(['inquiry','application','goods','vod','digital','reservation'].includes(details.b.kind))EdgeRuntime.waitUntil(alertOwner(result.noticeId).catch(()=>{}))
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
 }
 return answer(out)
 }catch(e){return answer({error:e instanceof Error&&e.message==='rpc'?'저장소 연결을 확인해 주세요.':'입력한 정보와 링크를 확인해 주세요.'})}
})
