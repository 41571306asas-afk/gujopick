// 편집 메뉴에 보이는 구역, 목록, 칸, 금액, 사진 이름.
// 업종에 맞춰 자동으로 채운 문서는 견본에서 쓰던 말(객실, 침실, 빨간 로드스터) 대신 지금 들어 있는 내용으로 부른다.
import {textOf,say,words} from './orig-render.mjs'
const LIST={items:'상품과 가격',feats:'강점과 안내',steps:'진행 순서',flow:'시간대별 안내',groups:'분류',points:'짧은 문구',faq:'자주 묻는 질문',opts:'추가 항목',gallery:'사진 모음',things:'이용 안내',mixed:'안내 모음',mix:'바로가기'}
const KEEP=/^(위쪽 메뉴|맨 아래 메뉴|오시는 ?길|상담 버튼 문구|첫 화면 넘김 (배너|사진)|옆 빠른 메뉴|숫자로 보는 (우리|안내)|숫자 띠|회사 숫자|숫자 네 칸|맨 위 알림 줄|소개 사진|첫 화면 (숫자|사진|영상 문구)|신청 옆 안내)$/
const FIELD=[[/^\{(won|w|w\d|won\d)\}/,'가격'],[/^\{(t|item|i\d|items)\}/,'이름'],[/^\{(d|sd\d|fd\d|wd\d|od\d|ig\d|lead|itemsLead)\}/,'설명'],[/^\{g\d?\}$/,'분류'],[/^\{p1\}$/,'특징 1'],[/^\{p2\}$/,'특징 2'],[/^\{p3\}$/,'특징 3'],[/^\{p4\}$/,'특징 4'],[/^\{base\}$/,'기본 수량'],[/^\{max\}$/,'최대 수량'],[/^\{k\}$/,'시간'],[/^@/,'사진'],[/^(NO\. ?|STEP ?)?0?\{n\}/,'번호']]
const PLAIN=/^(제목|설명|이름|가격|문구|사진|사진 설명|배지|단위|링크|연결|질문|내용|분류|작은 (문구|글씨|제목)|굵은 글씨|강조 글씨|색|색 이름|꼬리표|영문 문구|한글 문구|윗줄|아랫줄|버튼|소개|짧은 소개|자세한 소개|항목|특징|번호|시간|숫자|알림|단계|단계 이름|할인율|판매 상태|벽에 쓰는 이름|3D 전시관에 세우기.*)( \d)?$/
const TYPE={num:'숫자',bool:'사용',color:'색',date:'날짜',strs:'목록 (한 줄에 하나)',nums:'숫자 (쉼표로 나눔)',img:'사진',rows:'항목'}
const flat=v=>String(v??'').replace(/\s+/g,' ').trim(),short=(v,n=24)=>[...v].length>n?[...v].slice(0,n).join('')+'…':v
export function naming(tpl,doc){
 const auto=!!(doc.auto&&tpl.auto),R=tpl.auto||{},W=words(doc.info||{}),off=new Set(auto?R.hide||[]:[])
 const heads={};if(auto)for(const [k,s] of Object.entries(tpl.t))if(s.h&&!s.a&&!s.off&&!s.g&&s.s>=0&&!heads[s.s]){const v=flat(say(textOf(tpl,doc,k),W));if([...v].length>1)heads[s.s]=short(v)}
 const first={};if(auto)for(const [k,s] of Object.entries(tpl.t))if(!s.a&&!s.off&&!s.blank&&!s.g&&s.s>=0&&!heads[s.s]&&!first[s.s]){const v=flat(say(textOf(tpl,doc,k),W));if([...v].length>5&&/[가-힣]/.test(v))first[s.s]=short(v)}
 const wash=auto&&tpl.id==='detailing'&&doc.ind?.id==='carcare'&&doc.auto.x?.wash==='1'
 const N={auto,
  // 이 업종에 쓰지 않는 구역과 목록은 메뉴에 올리지 않는다.
  zoneOn:i=>!off.has(i),
  listOn:k=>!(wash&&k==='colors')&&(!auto||!!R.l?.[k]||!!doc.l[k]),
  zone(i){const s=tpl.s[i];if(!s)return '';if(!auto)return s.label
   const pre=/^(맨 위|메뉴|맨 아래|첫 화면|열리는 창)/.exec(s.label)?.[0];if(pre&&pre!=='첫 화면')return pre
   const head=heads[i]||Object.keys(tpl.l).filter(k=>tpl.l[k].s===i&&R.l?.[k]).map(N.kind)[0]||first[i];return pre?pre+(head?' · '+head:''):head||(KEEP.test(s.label)?s.label:'안내 문구')},
  kind(k){if(wash&&k==='jobs')return '세차 항목과 가격';const L=tpl.l[k],src=R.l?.[k]?.[0];return !auto||!src||KEEP.test(L.label)?L.label:LIST[src]||'짧은 안내'},
  list(k){const me=N.kind(k);if(!auto)return me;const same=Object.keys(tpl.l).filter(x=>N.listOn(x)&&off.has(tpl.l[x].s)===false&&N.kind(x)===me);if(same.length<2)return me
   const z=heads[tpl.l[k].s],twin=same.filter(x=>heads[tpl.l[x].s]===z);return z&&twin.length<2?me+' · '+z:me+' '+(same.indexOf(k)+1)},
  // 칸 이름. null 이면 이 업종에서 쓰지 않는 칸이다.
  field(k,rule,name,s,v){if(wash&&k==='jobs'&&s.t==='nums')return '차종별 가격(만원)';if(!auto)return name||TYPE[s.t]||([...String(v??'')].length>14?'설명':'제목');if(rule===undefined&&v===undefined)return null
   const src=R.l?.[k]?.[0],hit=typeof rule==='string'&&FIELD.find(([re])=>re.test(rule))?.[1]
   if(/수량/.test(hit)&&!doc.auto.one)return hit.replace('기본 수량','기준 인원').replace('수량','인원')
   if(hit)return s.t==='strs'?TYPE.strs:s.t==='num'&&!/가격|수량/.test(hit)?TYPE.num:src==='faq'&&hit==='이름'?'질문':src==='faq'&&hit==='설명'?'답변':hit==='이름'&&!/^(items|opts|gallery|groups)$/.test(src)?(src==='points'?'문구':'제목'):hit
   if(PLAIN.test(name)&&!(typeof rule==='string'&&name==='분류'))return name;if(s.ref)return name;return TYPE[s.t]||([...String(v??'')].length>24?'설명':'문구')},
  inner:(name,s)=>!auto||PLAIN.test(name||'')?name:TYPE[s.t]||'문구',
  rule(k,j){const m=R.l?.[k]?.[1];return Array.isArray(m)?m[j%m.length]:m},
  // 같은 값이 들어가는 칸(평일 가격과 주말 가격, 이름과 짧은 이름)은 하나만 보여 주고 함께 바꾼다.
  twins(k,j,row){const out={};if(!auto)return out;const m=N.rule(k,j),first={};if(!m)return out
   for(const [c,,s] of tpl.l[k].f){const r=m[c],v=row?.[c];if(typeof r!=='string'||!/^\{\w+\}$/.test(r)||s.t!=='text'&&s.t!=='num'||s.ref||v===undefined)continue;const id=r+s.t;if(id in first&&row[first[id]]===v)(out[first[id]]??=[]).push(c);else if(!(id in first))first[id]=c}
   return out},
  num(k){if(!auto)return tpl.n[k].label;if(!(k in (R.n||{})))return !doc.auto.one&&k in (R.n0||{})?tpl.n[k].label:null // 숙박 업종은 주말, 인원 추가 금액을 그대로 쓴다
   const r=R.n[k];if(typeof r==='string'&&/^\{(o|on|ow)\d\}$/.test(r))return '추가 항목 '+/\d/.exec(r)[0]+' 금액';if(typeof r==='string'&&/won/.test(r))return Object.keys(R.n).filter(x=>R.n[x]===r).length>1&&/end|주말/.test(k)?'기본 금액 (주말)':'기본 금액';return r===0?null:'화면에 보이는 숫자 '+(Object.keys(R.n).filter(x=>R.n[x]!==0).indexOf(k)+1)},
  pic(k){const s=tpl.i[k];if(!auto)return s.label;const keys=Object.keys(tpl.i).filter(x=>!tpl.i[x].g&&tpl.i[x].off!==1).sort((a,b)=>(tpl.i[a].s??99)-(tpl.i[b].s??99)),top=keys[0],z=heads[s.s],same=keys.filter(x=>x!==top&&heads[tpl.i[x].s]===z);return k===top?'첫 화면 사진':z?z+' 사진'+(same.length>1?' '+(same.indexOf(k)+1):''):'배경 사진 '+(same.indexOf(k)+1)}
 }
 return N
}
