// style.look 검사. 화면 쪽 정의는 me-look.js. 모르는 값이 들어오면 저장을 막지 않고 그 항목만 버린다.
const lookChoice:Record<string,string[]>={
 scene:['star','aurora','firefly','city','rain','snow','sunset','sea','blossom','bubble','leaf','confetti'],
 fx:['none','beat','ring','shine','sway','hop'],
 shade:['none','soft','solid','press'],
 hero:['full','round','square','cover','text','edge'],
 act:['app','card','lock','plan','type','slot','run','globe','scoop','water','smash','develop','turn','fridge','candle','pet','rest'],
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
export {cleanLook}
