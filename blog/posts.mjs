// 블로그 글 묶음. 직접 쓴 글(hand.mjs)에 더해 시안 이야기, 업종별 준비, 시안 비교를 견본과 업종 자료에서 만든다.
// 새 견본을 등록하면 시안 이야기가 한 편 저절로 생긴다. 올리는 순서와 시각은 order.json, schedule() 이 정한다.
import {SAMPLES,CARDS,GROUPS,makerId} from '../studio/showcase.mjs'
import {trade,trades} from '../studio/site/trade.mjs'
import {stockUrl,stockAlt,creditOf} from '../studio/site/photos.mjs'
import {wordsOf} from '../seo/words.mjs'
import {facts} from '../seo/facts.mjs'
import {pageOf,kinOf,j,KIND} from '../seo/trades.mjs'
import {HAND} from './hand.mjs'
import {ORDER} from './order.mjs'
export const CATS={sample:'시안 이야기',trade:'업종별 준비',compare:'시안 비교',feature:'기능 소개',guide:'제작 가이드'}
const card=id=>CARDS[makerId(id)],clean=s=>String(s||'').replace(/\s+/g,' ').trim()
const seed=s=>[...s].reduce((n,c)=>n*31+c.charCodeAt(0)>>>0,7),pick=(L,s)=>L[seed(s)%L.length]
const quote=s=>'‘'+clean(s).replace(/[.]$/,'')+'’'
const lead=(L,n=4)=>L.slice(0,n).join(', ')
// ---- 시안 이야기
function sample(id){
 const f=facts(id),w=wordsOf(id),c=card(id),T=pageOf(w.trade),k=T.k,type=c.type,form=/형$/.test(type)
 const L=f.lists.filter(l=>l.names.length>1&&!/자주 묻는|오시는/.test(l.label)&&!l.names.some(n=>/^(?:주소|전화|문의)$/.test(n)))
 const others=kinOf(w.trade,12).filter(t=>t.id!==w.trade&&!['funeral','temple','church','counsel'].includes(t.id)),turn=seed(id)%Math.max(1,others.length),alt=[...others.slice(turn),...others.slice(0,turn)].slice(0,2).map(t=>trade(t.id))
 const t=pick(form?[x=>w.main+' 홈페이지 시안 '+f.name+': '+type,x=>type+' '+w.main+' 사이트, '+f.name+' 시안 이야기',x=>w.main+' 사이트를 '+type+'으로 만들면: '+f.name+' 시안']:[x=>w.main+' 홈페이지 시안 '+f.name+': '+type,x=>w.main+' 사이트 시안 '+f.name+', '+type,x=>type+'의 '+w.main+' 홈페이지, '+f.name],id)()
 const b=[f.desc+(f.sub&&!f.desc.includes(f.sub)?' '+f.sub.replace(/[.]$/,'')+(/[다요까세죠]$/.test(f.sub.replace(/[.?!]$/,''))?'.':'에 어울리는 구성입니다.'):''),
  ['shot',id],
  ['h',pick(['이 구성을 고른 이유','왜 이렇게 시작할까','첫 화면에서 하려는 일'],id+'a')],
  j(w.main,'을/를')+' 찾는 분이 홈페이지에서 하려는 일은 분명합니다. '+(k.aim.endsWith('것')?'사이트가 할 일은 '+k.aim+'입니다. ':'')+(f.headline?'그래서 첫 줄을 '+quote(f.headline)+(last(f.headline)?'으로':'로')+' 두었습니다. 설명을 읽기 전에 손이 먼저 움직이게 하려는 것입니다.':'그래서 '+j(f.name,'은/는')+' 설명보다 화면을 먼저 보여 줍니다.')]
 if(f.sections.length>1)b.push(['h','위에서 아래로 이어지는 순서'],['ol',f.sections.slice(0,6)])
 if(L.length)b.push(['h','미리 채워 둔 내용'],['dl',L.slice(0,5).map(l=>[l.label,lead(l.names,5)+(l.n>5?' 등 '+l.n+'가지':'')])])
 b.push(['h','다른 업종으로 바꾸면'],'같은 디자인에 업종만 바꿔 적으면 제목과 목록이 함께 바뀝니다.',['dl',alt.map(p=>[p.label,'첫 줄은 '+quote([].concat(p.heads[0]).join(' '))+', 목록에는 '+lead(p.items.map(i=>i.name))+(last(p.items.slice(0,4).at(-1).name)?'이':'가')+' 들어갑니다.'])])
 if(f.faq.length)b.push(['h','시안에 적어 둔 질문'],['q',f.faq.slice(0,3)],'질문과 답은 예시입니다. 우리 가게에서 실제로 자주 듣는 말로 바꿔 주세요.')
 return {slug:'sample-'+id,cat:'sample',title:t,desc:(w.also.length?lead(w.also,3)+' 사이트를 준비한다면 참고할 만한 ':w.main+' 사이트를 준비한다면 참고할 만한 ')+w.main+' 홈페이지 시안입니다. '+(f.sections[0]&&f.sections[1]?quote(f.sections[0])+'에서 시작해 '+quote(f.sections[1])+'까지, ':'')+'화면 순서와 바꿔 쓰는 방법을 정리했습니다.',i:id,b,l:['/examples/'+id,'시안 자세히 보기'],tags:[w.main,...w.also],more:[[demo(id),'시안 화면 열어보기'],[T.url,T.short+' 홈페이지 제작 안내']]}
}
const demo=id=>{const s=card(id).src;return (s||({fashion:'/wear/mono.html',detailing:'/forge13.html'})[id]||'/demo-'+id+'.html').replace(/index\.html$/,'')}
const last=w=>{const c=[...clean(w)].reverse().find(x=>/[가-힣]/.test(x));if(!c)return 0;const n=(c.charCodeAt(0)-44032)%28;return n&&n!==8?n:0}
// ---- 업종별 준비
const TITLE={buy:p=>p.short+' 홈페이지, 견적 문의가 편해지는 양식 만들기',shop:p=>p.short+' 홈페이지에 먼저 올릴 상품과 사진 고르기',stay:p=>p.short+' 홈페이지 요금표와 사진 순서 정하기',book:p=>p.short+' 예약 홈페이지, 가격표부터 정리하는 법',food:p=>p.short+' 홈페이지 메뉴판, 이렇게 정리하면 고르기 쉽습니다',quote:p=>p.short+' 홈페이지에서 견적 받을 때 꼭 물어볼 것',class:p=>p.short+' 홈페이지에 시간표와 수강료 적는 법',b2b:p=>p.short+' 홈페이지, 하는 일을 한눈에 보이게 적는 법',clinic:p=>p.short+' 홈페이지, 처음 오는 분이 헤매지 않게 만드는 법',play:p=>p.short+' 홈페이지 요금표, 처음 온 손님도 알아보게 적는 법',space:p=>p.short+' 홈페이지에서 크기와 요금을 보여 주는 법',calm:p=>p.short+' 홈페이지, 꼭 필요한 안내만 담는 법',urgent:p=>p.short+' 홈페이지, 급할 때 바로 전화하게 만드는 법'}
const kindName=x=>Object.keys(KIND).find(k=>KIND[k]===x.k)
export const tradeTitle=id=>{const x=pageOf(id);return TITLE[kindName(x)](x)}
function prep(id){
 const x=pageOf(id),p=x.p,v=p.vocab,shots=[...new Set([...(p.shots.i||[]),...(p.shots.g||[]),...(p.shots.h||[])])].filter(n=>n&&!creditOf(n)&&stockUrl(n,720)&&stockAlt(n)).slice(0,6)
 const shop=s=>clean(String(s).replace(/\{shop\|([^}]*)\}/g,(_,q)=>j('저희 가게',{은:'은/는',이:'이/가',을:'을/를'}[q]||'은/는')).replaceAll('{shop}','저희 가게').replaceAll('{label}',x.short).replace(/\{thing\|([^}]*)\}/g,(_,q)=>j(v.thing||x.short,{은:'은/는',이:'이/가',을:'을/를'}[q]||'을/를')).replaceAll('{thing}',v.thing||x.short))
 const groups=[...new Set(p.items.map(i=>i.group).filter(Boolean))]
 const b=[x.short+' 홈페이지를 준비하는 분께 필요한 것만 모았습니다. 글을 새로 지어내지 않아도 되도록 바로 고쳐 쓸 수 있는 예시로 적었습니다.',
  ...(shots[0]?[['img',stockUrl(shots[0],960),stockAlt(shots[0])]]:[]),
  ['h',(v.items||'상품')+' 정리하기'],
  (groups.length>1?lead(groups)+'처럼 묶음을 '+groups.length+'개쯤 만들고, 한 묶음에 네다섯 가지만 둡니다. ':'많이 찾는 것부터 여섯 가지 안쪽으로 적습니다. ')+'이름 옆에 한 줄 설명을 붙이면 전화로 묻는 일이 줄어듭니다.',
  ['tb',['이름','한 줄 설명'],p.items.slice(0,6).map(i=>[i.name,i.desc||''])],
  ['h','소개 글 예시'],shop(p.copy.body),'이 글에서 사실과 다른 곳을 고치고, 우리 가게만 하는 일 한 가지를 더하세요. 길이는 이 정도면 충분합니다.']
 if(x.form.length)b.push(['h',(v.inquiry||'문의')+' 양식에 물어볼 것'],['dl',x.form.map(f=>[f.label,f.opts.length?lead(f.opts,5)+' 가운데 고르게 합니다.':f.type==='photos'?'사진을 올리는 칸을 둡니다. 말로 설명하기 어려운 것을 한 번에 보여 줍니다.':f.type==='date'?'달력에서 고르게 하면 날짜를 잘못 적는 일이 없습니다.':'짧게 직접 적게 합니다.'])],'묻는 것이 다섯 가지를 넘으면 중간에 그만두는 분이 늘어납니다. 이름과 연락처를 빼고 '+Math.min(4,x.form.length+1)+'가지면 넉넉합니다.')
 if(p.flow?.length)b.push(['h',pick(['손님께 미리 알려 드릴 순서','진행 순서를 이렇게 적어 보세요','처음 오는 분을 위한 안내'],id)],['ol',p.flow.slice(0,5).map(([a,q,r])=>a+': '+clean(q)+'. '+clean(r))])
 if(shots.length>2)b.push(['h','찍어 두면 좋은 사진'],['ul',shots.slice(0,5).map(stockAlt)],'밝은 낮에 휴대폰을 가로로 들고 찍으세요. 준비가 안 된 사진은 업종 사진으로 먼저 채워 두고 하나씩 바꾸면 됩니다.')
 if(x.p.points?.length)b.push(['h','한 번쯤 받는 질문들'],lead(p.points.slice(0,6),6)+'. 이 가운데 되는 것과 안 되는 것을 홈페이지에 적어 두면 같은 답을 되풀이하지 않아도 됩니다.')
 if(x.designs.length)b.push(['h',x.short+' 홈페이지에 어울리는 시안'],['ds',x.designs])
 return {slug:'trade-'+id,cat:'trade',title:TITLE[kindName(x)](x),desc:x.short+' 홈페이지에 넣을 '+(v.items||'상품')+' 정리, 소개 글, 문의 양식 예시. '+lead(p.items.map(i=>i.name))+'까지 바로 고쳐 쓸 수 있게 적었습니다.',i:x.designs[0],img:shots[0]?stockUrl(shots[0],960):'',alt:shots[0]?stockAlt(shots[0]):'',b,l:[x.start,x.short+' 홈페이지 만들어 보기'],tags:[x.short,...x.also.slice(0,3)],more:[[x.url,x.short+' 홈페이지 제작 안내']]}
}
// ---- 시안 비교: 같은 업종 묶음에서 세 가지씩
const SETS=[['pension-a','펜션',['pension-01','pension-02','pension-05'],'사진, 달력, 아이 놀이터'],['pension-b','풀빌라',['pension-04','pension-06','pension-10'],'기념일, 여백, 가득 찬 사진'],['pension-c','감성 숙소',['pension-03','pension-07','stay'],'한옥, 밤, 물가'],['stay-d','도심 숙소',['lightup','curtain','keyrack'],'불 켜기, 커튼, 열쇠'],['fashion-a','의류 쇼핑몰',['fashion','closet','scene'],'코디, 기온, 장면'],['fashion-b','단일 상품 쇼핑몰',['wear-hood','wear-knit','wear-tailor'],'한정 판매, 짜임, 기장'],['hair-a','미용실',['hair','hair-towns','hair-look'],'룩북, 지점, 화보'],['nail-a','네일샵',['nail','tint','tone'],'예약, 입혀 보기, 옷 색'],['gym-a','헬스장',['floors','plates','reps'],'층별 안내, 바벨, 기구 찾기'],['pilates-a','필라테스',['pilates','spine','ember'],'프로그램, 자세, 빈자리'],['spa-a','마사지샵',['candle','drop','press'],'시간, 향, 뭉친 곳'],['dental-a','치과',['teeth','quiet','brush'],'짚어 묻기, 소리, 양치'],['clinic-a','병원',['visit','openow','dday'],'첫 진료, 진료 시간, 날짜'],['law-a','법률사무소',['redline','untie','plain'],'계약서, 실타래, 쉬운 말'],['clean-a','청소업체',['crew','wipe','dusk'],'사람, 닦기, 밤'],['edu-a','학원',['chalk','line','tutor'],'칠판, 밑줄, 풀이'],['class-a','온라인 강의',['classes','night','sit'],'시간 계산, 밤 수업, 질문'],['car-a','자동차',['detailing','car','dealer-3d'],'시공 영상, 매물, 3D 전시관'],['phone-a','중고폰 매장',['phone-gauge','phone-fork','phone-mall'],'금액 조회, 갈림길, 진열'],['cafe-a','카페와 베이커리',['cafe','bakery','cupful'],'메뉴판, 대표 빵, 창업'],['bar-a','음식점과 술집',['restaurant','bar','cinematic'],'대표 메뉴, 분위기, 골목길'],['show-a','영상과 공연',['cutcut','swipeup','stagelit'],'이어 붙이기, 세로 화면, 조명'],['maker-a','제조업과 회사',['force','inspect','works'],'눌러 보기, 빛, 현황판']]
function compare([slug,name,ids,how]){
 const F=ids.map(facts),W=ids.map(wordsOf),T=pageOf(W[0].trade)
 const b=['같은 '+name+' 홈페이지도 첫 화면에서 무엇을 먼저 보여 주느냐에 따라 들어오는 문의가 달라집니다. '+how+', 세 가지 방식으로 만든 시안을 나란히 놓았습니다.',
  ['tb',['시안','첫 화면에서 하는 일','잘 맞는 곳'],ids.map((id,i)=>[F[i].name,clean(F[i].desc.split(/(?<=[.])\s/)[0]),lead([W[i].main,...W[i].also],3)])]]
 ids.forEach((id,i)=>{const f=F[i],L=f.lists.filter(l=>l.names.length>1&&!/자주 묻는|오시는/.test(l.label))[0];b.push(['h',f.name+(f.headline?', '+quote(f.headline):'')],['shot',id],clean(f.desc)+(L?' '+L.label+'에는 '+lead(L.names)+(last(L.names.slice(0,4).at(-1))?'이':'가')+' 들어 있습니다.':'')+(f.sections[1]?' 아래로 내려가면 '+quote(f.sections[1])+' 화면이 이어집니다.':''),['a','/examples/'+id,f.name+' 시안 보기'])})
 const A=pickBy(F,'rows'),B=pickBy(F.filter(f=>f!==A),'photos'),C=F.find(f=>f!==A&&f!==B)
 b.push(['h','고르는 기준'],['ul',['손님이 고를 것이 많다면 목록이 넉넉한 '+A.name,'찍어 둔 사진이 좋다면 사진 자리가 많은 '+B.name,'첫 화면에서 바로 말을 걸고 싶다면 '+C.name]],'셋 가운데 하나를 고르기 어렵다면 업종만 적고 시작한 뒤 디자인을 바꿔 가며 보세요. 고친 글과 사진은 그대로 따라옵니다.')
 return {slug:'compare-'+slug,cat:'compare',title:name+' 홈페이지 시안 3종 비교: '+how,desc:lead(F.map(f=>f.name))+'. '+name+' 홈페이지를 만들 때 첫 화면을 어떻게 시작할지 세 시안으로 비교했습니다.',i:ids[0],b,l:[T.url,T.short+' 홈페이지 제작 안내'],tags:[name,...W.map(w=>w.main)],more:[['/examples','견본 모두 보기']]}
}
const pickBy=(F,k)=>[...F].sort((a,b)=>b[k]-a[k])[0]
const hand=h=>({slug:h.s,cat:h.c,title:h.t,desc:h.d,i:h.i,b:h.b,l:h.l,tags:[],more:[]})
// ---- 목록. 무거운 자료는 글을 열 때만 만든다.
const all=new Map()
for(const h of HAND)all.set(h.s,()=>hand(h))
for(const id of SAMPLES)all.set('sample-'+id,()=>sample(id))
for(const s of SETS)all.set('compare-'+s[0],()=>compare(s))
for(const t of trades())all.set('trade-'+t.id,()=>prep(t.id))
const made=new Map()
export const has=slug=>all.has(slug)
export function post(slug){if(!all.has(slug))return null;if(!made.has(slug)){const p=all.get(slug)();p.words=[p.desc,...p.b.flat(4)].join('').length;made.set(slug,p)}return made.get(slug)}
export const slugs=()=>[...all.keys()]
// ---- 올리는 시각. 첫날 묶음은 start 에 함께 열고, 그 뒤로 하루 다섯 번(한국 시각 8, 11, 14, 17, 20시) 한 편씩 연다.
const HOURS=[8,11,14,17,20],DAY=86400000
export const slot=n=>{ // 첫 묶음 뒤 n번째 글
 const day=Date.parse(ORDER.start.slice(0,10)+'T00:00:00+09:00');return day+Math.floor(n/5)*DAY+HOURS[n%5]*3600000
}
export function schedule(){
 // 순서표에 없는 새 견본 글은 맨 뒤에 붙는다. node blog/plan.mjs 를 돌리면 다음 차례로 당겨진다.
 const listed=ORDER.slugs.filter(s=>all.has(s)),fresh=SAMPLES.map(id=>'sample-'+id).filter(s=>!listed.includes(s)&&!ORDER.skip?.includes(s))
 return [...listed,...fresh].map((slug,i)=>({slug,at:i<ORDER.first?Date.parse(ORDER.start):slot(i-ORDER.first)}))
}
export const live=(now=Date.now())=>schedule().filter(x=>x.at<=now).reverse()
export const near=(p,list,n=3)=>{const g=new Set(p.tags);return list.filter(x=>x.slug!==p.slug).map(x=>{const q=post(x.slug);return [q.tags.filter(t=>g.has(t)).length*3+(q.cat===p.cat?1:0),x]}).sort((a,b)=>b[0]-a[0]).slice(0,n).map(x=>x[1])}
