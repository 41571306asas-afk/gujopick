// 고객 홈페이지 결제 시험. 메모리 저장소와 모의 페이플만 쓴다.
process.env.GP_TEST_DB=':memory:';delete process.env.VERCEL;delete process.env.VERCEL_ENV
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {randomUUID} from 'node:crypto'
const {default:projects}=await import('../api/projects.js'),{default:account}=await import('../api/account.js'),{default:shop}=await import('../api/shop.js'),{default:pay}=await import('../api/pay.js')
const {read,change}=await import('../studio/database.mjs'),{digest}=await import('../studio/workflow.mjs'),{original,originals}=await import('../studio/site/originals.mjs'),{tryDoc}=await import('../studio/site/try.mjs'),{composeOrig}=await import('../studio/site/orig-model.mjs'),{understand}=await import('../studio/site/trade.mjs')
const {SPEC,policy,price,goods,isFar}=await import('../studio/site/pay-offers.mjs'),{tieIn,payFor}=await import('../studio/site/pay-hooks.mjs'),{render}=await import('../studio/site/orig-render.mjs'),F=await import('./fees.mjs'),O=await import('./orders.mjs'),engine=await import('../pay/engine.mjs'),{faults}=await import('../pay/mock.mjs')
const jar={};async function call(who,o){let status=200,body;const head={},res={setHeader(k,v){head[k.toLowerCase()]=v;if(k==='Set-Cookie')jar[who]=v.split(';')[0]},status(v){status=v;return this},send(x){body=x;return this},json(x){body=x;return this},end(){return this},redirect(){return this}};await o.fn({method:'POST',query:{},...o,headers:{origin:'https://t.local',host:'t.local','content-type':'application/json',cookie:jar[who]||'',...o.headers}},res);return {status,body,head}}
const site=async(who,b,ok=200)=>{const r=await call(who,{fn:projects,body:b});assert.equal(r.status,ok,JSON.stringify([b.action,r.body]).slice(0,300));return r.body}
const api=async(who,b,ok=200)=>{const r=await call(who,{fn:shop,body:b});assert.equal(r.status,ok,JSON.stringify([b.op,b.act,r.body]).slice(0,400));return r.body}
for(const who of ['owner','a','b'])assert.equal((await call(who,{fn:account,body:{op:'register',p:{email:who+who+'@example.invalid',password:randomUUID()}}})).status,200)
await change(s=>{s.user.role='owner';return {}},'session-'+digest(jar.owner.split('=')[1]))
let nth=0
async function open(who,b,edit=d=>d){nth++;const {id}=await site(who,{action:'site.create',info:{shop:'시험가게'+nth,owner:'김판매',phone:'010-0000-'+String(1000+nth),...(nth>1?{registration:String(1000000000+nth)}:{})},...b});let o=await site(who,{action:'site.open',id});await site(who,{action:'site.save',id,rev:o.rev,doc:edit(structuredClone(o.draft))});o=await site(who,{action:'site.open',id});const p=await site(who,{action:'site.publish',id,rev:o.rev,consent:true,facts:true,prices:true});return {id,key:p.order.key}}
const to={zip:'06236',a:'서울 강남구 테헤란로 1',d:'101호'},buyer={n:'이손님',p:'010-1234-5678'}
async function win(p,choice='ok'){const oid=p.mock.split('=')[1];await call('guest',{fn:pay,query:{window:oid},body:{choice}});return oid}
async function order(key,cart,x={}){const q=await api('guest',{op:'quote',key,...cart});return api('guest',{op:'place',key,...cart,to:q.how==='ship'?to:null,total:q.total,buyer,agree:true,method:'card',...x},x.ok||200)}
const look=r=>api('guest',{op:'view',id:r.id,token:r.token})

// 1. 견본마다 결제 연결 자리와 금액 규칙이 맞는지. 견본이 바뀌어 어긋나면 여기서 멈춘다.
{let n=0;for(const id of Object.keys(SPEC)){const t=original(id),d=tryDoc(t),code=t.parts.filter(p=>typeof p==='string').join('');assert(t,id);assert.deepEqual(tieIn(code,id).miss,[],id+' 결제 연결 자리');const P=policy(t,d,null);assert(P.can&&P.on,id+' '+P.why);const p=payFor(t,d,null,{key:'x',base:'https://gujo.me'}),html=render(t,d,{pay:p,nonce:'n'});assert(html.includes('$gpPay={'),id);assert(!/<script(?![^>]*nonce)/.test(html.slice(0,html.indexOf('</head>'))),id);const g=goods(t,d);assert(g.length&&g.every(x=>x.n&&x.p>0),id);
  // 온라인 결제를 끄면 원래 화면 그대로다
  assert.equal(payFor(t,{...d,pay:{on:false}},null,{}),null);n++}
 // 이름과 주소는 결제 화면에서 한 번만 받는다: 의류는 견본 주문서를 거치지 않는다
 for(const id of Object.keys(SPEC).filter(x=>/^(fashion|wear-)/.test(x))){const t=original(id),code=tieIn(t.parts.filter(p=>typeof p==='string').join(''),id).html;assert(!/[^|]nav\('#\/order'\)/.test(code)&&code.includes("||nav('#/order'))"),id+' 주문서를 건너뛰지 않음')}
 console.log('PASS 결제 연결 '+n+'종')}
{const {everyPriced}=await import('./samples.mjs');everyPriced()}
// 2. 금액: 화면이 보낸 값은 믿지 않는다
{const t=original('grocer'),d=tryDoc(t),g=goods(t,d),x=g[0];const q=price(t,d,null,{g:[[x.n,'',2,x.p]]});assert.equal(q.sum,x.p*2);assert.equal(q.total,q.sum+(q.sum>=30000?0:3000));assert.throws(()=>price(t,d,null,{g:[[x.n,'',1,100]]}),/가격이 바뀌었습니다/);assert.throws(()=>price(t,d,null,{g:[['없는 상품','',1,x.p]]}),/찾을 수 없습니다/);assert.throws(()=>price(t,d,null,{g:[[x.n,'',-1,x.p]]}),/수량/);assert.throws(()=>price(t,d,null,{g:[[x.n,'',1.5,x.p]]}),/수량/)
 const f=original('flower'),fd={...tryDoc(f),n:{'BASE.p':19000}},fg=goods(f,fd),base=fg.find(x=>x.base),part=fg.find(x=>x.part);assert.throws(()=>price(f,fd,null,{g:[[part.n,'',1,part.p]]}),/다발 구성/);assert.equal(price(f,fd,null,{how:'pickup',g:[[base.n,'',1,base.p],[part.n,'',2,part.p]]}).total,base.p+part.p*2)
 const n=original('night'),nd=tryDoc(n),ng=goods(n,nd);assert.equal(price(n,nd,null,{g:ng.slice(0,3).map(x=>[x.n,'',1,x.p])}).total,Math.round((ng[0].p+ng[1].p+ng[2].p)*80/10000)*100)
 const e=original('engrave'),ed=tryDoc(e),eg=goods(e,ed);assert.equal(price(e,ed,null,{g:[[eg[0].n,'새길 말 가',30,eg[0].p]]}).sum,Math.round(eg[0].p*30*.9))
 const wd=original('wear-denim'),dd=tryDoc(wd),dg=goods(wd,dd).filter(x=>x.o);assert(dg.length>=3);assert.throws(()=>price(wd,dd,null,{g:[[dg[2].n,dg[2].o+', 허리 30',1,dg[0].p]]}),/가격이 바뀌었습니다/,'비싼 색을 싼 값으로 살 수 없음')
 assert(isFar('63100')&&isFar('40205')&&!isFar('06236'))}
// 2-1. 결제 기능 전에 게시한 홈페이지(켜고 끈 기록이 없음)는 다시 게시할 때까지 그대로 둔다
{const {sealed}=await import('../studio/site/pay-clean.mjs');const t=original('fashion'),d=tryDoc(t);assert.equal(payFor(t,sealed(d),null,{}),null);assert(payFor(t,sealed({...d,pay:{on:true}}),null,{}));assert.equal(sealed(null),null)}
// 3. 업종: 법으로 막힌 업종은 켤 수 없고, 견적 업종은 꺼져 있다
{const mk=(id,label)=>{const t=original(id),pack=understand(label).pack;return policy(t,composeOrig(t,{label,info:{shop:'가',phone:'0200000000'},pack}),pack)};for(const l of ['와인샵','전자담배','약국','치과'])assert.equal(mk('grocer',l).can,false,l);assert.equal(mk('grocer','신발 가게').on,true);assert.equal(mk('grocer','중고폰 매입').on,false);assert.equal(mk('closet','미용실').ship,false);assert.equal(mk('pension-01','펜션').on,true);assert.equal(mk('pension-01','노래방').can,false)}
console.log('PASS 금액 다시 계산, 변조 차단, 업종 기준')

// 4. 주문 → 결제 → 배송 → 확정 → 금요일 정산
const A=await open('a',{way:'sample',asis:true,template:'fashion',industry:'의류 쇼핑몰'}),fd=(await site('a',{action:'site.open',id:A.id})).draft,fg=goods(original('fashion'),fd)
{const page=(await call('guest',{fn:projects,method:'GET',query:{trial:A.key}})).body;assert(page.includes('$gpPay={')&&page.includes('"key":"'));assert(!page.includes('주문 문의 보내기</button>'))}
const cart={g:[[fg[0].n,'검정, L',1,fg[0].p]]}
{const q=await api('guest',{op:'quote',key:A.key,...cart});assert.equal(q.mode,'mock');assert.equal(q.how,'ship');assert.equal(q.seller.reg,'');await api('guest',{op:'place',key:A.key,...cart,to,total:q.total-1000,buyer,agree:true,method:'card'},409);await api('guest',{op:'place',key:A.key,...cart,to,total:q.total,buyer,method:'card'},400);await api('guest',{op:'place',key:A.key,...cart,to:{zip:'1'},total:q.total,buyer,agree:true,method:'card'},400)}
let r=await order(A.key,cart),oid=await win(r.pay),v=await look(r)
assert.equal(v.state,'paid');assert.equal(v.pay.method,'신용카드');assert(!JSON.stringify(v).includes('"fee"')&&!JSON.stringify(v).includes(r.token));await api('guest',{op:'view',id:r.id,token:'wrong'},403);await api('b',{op:'order',site:A.id,id:r.id},404)
{const f=await api('guest',{op:'find',id:r.id,phone:'01012345678'});assert.equal((await look(f)).id,r.id);await api('guest',{op:'find',id:r.id,phone:'01099999999'},404)}
// 결제창을 닫거나 거절되면 다시 결제할 수 있고, 같은 결제를 두 번 적지 않는다
{const x=await order(A.key,cart);await win(x.pay,'close');let y=await look(x);assert.equal(y.state,'wait');assert(y.can.pay);const again=await api('guest',{op:'pay',id:x.id,token:x.token,method:'kakao'});const o2=await win(again.pay);await engine.resolve(o2);await engine.resolve(o2);y=await look(x);assert.equal(y.state,'paid');assert.equal(y.pay.method,'카카오페이')
 // 준비 전 취소는 바로 카드 취소
 y=await api('guest',{op:'act',act:'cancel',id:x.id,token:x.token,reason:'색을 바꾸려고'});assert.equal(y.state,'cancelled');assert.equal(y.refunded,y.total);await api('guest',{op:'act',act:'cancel',id:x.id,token:x.token,reason:'또'},409)}
// 승인 응답이 끊겨도 나중에 맞춘다
{const x=await order(A.key,cart);faults.confirm='late';await win(x.pay);const n=(await O.get(x.id));if(n.paying){await change(q=>{q.tried=new Date(Date.now()-120000).toISOString();return {value:q}},'doc-'+digest('pay|'+n.paying.oid));await engine.daily()}assert.equal((await look(x)).state,'paid');assert.deepEqual(await O.pending(),[])}
await api('a',{op:'do',site:A.id,id:r.id,act:'ready'});await api('a',{op:'do',site:A.id,id:r.id,act:'sent',co:'CJ대한통운',no:''},400);await api('a',{op:'do',site:A.id,id:r.id,act:'sent',co:'CJ대한통운',no:'123456789012'});v=await look(r);assert.equal(v.state,'sent');assert.equal(v.track.no,'123456789012')
v=await api('guest',{op:'act',act:'cancel',id:r.id,token:r.token,reason:'작아요'});assert(v.claim&&v.state==='sent');await api('a',{op:'do',site:A.id,id:r.id,act:'keep',reason:''},400);await api('a',{op:'do',site:A.id,id:r.id,act:'keep',reason:'교환으로 안내했습니다'})
v=await api('guest',{op:'act',act:'confirm',id:r.id,token:r.token});assert.equal(v.state,'closed');await api('a',{op:'do',site:A.id,id:r.id,act:'refund',amount:1000},409)
console.log('PASS 결제, 다시 결제, 응답 끊김, 취소, 배송, 반품 요청, 구매 확정')
// 5. 수수료와 정산
assert.equal(F.platform(0,100000),3500);assert.equal(F.platform(9950000,100000),1750+1500);assert.equal(F.platform(0,10000000),350000);assert.deepEqual(F.split(0,100000,300),{fee:3500,vat:350,pg:3000,due:93150})
{const s=await api('a',{op:'order',site:A.id,id:r.id});assert.equal(s.fee.fee,F.platform(s.fee.base,s.total));assert.equal(s.fee.due,s.total-s.fee.fee-s.fee.vat-s.fee.pg)
 await api('a',{op:'office'},403);await api('a',{op:'close'},403);let of=await api('owner',{op:'office'});assert.equal(of.next.length,1);assert.equal(of.next[0].net,s.fee.due);assert.equal(of.next[0].account,null)
 await api('a',{op:'setup',site:A.id,account:{bank:'국민은행',no:'123',name:'김판매'}},400);const b=await api('a',{op:'setup',site:A.id,account:{bank:'국민은행',no:'123-456-789012',name:'김판매'}});assert.equal(b.account.no,'********9012');assert.equal(b.money.ready,s.fee.due)
 of=await api('owner',{op:'close'});assert.equal(of.batches.length,1);assert.equal(of.batches[0].rows[0].net,s.fee.due);assert.equal(of.batches[0].rows[0].account.no,'123456789012');assert.equal(of.next.length,0)
 await api('owner',{op:'close'});assert.equal((await api('owner',{op:'office'})).batches[0].rows.length,1);const o=await O.get(r.id);assert.equal(o.out,s.fee.due) // 두 번 눌러도 한 번만 정산
 of=await api('owner',{op:'payout',date:of.batches[0].date,site:A.id});assert.equal(of.batches[0].rows[0].state,'지급 완료');await api('owner',{op:'payout',date:of.batches[0].date,site:A.id},409)
 // 정산한 뒤 카드사나 페이플에서 취소되면 다음 정산에서 뺀다
 const p=await engine.attempt(oid);await engine.giveBack(oid,p.amount);of=await api('owner',{op:'office'});assert.equal(of.next[0].net,-s.fee.due);await api('owner',{op:'close'});assert.equal((await api('owner',{op:'office'})).batches.length,1,'받을 돈이 남은 판매자에게는 보내지 않음')}
console.log('PASS 수수료 구간, 금요일 정산, 중복 정산 방지, 정산 뒤 환불 차감')
// 6. 재고: 하나뿐인 옷, 동시에 결제
{const U=await open('a',{way:'sample',asis:true,template:'wear-used',industry:'의류 쇼핑몰'}),d=(await site('a',{action:'site.open',id:U.id})).draft,g=goods(original('wear-used'),d)[0],c={g:[[g.n,'M',1,g.p]]};const x=await order(U.key,c),y=await order(U.key,c);await win(x.pay);assert.equal((await look(x)).state,'paid');await win(y.pay);const z=await look(y);assert.equal(z.state,'wait');assert.match(z.fail,/품절/);assert.match((await api('guest',{op:'quote',key:U.key,...c})).sold,/품절/);await api('guest',{op:'act',act:'cancel',id:x.id,token:x.token,reason:'변심'});assert.equal((await api('guest',{op:'quote',key:U.key,...c})).sold,'')
 const b=await api('a',{op:'setup',site:U.id,stock:{n:g.n,q:0}});assert.equal(b.stock.find(s=>s.n===g.n).q,0);assert.match((await api('guest',{op:'quote',key:U.key,...c})).sold,/품절/)}
// 7. 숙소: 같은 날짜 두 번 예약 막기, 막아 둔 날짜, 이용 다음 날 확정
{const S=await open('b',{way:'sample',asis:true,template:'pension-01',industry:'펜션'}),d=(await site('b',{action:'site.open',id:S.id})).draft,room=goods(original('pension-01'),d)[0],a=F.plus(F.kday(),10),c={s:{r:room.n,a,b:F.plus(a,2),g:room.base+1,o:[1]}};const q=await api('guest',{op:'quote',key:S.key,...c});assert.equal(q.stay.nights,2);const x=await order(S.key,c);await win(x.pay);assert.equal((await look(x)).state,'paid');const y={s:{...c.s,a:F.plus(a,1),b:F.plus(a,3)}};assert.match((await api('guest',{op:'quote',key:S.key,...y})).sold,/이미 예약/);assert.equal((await api('guest',{op:'quote',key:S.key,s:{...c.s,a:F.plus(a,2),b:F.plus(a,3)}})).sold,'','나가는 날에 새로 들어올 수 있음')
 await api('b',{op:'setup',site:S.id,block:{room:room.n,a:F.plus(a,5),b:F.plus(a,6)}});assert.match((await api('guest',{op:'quote',key:S.key,s:{...c.s,a:F.plus(a,5),b:F.plus(a,6)}})).sold,/이미 예약/);await api('b',{op:'setup',site:S.id,block:{room:room.n,a,b:F.plus(a,1)}},409)
 const z=await api('guest',{op:'act',act:'cancel',id:x.id,token:x.token,reason:'일정 변경'});assert(z.claim,'숙소 취소는 판매자가 확인');await api('b',{op:'do',site:S.id,id:x.id,act:'refund',amount:q.total+1},400);const half=Math.floor(q.total/2);const h=await api('b',{op:'do',site:S.id,id:x.id,act:'refund',amount:half,reason:'규정대로 절반'});assert.equal(h.refunded,half);assert.equal(h.state,'paid');assert(!h.claim)
 await O.daily(Date.now()+13*86400000);assert.equal((await look(x)).state,'closed')
 await api('guest',{op:'quote',key:S.key,s:{...c.s,a:'2020-01-01',b:'2020-01-02'}},409);await api('guest',{op:'quote',key:S.key,s:{...c.s,g:99}},409)}
console.log('PASS 재고, 동시 주문, 숙소 날짜 겹침, 규정 환불, 자동 확정')
// 8. 이용권과 기본 디자인 쇼핑몰
{const G=await open('b',{way:'sample',asis:true,template:'floors',industry:'헬스장'}),d=(await site('b',{action:'site.open',id:G.id})).draft,g=goods(original('floors'),d).find(x=>x.o==='6개월');const q=await api('guest',{op:'quote',key:G.key,g:[[g.n,g.o,1,g.p]]});assert.equal(q.how,'none');assert.equal(q.total,g.p)
 const M=await open('b',{template:'mall',industry:'신발 가게'},d=>{d.data.items[0]={...d.data.items[0],name:'러닝화',price:'89,000원',grades:'흰색 89,000원\n검정 95,000원'};return d});const h=(await call('guest',{fn:projects,method:'GET',query:{trial:M.key}})).body;assert(h.includes('"shelf"'));assert.equal((await api('guest',{op:'quote',key:M.key,g:[['러닝화','검정',1,95000]]})).total,95000);await api('guest',{op:'quote',key:M.key,g:[['러닝화','검정',1,89000]]},409)}
// 9. 카드 결제가 꺼진 운영: 주문만 받는다. 켜져도 정식 운영과 정산 계좌가 있어야 받는다
{const S={o:{paid:true,test:false}},K={PAYPLE_CST_ID:'a',PAYPLE_CUST_KEY:'b',PAYPLE_CLIENT_KEY:'c',PAYPLE_REFUND_KEY:'d',PAYPLE_MODE:'live',VERCEL_ENV:'production'};process.env.VERCEL_ENV='production';assert.deepEqual(O.gate(S,{}),{mode:'off',why:'soon'});Object.assign(process.env,K);assert.equal(O.gate(S,{}).why,'account');assert.equal(O.gate({o:{paid:false}},{account:{no:'1'}}).why,'trial');assert.equal(O.gate(S,{account:{no:'1'}}).mode,'live');for(const k in K)delete process.env[k]}
// 9-1. 무통장입금: 판매자 계좌로 바로 받고, 수수료는 다음 카드 정산에서 뺀다
{const B=await open('b',{way:'sample',asis:true,template:'fashion',industry:'의류 쇼핑몰'}),d=(await site('b',{action:'site.open',id:B.id})).draft,g=goods(original('fashion'),d)[0],c={g:[[g.n,'M',1,g.p]]},q0=await api('guest',{op:'quote',key:B.key,...c});assert(!q0.pays.includes('bank'),'계좌를 넣기 전에는 보이지 않음')
 const buy=(x={})=>api('guest',{op:'place',key:B.key,...c,to,total:q0.total,buyer,agree:true,method:'bank',...x},x.want||200);await buy({want:409})
 await api('b',{op:'setup',site:B.id,deposit:{bank:'국민은행',no:'12',name:'김판매'}},400);await api('a',{op:'setup',site:B.id,deposit:{bank:'국민은행',no:'99999999999',name:'남'}},404);let b=await api('b',{op:'setup',site:B.id,deposit:{bank:'국민은행',no:'123-456-789012',name:'김판매'}});assert.equal(b.deposit.no,'********9012');assert(b.pays.includes('bank'));const q=await api('guest',{op:'quote',key:B.key,...c});assert(q.pays.includes('bank')&&!JSON.stringify(q).includes('123456789012'),'주문하기 전에는 계좌를 보이지 않음')
 await buy({want:400,cash:'9001011234567'});const r=await buy({payer:'이입금',cash:'010-1234-5678'});assert.equal(r.mode,'bank');assert(!r.pay);let v=await look(r);assert.equal(v.state,'bank');assert.equal(v.bank.no,'123456789012');assert.equal(v.bank.payer,'이입금');assert.equal(v.bank.until,F.plus(F.kday(),2));assert(v.can.drop&&!v.can.pay)
 assert.equal((await api('b',{op:'counts'}))[B.id].todo,1);await api('a',{op:'do',site:B.id,id:r.id,act:'deposit'},404);const s=await api('b',{op:'do',site:B.id,id:r.id,act:'deposit'});assert.equal(s.state,'paid');assert.equal(s.pay.method,'무통장입금');assert.equal(s.fee.fee,F.platform(0,q.total));assert.equal(s.fee.due,-(s.fee.fee+s.fee.vat));await api('b',{op:'do',site:B.id,id:r.id,act:'deposit'},409);v=await look(r);assert.equal(v.bank,null);assert(!JSON.stringify(v).includes('"due"'))
 // 취소는 돌려받을 계좌를 받고, 판매자가 송금한 뒤 적는다. 전액을 돌려주면 수수료도 없다
 await api('guest',{op:'act',act:'cancel',id:r.id,token:r.token,reason:'변심'},400);v=await api('guest',{op:'act',act:'cancel',id:r.id,token:r.token,reason:'변심',back:{bank:'신한은행',no:'110-222-333444',name:'이손님'}});assert(v.claim&&v.state==='paid'&&!v.claim.back);let o=await api('b',{op:'order',site:B.id,id:r.id});assert.equal(o.claim.back.no,'110222333444');o=await api('b',{op:'do',site:B.id,id:r.id,act:'refund',amount:q.total});assert.equal(o.state,'cancelled');assert.equal(o.fee.due,0);assert(!JSON.stringify(await O.get(r.id)).includes('110222333444'),'환불한 뒤 손님 계좌를 남기지 않음')
 // 재고 하나를 잡아 두고, 기한이 지나면 풀고, 늦게 입금되면 되살린다
 await api('b',{op:'setup',site:B.id,stock:{n:g.n,q:1}});const x=await buy();await buy({want:409});let n=await O.daily(Date.now()+3*86400000);assert.equal(n.lapsed,1);assert.equal((await look(x)).state,'cancelled');assert((await look(x)).lapsed);assert.equal((await api('guest',{op:'quote',key:B.key,...c})).sold,'');assert.equal((await api('b',{op:'do',site:B.id,id:x.id,act:'deposit'})).state,'paid');assert.match((await api('guest',{op:'quote',key:B.key,...c})).sold,/품절/)
 await api('b',{op:'setup',site:B.id,stock:{n:g.n,q:null}});const y=await buy();await api('guest',{op:'act',act:'drop',id:y.id,token:y.token});assert.equal((await look(y)).state,'cancelled');assert(!(await look(y)).lapsed);await api('b',{op:'do',site:B.id,id:y.id,act:'deposit'},409)
 // 정산: 카드 매출에서 무통장입금 수수료를 뺀 금액만 보낸다. 빼고도 모자라면 넘긴다
 await api('b',{op:'do',site:B.id,id:x.id,act:'sent',co:'직접 배달',no:''});await api('guest',{op:'act',act:'confirm',id:x.id,token:x.token});let of=(await api('owner',{op:'office'})).next.find(z=>z.site===B.id);assert(of.net<0&&of.bank===q.total&&of.gross===0);await O.closeWeek('2031-01-03');assert(!(await api('owner',{op:'office'})).batches.some(z=>z.rows.some(w=>w.site===B.id)),'줄 돈이 없으면 정산을 만들지 않음')
 const k=await order(B.key,c);await win(k.pay);await api('b',{op:'do',site:B.id,id:k.id,act:'sent',co:'직접 배달',no:''});await api('guest',{op:'act',act:'confirm',id:k.id,token:k.token});const kd=(await O.get(k.id)).fee.due,xd=(await O.get(x.id)).fee.due;of=(await api('owner',{op:'office'})).next.find(z=>z.site===B.id);assert.equal(of.net,kd+xd);assert.equal(of.net,of.gross-of.fee-of.vat-of.pg)
 // 대표가 끄면 그 뒤 무통장입금에는 수수료가 없다
 await api('b',{op:'config',direct:false},403);await api('owner',{op:'config',direct:false});const z=await buy();assert.equal((await api('b',{op:'do',site:B.id,id:z.id,act:'deposit'})).fee.fee,0);await api('owner',{op:'config',direct:true});b=await api('b',{op:'setup',site:B.id,deposit:{on:false}});assert(!b.pays.includes('bank')&&b.deposit.no);await buy({want:409})
 // 카드가 꺼진 운영에서도 정식 운영이면 무통장입금은 받고, 무료 공개에서는 받지 않는다(shopBy 는 저장소가 필요해 규칙만 본다)
 assert.match(fs.readFileSync('shop/orders.mjs','utf8'),/const cashOk=\(S,shop\)=>!!\(shop\.deposit\?\.on&&shop\.deposit\.no&&\(preview\|\|S\.o\.paid&&!S\.o\.test\)\)/)}
console.log('PASS 무통장입금: 계좌, 입금 확인, 기한, 환불, 수수료 차감')
// 10. 개인정보: 결제하지 않은 주문은 이틀 뒤, 접수만 한 주문은 90일 뒤 지운다
{const x=await order(A.key,cart);await O.daily(Date.now()+3*86400000);await api('guest',{op:'view',id:x.id,token:x.token},404)}
assert.equal((await call('x',{fn:shop,body:{op:'quote'},headers:{origin:'https://evil.example'}})).status,403)
console.log('PASS 이용권, 기본 디자인, 결제 전 운영, 개인정보 정리')
