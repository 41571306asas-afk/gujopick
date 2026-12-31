// 메인 맨 아래(푸터) 글자. 대표가 메인에서 눌러 고친 것만 저장하고, 고치지 않은 자리는 화면에 원래 적힌 글을 쓴다.
// must 는 비울 수 없는 자리, 나머지는 비우면 손님 화면에서 숨긴다. 회사 정보 네 칸은 모든 쪽의 푸터와 이용약관에 함께 쓴다.
const LAW='사업자등록증에 적힌 그대로 적어 주세요. 손님에게 꼭 보여 줘야 하는 정보예요.'
export const SPOTS={
 name:{label:'상호',max:60,must:true,hint:LAW},owner:{label:'대표자',max:30,must:true,hint:LAW},
 number:{label:'사업자등록번호',max:12,must:true,hint:'숫자 10자리. '+LAW},address:{label:'사업장 소재지',max:120,must:true,hint:LAW},
 tag:{label:'로고 옆 한마디',max:40},intro:{label:'회사 소개',max:300},h1:{label:'왼쪽 묶음 제목',max:20},h2:{label:'오른쪽 묶음 제목',max:20},
 lead:{label:'이메일 앞 글',max:40},email:{label:'문의 이메일',max:80,must:true},ask:{label:'이메일 뒤 글',max:120},
 note:{label:'가격 안내',max:200},copy:{label:'저작권 표시',max:120,hint:'연도는 해마다 저절로 바뀌어요.'}
}
// 링크 이름은 이어지는 주소로 가린다. 새 메뉴가 생겨도 표를 고칠 필요가 없다
const LINK=/^link:[#/a-z][#/\w-]{0,40}$/i,LEGAL=/\/(terms|privacy)$/
export const spot=k=>typeof k!=='string'?null:Object.hasOwn(SPOTS,k)?SPOTS[k]:LINK.test(k)?{label:'메뉴 이름',max:30,must:LEGAL.test(k)}:null
// 저장할 값으로 다듬는다. 쓸 수 없으면 까닭을 던진다
export function clean(k,v){
 const s=spot(k),bad=m=>{throw Object.assign(Error(m),{status:400})}
 if(!s)bad('고칠 수 없는 자리예요. 새로고침한 뒤 다시 눌러 주세요.')
 if(typeof v!=='string')bad('글을 다시 적어 주세요.')
 let t=v.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]+/g,' ').replace(/\s+/g,' ').trim()
 if(!t&&s.must)bad(s.label+' 자리는 비울 수 없어요.')
 if(t.length>s.max)bad(s.label+' 자리는 '+s.max+'자까지 쓸 수 있어요.')
 if(k==='number'){const n=t.replace(/[\s-]/g,'');if(!/^\d{10}$/.test(n))bad('사업자등록번호는 숫자 10자리예요.');t=n.replace(/^(\d{3})(\d{2})(\d{5})$/,'$1-$2-$3')}
 if(k==='email'&&!/^[^\s@<>"']+@[^\s@<>"']+\.[a-z]{2,}$/i.test(t))bad('이메일 주소를 다시 확인해 주세요.')
 return t
}
// 저장소의 값 가운데 지금도 쓸 수 있는 것만
export const mendFoot=v=>Object.fromEntries(Object.entries(v||{}).filter(([k,t])=>{try{return clean(k,t)===t}catch{return false}}).slice(0,60))
