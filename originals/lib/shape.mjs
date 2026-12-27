// 목록의 칸 종류를 값에서 알아낸다. 편집기는 이 정보로 입력 칸을 만들고, 서버는 같은 정보로 고객 값을 걸러 낸다.
import {KO,IMG,HEX} from './js.mjs'
const fixedWord=s=>/^$|^[#./]?[a-z][a-z0-9_:#./-]{0,30}$/.test(s)
const LABEL={name:'이름',n:'이름',nm:'이름',title:'제목',t:'제목',price:'가격',p:'가격',weekday:'평일 가격',weekend:'주말 가격',base:'기준 인원',max:'최대 인원',desc:'설명',d:'설명',img:'사진',image:'사진',photo:'사진',src:'사진',alt:'사진 설명',photoAlt:'사진 설명',spec:'특징',specs:'특징',en:'영문 이름',no:'번호',size:'크기',view:'전망',tag:'꼬리표',tags:'꼬리표',badge:'배지',group:'분류',cat:'분류',q:'질문',a:'답변',role:'역할',time:'시간',label:'이름',text:'문구',body:'내용',note:'안내',date:'날짜',by:'작성자',sub:'작은 문구',value:'값',k:'항목',v:'값',c:'분류',m:'소재와 세탁',s:'할인율(%)',o:'옵션',unit:'단위',meta:'정보',detail:'자세한 설명',stock:'남은 수량',total:'총액',months:'개월',perNight:'1박마다 계산',href:'연결',year:'연도',day:'요일',who:'누구',area:'지역',address:'주소',hours:'영업시간',phone:'전화',caption:'사진 설명',ko:'한글 문구',metric:'성과',points:'강조점',num:'숫자',to:'숫자',value:'숫자',suffix:'단위',category:'분류',result:'숫자',stars:'별 개수',tagLabel:'꼬리표 설명',links:'링크',rows:'시간과 내용',cls:'모양',bg:'배경색',fg:'글자색',plain:'단색 배경',primary:'강조'}
export const labelOf=k=>LABEL[k]||null
const cap=vs=>{const n=Math.max(...vs.map(v=>[...v].length));return Math.min(600,Math.max(n+10,Math.ceil(n*1.6)))}
export function infer(vals){
 const v=vals.filter(x=>x!==undefined&&x!==null)
 if(!v.length)return {t:'id'}
 if(v.some(x=>typeof x==='symbol'))return {t:'id'}
 const all=f=>v.every(f)
 if(all(x=>typeof x==='boolean'))return {t:'bool'}
 if(all(x=>typeof x==='number'))return {t:'num'}
 if(all(x=>typeof x==='string')){
  const w=v.filter(Boolean);if(!w.length)return {t:'text',max:40}
  if(w.every(x=>HEX.test(x)))return {t:'color'}
  if(w.every(x=>IMG.test(x)))return {t:'img'}
  if(w.every(x=>!KO.test(x)&&fixedWord(x)))return {t:'id'}
  if(w.some(x=>/<[a-z/]/i.test(x)))return {t:'text',max:cap(w),html:true}
  return {t:'text',max:cap(w)}
 }
 if(all(Array.isArray)){
  const inner=v.flat();if(!inner.length)return {t:'id'}
  if(inner.every(x=>typeof x==='string')){const s=infer(inner);const same=v.every(x=>x.length===v[0].length);if(s.t==='id')return s;const cols=same&&v.length>2?v[0].map((_,i)=>infer(v.map(x=>x[i]))):[];return cols.some(c=>c.t==='color'||c.t==='img')?{t:'tuple',f:cols.map((c,i)=>[i,null,c])}:{t:'strs',max:s.max||40,html:s.html}}
  if(inner.every(x=>typeof x==='number'||typeof x==='boolean'))return {t:'id'}
  if(inner.every(x=>Array.isArray(x)||x&&typeof x==='object'&&typeof x!=='symbol'))return {t:'rows',...row(inner)}
  return {t:'tuple',f:v[0].map((_,i)=>[i,null,infer(v.map(x=>x[i]))])}
 }
 if(all(x=>typeof x==='object'&&!Array.isArray(x)))return {t:'obj',...row(v)}
 return {t:'id'}
}
// 줄 하나의 칸 목록. kind: o 이름표가 있는 줄, a 차례로 놓인 줄, s 글자 하나
export function row(rows){
 if(rows.every(x=>typeof x==='string'))return {kind:'s',f:[[0,'문구',infer(rows)]]}
 if(rows.every(Array.isArray)){const n=Math.max(...rows.map(r=>r.length));return {kind:'a',f:Array.from({length:n},(_,i)=>[i,null,infer(rows.map(r=>r[i]))])}}
 const keys=[...new Set(rows.flatMap(r=>Object.keys(r)))];return {kind:'o',f:keys.map(k=>[k,LABEL[k]||null,infer(rows.map(r=>r[k]))])}
}
export const editable=s=>s.t==='rows'||s.t==='tuple'||s.t==='obj'?s.f.some(([,,x])=>editable(x)):s.t!=='id'
