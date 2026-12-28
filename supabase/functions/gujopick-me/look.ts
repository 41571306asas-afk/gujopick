// style.look 검사. 화면 쪽 정의는 me-look.js. 모르는 값이 들어오면 저장을 막지 않고 그 항목만 버린다.
const lookChoice:Record<string,string[]>={
 scene:['star','aurora','firefly','city','rain','snow','sunset','sea','blossom','bubble','leaf','confetti'],
 fx:['none','beat','ring','shine','sway','hop'],
 shade:['none','soft','solid','press'],
 hero:['full','round','square','cover','text'],
 tone:['all','point'],
 font:['noto','plex','gothica','dodum','myeongjo','serif','batang','hahmlet','song','pen','gaegu','melody','gamja','poor','brush','single','jua','dohyeon','blackhan','bagel','gasoek','dongle','gugi','orbit','yeonsung','diphylleia']
}
function cleanLook(x:any){
 const out:Record<string,unknown>={}
 if(!x||typeof x!=='object'||Array.isArray(x))return out
 for(const [k,ok] of Object.entries(lookChoice))if(typeof x[k]==='string'&&ok.includes(x[k]))out[k]=x[k]
 if(typeof x.btnText==='string'&&/^#[0-9a-f]{6}$/i.test(x.btnText))out.btnText=x.btnText
 for(const [k,min,max] of [['radius',0,40],['depth',1,12]] as const)if(Number.isInteger(x[k])&&x[k]>=min&&x[k]<=max)out[k]=x[k]
 return out
}
export {cleanLook}
