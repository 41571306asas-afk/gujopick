// 업종마다 홈페이지 제작 안내 페이지(/homepage/<업종 번호>)에 쓰는 말. 내용은 studio/site/trade.mjs 의 업종 자료에서 가져오고, 여기서는 업종 종류별 설명만 적는다.
import {trades,trade,understand} from '../studio/site/trade.mjs'
import {ranked} from '../studio/site/pick.mjs'
import {SAMPLES,makerId} from '../studio/showcase.mjs'
import {wordsOf,samplesFor,FAMILY} from './words.mjs'
// 이미 따로 만든 안내 페이지가 있는 업종은 그 페이지로 잇는다.
export const OWN_PAGE={usedcar:'/used-car-homepage',cafe:'/cafe-homepage',bakery:'/bakery-homepage',hair:'/hair-salon-homepage',nail:'/nail-salon-homepage',pilates:'/pilates-homepage',gym:'/gym-homepage',bar:'/bar-homepage',company:'/company-homepage',fashion:'/fashion-mall-homepage',pension:'/pension-homepage',carcare:'/car-detailing-homepage'}
const last=w=>{const m=[...String(w)].reverse().find(c=>/[가-힣0-9a-z]/i.test(c))||'';const n=m.charCodeAt(0)-44032;if(n>=0&&n<11172)return n%28;return /[013678lmnr]/i.test(m)?(/[178lr]/i.test(m)?8:1):0}
// 받침에 맞는 조사: j('치과','은/는') → 치과는
export const j=(w,pair)=>{const [a,b]=pair.split('/'),t=last(w);return w+(pair==='으로/로'?(t&&t!==8?a:b):(t?a:b))}
export const KIND={
 buy:{what:'견적비교 사이트',aim:'사진과 상태를 받아 예상 금액을 먼저 알려 주는 것',why:'물건을 팔려는 손님은 여러 곳의 금액을 비교합니다. 품목과 상태를 먼저 고르게 하면 전화로 같은 설명을 되풀이하지 않아도 되고, 사진이 함께 와서 답이 빨라집니다.',tip:'금액은 “까지”나 “예상”으로 적고, 실물을 본 뒤 정해진다는 말을 바로 옆에 둡니다.'},
 shop:{what:'쇼핑몰 사이트',aim:'상품과 가격을 보고 주문이나 방문으로 이어지는 것',why:'매장에 오기 전에 무엇이 있고 얼마인지부터 찾습니다. 대표 상품을 앞에 두고 재고를 물어볼 길을 가까이 두면 헛걸음이 줄어듭니다.',tip:'상품을 한꺼번에 다 올리지 말고 잘 나가는 것 여섯 가지부터 사진과 가격을 맞춰 올립니다.'},
 stay:{what:'예약 사이트',aim:'사진과 요금을 보고 날짜를 문의하는 것',why:'머물 곳을 찾는 손님은 사진, 인원, 날짜별 요금 순서로 확인합니다. 이 셋이 한 화면 흐름에 있으면 다른 곳을 다시 찾지 않습니다.',tip:'기준 인원과 추가 요금, 입실 시간을 요금표 바로 아래에 적습니다.'},
 book:{what:'예약 사이트',aim:'할 수 있는 일과 가격을 보고 예약하는 것',why:'예약하려는 손님은 “내가 원하는 것을 하는 곳인지”, “얼마인지”, “언제 되는지”를 차례로 봅니다. 이 순서대로 화면을 놓으면 예약 단추까지 자연스럽게 내려옵니다.',tip:'걸리는 시간을 가격 옆에 함께 적으면 예약 시간을 고르기 쉬워집니다.'},
 food:{what:'메뉴 · 예약 사이트',aim:'메뉴와 가격을 보고 찾아오거나 예약하는 것',why:'손님은 메뉴판, 가격, 위치, 영업시간을 먼저 찾습니다. 대표 메뉴 사진을 크게 두고 나머지는 한눈에 훑게 정리합니다.',tip:'쉬는 날과 마지막 주문 시간을 첫 화면 가까이에 두면 헛걸음한 손님이 줄어듭니다.'},
 quote:{what:'견적 문의 사이트',aim:'작업 사진을 보고 견적을 문의하는 것',why:'맡기기 전에 비슷한 작업을 해 본 곳인지, 대략 얼마인지부터 궁금해합니다. 작업 전후 사진과 진행 순서가 있으면 상담이 짧아집니다.',tip:'금액을 하나로 적기 어려우면 가장 많이 맡기는 작업의 시작 금액만 적습니다.'},
 class:{what:'수강 문의 사이트',aim:'수업 내용과 시간표를 보고 체험이나 상담을 신청하는 것',why:'등록을 고민하는 분은 누가 가르치는지, 한 반에 몇 명인지, 언제 열리는지를 비교합니다. 시간표와 수강료를 숨기지 않는 곳에 먼저 묻습니다.',tip:'빈자리가 있는 시간만 따로 보여 주면 문의가 구체적으로 옵니다.'},
 clinic:{what:'예약 · 안내 사이트',aim:'진료 과목과 시간을 보고 예약하는 것',why:'아플 때 찾는 분은 “지금 하는지”, “내 증상을 보는 곳인지”, “어떻게 가는지”를 순서대로 확인합니다. 진료 시간과 쉬는 날을 맨 앞에 두면 전화 문의가 줄어듭니다.',tip:'치료 효과를 장담하는 말이나 환자 후기는 광고 기준에 걸릴 수 있으니 싣지 않는 편이 안전합니다.'},
 play:{what:'이용 안내 사이트',aim:'요금과 빈자리를 보고 바로 찾아오는 것',why:'놀러 갈 곳을 고르는 손님은 요금, 영업시간, 몇 명까지 되는지를 먼저 봅니다. 늦은 시간에 찾는 일이 많으니 지금 여는지부터 알 수 있어야 합니다.',tip:'평일과 주말, 낮과 밤의 요금이 다르면 글로 풀어 쓰지 말고 표 하나로 정리합니다.'},
 space:{what:'요금 · 문의 사이트',aim:'크기와 요금, 비어 있는지를 보고 문의하는 것',why:'빌려 쓰는 곳을 찾는 손님은 크기, 요금, 쓸 수 있는 날을 비교합니다. 사진에 사람이나 가구가 함께 나오면 크기를 짐작하기 쉬워 헛걸음이 줄어듭니다.',tip:'최소 이용 시간과 보증금, 돌려받는 조건을 요금 옆에 함께 적습니다.'},
 calm:{what:'안내 사이트',aim:'필요한 것을 조용히 확인하고 연락하는 것',why:'마음이 무거운 때 찾는 분이 많습니다. 전화번호와 지금 할 수 있는 일을 맨 앞에 두고, 움직임과 꾸밈은 줄이는 편이 좋습니다.',tip:'찾아오는 방법과 연락 가능한 시간을 큰 글자로 적고, 재촉하는 말은 쓰지 않습니다.'},
 urgent:{what:'출동 · 문의 사이트',aim:'지금 되는지 확인하고 바로 전화하는 것',why:'급할 때 찾는 일입니다. 긴 설명보다 전화 단추, 갈 수 있는 지역, 대략 얼마인지가 한 화면에 있어야 합니다.',tip:'밤이나 휴일에 더 받는 금액이 있으면 미리 적습니다. 현장에서 처음 들으면 다툼이 됩니다.'},
 b2b:{what:'회사 소개 사이트',aim:'하는 일과 실적을 보고 상담을 요청하는 것',why:'처음 거래하는 회사는 무엇을 맡길 수 있는지, 누가 담당하는지, 어떻게 진행되는지를 확인합니다. 소개 글보다 하는 일의 목록이 먼저 보여야 합니다.',tip:'인증이나 실적은 확인할 수 있는 것만 적고, 연도를 함께 적습니다.'}
}
const MODULE={inquiry:'문의 양식',search:'이름으로 찾기',price:'가격 안내',photos:'손님이 사진을 올리는 칸',visit:'오시는 길과 영업시간',gallery:'사진 모음',staff:'담당자 소개',compare:'작업 전후 비교'}
const ASK={address:'주소',hours:'영업시간',closed:'쉬는 날',kakao:'카카오톡 채널 주소',place:'네이버 플레이스 주소',store:'스마트스토어 주소',instagram:'인스타그램 주소',booking:'예약 링크',blog:'블로그 주소',email:'이메일'}
// 찾는 말에 더 가깝게 적을 업종: [앞에 쓰는 이름, 뒤에 붙는 말]
const SAY={luxury:['중고명품 매입','중고명품 견적비교 사이트'],skinclinic:['성형외과 · 피부과','성형외과 사이트 제작'],carwrap:['랩핑 · 썬팅','랩핑 견적 사이트'],phone:['중고폰 매입','중고폰 견적비교 사이트'],laptop:['중고 노트북 매입','노트북 견적비교 사이트'],itdev:['앱 · 웹 개발 회사','플랫폼 개발사 소개 사이트'],studio:['사진관 · 스튜디오','촬영 예약 사이트'],design:['디자인 · 마케팅 회사','포트폴리오 사이트'],clinic:['병원 · 의원','진료 예약 사이트'],dental:['치과','치과 예약 사이트'],academy:['학원','수강 문의 사이트']}
const CLINIC=new Set(['clinic','dental','skinclinic','eyeclinic','orthoclinic','kidsclinic','womensclinic','entclinic','koreanmed','vet','pharmacy','nursing'])
const hits=(w,id)=>{try{return understand(w).pack?.id===id}catch{return false}}
// 만들기 화면에 미리 넣어 줄 업종 이름. 그대로 알아듣는 말을 고른다.
const ask=p=>[p.label.split(' · ')[0],p.label,...String(p.match||'').split(' ')].find(w=>w.length>1&&hits(w,p.id))||p.label
const AS={play:'multiroom karaoke pcroom arcade billiards bowling boardcafe sauna badminton pingpong futsal skiresort fishing',space:'space office rental museum parking storage',calm:'funeral temple church counsel',urgent:'doorlock driver'}
const as=new Map(Object.entries(AS).flatMap(([k,v])=>v.split(' ').map(id=>[id,k])))
export const kindOf=id=>CLINIC.has(id)&&id!=='pharmacy'?'clinic':as.get(id)||trade(id).kind
// 분위기가 맞지 않는 견본이 나오지 않게 직접 고른 업종
const PICK={funeral:['plain','pension-08','hair-margin'],temple:['pension-03','stay','hair-margin'],church:['company','plain','hair-margin'],counsel:['plain','hair-margin','pension-08'],nursing:['openow','visit','plain'],postnatal:['stay','candle','pension-08'],doorlock:['crew','phone-gauge','wipe'],driver:['crew','car','phone-gauge']}
const SETS={play:[['ember','onair','floors'],['onair','reps','ember'],['floors','ember','night']],space:[['sunlit','company','keyrack'],['keyrack','lightup','sunlit'],['works','sunlit','company']]}
const set=id=>{const L=SETS[as.get(id)];return L&&L[[...id].reduce((n,c)=>n+c.charCodeAt(0),0)%L.length]}
export function pageOf(id){
 const p=trade(id),k=KIND[kindOf(id)],[say,phrase]=SAY[id]||[p.label,k.what]
 const {own,near}=samplesFor(id),mk=ranked(p).map(m=>SAMPLES.find(s=>makerId(s)===m)).filter(Boolean)
 const designs=PICK[id]||set(id)||[...new Set([...own,...near,...mk])].slice(0,3)
 const also=[...new Set(String(p.match||'').split(' ').filter(w=>w.length>1&&w!==p.label&&!p.label.split(/ · | /).includes(w)))].slice(0,6)
 const short=say.split(' · ')[0]
 return {id,p,k,say,short,phrase,own,designs,also,url:OWN_PAGE[id]||'/homepage/'+id,start:'/maker.html#/new/trade/'+encodeURIComponent(ask(p)),
  modules:p.modules.map(m=>MODULE[m]).filter(Boolean),ask:p.ask.map(a=>ASK[a]).filter(Boolean),form:p.form.map(f=>({label:f.label,type:f.type,opts:(f.opts||[]).slice(0,5),req:!!f.req}))}
}
export const tradeIds=()=>trades().map(t=>t.id).filter(id=>!OWN_PAGE[id])
export const allTrades=()=>trades()
// 함께 볼 업종: 같은 묶음이 먼저, 그다음 같은 종류
export function kinOf(id,n=8){
 const all=trades(),me=all.findIndex(t=>t.id===id),fam=FAMILY.find(f=>f.includes(id))||[],mine=kindOf(id),kin=all.filter(t=>kindOf(t.id)===mine&&t.id!==id&&!fam.includes(t.id)),at=me%Math.max(1,kin.length)
 return [...fam.filter(x=>x!==id).map(x=>all.find(t=>t.id===x)).filter(Boolean),...kin.slice(at),...kin.slice(0,at)].slice(0,n)
}
export const said=id=>Object.hasOwn(SAY,id)
