// 업종 자동 구성 검사. 견본 33종 × 업종 전체를 실제로 만들어 보고, 남은 견본 문구·겹친 사진·빈 자리를 찾는다.
import fs from 'node:fs'
import {understand,trades,trade,tradeOf} from '../../studio/site/trade.mjs'
import {composeOrig,normalizeOrig,fit,reviewOrig} from '../../studio/site/orig-model.mjs'
import {render,textOf,rowsOf} from '../../studio/site/orig-render.mjs'
import {native,odd} from '../../studio/site/orig-auto.mjs'
import {stock} from '../../templates/stock.mjs'
import {compose} from '../../studio/site/model.mjs'
import {packages,latest} from '../../templates/registry.mjs'
import {rules} from './index.mjs'
const D=new URL('../dist/',import.meta.url),bad=[],say=(...a)=>bad.push(a.join(' ')),KEEP=new Set(JSON.parse(fs.readFileSync(new URL('./keep.json',import.meta.url),'utf8')))
// ---- 업종 알아듣기
const same=[['슈퍼카','usedcar'],['스포츠카','usedcar'],['수입차 매매','usedcar'],['아파트 매매','realestate'],['간판 제작','sign'],['에어컨 청소','aircon'],['샐러드 가게','salad'],['PT샵','gym'],['렌터카','kind-stay-usedcar'],['중국집','chinese'],['방탈출 카페','boardcafe'],['횟집','sashimi'],['회 포장','sashimi'],['조개구이집','shellfish'],['햄버거','burger'],['수제버거집','burger'],['햄버거 가게','burger'],['피자집','pizza'],['떡볶이집','bunsik'],['돼지국밥','gukbap'],['마라탕집','hotpot'],['마라톤 대회','?'],['베트남 쌀국수','pho'],['빙수집','icecream'],['단체도시락','bento'],['멀티방','multiroom'],['룸카페','multiroom'],['코인노래방','karaoke'],['피시방','pcroom'],['PC방','pcroom'],['인형뽑기방','arcade'],['포켓볼장','billiards'],['볼링장','bowling'],['만화카페','boardcafe'],['게임기 판매','gameshop'],['게임기판매','gameshop'],['닌텐도 매장','gameshop'],['플스','gameshop'],['게임기 매입','kind-buy-gameshop'],['게임','?'],['신발가게','shoes'],['운동화 세탁','laundry'],['안경점','glasses'],['동네서점','bookshop'],['화장품 가게','cosmetics'],['캠핑용품점','campgear'],['캠핑장','camp'],['악기점','instrument'],['기타 학원','music'],['카메라 매장','camerashop'],['디카페인 카페','cafe'],['피규어샵','toyshop'],['치과','dental'],['약국','pharmacy'],['피부과','skinclinic'],['생선가게','fishshop'],['샌드위치 가게','sandwich'],['토스트','sandwich'],['꽈배기','donut'],['정육점','butcher'],['보험설계사','tax'],['운전면허학원','kind-class-usedcar'],['미용실','hair'],['헤어숍','hair'],['헤어샵','hair'],['헤어 살롱','hair'],['미용원','hair'],['마트','mart'],['동네마트','mart'],['슈퍼마켓','mart'],['펜션','pension'],['팬션','pension'],['풀빌라','pension'],['중고차','usedcar'],['중고차 매매','usedcar'],['공유오피스','office'],['사무실 임대','office'],['중고노트북 매입','laptop'],['맥북 매입','laptop'],['아이폰 매입','phone'],['카페 인테리어','interior'],['보일러 수리','repair'],['골프 레슨','golf'],['세무사 사무소','tax'],['이불 빨래방','laundry'],['바','bar'],['바버샵','barber'],['까페','cafe'],['빵가게','bakery']]
for(const [q,id] of same){const r=understand(q);if((r.pack?.id||'?')!==id)say('업종 이해',q,'→',r.pack?.id||'질문',id)}
// 앞말(무엇을)과 뒷말(어떻게)이 합쳐진 이름. 첫 품목까지 그 업종의 것이어야 한다.
const joined=[['노트북만드는공장','mix-make-laptop','노트북'],['노트북 만드는 공장','mix-make-laptop','노트북'],['애견카페','dogcafe','소형견'],['고양이 카페','catcafe'],['강아지랑 가는 카페','dogcafe'],['노트북 수리','mix-fix-laptop','노트북'],['컴퓨터 고치는 곳','mix-fix-laptop','컴퓨터'],['침대 매입','kind-buy-furniture','침대'],['자동차 매입','kind-buy-usedcar'],['요트 대여','mix-rent-surfshop','요트'],['사주','tarot'],['정수기 렌탈','mix-rent-appliance','정수기'],['가방 공장','mix-make-bagshop','가방'],['빵 만드는 공장','mix-make-bakery','빵'],['빵 만드는 집','bakery'],['과일 파는 곳','fruit'],['기타 배우는 곳','music'],['드론 학원','mix-learn-droneshop','드론'],['식물 카페','mix-cafe-plantshop'],['애견 수영장','mix-swimming-pet'],['애견 훈련소','petschool'],['애견분양','petadopt'],['동물병원','vet'],['애견호텔','pethotel'],['세차장','carcare'],['타이어','tireshop'],['태권도장','dojo'],['커튼 가게','curtain'],['떡집','tteok'],['족발집','jokbal'],['국수집','noodle'],['한의원','koreanmed'],['타일 시공','mix-build-interior','타일'],['딸기 농장','mix-grow-farm','딸기'],['의자','furniture','의자'],['가발 판매','mix-sell-hair','가발'],['코딩학원','mix-learn-academy','코딩'],['미용학원','mix-learn-hair','미용'],['애견미용학원','mix-learn-pet','애견미용'],['소파 청소','mix-wash-furniture','소파'],['휴대폰 수리','mix-fix-phone','휴대폰'],['냉장고','appliance','냉장고'],['바둑 학원','mix-learn','바둑'],['마이크 공장','mix-make-instrument','마이크'],['볼펜 공장','mix-make','볼펜'],['교회','church'],['여행사','travel'],['버블티','bubbletea'],['찜질방','sauna'],['수족관','aquarium'],['사우나','sauna'],['탁구장','pingpong'],['배드민턴장','badminton'],['낚시터','fishing'],['주차장','parking'],['장례식장','funeral'],['대리운전','driver'],['간병인','caregiver'],['마술사','performer'],['지게차','heavy'],['도어락 수리','doorlock'],['옷수선','mending'],['미술학원','artclass'],['드럼학원','mix-learn-music','드럼'],['가죽공방','mix-learn-craft','가죽'],['고철 수거','recycle'],['폐차장','scrapcar'],['고시원','sharehouse'],['농막','housing','농막'],['와이너리','brewery'],['라쿤카페','animalcafe'],['강아지미용실','pet'],['에어컨청소업체','aircon'],['태국음식점','pho'],['골프용품','mix-sell-golf','골프용품'],['금니매입','kind-buy-luxury','금니'],['세탁기청소','mix-wash-appliance','세탁기'],['소주방','bar'],['인감도장','printshop'],['호떡집','bunsik'],['킥보드대여','kickboard'],['김치찌개집','korean','김치찌개'],['원룸임대','realestate']]
for(const [q,id,head] of joined){const p=understand(q).pack;if(p?.id!==id)say('합성 업종',q,'→',p?.id||'질문',id);else if(head&&!p.items[0].name.includes(head))say('합성 업종의 품목',q,'→',p.items[0].name)}
for(const [q,id] of joined){const r=understand(q);if(!r.pack)continue;const a=JSON.stringify(r.pack.shots),b=JSON.stringify(tradeOf({id:r.pack.id,label:r.label})?.shots||0);if(a!==b&&!/^[a-z]+$/.test(id))say('저장한 업종을 다시 열면 사진이 달라짐',q)}
// 지역과 말끝을 떼고 업종만 남긴다. [적은 말, 업종, 이름, 지역]
for(const [q,id,label,area] of [['인천에서 중고노트북 매입해요','laptop','중고노트북 매입','인천'],['인천중고노트북매입','laptop','중고노트북매입','인천'],['강남에서 미용실 해요','hair','미용실','강남'],['수원 휴대폰 매장이에요','phonestore','휴대폰 매장','수원'],['성남시 분당구 정자동 필라테스','pilates','필라테스','성남시 분당구 정자동'],['광주에서 휴대폰을 수리합니다','mix-fix-phone','휴대폰 수리','광주'],['대구 달서구 꽃집','flower','꽃집','대구 달서구'],['제주 카페','cafe','카페','제주'],
 ['전주 비빔밥','korean','전주 비빔밥',undefined],['부산어묵','bunsik','부산어묵',undefined],['공주 드레스','bridal','공주 드레스',undefined],['노트북을 삽니다','laptop','노트북 매입',undefined],['저희는 빵을 팔아요','bakery','빵 판매',undefined],['우리 동네 빵집','bakery','우리 동네 빵집',undefined],
 // 같은 물건이라도 매장, 매입, 쇼핑몰, 대여, 수리, 제조는 서로 다르다
 ['휴대폰매장','phonestore'],['핸드폰 매장','phonestore'],['휴대폰 대리점','phonestore'],['휴대폰 성지','phonestore'],['SKT 대리점','phonestore'],['휴대폰 쇼핑몰','kind-shop-phone'],['핸드폰 매입','phone'],['휴대폰 렌탈','mix-rent-phone'],['휴대폰 수리','mix-fix-phone'],['중고노트북매입','laptop'],['노트북만드는공장','mix-make-laptop'],
 ['전자담배','vape'],['전자담배매장','vape'],['베이프샵','vape'],['담배가게','vape'],['절','temple'],['사찰','temple'],['나비공원','kind-stay-plantshop'],['헤어샵','hair'],['헤어숍','hair'],['미용실','hair']]){const r=understand(q);if(r.pack?.id!==id||label&&r.label!==label||label&&r.area!==area)say('업종 이해',q,'→',r.pack?.id||'질문',r.label,r.area,'≠',id,label,area)}
for(const q of ['룸싸롱','유흥주점']){const a=understand(q).ask;if(!a?.stop)say('자동으로 만들지 않는 업종',q)}
for(const q of ['낙타','창고','렌탈']){const a=understand(q).ask;if(!a||a.options.length>4)say('재질문은 네 개 안에서',q);else for(const o of a.options)if(!understand(q,o.id).pack)say('답을 골라도 업종이 정해지지 않음',q,o.id)}
// 담배와 전자담배 화면에는 제품, 맛, 가격, 할인이 들어가지 않는다
{const v=JSON.stringify([trade('vape').items,trade('vape').copy,trade('vape').feats,trade('vape').faq]);if(/할인|세일|신제품|과일향|멘톨|액상 \d|[\d,]+원|최저가|이벤트/.test(v))say('담배 광고로 보일 수 있는 문구')}
// 사진이 없는 물건에 다른 제품 사진을 붙이지 않는다
for(const [q,no] of [['복사기렌탈',/맥북|노트북/],['우표매입',/카메라|헤드폰|반지/],['금니매입',/가방|백|반지/],['공기청정기렌탈',/세탁|냉장고/],['수영복가게',/니트|재킷|셔츠|백팩/],['사탕가게',/빵|크루아상/],['중고서적매입',/카메라|헤드폰/]]){const p=understand(q).pack,x=p.shots.i.map(n=>stock[n]?.[1]||'').find(a=>no.test(a));if(x)say('무관한 제품 사진',q,x)}
for(const q of ['사무실','스튜디오','센터','수리','블라블라']){const r=understand(q);if(!r.ask?.options?.length)say('되묻지 않음',q);else for(const o of r.ask.options)if(!understand(q,o.id).pack)say('답을 골라도 업종이 정해지지 않음',q,o.id)}
if(understand('  ').pack)say('빈 업종')
// ---- 견본 × 업종
const FAMILY={stay:[/^pension|^stay/,/객실|숙박|체크인|체크아웃|투숙|노천탕|풀빌라|미끄럼틀|바비큐|한옥/],wear:[/^wear|^fashion/,/바지|니트|후드|청바지|기장|수선|코디|옷장|치수표/],car:[/^car$|^bike|^detail|^super|^dealer/,/시승|주행거리|랩핑|오토바이|배기|매물|차량|엔진/],food:[/^bakery|^bar$|^cafe|^cinematic|^restaurant/,/반죽|원두|갈비|전통주|칵테일|바텐더|주막|연남|웨이팅/],body:[/^gym|^hair|^nail|^pilates/,/필라테스|헬스|멤버십|젤네일|커트|체형|트레이너|룩북/]}
const info={shop:'바람결상회',phone:'02-000-0000',address:'서울 중구 세종대로 110',hours:'매일 10:00–19:00',owner:'홍길동',registration:'000-00-00000'}
const packs=[...trades().map(t=>[t.label,trade(t.id)]),...['침대 매입','요트 대여','사주','애견용품 판매','커피 원두 납품','노트북 수리','타투 학원','노트북 만드는 공장','애견 수영장','식물 카페','가방 공장','타일 시공','딸기 농장','자전거 대여','도어락 수리','소파 청소','드론 학원','볼펜 공장','의료기기 납품','닭발집'].map(q=>[q,understand(q).pack])].filter(x=>x[1])
const DEEP=new Set(['미용실','법률사무소','인테리어','중고 노트북 매입','카페','캠핑장','학원','꽃집'])
let made=0,deep=0
for(const f of fs.readdirSync(D).filter(f=>f.endsWith('.json')&&f!=='_index.json'&&(!process.env.ONLY||process.env.ONLY.split(',').includes(f.slice(0,-5))))){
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
