// 견본에 적힌 "예시" 안내를 고객 홈페이지에 맞게 정리한다.
// 안내 문장은 빼고, (예시) 꼬리표는 지우고, 상호·전화·사업자번호는 업체 정보 자리로 바꾼다.
const DROP=/예시 ?템플릿|견본(?!집)|시안|가상 ?(매장|숙소|가격|고객|약도)|가상의|실제 ?(예약|결제|접수|투숙|상호|숙소 정보|주소|시공 전)|실제로 ?(접수|전송|예약|결제|보내)|접수되지|전송되지|이루어지지|진행되지|모두 예시|예시입니다|예시예요|예시이며|예시이고|예시 (안내 )?문구|Unsplash|제작 견본(?!집)|구조픽|실제 운영 시|이 화면 그대로|맞춰 만들 때|홈페이지 제작을|(예약|결제|주문) ?(과정을 )?체험|된 것처럼|예약 앱처럼|실제 숙소 정책|예시 가격 기준입니다|AI로 제작한/
// 사용자가 예약·주문·문의 버튼을 눌렀을 때 나오는 "실제로는 접수되지 않는다"는 말. 이 자리에서 문의 창을 연다.
export const ASK=/(견본(?!집)|예시|템플릿|실제|체험).{0,40}(접수|예약|결제|전송|보내|신청|이루어지|진행|되지|아니에요|아닙니다)|신청이 접수|— 실제/
const TAIL=[[/,\s*예시\)/g,')'],[/기준 예시 가격(?=입니다|이에요)/g,'기준'],[/예시 가격 · (?=기준)/g,''],[/^예시 가격으로 계산/,'위 조건으로 계산'],[/예시 가격 기준으로 /g,''],[/^예시 ?(사진|안내|가격)$/,''],[/\s*·\s*예시 ?사진 ?(?=[(（])/g,' '],[/\s*[(（][^()（）]*예시[^()（）]*[)）]/g,''],[/\s*[·|]\s*예시(?: ?(?:사진|가격|견적|후기|시공|템플릿|문구))?(?:\/가격)?(?=\s*[·|]|\s*$)/g,''],[/예시 ?사진\/가격/g,''],[/^\s*예시 ?(?=\S)/,''],[/\s예시 ?사진(?=$|[\s.,)])/g,''],[/\s예시(?=$|[.,)])/g,''],[/예시 (?=[가-힣])/g,''],[/^시공 예시$/,'시공 사례']]
export function clean(s){
 if(!/예시|견본(?!집)|템플릿|시안|가상|실제|Unsplash|구조픽|접수되지|전송되지|데모/.test(s))return s
 const lines=s.split('\n').map(line=>{
  const out=(line.match(/[^.!?。]+(?:[.!?。]+(?=\s|$)|\.(?=\S)[^.!?。]*[.!?。]*)*\s*|[.!?。]+\s*/g)||[line]).filter(x=>!DROP.test(x)).join('')
  return TAIL.reduce((v,[a,b])=>v.replace(a,b),out).replace(/\s{2,}/g,' ').replace(/^[\s·|※—-]+(?=$)/,'').replace(/^\s*※\s*$/,'').trim()
 })
 return lines.join('\n').replace(/\n{2,}/g,'\n').trim()
}
const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
const HY='[-\\u2010-\\u2015\\u2011 ]?'
// 상호 등 업체 정보를 {shop} 같은 자리로 바꾼다. 조사는 받침에 맞게 다시 붙는다.
export function tokens(s,brand={}){
 for(const n of brand.shop||[]){
  if(n.length<8)s=s.split([...n].join(' ')).join('{shop}')
  s=s.replace(new RegExp(esc(n)+'(으로|은|는|이|가|을|를|과|와|로)?(?=$|[\\s,.!?·)\\n\'"”’:|<—-])','g'),(m,p)=>'{shop'+(p?'|'+p:'')+'}').replace(new RegExp(esc(n),'g'),'{shop}')
 }
 for(const [k,list] of Object.entries(brand))if(k!=='shop')for(const n of [].concat(list))s=s.split(n).join('{'+k+'}')
 return s.replace(/\s*·\s*통신판매업신고 제0000-서울-0000호/g,'').replace(/000-00-00000/g,'{registration}').replace(new RegExp('\\+?0\\d{1,2}'+HY+'0{3,4}'+HY+'0{4}(?! 형식)|0000-0000(?! 형식)','g'),'{phone}').replace(/홍길동/g,'{owner}').replace(/(\{phone\})\s*\{phone\}/g,'$1')
}
export const settle=(s,brand)=>tokens(clean(tokens(s,{shop:brand?.shop})),{...brand,shop:[]})
