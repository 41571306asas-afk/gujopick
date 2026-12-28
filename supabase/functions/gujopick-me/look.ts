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
 // 블록 하나에만 준 값. me는 프로필
 if(x.only&&typeof x.only==='object'&&!Array.isArray(x.only)){
  const only:Record<string,unknown>={}
  for(const [id,o] of Object.entries(x.only as Record<string,any>).slice(0,61)){
   if(id!=='me'&&!/^b[a-f0-9]{12}$/.test(id)||!o||typeof o!=='object')continue
   const one:Record<string,unknown>={}
   for(const k of ['btn','btnText','ink'])if(typeof o[k]==='string'&&/^#[0-9a-f]{6}$/i.test(o[k]))one[k]=o[k]
   for(const [k,ok] of Object.entries({shape:['line','pill','soft','square','outline'],shade:lookChoice.shade,fx:lookChoice.fx,font:['base',...lookChoice.font]}))if(typeof o[k]==='string'&&ok.includes(o[k]))one[k]=o[k]
   for(const [k,min,max] of [['radius',0,40],['depth',1,12]] as const)if(Number.isInteger(o[k])&&o[k]>=min&&o[k]<=max)one[k]=o[k]
   if(Object.keys(one).length)only[id]=one
  }
  if(Object.keys(only).length)out.only=only
 }
 return out
}
export {cleanLook}
