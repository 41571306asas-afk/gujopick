import { makeCore, memory, bizOk } from './app/core.js'
import { KINDS } from './app/kinds.js'
import { seed } from './app/seed.js'
import * as store from './store.mjs'
// 같은 시험을 브라우저 견본의 저장소와 서버의 저장소에서 한 번씩 돌린다
const away = (K, T) => { const h = 'test' + K.id + Date.now().toString(36); for (const t in T) for (const x of Object.values(T[t])) store.memAll().set([h, t, x.id].join('\u0001'), { rev: 1, at: x.at || 0, k: store.keysOf(t, x), body: x }); return { raw: T, run: (c, op, b) => store.run(h, db => makeCore(K, db)(c, op, b)).then(x => x.r) } }
const soon = new Date(Date.now() + 5 * 864e5 + 324e5), D9 = (() => { while (soon.getUTCDay() === 0) soon.setUTCDate(soon.getUTCDate() + 1); return soon.toISOString().slice(0, 10) })()
let ok = 0, bad = 0; const eq = (a, n) => a ? ok++ : (bad++, console.log('틀림:', n))
const no = async (p, n, code) => { try { await p; eq(false, n + ' (막아야 함)') } catch (e) { eq(e.code && (!code || e.code === code), n + ' ' + e.message) } }
const pic = { src: 'data:image/webp;base64,AA' }
const fill = K => { const a = {}; for (const s of K.form) { if (s.t === 'photos') continue; a[s.k] = s.t === 'pick' ? s.opts[0] : s.t === 'many' ? [s.opts[0]] : s.t === 'panel' ? ['앞 범퍼'] : s.t === 'num' ? 24 : s.t === 'region' ? K.regions[0] : s.t === 'date' ? D9 : '시험 내용이에요' } return a }
for (const where of ['기기', '서버']) for (const K of Object.values(KINDS)) {
  const T = seed(K), db = where === '기기' ? memory(T) : away(K, T), run = db.run || makeCore(K, db), me = { uid: 'me' }, v = { vid: 'vme', uid: 'x' }, v1 = { vid: 'v1', uid: 'y' }, adm = { admin: true, uid: 'adm' }
  const field = T.vendors.vme.fields.find(f => K.fields.find(x => x.id === f)?.ask !== false)
  await no(run({}, 'ask', { field, a: fill(K), photos: [pic, pic, pic] }), K.id + ' 로그인 안 한 요청', 401)
  if (K.minPhotos) await no(run(me, 'ask', { field, a: fill(K), photos: [] }), K.id + ' 사진 없는 요청')
  await no(run(me, 'ask', { field, a: {}, photos: [pic, pic, pic] }), K.id + ' 빈 요청')
  const r = await run(me, 'ask', { field, a: fill(K), photos: [pic, pic, pic] }); eq(r.id, K.id + ' 요청')
  const inbox = await run(v, 'inbox'); eq(inbox.some(x => x.id === r.id), K.id + ' 업체 받은 요청'); eq(!JSON.stringify(inbox).includes('01012345678'), K.id + ' 고르기 전 전화 숨김')
  const x = Object.fromEntries((K.quote || []).map(q => [q.k, q.opts[0]]))
  await no(run(v, 'quote', { req: r.id, price: 0, x }), K.id + ' 0원 견적'); await no(run(v, 'quote', { req: r.id, price: 50000, x: {} }), K.id + ' 빈 견적')
  const q = await run(v, 'quote', { req: r.id, price: 500000, note: '잘할게요', x }); await run(v, 'quote', { req: r.id, price: 480000, x }); let R = await run(me, 'req', { id: r.id }); eq(R.quotes.length === 1 && R.quotes[0].price === 480000, K.id + ' 견적 고치기')
  const other = await run(v1, 'req', { id: r.id }).catch(() => ({ quotes: [], my: null })); eq(other.quotes.length === 0 && !other.my, K.id + ' 다른 업체 견적은 안 보임'); await no(run(v1, 'pick', { id: q.id }), K.id + ' 남이 고르기', 403); await no(run({ uid: 'u1' }, 'pick', { id: q.id }), K.id + ' 다른 손님이 고르기', 403)
  const room = (await run(me, 'rooms'))[0]; await no(run(me, 'say', { id: room.id, t: '010-1234-5678로 전화 주세요' }), K.id + ' 고르기 전 전화번호'); await run(me, 'say', { id: room.id, t: '언제 돼요?' }); await no(run(v1, 'room', { id: room.id }), K.id + ' 남의 대화', 403)
  const d = await run(me, 'pick', { id: q.id }); await no(run(me, 'pick', { id: q.id }), K.id + ' 두 번 고르기'); await no(run(v, 'quote', { req: r.id, price: 1e5, x }), K.id + ' 정해진 뒤 견적')
  let D = await run(me, 'deal', { id: d.id }), guard = 0; eq(D.vphone, K.id + ' 고른 뒤 전화 보임'); await no(run({ uid: 'u1' }, 'deal', { id: d.id }), K.id + ' 남의 거래', 403); await no(run(me, 'review', { deal: d.id, stars: 5, t: '아주 좋아요' }), K.id + ' 끝나기 전 후기')
  let re = false, rv = false
  while (D.state === 'on' && guard++ < 20) {
    const w = D.now.by === 'user' ? me : v, o = w === me ? v : me; await no(run(o, 'next', { id: d.id, k: D.now.k, data: {} }), K.id + ' 차례 아님 ' + D.now.k, 409)
    if (D.now.re && !re) { re = true; await no(run(v, 'reprice', { id: d.id, price: 450000, why: '' }), K.id + ' 이유 없는 값 바꾸기'); await run(v, 'reprice', { id: d.id, price: 450000, why: '사진과 달라요', photos: [pic] }); await no(run(v, 'next', { id: d.id, k: D.now.k, photos: [pic] }), K.id + ' 답 전에 진행'); D = await run(me, 'answer', { id: d.id, ok: true }); eq(D.price === 450000 && D.fee === Math.round(450000 * K.fee / 100), K.id + ' 새 값'); continue }
    if (K.flows[D.type][D.step].fix !== undefined && !rv && D.fixes) { rv = true; const f = D.fixes; D = await run(me, 'revise', { id: d.id, t: '색을 바꿔 주세요' }); eq(D.fixes === f - 1 && D.now.k === 'draft', K.id + ' 고쳐 달라기'); continue }
    if (D.now.need.some(n => n.must)) await no(run(w, 'next', { id: d.id, k: D.now.k, data: {}, photos: [pic] }), K.id + ' 빈 칸 ' + D.now.k)
    if (D.now.photo) await no(run(w, 'next', { id: d.id, k: D.now.k, data: {} }), K.id + ' 사진 없이 ' + D.now.k)
    const data = Object.fromEntries(D.now.need.map(n => [n.k, n.t === 'date' ? D9 : n.t === 'time' ? '10:00' : n.t === 'pick' ? n.opts[0] : '시험 주소 1']))
    D = await run(w, 'next', { id: d.id, k: D.now.k, data, photos: D.now.photo ? [pic] : [] })
  }
  eq(D.state === 'done', K.id + ' 거래 끝까지'); await no(run(me, 'review', { deal: d.id, stars: 9, t: '좋아요좋아요' }), K.id + ' 별 9개'); await run(me, 'review', { deal: d.id, stars: 4, t: '친절하고 좋았어요' }); await no(run(me, 'review', { deal: d.id, stars: 4, t: '친절하고 좋았어요' }), K.id + ' 후기 두 번')
  const V = await run(me, 'vendor', { id: 'vme' }); eq(V.list.some(z => z.t === '친절하고 좋았어요'), K.id + ' 업체에 후기'); await run(v, 'reply', { id: V.list[0].id, t: '고맙습니다' })
  // 입점과 운영자
  eq(bizOk('1000000009') && !bizOk('1234567890'), '사업자 번호'); await no(run({ uid: 'n' }, 'apply', { name: '새업체', biz: '1234567890', region: '인천 연수구', fields: [field] }), K.id + ' 틀린 사업자 번호')
  const nv = await run({ uid: 'n' }, 'apply', { name: '새업체', ceo: '홍', biz: '1000000009', region: K.regions[1], fields: [field], phone: '0212345678' }); await no(run({ vid: nv.id }, 'inbox'), K.id + ' 승인 전', 403); await no(run(v, 'vendorSet', { id: nv.id, state: 'ok' }), K.id + ' 업체가 승인', 403); await no(run(me, 'adm'), K.id + ' 손님이 운영 화면', 403)
  await run(adm, 'vendorSet', { id: nv.id, state: 'ok' }); eq(Array.isArray(await run({ vid: nv.id }, 'inbox')), K.id + ' 승인 뒤'); await run(adm, 'confSet', { fee: 3, quotes: 1 }); const r2 = await run(me, 'ask', { field, a: fill(K), photos: [pic, pic, pic] }); await run(v, 'quote', { req: r2.id, price: 300000, x }); await no(run({ vid: nv.id }, 'quote', { req: r2.id, price: 300000, x }), K.id + ' 견적 수 넘김'); const A = await run(adm, 'adm'); eq(A.done > 0 && A.vendors > 3, K.id + ' 운영 숫자'); await run(adm, 'vendorSet', { id: nv.id, state: 'stop', why: '시험' }); await no(run({ vid: nv.id }, 'inbox'), K.id + ' 멈춘 업체', 403)
  await no(run(me, 'constructor'), '없는 기능', 404); await no(run(me, 'toString'), '없는 기능', 404)
  if (K.flows.goods) { const i = (await run(me, 'items', { type: 'goods' }))[0]; await run(me, 'cartSet', { item: i.id, q: 2, add: true }); await no(run(me, 'order', { to: {} }), K.id + ' 주소 없는 주문'); await no(run(me, 'cartSet', { item: i.id, q: 9999 }), K.id + ' 재고 넘김'); const o = await run(me, 'order', { to: { name: '나', phone: '01012345678', addr: '서울' } }); const od = await run(me, 'deal', { id: o.ids[0] }); eq(od.price === i.price * 2, K.id + ' 주문 금액'); const left = (await run(me, 'item', { id: i.id })).stock; eq(left === i.stock - 2, K.id + ' 재고 줄기'); await run(me, 'cancel', { id: od.id, why: '마음이 바뀜' }); eq((await run(me, 'item', { id: i.id })).stock === i.stock, K.id + ' 취소하면 재고 돌아옴') }
  if (K.flows.gig) { const i = await run(me, 'item', { id: 'g1' }); const o = await run(me, 'gigBuy', { item: 'g1', pack: 1, t: '고깃집 로고가 필요해요' }); let g = await run(me, 'deal', { id: o.id }); eq(g.price === i.packs[1].p && g.fixes === 3, K.id + ' 구성 값'); g = await run(v, 'next', { id: o.id, k: 'start' }); g = await run(v, 'next', { id: o.id, k: 'draft', photos: [pic] }); for (let k = 0; k < 3; k++) { await run(me, 'revise', { id: o.id, t: '더 굵게 해 주세요' }); await run(v, 'next', { id: o.id, k: 'draft', photos: [pic] }) } await no(run(me, 'revise', { id: o.id, t: '한 번만 더요요' }), K.id + ' 수정 횟수 넘김'); g = await run(me, 'next', { id: o.id, k: 'ok' }); eq(g.state === 'done', K.id + ' 완성') }
  if (K.flows.book) { const vs = await run(me, 'vendor', { id: 'vme' }), p = vs.prices[0], b = { vendor: 'vme', price: p.id, day: D9, time: '10:00' }; const a1 = await run(me, 'book', b); await run({ uid: 'u1' }, 'book', b); await no(run({ uid: 'u2' }, 'book', b), K.id + ' 같은 시간 세 번째', 409); eq((await run(me, 'slots', { vendor: 'vme', day: D9 }))[0].full, K.id + ' 꽉 찬 시간'); await no(run(me, 'book', { ...b, day: '2020-01-01' }), K.id + ' 지난 날짜'); eq((await run(me, 'deal', { id: a1.id })).price === p.p, K.id + ' 예약 값') }
  if (K.posts) { const t = K.posts.find(p => p.by === 'user'), p = await run(me, 'postSave', { type: t.id, title: '시험 글', t: '내용', photos: [pic] }); await run(me, 'like', { id: p.id }); eq((await run(me, 'like', { id: p.id })).n === 0, K.id + ' 좋아요 끄기'); await run(me, 'comment', { id: p.id, t: '댓글' }); await no(run({ uid: 'u1' }, 'postDel', { id: p.id }), K.id + ' 남의 글 지우기', 403); eq((await run(me, 'scrap', { id: p.id })).list.length === 1, K.id + ' 스크랩'); await run(me, 'report', { on: 'post', id: p.id, n: '시험 글', why: '시험이에요' }); const rp = (await run(adm, 'admReports'))[0]; await run(adm, 'reportSet', { id: rp.id, did: 'hide', why: '광고나 도배' }); eq(!(await run(me, 'posts', {})).some(z => z.id === p.id), K.id + ' 신고로 숨김') }
  eq((await run(me, 'notes')).length > 0, K.id + ' 알림')
}
{ // 무료로 여는 동안에는 결제가 켜져 있어도 거래를 결제 없이 시험하고, 구매하면 결제부터 받는다
  const K = KINDS.room, db = memory(seed(K)), a = { admin: true, uid: 'adm' }, u = { uid: 'me' }, run = makeCore(K, db, { hold: true }); await run(a, 'confSet', { pay: { on: true } }); const b = await run(u, 'boot', {}), ab = await run(a, 'boot', {}); eq(!b.conf.pay.on, '무료 공개: 손님에게 결제가 안 보임'); eq(ab.conf.pay.on && ab.conf.pay.hold, '무료 공개: 운영자에게는 켜 둔 것이 보임')
  const i = (await run(u, 'items', {}))[0], line = { lines: [{ item: i.id, q: 1, opt: i.opts?.[0] || '' }] }, o = await run(u, 'order', { ...line, to: { name: '이하늘', phone: '01012345678', addr: '서울 중구 1' } }); eq((await run(u, 'deal', { id: o.ids[0] })).state === 'on', '무료 공개: 결제 없이 시작'); await run(a, 'confSet', { pay: { ...ab.conf.pay } }); eq((await db.get('conf', 'main')).pay.hold === undefined, '화면에만 쓰는 값은 저장하지 않음'); eq(await makeCore(K, db)(u, 'order', line).then(() => 'ok', e => e.code) === 409, '구매 뒤: 결제 준비가 안 된 업체는 주문을 받지 않음')
}
{ // 지역: 시도 전체를 고른 업체에는 그 안의 모든 시군구 요청이 간다
  const { REGION, covers, far } = await import('./app/regions.js'); eq(REGION.length > 220 && new Set(REGION).size === REGION.length, '전국 시군구'); eq(covers('서울', '서울 중구') && !covers('서울', '부산 중구') && !covers('서울 중구', '서울 중랑구'), '지역 품기'); eq([far({ region: '서울 중구' }, '서울 중구'), far({ region: '경기 고양시', areas: ['서울'] }, '서울 중구'), far({ region: '서울 강남구' }, '서울 중구'), far({ region: '부산 중구' }, '서울 중구')].join() === '0,1,2,3', '가까운 순')
  // 거르기: 시도만 골라도, 시군구까지 골라도 그곳에 오는 업체가 나온다. 이웃 구 업체는 나오지 않는다
  const K = KINDS.hand, db = memory(seed(K)), run = makeCore(K, db), all = await run({ uid: 'me' }, 'vendors', {}), at = async r => (await run({ uid: 'me' }, 'vendors', { region: r })).map(v => v.id), v0 = all.find(v => v.region.includes(' ')), g = v0.region.split(' ')[0], raw = await db.get('vendors', v0.id)
  eq((await at(g)).includes(v0.id) && (await at(v0.region)).includes(v0.id), '지역 거르기: 시도와 시군구'); await db.put('vendors', { ...raw, region: '제주 제주시', areas: ['경북'] }); eq((await at('경북 영주시')).includes(v0.id) && (await at('경북')).includes(v0.id) && !(await at('경남 진주시')).includes(v0.id), '지역 거르기: 시도 전체로 일하는 업체')
  // 운영자 설정: 접었다 펴도 같은 목록이고, 전국은 빈 목록이다
  const { fold, spread } = await import('./app/regions.js'), gg = REGION.filter(r => r.startsWith('경기 ')), some = [...REGION.filter(r => r.startsWith('서울 ')), '경기 고양시', '세종', '판교']; eq(fold(REGION, REGION).length === 0 && fold(gg, REGION).join() === '경기' && fold(some, REGION).join() === '서울,경기 고양시,세종,판교' && spread(fold(some, REGION), REGION).join() === some.join(), '운영자 지역 접고 펴기')
}
console.log(`확인 ${ok}개 통과, ${bad}개 틀림`)
