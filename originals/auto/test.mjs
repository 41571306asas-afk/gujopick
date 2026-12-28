// 업종 자동 구성 검사. 견본 33종 × 업종 전체를 실제로 만들어 보고, 남은 견본 문구·겹친 사진·빈 자리를 찾는다.
import fs from 'node:fs'
import {understand,trades,trade} from '../../studio/site/trade.mjs'
import {composeOrig,normalizeOrig,fit,reviewOrig} from '../../studio/site/orig-model.mjs'
import {render,textOf,rowsOf} from '../../studio/site/orig-render.mjs'
import {native,odd} from '../../studio/site/orig-auto.mjs'
import {stock} from '../../templates/stock.mjs'
import {compose} from '../../studio/site/model.mjs'
import {packages,latest} from '../../templates/registry.mjs'
import {rules} from './index.mjs'
const D=new URL('../dist/',import.meta.url),bad=[],say=(...a)=>bad.push(a.join(' ')),KEEP=new Set(JSON.parse(fs.readFileSync(new URL('./keep.json',import.meta.url),'utf8')))
// ---- 업종 알아듣기
const same=[['슈퍼카','usedcar'],['스포츠카','usedcar'],['수입차 매매','usedcar'],['아파트 매매','realestate'],['간판 제작','design'],['에어컨 청소','clean'],['샐러드 가게','salad'],['PT샵','gym'],['렌터카','kind-stay-usedcar'],['중국집','chinese'],['방탈출 카페','boardcafe'],['횟집','sashimi'],['회 포장','sashimi'],['조개구이집','shellfish'],['햄버거','burger'],['수제버거집','burger'],['햄버거 가게','burger'],['피자집','pizza'],['떡볶이집','bunsik'],['돼지국밥','gukbap'],['마라탕집','hotpot'],['마라톤 대회','?'],['베트남 쌀국수','pho'],['빙수집','icecream'],['단체도시락','bento'],['멀티방','multiroom'],['룸카페','multiroom'],['코인노래방','karaoke'],['피시방','pcroom'],['PC방','pcroom'],['인형뽑기방','arcade'],['포켓볼장','billiards'],['볼링장','bowling'],['만화카페','boardcafe'],['게임기 판매','gameshop'],['게임기판매','gameshop'],['닌텐도 매장','gameshop'],['플스','gameshop'],['게임기 매입','kind-buy-gameshop'],['게임','?'],['신발가게','shoes'],['운동화 세탁','laundry'],['안경점','glasses'],['동네서점','bookshop'],['화장품 가게','cosmetics'],['캠핑용품점','campgear'],['캠핑장','camp'],['악기점','instrument'],['기타 학원','music'],['카메라 매장','camerashop'],['디카페인 카페','cafe'],['피규어샵','toyshop'],['치과','dental'],['약국','pharmacy'],['피부과','clinic'],['생선가게','fishshop'],['샌드위치 가게','sandwich'],['토스트','sandwich'],['꽈배기','donut'],['정육점','butcher'],['보험설계사','kind-book-tax'],['운전면허학원','kind-class-usedcar'],['미용실','hair'],['헤어숍','hair'],['헤어샵','hair'],['헤어 살롱','hair'],['미용원','hair'],['마트','mart'],['동네마트','mart'],['슈퍼마켓','mart'],['펜션','pension'],['팬션','pension'],['풀빌라','pension'],['중고차','usedcar'],['중고차 매매','usedcar'],['공유오피스','office'],['사무실 임대','office'],['중고노트북 매입','laptop'],['맥북 매입','laptop'],['아이폰 매입','phone'],['카페 인테리어','interior'],['보일러 수리','repair'],['골프 레슨','gym'],['세무사 사무소','tax'],['이불 빨래방','laundry'],['바','bar'],['바버샵','barber'],['까페','cafe'],['빵가게','bakery']]
for(const [q,id] of same){const r=understand(q);if((r.pack?.id||'?')!==id)say('업종 이해',q,'→',r.pack?.id||'질문',id)}
for(const [q,id] of [['노트북 수리','kind-quote-laptop'],['침대 매입','kind-buy-furniture'],['요트 대여','kind-stay-camp'],['사주','kind-book-space'],['정수기 렌탈','kind-stay']]){const r=understand(q);if(r.pack?.id!==id)say('업종 이해',q,'→',r.pack?.id||'질문',id)}
for(const q of ['사무실','스튜디오','센터','수리','블라블라']){const r=understand(q);if(!r.ask?.options?.length)say('되묻지 않음',q);else for(const o of r.ask.options)if(!understand(q,o.id).pack)say('답을 골라도 업종이 정해지지 않음',q,o.id)}
if(understand('  ').pack)say('빈 업종')
// ---- 견본 × 업종
const FAMILY={stay:[/^pension|^stay/,/객실|숙박|체크인|체크아웃|투숙|노천탕|풀빌라|미끄럼틀|바비큐|한옥/],wear:[/^wear|^fashion/,/바지|니트|후드|청바지|기장|수선|코디|옷장|치수표/],car:[/^car$|^bike|^detail|^super|^dealer/,/시승|주행거리|랩핑|오토바이|배기|매물|차량|엔진/],food:[/^bakery|^bar$|^cafe|^cinematic|^restaurant/,/반죽|원두|갈비|전통주|칵테일|바텐더|주막|연남|웨이팅/],body:[/^gym|^hair|^nail|^pilates/,/필라테스|헬스|멤버십|젤네일|커트|체형|트레이너|룩북/]}
const info={shop:'바람결상회',phone:'02-000-0000',address:'서울 중구 세종대로 110',hours:'매일 10:00–19:00',owner:'홍길동',registration:'000-00-00000'}
const packs=[...trades().map(t=>[t.label,trade(t.id)]),...['침대 매입','요트 대여','사주','애견용품 판매','커피 원두 납품','노트북 수리','타투 학원'].map(q=>[q,understand(q).pack])].filter(x=>x[1])
const DEEP=new Set(['미용실','법률사무소','인테리어','중고 노트북 매입','카페','캠핑장','학원','꽃집'])
let made=0,deep=0
for(const f of fs.readdirSync(D).filter(f=>f.endsWith('.json')&&f!=='_index.json')){
 const tpl={kind:'orig',...JSON.parse(fs.readFileSync(new URL(f,D),'utf8'))};tpl.auto=rules(tpl.id,tpl);if(!tpl.auto){say(tpl.id,'업종 연결 규칙이 없습니다');continue}
 const [kind,[,word]]=Object.entries(FAMILY).find(([,[re]])=>re.test(tpl.id))||[0,[0,null]]
 for(const [label,pack] of packs){
  const doc=composeOrig(tpl,{label,info,pack}),who=tpl.id+' × '+label;made++
  if(native(tpl,pack,label)){{const N=tpl.words||[],see=s=>!(s.s>=0&&doc.hide.includes(s.s)),L0=[];const y=reviewOrig(doc,tpl).left.find(x=>!tpl.auto.soft&&(x.kind==='t'||N.includes(x.text.replace(/\W+$/,''))));if(y)say(who,'견본 상표가 남음',y.text)
   if(!tpl.auto.soft){for(const [k,s] of Object.entries(tpl.t))if(!s.a&&!s.off&&!s.g&&see(s)&&odd(textOf(tpl,doc,k)))say(who,'견본 업체의 실적이나 동네가 남음',k,textOf(tpl,doc,k).slice(0,40))
    for(const [k,X] of Object.entries(tpl.l))if(see(X)&&X.main===undefined&&!X.laptop&&!(tpl.auto.keep||[]).includes(k))(function go(v){if(typeof v==='string'){if(odd(v))say(who,'견본 업체의 실적이나 동네가 남음',k,v.slice(0,40))}else if(v&&typeof v==='object'&&!v.src)Object.values(v).forEach(go)})(rowsOf(tpl,doc,k))}}continue}
  if(!doc.auto||doc.ind.id!==pack.id)say(who,'업종 기록 없음')
  // 저장했다가 다시 열어도 그대로여야 한다
  if(JSON.stringify(fit(normalizeOrig(JSON.parse(JSON.stringify(doc))),tpl))!==JSON.stringify(doc))say(who,'저장 뒤 달라짐')
  const shown=s=>!(s.s>=0&&doc.hide.includes(s.s)),out=[]
  for(const [k,s] of Object.entries(tpl.t)){if(s.off||s.g&&s.g[2]!=='#'||!shown(s))continue;const v=textOf(tpl,doc,k);if(tpl.auto.t?.[k]===undefined&&tpl.auto.v?.[s.v.trim()]===undefined&&/[가-힣]/.test(s.v)&&!KEEP.has(s.v.trim()))say(who,'남은 견본 문구',k,s.v.slice(0,30));if(doc.t[k]!==undefined)out.push(v)}
  for(const [k,L] of Object.entries(tpl.l)){if(!shown(L)||!L.rows.length||KEEP.has('list:'+tpl.id+':'+k)||KEEP.has('list:'+k))continue;if(!doc.l[k]){say(who,'남은 견본 목록',k,L.label);continue}(function go(v){if(typeof v==='string')out.push(v);else if(v&&typeof v==='object'&&!v.src)Object.values(v).forEach(go)})(rowsOf(tpl,doc,k))}
  const all=out.join('\n'),own=(pack.kind==='stay'?'체크인 체크아웃 숙박 투숙 ':'')+JSON.stringify([Object.values(pack.shots).flat().map(n=>stock[n]?.[1]),pack.vocab,pack.copy,pack.items,pack.heads,pack.feats,pack.steps,pack.faq,pack.points,pack.flow,pack.opts,label])
  const tok=all.match(/\{(?!shop|address|hours|closed|phone|email|registration|owner)[a-zA-Z0-9]+(\|[가-힣]+)?\}|undefined|NaN|\[object/);if(tok)say(who,'채워지지 않은 자리',tok[0])
  if(word)for(const m of all.matchAll(new RegExp(word,'g')))if(!own.includes(m[0])){const i=all.indexOf(m[0]);say(who,'다른 업종 낱말',m[0],'“'+all.slice(Math.max(0,i-12),i+14).replace(/\n/g,' ')+'”');break}
  const pics=[...Object.entries(doc.i).filter(([k])=>tpl.auto.i?.[k]?.[0]!=='=').map(([,v])=>v),...Object.entries(doc.l).filter(([k])=>!JSON.stringify(tpl.auto.l[k]||'').includes('@twin')).map(([,v])=>v),...Object.values(doc.m||{})],src=[...JSON.stringify(pics).matchAll(/"src":"media:([a-z0-9-]+)"/g)].map(m=>m[1]),dup=src.filter((x,i)=>src.indexOf(x)!==i);if(dup.length)say(who,'같은 사진 반복',dup.join())
  for(const n of src)if(!stock[n]&&!/^(cut-|pet-|phone-|hair-|cafe-|biz-)/.test(n))say(who,'없는 사진',n)
  if(DEEP.has(label)){
   const html=render(tpl,doc,{nonce:'n'}),text=html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/g,'\n');deep++
   if(/\{(items?|h1a|action|label)\}/.test(html))say(who,'화면에 남은 자리');for(const u of tpl.auto.mute||[])if(html.includes(u))say(who,'견본 영상이 남음',u)
   // 화면에서 지워지는 줄까지 포함해, 내보내는 HTML 어디에도 견본의 글과 사진이 없어야 한다
   const mine=new Set([...out,...Object.values(doc.t)].map(x=>String(x).trim())),kept=new Set(Object.entries(tpl.t).filter(([k,x])=>!shown(x)||doc.t[k]===undefined&&!(x.g&&doc.l[x.g[0]])).map(([,x])=>x.v.trim())),joined=[...mine].join('\n')
   for(const [k,x] of Object.entries(tpl.t)){const v=x.v.trim();if(x.j||!shown(x)||v.replace(/[^가-힣]/g,'').length<5||kept.has(v)||KEEP.has(v)||joined.includes(v))continue;if(text.includes('>'+v+'<')||text.includes('"'+v+'"'))say(who,'HTML에 남은 견본 글',k,v.slice(0,30))}
   for(const [k,x] of Object.entries(tpl.i))if(x.g&&doc.l[x.g[0]]&&text.includes('src="'+x.v.replace(/&/g,'&amp;')+'"'))say(who,'HTML에 남은 견본 사진',k)
   if(doc.auto.one){const m=/>[^<>]*(\d박|기준 \d+[인명]|\d+인 기준|(?<![\d,])0원)[^<>]*</.exec(text);if(m&&!own.includes(m[1]))say(who,'업종과 맞지 않는 단위',m[0].slice(1,40).trim())}
  }
  if(label==='미용실'&&!reviewOrig(doc,tpl).facts.length&&Object.keys(doc.auto.l).length)say(who,'예시 금액을 확인하지 않고 게시할 수 있음')
 }
}
// ---- 섹션 조합 견본도 같은 규칙
for(const id in latest)for(const [label,pack] of packs){const d=compose(packages[id+'@'+latest[id]],pack,{label,info}),src=[...JSON.stringify([d.sections.filter(s=>!s.hide),d.data]).matchAll(/"src":"media:([a-z0-9-]+)"/g)].map(m=>m[1]);made++;if(new Set(src).size!==src.length)say(id+' × '+label,'같은 사진 반복');if(d.data.items.some(x=>!x.image))say(id+' × '+label,'사진 없는 상품')}
if(bad.length){const n=new Map();for(const b of bad)n.set(b,1);console.error([...n.keys()].slice(0,+process.env.MAX||60).join('\n'));console.error('업종 자동 구성에서 고칠 곳 '+n.size+'군데');process.exit(1)}
console.log(`PASS 업종 자동 구성 ${made}가지 (견본 ${fs.readdirSync(D).length-1+Object.keys(latest).length}종 × 업종 ${packs.length}가지)`)
