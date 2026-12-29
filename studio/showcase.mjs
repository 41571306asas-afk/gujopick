// 견본을 나누는 카테고리와 '지금 뜨는 HOT' 다섯 자리. 홈페이지 견본 화면 두 곳과 서버가 같은 표를 쓴다.
// 견본을 새로 등록하면 GROUPS 에도 한 번은 넣는다. 빠지면 빌드가 멈춘다. 한 견본이 여러 카테고리에 들어가도 된다.
import {MADE} from './site/made.mjs'
const pensions=Array.from({length:10},(_,i)=>'pension-'+String(i+1).padStart(2,'0'))
export const GROUPS=[
 ['car','🚗','자동차',['detailing','supercar','dealer-3d','car','bike']],
 ['stay','🏡','숙박',['stay',...pensions]],
 ['money','💰','금융',[]], // 아직 등록한 견본이 없다. 비어 있는 카테고리는 화면에 나오지 않는다.
 ['shop','🛍️','쇼핑몰',['fashion','wear-hood','wear-knit','wear-tailor','wear-used','wear-denim','phone-mall']],
 ['food','🍜','맛집 · 카페',['cinematic','restaurant','cafe','bakery','bar']],
 ['care','💇','뷰티 · 운동',['pilates','gym','hair','nail','hair-towns','hair-look','hair-margin','hair-panels']],
 ['photo','📷','사진 · 스튜디오',[]],
 ['pet','🐶','반려동물',['pet-class','pet-wave']],
 ['edu','✏️','학원 · 강의',[]],
 ['site','🏢','웹 홈페이지',['company','hair-margin','hair-panels','hair-look','hair-towns']],
 ['lead','💬','랜딩형 상담',['phone-gauge','phone-fork','pet-class','detailing','company']]
].map(([id,emoji,label,ids])=>({id,emoji,label,ids:[...ids,...MADE.filter(x=>x.groups.includes(id)).map(x=>x.id)]}))
export const SAMPLES=[...new Set(GROUPS.flatMap(g=>g.ids))]
export const groupOf=id=>GROUPS.find(g=>g.ids.includes(id))
export const HOT=['detailing','stay','cinematic','wear-hood','phone-gauge']
// 정확히 다섯 개, 겹치지 않고, 등록된 견본만.
export const fair=ids=>Array.isArray(ids)&&ids.length===HOT.length&&new Set(ids).size===ids.length&&ids.every(x=>SAMPLES.includes(x))
// 저장된 목록에 지금은 없는 견본이 섞여 있으면 기본 목록에서 채운다.
export function mend(ids){
 const keep=[...new Set(Array.isArray(ids)?ids:[])].filter(x=>SAMPLES.includes(x)).slice(0,HOT.length)
 for(const x of [...HOT,...SAMPLES])if(keep.length<HOT.length&&!keep.includes(x))keep.push(x)
 return keep
}
