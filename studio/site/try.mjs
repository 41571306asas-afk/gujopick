// 견본을 로그인 없이 그대로 열어 고쳐 보는 화면의 첫 문서. 저장할 때 서버도 같은 업종으로 홈페이지를 만들므로 고친 내용이 그대로 이어진다.
import {industries} from '../../templates/registry.mjs'
import {compose,matchIndustry} from './model.mjs'
import {composeOrig} from './orig-model.mjs'
import {understand} from './trade.mjs'
import {MADE} from '../made.mjs'
// 견본마다 원래 업종. 새 견본을 등록하면 여기에도 한 줄 적는다. 빠지면 빌드 시험이 멈춘다.
const HOME={...Object.fromEntries(MADE.map(x=>[x.id,x.home])),stay:'독채 숙소',bike:'중고 오토바이','dealer-3d':'중고차',supercar:'슈퍼카',detailing:'디테일링',fashion:'의류 쇼핑몰','wear-hood':'의류 쇼핑몰','wear-knit':'의류 쇼핑몰','wear-tailor':'의류 쇼핑몰','wear-used':'의류 쇼핑몰','wear-denim':'의류 쇼핑몰',bakery:'베이커리',bar:'술집',cafe:'카페',car:'중고차',cinematic:'주막',company:'기업',gym:'헬스장',hair:'미용실',nail:'네일샵',pilates:'필라테스',restaurant:'한식당',
 gauge:'중고폰 매입',fork:'중고폰 매입',mall:'중고폰 판매',slip:'중고폰 매입',class:'애견미용실',wave:'애견미용실',towns:'헤어샵',look:'헤어샵',margin:'헤어샵',panels:'헤어샵'}
// 애견미용과 헤어 견본은 갤러리(samples.mjs)와 같은 구성으로 그려야 방금 본 사진이 그대로 나온다.
const SHOWN=['class','wave','towns','look','margin','panels']
export const homeOf=id=>/^pension-\d\d$/.test(id)?'펜션':HOME[id]||''
const NAME={gauge:'구조픽 전자',fork:'구조픽 전자',mall:'구조픽 전자',slip:'구조픽 전자',class:'몽글살롱',wave:'몽글살롱',towns:'결 헤어',look:'결 헤어',margin:'결 헤어',panels:'결 헤어'}
export const idOf=pkg=>pkg.id||pkg.manifest.id
export function sampleInfo(pkg){
 const names=[...(pkg.info?.shop||[])],shop=NAME[idOf(pkg)]||names.find(n=>/[가-힣]/.test(n))||names[0]||pkg.title||'우리 가게'
 return {shop:shop.slice(0,30),phone:'02-000-0000',address:'서울 중구 세종대로 110',hours:'매일 10:00–19:00'}
}
export function tryDoc(pkg,info=sampleInfo(pkg)){
 const id=idOf(pkg),label=homeOf(id),pack=label&&(SHOWN.includes(id)?matchIndustry(industries,label):understand(label).pack);if(!pack)throw Error('이 견본은 바로 고쳐 보기를 준비하고 있습니다. 업종을 적고 시작해 주세요.')
 return pkg.kind==='orig'?composeOrig(pkg,{label,info,pack,asis:true}):compose(pkg,pack,{label,info})
}
// 견본용 이름, 번호, 주소는 고객 홈페이지로 옮기지 않는다. 고객이 직접 바꾼 값만 남긴다.
export function ownInfo(info,pkg){const s=sampleInfo(pkg);return Object.fromEntries(Object.entries(info||{}).filter(([k,v])=>v&&v!==s[k]))}
