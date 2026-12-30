// 플랫폼 엔진. 화면은 call(ctx, 하는 일, 값) 하나만 부른다. 브라우저 견본과 서버(hub/server.mjs)가 이 파일을 함께 쓴다.
// 저장소(db)는 get, list, put, del, count, sum, days 만 있으면 된다. 권한과 금액, 순서는 모두 여기서 정하고 화면이 보낸 값은 믿지 않는다.
// c: { uid 회원, vid 업체, admin 운영자, sys 서버가 직접 부를 때, now 시각 }
import { covers, far } from './regions.js'
export class No extends Error { constructor(m, code = 400) { super(m); this.code = code } }
const need = (ok, m, code) => { if (!ok) throw new No(m, code) }
export const clean = (v, n = 200) => String(v ?? '').normalize('NFC').replace(/[\u0000-\u0009\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, n)
const int = (v, max = 1e10) => { const n = Math.round(Number(String(v ?? '').replace(/[^\d.-]/g, ''))); return Number.isFinite(n) && n >= 0 && n <= max ? n : 0 }
const list = (v, n) => Array.isArray(v) ? v.slice(0, n) : []
const frac = v => Math.min(1, Math.max(0, +v || 0))
// 사진 주소. 견본은 기기 안의 사진을, 서버는 우리가 저장한 사진만 받는다(서버가 PIC 를 좁힌다)
export const PIC = { ok: s => s.length < 4e6 }
const pics = (v, n = 10) => list(v, n).map(p => typeof p === 'string' ? { src: p } : p).filter(p => p && typeof p.src === 'string' && PIC.ok(p.src)).map(p => ({ src: p.src, ...(p.marks?.length ? { marks: list(p.marks, 12).map(m => list(m, 200).map(a => [frac(a?.[0]), frac(a?.[1])])) } : {}), ...(p.n ? { n: clean(p.n, 20) } : {}) }))
const sum = (a, f) => a.reduce((s, x) => s + f(x), 0), by = (f, d = 1) => (a, b) => (f(a) > f(b) ? 1 : f(a) < f(b) ? -1 : 0) * d
export const newId = () => { const a = crypto.getRandomValues(new Uint8Array(10)); return Date.now().toString(36).slice(-6) + [...a].map(x => (x % 36).toString(36)).join('') }
export const won = n => Number(n || 0).toLocaleString('ko-KR') + '원'
// 날짜는 언제나 한국 시간으로 센다
const KST = 9 * 36e5, DAY = 864e5
export const dayOf = t => new Date(t + KST).toISOString().slice(0, 10)
export const monthOf = t => dayOf(t).slice(0, 7)
export const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1); return c >= 0xac00 && c <= 0xd7a3 ? ((c - 0xac00) % 28 ? a : b) : b }
// 사업자등록번호 검사 숫자
export const bizOk = b => { if (!/^\d{10}$/.test(b)) return false; const w = [1, 3, 7, 1, 3, 7, 1, 3, 5]; let s = w.reduce((a, x, i) => a + x * b[i], 0); s += Math.floor(5 * b[8] / 10); return (10 - s % 10) % 10 === +b[9] }
export const TIMES = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00']
const HOURS = { open: '10:00', close: '18:00', rest: ['12:00'], off: [0], days: [] }
// 신고와 분쟁에서 고를 수 있는 까닭
export const WHY = { hide: ['욕설이나 비방', '개인정보 노출', '거래와 관계없는 내용', '광고나 도배', '남의 사진이나 글', '법에 어긋나는 내용'] }

// hold: 무료로 여는 동안에는 결제를 받지 않고 거래만 시험한다
export function makeCore(kind, db, { hold = false } = {}) {
  const K = kind, OPS = {}
  const stamp = c => c.now ?? Date.now()
  const member = c => { need(c.uid, '로그인이 필요해요.', 401); return c.uid }
  const seller = async c => { need(c.vid, '업체만 할 수 있어요.', 403); const v = await db.get('vendors', c.vid); need(v && !v.gone, '업체 정보를 찾을 수 없어요.', 404); return v }
  const live = async c => { const v = await seller(c); need(v.state === 'ok', v.state === 'wait' ? '운영자가 확인하고 있어요. 승인되면 쓸 수 있어요.' : '지금은 활동할 수 없어요. 운영자에게 물어봐 주세요.', 403); return v }
  // 멈춘 업체도 이미 맡은 거래는 끝까지 마칠 수 있어야 손님이 피해를 보지 않는다
  const serving = async c => { const v = await seller(c); need(['ok', 'stop'].includes(v.state), '지금은 활동할 수 없어요.', 403); return v }
  const boss = c => need(c.admin || c.sys, '운영자만 할 수 있어요.', 403)
  const sys = c => need(c.sys, '없는 기능이에요.', 404)
  const get = async (t, id, m = '찾는 내용이 없어요.') => { const v = await db.get(t, String(id || '')); need(v, m, 404); return v }
  const conf = async () => ({ fee: K.fee ?? 5, quotes: K.quotes ?? 10, hours: 48, auto: 7, notice: '', off: [], pay: {}, billing: true, lock: true, ...(await db.get('conf', 'main')) })
  // 손님과 업체에게 보이는 설정만 추린다
  const pub = s => ({ fee: s.fee, quotes: s.quotes, hours: s.hours, auto: s.auto, notice: s.notice, off: s.off, pay: s.pay, info: s.info && { ...s.info, bank: undefined }, billing: s.billing, mailCheck: !!s.mailCheck, feeNext: s.feeNext || null })
  const tell = async (c, to, t, go = '', k = '') => { if (to) await db.put('notices', { id: newId(), to, t, go, k, at: stamp(c), seen: false }) }
  const nameOf = async id => (await db.get('members', id))?.name || '탈퇴한 회원'
  // 이름 가운데를 가린다. 거래가 정해지기 전에는 서로의 이름과 전화를 알 수 없다
  const mask = n => n === '탈퇴한 회원' ? n : n.length > 2 ? n[0] + '*'.repeat(n.length - 2) + n.at(-1) : n[0] + '*'
  const avg = (s, n) => n ? Math.round(s / n * 10) / 10 : 0
  const card = v => v && ({ id: v.id, name: v.name, photo: v.photo, region: v.region, areas: v.areas || [], fields: v.fields, about: v.about, years: v.years, tags: v.tags || [], prices: v.prices || [], km: v.km, state: v.state, why: v.why || '', rest: !!v.rest, sample: !!v.sample, stars: avg(v.stat?.sum || 0, v.stat?.n || 0), reviews: v.stat?.n || 0, done: v.stat?.done || 0, at: v.at })
  // 상품과 업체의 숫자는 바뀔 때마다 그 줄에 적어 둔다. 볼 때마다 다시 세면 업체가 늘수록 느려진다
  const count = async (t, id, f) => { const x = await db.get(t, id); if (!x) return null; const s = x.stat ||= { sum: 0, n: 0, done: 0 }; f(s, x); await db.put(t, x); return x }
  const flowOf = d => K.flows[d.type]
  const stepOf = d => flowOf(d)[d.step]
  const payType = (s, t) => !hold && !!s.pay?.on && (K.pay || []).includes(t) && s.pay[t] !== false
  const inBox = async (c, id) => { const b = c.uid && (await db.get('members', c.uid))?.blocks; return !!b?.includes(id) }

  // ---------- 대화방. 말 한마디가 한 줄이라 양쪽이 동시에 보내도 사라지지 않는다 ----------
  const roomOf = async (c, user, vendor, more = {}) => {
    const id = [more.req || 't', user, vendor].join('-'), had = await db.get('rooms', id)
    if (had) { if (more.deal && had.deal !== more.deal) { had.deal = more.deal; await db.put('rooms', had) } return had }
    const r = { id, user, vendor, req: more.req || '', deal: more.deal || '', title: more.title || '', at: stamp(c), last: stamp(c), lt: '', un: { user: 0, vendor: 0 }, seen: {} }; await db.put('rooms', r); return r
  }
  const line = async (c, id, who, t, photos = [], file = null) => {
    const r = await db.get('rooms', id); if (!r) return; const at = Math.max(stamp(c), r.last + 1)
    await db.put('msgs', { id: newId(), room: r.id, who, t, ...(photos.length ? { photos } : {}), ...(file ? { file } : {}), at })
    r.last = at; r.lt = t || (file ? '파일을 보냈어요' : '사진을 보냈어요'); if (who === 'user') r.un.vendor++; if (who === 'vendor') r.un.user++; await db.put('rooms', r); return r
  }
  const note = async (c, d, t, photos, file) => { if (d.room) await line(c, d.room, 'sys', t, photos, file) }
  const mine = (c, d) => (c.uid && !c.vid && d.user === c.uid) ? 'user' : (c.vid && d.vendor === c.vid) ? 'vendor' : c.admin ? 'admin' : ''
  const publicReq = r => ({ id: r.id, at: r.at, field: r.field, title: r.title, a: Object.fromEntries(Object.entries(r.a).filter(([k]) => !K.secret?.includes(k))), photo: r.photos[0], region: r.region, state: r.state, n: r.n || 0, sample: !!r.sample })
  const feeOf = async price => Math.round(price * (await conf()).fee / 100)

  // ---------- 시작할 때 ----------
  OPS.boot = async c => {
    const who = c.admin ? 'admin' : c.vid ? 'v:' + c.vid : c.uid ? 'u:' + c.uid : '', side = c.vid ? 'vendor' : 'user'
    const [me, v, s, notes, rooms, wait, cart] = await Promise.all([c.uid ? db.get('members', c.uid) : null, c.vid ? db.get('vendors', c.vid) : null, conf(), who ? db.count('notices', { to: who, seen: false }) : 0, c.vid ? db.list('rooms', { vendor: c.vid }, { n: 100 }) : c.uid ? db.list('rooms', { user: c.uid }, { n: 100 }) : [], c.admin ? db.count('vendors', { state: 'wait' }) : 0, c.uid && !c.vid ? db.get('carts', c.uid) : null])
    return { me: me && { id: me.id, name: me.name, phone: me.phone, email: me.email || '', region: me.region || '', car: me.car || null, addr: me.addr || null, vid: me.vid || '' }, vendor: v && { ...card(v), ...(c.vid ? { rest: !!v.rest, hours: { ...HOURS, ...v.hours }, seats: v.seats || 1, biz: v.biz, ceo: v.ceo, phone: v.phone, address: v.address || '', mail: v.mail || '', shipFee: v.shipFee ?? 3000, shipFree: v.shipFree || 0, quick: v.quick || [], paper: !!v.paper, late: !!v.late, payOk: !!v.payOk } : {}) }, conf: hold ? { ...pub(s), pay: { ...s.pay, on: c.admin && !!s.pay?.on, hold: true } } : pub(s), notes, chats: rooms.filter(r => (r.un?.[side] || 0) > 0).length, wait, ...(c.admin ? { todo: { vendors: wait, reports: await db.count('reports', { state: 'new' }), fights: await db.count('deals', { fighting: true }), asks: await db.count('asks', { state: 'new' }) } } : {}), cart: sum(cart?.lines || [], l => l.q), scraps: me?.scraps || [], blocks: me?.blocks || [], car: me?.car || null }
  }
  OPS.join = async (c, b) => {
    const name = clean(b.name, 20), phone = String(b.phone || '').replace(/\D/g, ''); need(name.length > 1, '이름을 두 글자 이상 적어 주세요.'); need(/^01\d{8,9}$/.test(phone), '휴대폰 번호를 확인해 주세요.')
    const id = member(c), had = await db.get('members', id), m = { scraps: [], blocks: [], at: stamp(c), ...had, id, name, phone }
    if (b.addr !== undefined) m.addr = b.addr ? { zip: clean(b.addr.zip, 5), a: clean(b.addr.a, 120), d: clean(b.addr.d, 80) } : null
    await db.put('members', m); return { id: m.id, name, phone }
  }
  OPS.setCar = async (c, b) => { const m = await get('members', member(c)); m.car = b.car ? { size: clean(b.car.size, 10), name: clean(b.car.name, 30) } : null; await db.put('members', m); return m.car }
  // 탈퇴. 끝나지 않은 거래가 있으면 상대가 피해를 보므로 먼저 마쳐야 한다. 지난 거래 기록은 이름 없이 남는다
  OPS.leave = async c => {
    const id = member(c), m = await get('members', id), on = [...await db.list('deals', { user: id, state: 'on' }, { n: 1 }), ...(m.vid ? await db.list('deals', { vendor: m.vid, state: 'on' }, { n: 1 }) : [])]; need(!on.length, '진행 중인 거래가 있어요. 거래를 마치거나 취소한 뒤에 탈퇴할 수 있어요.', 409)
    for (const r of await db.list('requests', { user: id, state: 'open' })) { r.state = 'closed'; await db.put('requests', r) }
    if (m.vid) { const v = await db.get('vendors', m.vid); if (v) { v.state = 'no'; v.gone = true; v.why = '탈퇴한 업체예요.'; v.phone = ''; v.ceo = ''; v.paper = null; await db.put('vendors', v); for (const i of await db.list('items', { vendor: v.id })) { i.off = true; await db.put('items', i) } } }
    await db.del('carts', id); await db.del('members', id); return true
  }
  OPS.block = async (c, b) => { const m = await get('members', member(c)), v = await get('vendors', b.vendor); m.blocks ||= []; const on = b.on ?? !m.blocks.includes(v.id); m.blocks = on ? [...new Set([v.id, ...m.blocks])].slice(0, 200) : m.blocks.filter(x => x !== v.id); await db.put('members', m); return { on, name: v.name } }

  // ---------- 입점 ----------
  OPS.apply = async (c, b) => {
    const s = await conf(), me = c.uid ? await db.get('members', c.uid) : null; need(!me?.vid || !(await db.get('vendors', me.vid)) || (await db.get('vendors', me.vid)).state === 'no', '이미 신청한 업체가 있어요.', 409)
    const biz = String(b.biz || '').replace(/\D/g, ''), v = { id: newId(), owner: c.uid || '', name: clean(b.name, 24), ceo: clean(b.ceo, 20), biz, phone: clean(b.phone, 20), address: clean(b.address, 120), region: clean(b.region, 20), areas: list(b.areas, 40).map(x => clean(x, 20)), fields: list(b.fields, 40).filter(f => K.fields.some(x => x.id === f)), about: clean(b.about, 300), photo: pics([b.photo].filter(Boolean), 1)[0] || null, paper: pics([b.paper].filter(Boolean), 1)[0] || null, email: me?.email || '', openDay: String(b.openDay || '').replace(/\D/g, '').slice(0, 8), ...(c.nts ? { nts: c.nts } : {}), prices: [], tags: [], years: int(b.years, 80), state: 'wait', at: stamp(c), stat: { sum: 0, n: 0, done: 0 } }
    need(v.name.length > 1, '상호를 적어 주세요.'); need(bizOk(biz), '사업자등록번호 10자리를 확인해 주세요.'); need(v.region, '지역을 골라 주세요.'); need(v.fields.length, '하는 일을 하나 이상 골라 주세요.')
    if (c.server) { need(v.ceo.length > 1, '대표자 이름을 적어 주세요.'); need(v.phone.replace(/\D/g, '').length > 7, '업체 전화번호를 적어 주세요.'); need(v.address.length > 4, '사업장 주소를 적어 주세요.'); need(b.agree === true, '입점 약관에 동의해 주세요.'); if (!b.invite) need(v.paper, '사업자등록증 사진을 올려 주세요.'); v.agree = stamp(c) }
    // 같은 사업자번호로 두 번 신청하지 못하게 번호를 이름으로 쓰는 줄을 하나 둔다
    const lock = await db.get('biz', biz), old = lock && await db.get('vendors', lock.vendor); need(!old || old.state === 'no', '이미 신청한 사업자등록번호예요.', 409)
    if (b.invite && s.invite && b.invite === s.invite) v.state = 'ok'
    await db.put('biz', { id: biz, vendor: v.id }); await db.put('vendors', v); if (me) { me.vid = v.id; await db.put('members', me) }
    await tell(c, 'admin', v.state === 'ok' ? `${v.name} 업체가 초대 링크로 입점했어요.` : `${v.name} 업체가 입점을 신청했어요.`, 'vendors', 'vendor'); return { id: v.id, state: v.state }
  }
  OPS.vendorEdit = async (c, b) => {
    const v = await seller(c)
    if (b.about !== undefined) v.about = clean(b.about, 300); if (b.region) v.region = clean(b.region, 20); if (b.areas) v.areas = list(b.areas, 40).map(x => clean(x, 20)); if (b.years !== undefined) v.years = int(b.years, 80)
    if (b.fields) { v.fields = list(b.fields, 40).filter(f => K.fields.some(x => x.id === f)); need(v.fields.length, '하는 일을 하나 이상 골라 주세요.') }
    if (b.photo) v.photo = pics([b.photo], 1)[0]; if (b.phone !== undefined) { v.phone = clean(b.phone, 20); need(v.phone.replace(/\D/g, '').length > 7, '업체 전화번호를 적어 주세요.') } if (b.address !== undefined) v.address = clean(b.address, 120); if (b.mail !== undefined) v.mail = clean(b.mail, 40)
    if (b.prices) v.prices = list(b.prices, 40).map(p => ({ id: clean(p.id, 24) || newId(), field: clean(p.field, 20), n: clean(p.n, 40), size: clean(p.size, 10), p: int(p.p, 1e8) })).filter(p => p.n && p.p)
    if (b.rest !== undefined) v.rest = !!b.rest; if (b.seats !== undefined) v.seats = Math.max(1, int(b.seats, 50)); if (b.shipFee !== undefined) v.shipFee = int(b.shipFee, 1e6); if (b.shipFree !== undefined) v.shipFree = int(b.shipFree, 1e8)
    if (b.hours) { const h = b.hours, t = x => TIMES.includes(x) ? x : ''; v.hours = { open: t(h.open) || HOURS.open, close: t(h.close) || HOURS.close, rest: list(h.rest, 11).filter(t), off: list(h.off, 7).map(Number).filter(x => x >= 0 && x < 7), days: list(h.days, 200).filter(x => /^\d{4}-\d\d-\d\d$/.test(x) && x >= dayOf(stamp(c))) }; need(v.hours.open < v.hours.close, '여는 시간과 닫는 시간을 확인해 주세요.') }
    if (b.quick) v.quick = list(b.quick, 20).map(x => clean(x, 300)).filter(Boolean)
    await db.put('vendors', v); return card(v)
  }
  const shown = v => v && v.state === 'ok' && !v.gone && !v.late
  const canPay = (v, first) => need(!first || v.payOk, `${v.name}에서 아직 결제를 받을 준비를 하고 있어요. 채팅으로 물어봐 주세요.`, 409)
  OPS.vendors = async (c, b = {}) => {
    const [all, me] = await Promise.all([db.list('vendors', { state: 'ok' }, { n: 1000 }), c.uid ? db.get('members', c.uid) : null]); let l = all.filter(v => shown(v) && !me?.blocks?.includes(v.id))
    if (b.field) l = l.filter(v => v.fields.includes(b.field)); if (b.region) l = l.filter(v => v.region.startsWith(b.region) || v.areas?.some(a => a.startsWith(b.region))); if (b.q) { const q = clean(b.q, 30); l = l.filter(v => (v.name + v.about + v.region + (v.prices || []).map(p => p.n).join()).includes(q)) }
    const r = l.map(v => ({ ...card(v), gap: far(v, me?.region) })); return r.sort(b.sort === 'near' ? by(v => v.km ?? v.gap * 1e3 - v.reviews) : b.sort === 'new' ? by(v => -(v.at || 0)) : by(v => v.reviews * 10 + v.stars + (v.rest ? -1e6 : 0), -1))
  }
  OPS.vendor = async (c, b) => {
    const v = await get('vendors', b.id), own = c.vid === v.id || c.admin; need(own || v.state === 'ok' && !v.gone, '지금은 볼 수 없는 업체예요.', 404)
    const [rv, posts, items] = await Promise.all([db.list('reviews', { vendor: v.id }, { n: 60 }), db.list('posts', { vendor: v.id }, { n: 60 }), db.list('items', { vendor: v.id }, { n: 200 })])
    return { ...card(v), hours: K.flows.book ? { ...HOURS, ...v.hours } : null, list: await Promise.all(rv.filter(r => !r.hide || own).map(reviewCard)), posts: posts.filter(p => !p.hide), items: items.filter(i => !i.off), who: { name: v.name, ceo: v.ceo || '', biz: v.biz || '', address: v.address || '', mail: v.mail || '', email: v.email || '', phone: K.shop ? v.phone || '' : '' } }
  }

  // ---------- 요청과 견적 ----------
  const fits = (v, r) => (r.to ? r.to === v.id : v.fields.includes(r.field) && (!r.region || r.region === '온라인' || !v.areas?.length || v.areas.some(a => covers(a, r.region)) || v.region === r.region)) && !r.nov?.includes(v.id)
  OPS.ask = async (c, b) => {
    const user = member(c), f = K.fields.find(x => x.id === b.field && x.ask !== false); need(f, '무엇을 맡길지 골라 주세요.')
    const set = await conf(), me = await get('members', user, '먼저 이름과 휴대폰 번호를 적어 주세요.'); need(!set.off.includes(f.id), '지금은 이 요청을 받지 않아요.')
    const a = {}; for (const s of K.form) { if (s.t === 'photos' || (s.only && !s.only.includes(f.id)) || !whenOk(s, b.a || {})) continue; const v = s.t === 'many' || s.t === 'panel' ? list(b.a?.[s.k], 30).map(x => clean(x, 30)) : s.t === 'num' ? int(b.a?.[s.k], 1e9) : clean(b.a?.[s.k], s.max || 200); need(!s.must || (Array.isArray(v) ? v.length : v), s.miss || s.q + ' 항목을 채워 주세요.'); if (s.t === 'date' && v) need(/^\d{4}-\d\d-\d\d$/.test(v) && v >= dayOf(stamp(c)), '지난 날짜는 고를 수 없어요.'); if (Array.isArray(v) ? v.length : v) a[s.k] = v }
    const photos = pics(b.photos, 10), min = K.minPhotos || 0; need(photos.length >= min, `사진을 ${min}장 이상 올려 주세요.`)
    need(await db.count('requests', { user, state: 'open' }) < 20, '열려 있는 요청이 많아요. 끝난 요청을 먼저 닫아 주세요.', 429)
    const r = { id: newId(), user, field: f.id, title: clean(K.titleOf(a, f), 60), a, photos, region: a.region || '', state: 'open', n: 0, to: b.to ? clean(b.to, 24) : '', at: stamp(c), until: stamp(c) + set.hours * 36e5, ...(me.blocks?.length ? { nov: me.blocks } : {}) }
    if (r.to) need((await db.get('vendors', r.to))?.state === 'ok', '지금은 이 업체에 요청할 수 없어요.')
    if (r.region && r.region !== '온라인' && me.region !== r.region) { me.region = r.region; await db.put('members', me) }
    await db.put('requests', r); let sent = 0; for (const v of await db.list('vendors', { state: 'ok' }, { n: 1000 })) if (shown(v) && !v.rest && fits(v, r) && v.owner !== user && sent++ < 200) await tell(c, 'v:' + v.id, `새 요청이 왔어요. ${r.title}`, 'inbox', 'req')
    return { id: r.id, sent }
  }
  const quoteView = async q => ({ ...q, v: card(await db.get('vendors', q.vendor)), best: false })
  const quotesOf = async req => (await db.list('quotes', { req })).filter(q => q.state !== 'back')
  OPS.req = async (c, b) => {
    const r = await get('requests', b.id), own = c.uid && r.user === c.uid && !c.vid, quotes = await quotesOf(r.id)
    if (own || c.admin) { const l = await Promise.all(quotes.map(quoteView)); for (const q of l) if (q.v) q.v.gap = far(q.v, r.region); l.sort(by(q => q.price, K.high ? -1 : 1)); if (l[0]) l[0].best = true; const mid = l.length ? Math.round(sum(l, q => q.price) / l.length) : 0, d = (await db.list('deals', { req: r.id })).filter(d => d.state !== 'off')[0]; return { ...r, nov: undefined, own, name: c.admin ? await nameOf(r.user) : '', quotes: l, avg: mid, deal: d?.id || '', wait: d?.state === 'wait' } }
    need(c.vid && fits(await live(c), r), '볼 수 없는 요청이에요.', 403)
    const my = quotes.find(q => q.vendor === c.vid) || null; return { ...publicReq(r), photos: r.photos, until: r.until, by: mask(await nameOf(r.user)), quotes: [], my, room: my ? [r.id, r.user, c.vid].join('-') : '' }
  }
  OPS.mine = async c => Promise.all((await db.list('requests', { user: member(c) }, { n: 60 })).map(async r => { const [q, l] = await Promise.all([quotesOf(r.id), db.list('deals', { req: r.id })]), d = l.filter(d => d.state !== 'wait')[0] || l[0]; return { ...publicReq(r), n: q.length, top: q.length ? (K.high ? Math.max : Math.min)(...q.map(x => x.price)) : 0, fresh: q.filter(x => x.at > (r.looked || 0)).length, deal: d && { id: d.id, state: d.state, step: d.step, type: d.type } } }))
  OPS.looked = async (c, b) => { const r = await get('requests', b.id); if (r.user === c.uid) { r.looked = stamp(c); await db.put('requests', r) } return true }
  OPS.closeReq = async (c, b) => { const r = await get('requests', b.id); need(r.user === c.uid || c.admin, '내 요청만 닫을 수 있어요.', 403); need(r.state === 'open', '이미 끝난 요청이에요.'); r.state = 'closed'; await db.put('requests', r); for (const q of await quotesOf(r.id)) if (q.state === 'sent') { q.state = 'lost'; await db.put('quotes', q) } return true }
  // 누구나 보는 목록이라 이름, 자세한 내용, 사진 원본은 싣지 않는다
  OPS.wall = async (c, b = {}) => { const l = await db.list('requests', b.field ? { field: b.field } : {}, { n: 60 }); return { total: await db.count('requests', {}), list: l.filter(r => r.state !== 'closed').slice(0, int(b.n, 30) || 10).map(r => ({ id: r.id, at: r.at, field: r.field, title: r.title, region: r.region, state: r.state, n: r.n || 0, sample: !!r.sample, photo: r.sample ? r.photos[0] : null, a: r.sample ? r.a : {} })) } }
  OPS.inbox = async c => {
    const v = await live(c), set = await conf(), now = stamp(c), l = (await db.list('requests', { state: 'open' }, { n: 300 })).filter(r => fits(v, r) && r.user !== v.owner && r.until > now)
    return Promise.all(l.slice(0, 100).map(async r => ({ ...publicReq(r), by: mask(await nameOf(r.user)), full: r.n >= set.quotes, my: await db.get('quotes', r.id + '-' + v.id).then(q => q && q.state !== 'back' ? q : null), direct: !!r.to, until: r.until })))
  }
  OPS.quote = async (c, b) => {
    const v = await live(c), r = await get('requests', b.req), set = await conf(); need(!v.late, '밀린 수수료가 있어 견적을 보낼 수 없어요. 수수료 내역을 확인해 주세요.', 403); need(r.state === 'open', '이미 끝난 요청이에요.'); need(stamp(c) < r.until, '견적을 받는 시간이 지났어요.'); need(fits(v, r), '우리 업체가 하는 일이 아니에요.', 403); need(r.user !== v.owner, '내가 올린 요청에는 견적을 보낼 수 없어요.', 403)
    const id = r.id + '-' + v.id, old = await db.get('quotes', id), had = old && old.state !== 'back' ? old : null, price = int(b.price, 1e9); need(!had || had.state === 'sent', '이미 정해진 견적이에요.'); need(price >= 1000, '금액을 적어 주세요.'); need(had || r.n < set.quotes, '이 요청은 견적이 다 찼어요.')
    const x = {}; for (const f of K.quote || []) { const val = f.t === 'pick' ? (f.opts.includes(b.x?.[f.k]) ? b.x[f.k] : '') : clean(b.x?.[f.k], 60); need(!f.must || val, f.q + ' 항목을 채워 주세요.'); if (val) x[f.k] = val }
    const q = { id, req: r.id, vendor: v.id, user: r.user, state: 'sent', price, note: clean(b.note, 400), x, at: stamp(c), edits: had ? (had.edits || 0) + 1 : 0 }; await db.put('quotes', q); if (!had) { r.n = (r.n || 0) + 1; await db.put('requests', r) }
    const room = await roomOf(c, r.user, v.id, { req: r.id }); await line(c, room.id, 'sys', `${had ? '견적을 고쳤어요' : '견적을 보냈어요'}. ${won(price)}`); if (q.note && !had) await line(c, room.id, 'vendor', q.note)
    await tell(c, 'u:' + r.user, `${v.name}에서 ${won(price)} 견적을 보냈어요.`, 'req-' + r.id, 'quote'); return q
  }
  OPS.quoteBack = async (c, b) => { const v = await seller(c), q = await get('quotes', b.id); need(q.vendor === v.id, '내 견적만 거둘 수 있어요.', 403); need(q.state === 'sent', '이미 정해진 견적이에요.'); q.state = 'back'; await db.put('quotes', q); const r = await get('requests', q.req); r.n = Math.max(0, r.n - 1); await db.put('requests', r); return true }
  const settlePick = async (c, d, r, q) => { // 견적 하나로 정해졌을 때 한꺼번에 적는다
    r.state = 'picked'; await db.put('requests', r); for (const o of await db.list('quotes', { req: r.id })) if (o.state === 'sent') { o.state = o.id === q.id ? 'picked' : 'lost'; await db.put('quotes', o); if (o.state === 'lost') await tell(c, 'v:' + o.vendor, `${r.title} 요청은 다른 업체로 정해졌어요.`, 'inbox') }
  }
  OPS.pick = async (c, b) => {
    const user = member(c), q = await get('quotes', b.id), r = await get('requests', q.req); need(r.user === user, '내 요청의 견적만 고를 수 있어요.', 403); need(r.state === 'open' && q.state === 'sent', '이미 업체를 골랐어요.', 409); if (b.price !== undefined) need(int(b.price) === q.price, '업체가 견적을 고쳤어요. 새 금액을 확인하고 다시 골라 주세요.', 409)
    const v = await get('vendors', q.vendor), set = await conf(); need(v.state === 'ok', '지금은 이 업체를 고를 수 없어요.')
    const first = payType(set, 'quote'); canPay(v, first); const had = (await db.list('deals', { req: r.id })).find(d => d.state === 'wait' && d.quote === q.id && d.price === q.price); if (first && had) return { id: had.id, pay: true }
    for (const o of await db.list('deals', { req: r.id })) if (o.state === 'wait') { o.state = 'off'; o.why = '다른 견적을 골랐어요'; await db.put('deals', o) }
    const d = { id: newId(), type: 'quote', req: r.id, quote: q.id, user, vendor: v.id, title: r.title, field: r.field, photo: r.photos[0] || null, price: q.price, first: q.price, fee: await feeOf(q.price), ...(q.x.fix ? { fixes: parseInt(q.x.fix) || 99 } : {}), step: 0, state: first ? 'wait' : 'on', at: stamp(c), up: stamp(c), data: {}, log: [{ k: 'pick', at: stamp(c), who: 'user' }], shots: [] }
    d.room = (await roomOf(c, user, v.id, { req: r.id, deal: d.id })).id; await db.put('deals', d)
    if (first) return { id: d.id, pay: true }
    await settlePick(c, d, r, q); await line(c, d.room, 'sys', `${v.name}${josa(v.name, '을', '를')} 골랐어요. ${won(d.price)}`); await tell(c, 'v:' + v.id, `축하해요. ${r.title} 거래가 정해졌어요.`, 'deal-' + d.id, 'deal'); return { id: d.id }
  }

  // ---------- 거래 진행 ----------
  const dealView = async (c, d) => {
    const side = mine(c, d), [v, u, rv] = await Promise.all([db.get('vendors', d.vendor), db.get('members', d.user), db.get('reviews', d.id)]), f = flowOf(d), s = f[d.step], open = d.state !== 'wait' && side, name = u?.name || '탈퇴한 회원'
    return { ...d, pt: undefined, side, flow: f.map(x => ({ k: x.k, n: x.n })), now: d.state === 'on' && s && !d.fight ? { k: s.k, by: s.by, btn: s.btn, need: s.need || [], say: side === 'vendor' ? s.v : s.u, photo: s.photo, file: s.file, re: s.re, auto: s.by === 'user' && d.step === f.length - 1 ? autoAt(d, (await conf()).auto) : 0 } : null, v: card(v), vphone: open ? v?.phone || '' : '', uname: side === 'user' || open ? name : mask(name), uphone: open && side !== 'user' ? u?.phone || '' : '', review: rv && !rv.gone ? rv : null }
  }
  const autoAt = (d, n) => n ? (d.up || d.at) + n * DAY : 0
  OPS.deal = async (c, b) => { const d = await get('deals', b.id); need(mine(c, d) && !(c.vid && d.state === 'wait' && !d.pay), '볼 수 없는 거래예요.', 403); return dealView(c, d) }
  const dealCard = async (c, d) => { const side = mine(c, d), v = await db.get('vendors', d.vendor), s = flowOf(d)[d.step]; return { id: d.id, type: d.type, title: d.title, photo: d.photo, price: d.price, fee: d.fee, state: d.state, step: d.step, at: d.at, field: d.field, vendor: d.vendor, side, ask: !!d.ask, fight: !!d.fight, data: { day: d.data?.day, time: d.data?.time }, pay: d.pay || null, flow: flowOf(d).map(x => ({ k: x.k, n: x.n })), now: d.state === 'on' && s ? { k: s.k, by: s.by, btn: s.btn } : null, v: card(v), uname: side === 'user' ? '' : d.state === 'wait' ? mask(await nameOf(d.user)) : await nameOf(d.user) } }
  OPS.deals = async (c, b = {}) => { const w = c.admin ? {} : c.vid ? { vendor: c.vid } : { user: member(c) }; if (b.type) w.type = b.type; if (b.state) w.state = b.state; if (b.fight) w.fighting = true; if (c.admin && b.vendor) w.vendor = String(b.vendor); const l = await db.list('deals', w, { n: 100, ...(b.before ? { before: +b.before } : {}) }); return Promise.all(l.filter(d => !(c.vid && d.state === 'wait' && !d.pay) && !(d.state === 'off' && d.none)).map(d => dealCard(c, d))) }
  const finish = async (c, d) => { // 마지막 단계까지 왔을 때
    d.state = 'done'; d.doneAt = stamp(c); d.m = monthOf(stamp(c)); if (d.req) { const r = await db.get('requests', d.req); if (r) { r.state = 'done'; await db.put('requests', r) } } await count('vendors', d.vendor, s => { s.done = (s.done || 0) + 1 })
  }
  OPS.next = async (c, b) => {
    const d = await get('deals', b.id), side = c.sys ? b.as : mine(c, d), s = stepOf(d); need(side === 'user' || side === 'vendor', '볼 수 없는 거래예요.', 403); need(d.state === 'on' && s, d.state === 'wait' ? '결제가 끝나면 시작돼요.' : '이미 끝난 거래예요.'); need(!d.fight, '운영자가 확인하고 있어요. 결과가 나오면 이어서 할 수 있어요.', 409); need(!d.ask, '값을 다시 정하고 있어요. 손님의 답을 먼저 받아 주세요.'); need(s.by === side, side === 'user' ? '업체가 할 차례예요.' : '손님이 할 차례예요.', 409); need(b.k === s.k, '화면이 바뀌었어요. 다시 확인해 주세요.', 409)
    if (side === 'vendor' && !c.sys) await serving(c)
    for (const f of s.need || []) { const v = clean(b.data?.[f.k], 120); need(!f.must || v, f.q + ' 항목을 채워 주세요.'); if (f.t === 'pick' && v && f.opts) need(f.opts.includes(v), f.q + ' 항목을 다시 골라 주세요.'); if (f.t === 'date' && v) need(/^\d{4}-\d\d-\d\d$/.test(v) && v >= dayOf(stamp(c)), '지난 날짜는 고를 수 없어요.'); if (v) d.data[f.k] = v }
    const photos = pics(b.photos, 10), file = b.file && s.file ? { id: clean(b.file.id, 60), n: clean(b.file.n, 80), size: int(b.file.size, 5e9) } : null; need(!s.photo || photos.length || file, s.file ? '작업물 사진이나 파일을 올려 주세요.' : '사진을 한 장 이상 올려 주세요.')
    d.log.push({ k: s.k, at: stamp(c), who: c.sys ? 'auto' : side, ...(photos.length ? { photos } : {}), ...(file ? { file } : {}), ...(b.t ? { t: clean(b.t, 300) } : {}) }); if (photos.length) d.shots.push(...photos.map(p => ({ ...p, at: stamp(c), n: s.n }))); if (file) (d.files ||= []).push({ ...file, at: stamp(c) })
    d.step++; d.up = stamp(c); delete d.nag; const end = d.step >= flowOf(d).length; if (end) await finish(c, d)
    await db.put('deals', d); const say = (c.sys ? '정한 날이 지나 저절로 확인했어요. ' : '') + s.done + (s.need || []).map(f => d.data[f.k] ? ` ${f.q} ${d.data[f.k]}.` : '').join('') + (b.t ? ' ' + clean(b.t, 300) : ''); await note(c, d, say, photos, file)
    await tell(c, side === 'user' ? 'v:' + d.vendor : 'u:' + d.user, `${d.title}. ${s.done}`, 'deal-' + d.id, 'step'); if (end) await tell(c, 'u:' + d.user, `${d.title} 거래가 끝났어요. 후기를 남겨 주세요.`, 'deal-' + d.id); return dealView(c, d)
  }
  OPS.shots = async (c, b) => { const v = await serving(c), d = await get('deals', b.id); need(d.vendor === v.id, '볼 수 없는 거래예요.', 403); need(d.state === 'on', '이미 끝난 거래예요.'); const p = pics(b.photos, 10); need(p.length, '사진을 골라 주세요.'); need(d.shots.length + p.length <= 60, '진행 사진은 60장까지 올릴 수 있어요.'); d.shots.push(...p.map(x => ({ ...x, at: stamp(c), n: clean(b.t, 40) || stepOf(d).n }))); await db.put('deals', d); await note(c, d, '진행 사진을 올렸어요. ' + clean(b.t, 200), p); await tell(c, 'u:' + d.user, `${d.title} 진행 사진이 올라왔어요.`, 'deal-' + d.id, 'step'); return dealView(c, d) }
  // 값을 다시 정하기. 업체가 이유와 새 값을 보내면 손님이 받아들여야만 바뀐다. 이미 결제한 거래는 더 받을 수 없으므로 낮추는 것만 된다
  OPS.reprice = async (c, b) => { const v = await serving(c), d = await get('deals', b.id), s = stepOf(d); need(d.vendor === v.id, '볼 수 없는 거래예요.', 403); need(d.state === 'on' && s?.re && !d.fight, '지금은 값을 바꿀 수 없어요.'); need(!d.paid, '이미 결제한 거래예요. 돌려줄 금액이 있으면 운영자에게 알려 주세요.'); need(!d.ask, '이미 손님의 답을 기다리고 있어요.'); const price = int(b.price, 1e9), why = clean(b.why, 300); need(price >= 1000 && price !== d.price, '새 금액을 적어 주세요.'); need(why.length > 4, '값을 바꾸는 이유를 적어 주세요.'); d.ask = { price, why, photos: pics(b.photos, 5), at: stamp(c) }; d.up = stamp(c); await db.put('deals', d); await note(c, d, `값을 ${won(price)}으로 다시 제안했어요. ${why}`, d.ask.photos); await tell(c, 'u:' + d.user, `${v.name}에서 값을 다시 제안했어요. 확인해 주세요.`, 'deal-' + d.id, 'ask'); return dealView(c, d) }
  const closeReqOf = async d => { if (d.req) { const r = await db.get('requests', d.req); if (r) { r.state = 'closed'; await db.put('requests', r) } } }
  OPS.answer = async (c, b) => { const d = await get('deals', b.id); need(d.user === member(c) && !c.vid, '볼 수 없는 거래예요.', 403); need(d.ask, '다시 제안한 값이 없어요.'); const a = d.ask; d.log.push({ k: b.ok ? 'reyes' : 'reno', at: stamp(c), who: 'user', price: a.price }); if (b.ok) { d.price = a.price; d.fee = await feeOf(a.price) } else if (K.backOnNo) { d.state = 'off'; d.why = '값이 맞지 않아 돌려받아요'; await closeReqOf(d) } delete d.ask; d.up = stamp(c); await db.put('deals', d); const say = b.ok ? `새 값 ${won(d.price)}을 받아들였어요.` : K.backOnNo ? '새 값을 받아들이지 않았어요. 물건을 돌려받아요.' : `새 값을 받아들이지 않았어요. 처음 값 ${won(d.price)} 그대로예요.`; await note(c, d, say); await tell(c, 'v:' + d.vendor, `${d.title}. ${say}`, 'deal-' + d.id, 'step'); return dealView(c, d) }
  const restock = async d => { for (const l of d.lines || []) { const i = await db.get('items', l.item); if (i) { if (i.stock != null) i.stock += l.q; i.sold = Math.max(0, (i.sold || 0) - l.q); await db.put('items', i) } } }
  // 취소. 앱에서 결제한 돈은 back 에 적어 두고 서버가 돌려준 뒤 refunded 로 마무리한다
  OPS.cancel = async (c, b) => {
    const d = await get('deals', b.id), side = c.sys ? 'admin' : mine(c, d); need(side, '볼 수 없는 거래예요.', 403); need(['on', 'wait'].includes(d.state), '이미 끝난 거래예요.'); need(!d.fight || side === 'admin', '운영자가 확인하고 있어요.', 409); need(side !== 'user' || d.state === 'wait' || d.step <= (K.cancelBefore?.[d.type] ?? 1), '일이 시작돼서 바로 취소할 수 없어요. 업체와 이야기하거나 운영자에게 도움을 요청해 주세요.', 409)
    const why = clean(b.why, 200); need(why.length > 1, '취소하는 이유를 적어 주세요.'); d.state = 'off'; d.why = why; d.offBy = side; delete d.ask; delete d.fight; d.log.push({ k: 'cancel', at: stamp(c), who: side, t: why }); if (d.paid && d.paid.app) d.back = { won: d.paid.won - (d.paid.back || 0), state: 'wait', at: stamp(c) }
    await db.put('deals', d); await note(c, d, '거래를 취소했어요. ' + why); await restock(d); if (side !== 'sys') await closeReqOf(d); if (side !== 'user') await tell(c, 'u:' + d.user, `${d.title} 거래가 취소됐어요. ${why}`, 'deal-' + d.id, 'step'); if (side !== 'vendor') await tell(c, 'v:' + d.vendor, `${d.title} 거래가 취소됐어요. ${why}`, 'deal-' + d.id, 'step'); return dealView(c, d)
  }
  // 고쳐 달라고 하기 (작업물 거래)
  OPS.revise = async (c, b) => { const d = await get('deals', b.id), s = stepOf(d); need(d.user === member(c) && !c.vid, '볼 수 없는 거래예요.', 403); need(d.state === 'on' && s?.fix !== undefined && !d.fight, '지금은 고쳐 달라고 할 수 없어요.'); need(d.fixes > 0, '약속한 수정 횟수를 다 썼어요. 추가 비용은 업체와 이야기해 주세요.'); const t = clean(b.t, 500); need(t.length > 4, '어디를 고칠지 적어 주세요.'); d.fixes--; d.step = s.fix; d.up = stamp(c); d.log.push({ k: 'fix', at: stamp(c), who: 'user', t }); await db.put('deals', d); await note(c, d, `고쳐 달라고 했어요. ${t} (남은 수정 ${d.fixes}번)`, pics(b.photos, 5)); await tell(c, 'v:' + d.vendor, `${d.title} 수정 요청이 왔어요.`, 'deal-' + d.id, 'step'); return dealView(c, d) }
  // ---------- 분쟁. 둘이 풀지 못하면 운영자가 끼어든다. 그동안 거래는 멈춘다 ----------
  OPS.fight = async (c, b) => { const d = await get('deals', b.id), side = mine(c, d); need(['user', 'vendor'].includes(side), '볼 수 없는 거래예요.', 403); need(d.state === 'on' || d.state === 'done' && stamp(c) - d.doneAt < 14 * DAY, '도움을 요청할 수 있는 때가 지났어요.'); need(!d.fight, '이미 운영자가 확인하고 있어요.', 409); const t = clean(b.t, 600); need(t.length > 9, '무슨 일인지 열 글자 이상 적어 주세요.'); d.fight = { by: side, t, photos: pics(b.photos, 8), at: stamp(c) }; d.log.push({ k: 'fight', at: stamp(c), who: side, t }); await db.put('deals', d); await note(c, d, '운영자에게 도움을 요청했어요. 답이 올 때까지 거래가 멈춰요.'); await tell(c, 'admin', `${d.title} 거래에서 도움을 요청했어요.`, 'deal-' + d.id, 'fight'); await tell(c, side === 'user' ? 'v:' + d.vendor : 'u:' + d.user, `${d.title}. 상대가 운영자에게 도움을 요청했어요.`, 'deal-' + d.id, 'step'); return dealView(c, d) }
  OPS.judge = async (c, b) => {
    boss(c); const d = await get('deals', b.id), t = clean(b.t, 300); need(d.fight, '요청이 들어온 거래가 아니에요.'); need(t.length > 3, '양쪽에 보일 설명을 적어 주세요.'); need(['go', 'done', 'off'].includes(b.act), '어떻게 할지 골라 주세요.'); const was = d.fight; delete d.fight; d.judged = { act: b.act, t, at: stamp(c), by: was.by }; d.log.push({ k: 'judge', at: stamp(c), who: 'admin', t }); d.up = stamp(c)
    const won_ = d.paid?.app ? Math.min(int(b.back, 1e9), d.paid.won - (d.paid.back || 0)) : 0
    if (b.act === 'off') { need(d.state === 'on', '이미 끝난 거래라 취소할 수 없어요. 돌려줄 금액만 정해 주세요.'); d.state = 'off'; d.why = t; d.offBy = 'admin'; if (d.paid?.app) d.back = { won: d.paid.won - (d.paid.back || 0), state: 'wait', at: stamp(c) }; await restock(d); await closeReqOf(d) }
    else { if (won_) d.back = { won: won_, state: 'wait', at: stamp(c) }; if (b.act === 'done' && d.state === 'on') { d.step = flowOf(d).length; await finish(c, d) } }
    await db.put('deals', d); await note(c, d, '운영자가 확인했어요. ' + t); for (const to of ['u:' + d.user, 'v:' + d.vendor]) await tell(c, to, `${d.title}. 운영자의 답이 왔어요.`, 'deal-' + d.id, 'step'); return dealView(c, d)
  }
  // ---------- 결제. 돈이 들어온 것을 확인한 서버만 부른다 ----------
  OPS.payOpen = async (c, b) => { // 결제 화면을 열 수 있는 거래인지
    const d = await get('deals', b.id); need(d.user === member(c) && !c.vid, '내 거래만 결제할 수 있어요.', 403); need(d.state === 'wait', d.state === 'off' ? '취소된 거래예요.' : '이미 결제한 거래예요.', 409); return d
  }
  const toOf = (d, to) => { if (to) Object.assign(d.data, { name: clean(to.n, 30), phone: clean(to.p, 20), addr: clean([to.zip && `(${to.zip})`, to.a, to.d].filter(Boolean).join(' '), 200), memo: clean(to.memo, 80) }) }
  OPS.payToken = async (c, b) => { const d = await OPS.payOpen(c, b), v = await db.get('vendors', d.vendor); need(v?.payOk, '업체가 아직 결제를 받을 준비를 하고 있어요. 채팅으로 물어봐 주세요.', 409); d.pt ||= newId() + newId(); await db.put('deals', d); return d }
  OPS.payDeal = async (c, b) => { sys(c); return get('deals', b.id) }
  OPS.payOk = async (c, b) => { sys(c); const v = await get('vendors', b.id); if (!!v.payOk !== !!b.on) { v.payOk = !!b.on; await db.put('vendors', v) } return true }
  OPS.paySeen = async (c, b) => { sys(c); const d = await get('deals', b.id); d.pay = { order: clean(b.order, 40), state: clean(b.state, 10), at: stamp(c) }; toOf(d, b.to); await db.put('deals', d); if (['bank', 'asked'].includes(b.state)) await tell(c, 'v:' + d.vendor, `${d.title}. ${b.state === 'bank' ? '손님이 입금하기로 했어요. 입금을 확인해 주세요.' : '새 주문이 접수됐어요. 결제 방법을 안내해 주세요.'}`, 'deal-' + d.id, 'deal'); return true }
  OPS.paid = async (c, b) => {
    sys(c); const d = await get('deals', b.id); if (d.paid) { need(d.paid.order === clean(b.order, 40), '이미 결제한 거래예요.', 409); return true } toOf(d, b.to); need(d.state === 'wait', '결제할 수 있는 거래가 아니에요.', 409); d.paid = { at: stamp(c), won: d.price + (d.ship || 0), way: clean(b.way, 10), app: b.way !== 'bank', order: clean(b.order, 40) }; d.state = 'on'; d.up = stamp(c); d.log.push({ k: 'paid', at: stamp(c), who: 'user' })
    if (d.req) { const r = await get('requests', d.req), q = await get('quotes', d.quote); need(r.state === 'open', '이미 다른 업체로 정해진 요청이에요.', 409); await settlePick(c, d, r, q) }
    await db.put('deals', d); await note(c, d, `${won(d.paid.won)}을 결제했어요.`); await tell(c, 'v:' + d.vendor, `${{ goods: '새 주문이에요', gig: '새 주문이에요', book: '새 예약이에요' }[d.type] || '거래가 정해졌어요'}. ${d.title}`, 'deal-' + d.id, 'deal'); return true
  }
  OPS.refunded = async (c, b) => { sys(c); const d = await get('deals', b.id), n = int(b.won); if (!d.paid) return true; d.paid.back = Math.min(d.paid.won, int(b.total, 1e10) || (d.paid.back || 0) + n); if (d.back) { d.back.state = 'done'; d.back.doneAt = stamp(c) } d.log.push({ k: 'back', at: stamp(c), who: 'auto', price: n }); if (d.state === 'on' && d.paid.back >= d.paid.won) { d.state = 'off'; d.why ||= '결제가 취소됐어요'; await restock(d); await closeReqOf(d) } await db.put('deals', d); const say = b.hand ? `입금한 ${won(n)}은 업체가 계좌로 돌려드려요. 받지 못하면 운영자에게 알려 주세요.` : `${won(n)}을 돌려드렸어요.`; await note(c, d, say); await tell(c, 'u:' + d.user, `${d.title}. ${say}`, 'deal-' + d.id, 'step'); return true }
  OPS.payGone = async (c, b) => { sys(c); const d = await db.get('deals', b.id); if (!d || d.state !== 'wait') return true; d.state = 'off'; d.why = clean(b.why, 100) || '결제하지 않아 취소됐어요'; await db.put('deals', d); await restock(d); return true }

  // ---------- 후기 ----------
  const reviewCard = async r => ({ ...r, user: undefined, by: mask(await nameOf(r.user)), vname: (await db.get('vendors', r.vendor))?.name || '' })
  const tally = async (r, sign) => { await count('vendors', r.vendor, s => { s.sum = Math.max(0, (s.sum || 0) + sign * r.stars); s.n = Math.max(0, (s.n || 0) + sign) }); if (r.item) await count('items', r.item, s => { s.sum = Math.max(0, (s.sum || 0) + sign * r.stars); s.n = Math.max(0, (s.n || 0) + sign) }) }
  OPS.review = async (c, b) => {
    const d = await get('deals', b.deal); need(d.user === member(c) && !c.vid, '거래한 사람만 쓸 수 있어요.', 403); need(d.state === 'done', '거래가 끝난 뒤에 쓸 수 있어요.'); const had = await db.get('reviews', d.id); need(!had || b.edit && !had.gone && stamp(c) - had.at < 30 * DAY, '이미 후기를 썼어요.', 409)
    const stars = int(b.stars, 5); need(stars >= 1, '별점을 골라 주세요.'); const t = clean(b.t, 600); need(t.length >= 5, '후기를 다섯 글자 이상 적어 주세요.')
    if (had) { await tally(had, -1); Object.assign(had, { stars, t, photos: pics(b.photos, 5), fixed: stamp(c) }); await db.put('reviews', had); await tally(had, 1); return had }
    const qs = d.req ? await quotesOf(d.req) : [], mid = qs.length > 1 ? sum(qs, q => q.price) / qs.length : 0
    const r = { id: d.id, deal: d.id, user: d.user, vendor: d.vendor, field: d.field, item: d.lines?.[0]?.item || d.item || '', title: d.title, price: d.price, gain: mid ? Math.round((K.high ? d.price - mid : mid - d.price) / 1e4) * 1e4 : 0, same: d.price === d.first, photo: d.req && !d.sample ? null : d.photo, stars, t, photos: pics(b.photos, 5), at: stamp(c) }; await db.put('reviews', r); await tally(r, 1); await tell(c, 'v:' + d.vendor, `별 ${stars}개 후기가 올라왔어요.`, 'reviews'); return r
  }
  OPS.reviewDel = async (c, b) => { const r = await get('reviews', b.id); need(r.user === member(c) && !r.gone, '내 후기만 지울 수 있어요.', 403); if (!r.hide) await tally(r, -1); await db.put('reviews', { id: r.id, gone: true, at: r.at, vendor: '', item: '', field: '' }); return true }
  OPS.reviews = async (c, b = {}) => { const w = b.vendor ? { vendor: b.vendor } : b.item ? { item: b.item } : {}; if (b.field) w.field = b.field; const l = (await db.list('reviews', w, { n: 300 })).filter(r => !r.gone && (!r.hide || c.admin)); return { n: l.length, stars: avg(sum(l, r => r.stars), l.length), list: await Promise.all(l.slice(0, int(b.n, 300) || 60).map(reviewCard)) } }
  OPS.reply = async (c, b) => { const v = await seller(c), r = await get('reviews', b.id); need(r.vendor === v.id, '우리 업체 후기에만 답할 수 있어요.', 403); r.reply = clean(b.t, 400); need(r.reply, '답글을 적어 주세요.'); await db.put('reviews', r); await tell(c, 'u:' + r.user, `${v.name}에서 후기에 답했어요.`, 'deal-' + r.deal); return { ...r, user: undefined } }

  // ---------- 채팅 ----------
  OPS.rooms = async c => { const side = c.vid ? 'vendor' : 'user', l = await db.list('rooms', c.vid ? { vendor: c.vid } : { user: member(c) }, { n: 200 }); return Promise.all(l.sort(by(r => r.last, -1)).slice(0, 100).map(async r => { const [v, q] = await Promise.all([db.get('vendors', r.vendor), r.req ? db.get('requests', r.req) : null]); return { id: r.id, with: side === 'user' ? v?.name || '없어진 업체' : mask(await nameOf(r.user)), photo: side === 'user' ? v?.photo : null, last: r.last, t: r.lt || '', n: r.un?.[side] || 0, title: q?.title || r.title || '', deal: r.deal } })) }
  const inRoom = async (c, id) => { const r = await get('rooms', id), side = c.vid === r.vendor && c.vid ? 'vendor' : c.uid === r.user && !c.vid ? 'user' : ''; need(side, '볼 수 없는 대화예요.', 403); return [r, side] }
  OPS.room = async (c, b) => {
    const [r, side] = await inRoom(c, b.id); if (r.un?.[side] || !r.seen[side]) { r.seen[side] = stamp(c); r.un[side] = 0; await db.put('rooms', r) }
    const [v, q, req, msgs] = await Promise.all([db.get('vendors', r.vendor), r.req ? db.get('quotes', r.req + '-' + r.vendor) : null, r.req ? db.get('requests', r.req) : null, db.list('msgs', { room: r.id }, { n: 60, ...(b.before ? { before: +b.before } : {}) })]); return { ...r, side, msgs: msgs.reverse(), more: msgs.length === 60, v: card(v), with: side === 'user' ? v?.name || '' : mask(await nameOf(r.user)), quote: q && q.state !== 'back' ? q : null, title: req?.title || r.title || '', rstate: req?.state, quick: side === 'vendor' ? v?.quick || [] : [], blocked: side === 'user' ? await inBox(c, r.vendor) : false }
  }
  const HIDE = /01[016789][-. ]?\d{3,4}[-. ]?\d{4}|[\w.+-]+@[\w-]+\.[a-z]{2,}|open\.kakao\.com|카톡\s*(아이디|id)/i
  OPS.say = async (c, b) => {
    const [r, side] = await inRoom(c, b.id), t = clean(b.t, 1000), p = pics(b.photos, 5); need(t || p.length, '보낼 말을 적어 주세요.'); const d = r.deal ? await db.get('deals', r.deal) : null
    if ((!d || d.state === 'wait') && HIDE.test(t)) throw new No('업체를 고르기 전에는 연락처를 보낼 수 없어요. 고른 뒤에 서로의 번호가 보여요.')
    const [v, u] = await Promise.all([db.get('vendors', r.vendor), db.get('members', r.user)]); need(u, '탈퇴한 회원이라 보낼 수 없어요.'); need(!u.blocks?.includes(r.vendor), side === 'user' ? '차단한 업체예요. 차단을 풀면 다시 이야기할 수 있어요.' : '지금은 이 손님에게 보낼 수 없어요.', 403); if (side === 'vendor') await serving(c)
    const near = await db.list('msgs', { room: r.id }, { n: 15 }); need(near.filter(m => m.who === side && stamp(c) - m.at < 10000).length < 12, '너무 빨리 보내고 있어요. 잠시 뒤에 보내 주세요.', 429)
    await line(c, r.id, side, t, p); await tell(c, side === 'user' ? 'v:' + r.vendor : 'u:' + r.user, `${side === 'user' ? '손님' : v.name}: ${t.slice(0, 40) || '사진'}`, 'chat-' + r.id, 'chat'); return OPS.room(c, { id: r.id })
  }
  OPS.talk = async (c, b) => { const user = member(c), v = await get('vendors', b.vendor); need(v.state === 'ok', '지금은 물어볼 수 없어요.'); need(v.owner !== user, '내 업체에는 물어볼 수 없어요.'); need(!(await inBox(c, v.id)), '차단한 업체예요.', 403); need(await db.count('rooms', { user }) < 300, '대화가 너무 많아요.', 429); const r = await roomOf(c, user, v.id, { title: clean(b.title, 60) }); if (b.t) { const t = clean(b.t, 1000); need(!HIDE.test(t), '업체를 고르기 전에는 연락처를 보낼 수 없어요.'); await line(c, r.id, 'user', t); await tell(c, 'v:' + v.id, `손님: ${t.slice(0, 40)}`, 'chat-' + r.id, 'chat') } return { id: r.id } }

  // ---------- 상품, 서비스, 주문 ----------
  const itemCard = (i, v) => ({ ...i, vname: v?.name || '', stars: avg(i.stat?.sum || 0, i.stat?.n || 0), reviews: i.stat?.n || 0, sold: i.sold || 0, off2: i.was > i.price ? Math.round((1 - i.price / i.was) * 100) : 0, deal: !!(i.until && i.until > Date.now()), shipFee: v?.shipFee ?? 3000, shipFree: v?.shipFree || 0 })
  const vmap = async l => { const ids = [...new Set(l.map(i => i.vendor))]; return new Map((await Promise.all(ids.map(id => db.get('vendors', id)))).filter(Boolean).map(v => [v.id, v])) }
  OPS.items = async (c, b = {}) => {
    const w = {}; if (b.vendor) w.vendor = b.vendor; if (b.type) w.type = b.type; if (b.field) w.field = b.field; const own = b.all && c.vid && c.vid === b.vendor; let l = (await db.list('items', w, { n: 1000 })).filter(i => !i.off || own); const V = await vmap(l); if (!own) l = l.filter(i => shown(V.get(i.vendor)))
    if (b.q) { const q = clean(b.q, 30).toLowerCase(); l = l.filter(i => (i.name + (i.words || '') + (K.fields.find(f => f.id === i.field)?.n || K.shop?.find(f => f.id === i.field)?.n || '')).toLowerCase().includes(q)) } if (b.max) l = l.filter(i => i.price <= b.max); if (b.days) l = l.filter(i => Math.min(...(i.packs || []).map(p => p.d)) <= b.days); if (b.fit) l = l.filter(i => !i.fit?.length || i.fit.includes(b.fit)); if (b.deal) l = l.filter(i => i.until > Date.now()); if (b.ids) l = l.filter(i => b.ids.includes(i.id))
    const r = l.map(i => itemCard(i, V.get(i.vendor))); return r.sort(b.sort === 'low' ? by(i => i.price) : b.sort === 'high' ? by(i => i.price, -1) : b.sort === 'new' ? by(i => i.at, -1) : b.sort === 'star' ? by(i => i.stars * 100 + i.reviews, -1) : by(i => i.sold + i.reviews * 3, -1)).slice(0, int(b.n, 1000) || 200)
  }
  OPS.item = async (c, b) => { const i = await get('items', b.id), v = await get('vendors', i.vendor); need(!i.off || c.vid === i.vendor || c.admin, '지금은 팔지 않는 상품이에요.', 404); const [rv, inp] = await Promise.all([OPS.reviews(c, { item: i.id }), db.list('posts', { tagi: [i.id] }, { n: 8 })]); return { ...itemCard(i, v), v: card(v), who: { name: v.name, ceo: v.ceo || '', biz: v.biz || '', address: v.address || '', mail: v.mail || '', email: v.email || '', phone: v.phone || '' }, list: rv.list, in: inp.filter(p => !p.hide) } }
  OPS.itemSave = async (c, b) => {
    const v = await live(c), had = b.id ? await get('items', b.id) : null; need(!had || had.vendor === v.id, '내 상품만 고칠 수 있어요.', 403); if (b.off !== undefined && had) { had.off = !!b.off; await db.put('items', had); return had } need(had || await db.count('items', { vendor: v.id }) < 1000, '상품은 1,000개까지 올릴 수 있어요.')
    const i = { ...(had || { id: newId(), vendor: v.id, at: stamp(c), sold: 0, stat: { sum: 0, n: 0 }, type: K.gig ? 'gig' : 'goods' }), name: clean(b.name, 60), field: K.fields.some(f => f.id === b.field) || K.shop?.some(f => f.id === b.field) ? b.field : '', price: int(b.price, 1e8), was: int(b.was, 1e8), stock: b.stock === '' || b.stock == null ? null : int(b.stock, 1e5), opts: list(b.opts, 30).map(x => clean(x, 40)).filter(Boolean), fit: list(b.fit, 10).filter(x => K.sizes?.includes(x)), photos: pics(b.photos, 10), desc: clean(b.desc, 2000), words: clean(b.words, 100) }
    need(i.name.length > 3, '이름을 네 글자 이상 적어 주세요.'); need(i.field, '종류를 골라 주세요.'); need(i.photos.length, '사진을 한 장 이상 올려 주세요.')
    if (K.gig) { i.packs = list(b.packs, 3).map((p, n) => ({ n: ['기본', '표준', '고급'][n], p: int(p?.p, 1e8), d: int(p?.d, 365), f: int(p?.f, 99), t: clean(p?.t, 200) })).filter(p => p.p); need(i.packs.length, '값을 하나 이상 정해 주세요.'); need(i.packs.every(p => p.d > 0), '작업하는 날을 적어 주세요.'); i.price = Math.min(...i.packs.map(p => p.p)) } need(i.price >= 100, '값을 적어 주세요.'); if (i.was && i.was <= i.price) i.was = 0; await db.put('items', i); return i
  }
  OPS.cart = async c => { // 업체마다 따로 보낸다. 배송비와 결제도 업체마다 나뉜다
    const k = await db.get('carts', member(c)), l = []; const I = await Promise.all((k?.lines || []).map(x => db.get('items', x.item))), V = await vmap(I.filter(Boolean)); (k?.lines || []).forEach((x, n) => { const i = I[n], v = i && V.get(i.vendor); if (i && !i.off && shown(v)) l.push({ ...x, i: itemCard(i, v) }) })
    const groups = [...new Set(l.map(x => x.i.vendor))].map(id => { const g = l.filter(x => x.i.vendor === id), t = sum(g, x => x.i.price * x.q), v = V.get(id); return { id, name: v.name, lines: g, sum: t, ship: shipOf(v, t), free: v.shipFree || 0 } }); return { lines: l, total: sum(l, x => x.i.price * x.q), groups }
  }
  const shipOf = (v, t) => v.shipFree && t >= v.shipFree ? 0 : v.shipFee ?? 3000
  OPS.cartSet = async (c, b) => { const id = member(c), k = (await db.get('carts', id)) || { id, lines: [] }, i = await get('items', b.item), opt = clean(b.opt, 40), had = k.lines.find(l => l.item === i.id && l.opt === opt), q = int(b.q, 99); need(!q || !i.off, '지금은 팔지 않는 상품이에요.'); need(!q || !i.opts?.length || i.opts.includes(opt), '옵션을 골라 주세요.'); need(+b.q <= 99, '한 번에 99개까지 담을 수 있어요.'); need(i.stock == null || q <= i.stock, `남은 수량은 ${i.stock}개예요.`); if (had) had.q = b.add ? Math.min(99, had.q + q) : q; else if (q) k.lines.push({ item: i.id, opt, q }); k.lines = k.lines.filter(l => l.q > 0).slice(-50); await db.put('carts', k); return sum(k.lines, l => l.q) }
  OPS.order = async (c, b) => { // 값은 저장된 상품에서 다시 구한다. 업체가 다르면 주문을 나눈다
    const user = member(c), set = await conf(), first = payType(set, 'goods'), to = {}; need(await db.get('members', user), '먼저 이름과 휴대폰 번호를 적어 주세요.')
    if (!first) for (const f of K.ship || []) { const v = clean(b.to?.[f.k], 120); need(!f.must || v, f.q + ' 항목을 채워 주세요.'); if (v) to[f.k] = v } // 결제하는 주문은 받는 곳을 공통 결제 화면이 받는다
    const cart = await db.get('carts', user), src = b.lines || (cart?.lines || []), groups = {}; for (const l of list(src, 50)) { const i = await get('items', l.item), q = int(l.q, 99), opt = clean(l.opt, 40); if (b.vendor && i.vendor !== b.vendor) continue; need(!i.off && i.type === 'goods', '지금은 팔지 않는 상품이에요.'); need(q > 0, '수량을 확인해 주세요.'); need(!i.opts?.length || i.opts.includes(opt), i.name + ' 옵션을 골라 주세요.'); (groups[i.vendor] ||= []).push({ i, q, opt }) } need(Object.keys(groups).length, '담은 상품이 없어요.')
    const ids = []; for (const [vendor, g] of Object.entries(groups)) {
      const v = await get('vendors', vendor); need(shown(v), `${v.name}에서 지금은 주문을 받지 않아요.`); canPay(v, first); const each = new Map(); for (const x of g) { const e = each.get(x.i.id) || { i: x.i, q: 0 }; e.q += x.q; each.set(x.i.id, e) } for (const { i, q } of each.values()) need(i.stock == null || i.stock >= q, i.stock > 0 ? `${i.name}${josa(i.name, '은', '는')} ${i.stock}개 남았어요.` : `${i.name}${josa(i.name, '은', '는')} 다 팔렸어요.`, 409)
      const price = sum(g, x => x.i.price * x.q), d = { id: newId(), type: 'goods', user, vendor, title: g[0].i.name + (g.length > 1 ? ` 외 ${g.length - 1}개` : ''), field: g[0].i.field, photo: g[0].i.photos[0], lines: g.map(x => ({ item: x.i.id, n: x.i.name, p: x.i.price, q: x.q, opt: x.opt, k: x.i.photos[0]?.src || '' })), price, ship: shipOf(v, price), first: price, fee: await feeOf(price), step: 0, state: first ? 'wait' : 'on', at: stamp(c), up: stamp(c), data: to, log: [{ k: 'order', at: stamp(c), who: 'user' }], shots: [] }
      for (const { i, q } of each.values()) { if (i.stock != null) i.stock -= q; i.sold = (i.sold || 0) + q; await db.put('items', i) }
      d.room = (await roomOf(c, user, vendor, { deal: d.id, title: d.title, req: 'o' + d.id })).id; await db.put('deals', d); if (!first) await tell(c, 'v:' + vendor, `새 주문이에요. ${d.title}`, 'deal-' + d.id, 'deal'); ids.push(d.id)
    }
    if (!b.lines && cart) { cart.lines = cart.lines.filter(l => !Object.values(groups).flat().some(x => x.i.id === l.item && x.opt === (l.opt || ''))); await db.put('carts', cart) }
    return { ids, ...(first ? { pay: true } : {}) }
  }
  OPS.gigBuy = async (c, b) => { const user = member(c), set = await conf(), first = payType(set, 'gig'), i = await get('items', b.item), p = i.packs?.[int(b.pack, 2)], v = await get('vendors', i.vendor); need(await db.get('members', user), '먼저 이름과 휴대폰 번호를 적어 주세요.'); need(!i.off && p && shown(v), '고른 구성을 확인해 주세요.'); need(v.owner !== user, '내 서비스는 주문할 수 없어요.'); canPay(v, first); const t = clean(b.t, 1000); need(t.length > 9, '무엇이 필요한지 열 글자 이상 적어 주세요.'); const d = { id: newId(), type: 'gig', item: i.id, user, vendor: i.vendor, title: i.name, field: i.field, photo: i.photos[0], pack: p.n, days: p.d, fixes: p.f, price: p.p, first: p.p, fee: await feeOf(p.p), step: 0, state: first ? 'wait' : 'on', at: stamp(c), up: stamp(c), due: stamp(c) + p.d * DAY, data: { want: t }, log: [{ k: 'order', at: stamp(c), who: 'user' }], shots: [] }; i.sold = (i.sold || 0) + 1; await db.put('items', i); d.room = (await roomOf(c, user, i.vendor, { deal: d.id, title: i.name, req: 'o' + d.id })).id; await db.put('deals', d); await line(c, d.room, 'sys', `${p.n} 구성으로 주문했어요. ${won(p.p)}, ${p.d}일, 수정 ${p.f}번`); await line(c, d.room, 'user', t, pics(b.photos, 5)); if (!first) await tell(c, 'v:' + i.vendor, `새 주문이에요. ${i.name}`, 'deal-' + d.id, 'deal'); return { id: d.id, ...(first ? { pay: true } : {}) } }
  const openAt = (v, day, now) => { const h = { ...HOURS, ...v.hours }, w = new Date(day + 'T00:00:00Z').getUTCDay(); return h.off.includes(w) || h.days.includes(day) ? [] : TIMES.filter(t => t >= h.open && t < h.close && !h.rest.includes(t) && (day > dayOf(now) || t > new Date(now + KST).toISOString().slice(11, 16))) }
  const tookOf = async (v, day) => (await db.list('deals', { vendor: v.id, day })).filter(d => ['on', 'wait'].includes(d.state)).map(d => d.data.time)
  OPS.book = async (c, b) => {
    const user = member(c), v = await get('vendors', b.vendor), p = v.prices?.find(x => x.id === b.price); need(await db.get('members', user), '먼저 이름과 휴대폰 번호를 적어 주세요.'); need(shown(v) && !v.rest && p, '고른 시공을 확인해 주세요.'); const day = clean(b.day, 10), time = clean(b.time, 5), now = stamp(c); need(/^\d{4}-\d\d-\d\d$/.test(day) && day >= dayOf(now) && day <= dayOf(now + 90 * DAY), '날짜를 골라 주세요.'); need(openAt(v, day, now).includes(time), '예약할 수 있는 시간을 골라 주세요.')
    need((await tookOf(v, day)).filter(t => t === time).length < (v.seats || 1), '방금 다른 손님이 이 시간을 예약했어요. 다른 시간을 골라 주세요.', 409); await db.put('vendors', v) // 업체 줄을 함께 고쳐, 동시에 들어온 예약 하나는 다시 확인하게 한다
    const d = { id: newId(), type: 'book', user, vendor: v.id, title: `${v.name} ${p.n}`, field: p.field, photo: v.photo, price: p.p, first: p.p, fee: await feeOf(p.p), step: 0, state: 'on', at: now, up: now, day, data: { day, time, car: clean(b.car, 40), want: clean(b.t, 400) }, log: [{ k: 'order', at: now, who: 'user' }], shots: [] }; d.room = (await roomOf(c, user, v.id, { deal: d.id, title: d.title, req: 'o' + d.id })).id; await db.put('deals', d); await line(c, d.room, 'sys', `${day} ${time}에 예약을 넣었어요. ${p.n}, ${won(p.p)}`); if (d.data.want) await line(c, d.room, 'user', d.data.want); await tell(c, 'v:' + v.id, `새 예약이에요. ${day} ${time} ${p.n}`, 'deal-' + d.id, 'deal'); return { id: d.id }
  }
  OPS.slots = async (c, b) => { const v = await get('vendors', b.vendor), day = clean(b.day, 10); need(/^\d{4}-\d\d-\d\d$/.test(day), '날짜를 골라 주세요.'); const took = await tookOf(v, day); return openAt(v, day, stamp(c)).map(t => ({ t, full: took.filter(x => x === t).length >= (v.seats || 1) })) }

  // ---------- 글, 사진, 스크랩 ----------
  const postCard = async p => { const v = p.vendor ? await db.get('vendors', p.vendor) : null; return { ...p, user: undefined, tagi: undefined, by: p.vendor ? v?.name || '' : await nameOf(p.user), face: v?.photo || null, likes: p.likes || 0, comments: p.comments || 0 } }
  OPS.posts = async (c, b = {}) => { const w = {}; if (b.type) w.type = b.type; if (b.field) w.field = b.field; let l = (await db.list('posts', w, { n: 500 })).filter(p => !p.hide); if (b.region) l = l.filter(p => (p.region || '').startsWith(b.region)); if (b.size) l = l.filter(p => !p.size || p.size === b.size); if (b.q) { const q = clean(b.q, 30); l = l.filter(p => (p.title + p.t + (p.region || '') + (p.car || '')).includes(q)) } if (b.ids) l = l.filter(p => b.ids.includes(p.id)); if (b.mine) l = l.filter(p => p.user && p.user === c.uid); l.sort(b.sort === 'like' ? by(p => p.likes || 0, -1) : by(p => p.at, -1)); return Promise.all(l.slice(0, int(b.n, 200) || 60).map(postCard)) }
  OPS.post = async (c, b) => { const p = await get('posts', b.id); need(!p.hide || c.admin || p.user && p.user === c.uid, '가려진 글이에요.', 404); const [liked, talk, tags, v] = await Promise.all([c.uid ? db.get('likes', p.id + '-' + c.uid) : null, db.list('comments', { post: p.id }, { n: 200, asc: true }), Promise.all((p.tags || []).map(async t => ({ ...t, i: await db.get('items', t.item).then(async i => i && !i.off ? itemCard(i, await db.get('vendors', i.vendor)) : null) }))), p.vendor ? db.get('vendors', p.vendor) : null]); return { ...await postCard(p), liked: !!liked, talk: await Promise.all(talk.filter(x => !x.hide).map(async x => ({ ...x, own: x.user === c.uid, user: undefined, by: x.vendor ? (await db.get('vendors', x.vendor))?.name : await nameOf(x.user) }))), tags, v: v && card(v), own: p.vendor ? p.vendor === c.vid : !!c.uid && p.user === c.uid } }
  OPS.postSave = async (c, b) => {
    const type = K.posts?.find(x => x.id === b.type); need(type, '글 종류를 골라 주세요.'); const v = type.by === 'vendor' ? await live(c) : null; if (!v) need(await db.get('members', member(c)), '먼저 이름과 휴대폰 번호를 적어 주세요.'); const had = b.id ? await get('posts', b.id) : null; need(!had || (had.vendor ? had.vendor === c.vid : had.user === c.uid), '내 글만 고칠 수 있어요.', 403)
    if (!had) need((await db.list('posts', v ? { vendor: v.id } : { user: c.uid }, { n: 30 })).filter(p => stamp(c) - p.at < DAY).length < 30, '오늘 올릴 수 있는 글을 다 올렸어요.', 429)
    const tags = list(b.tags, 12).map(t => ({ item: clean(t.item, 24), x: frac(t.x), y: frac(t.y) })), p = { ...(had || { id: newId(), type: type.id, user: v ? '' : c.uid, vendor: v?.id || '', likes: 0, comments: 0, at: stamp(c) }), title: clean(b.title, 60), t: clean(b.t, 3000), photos: pics(b.photos, 10), field: clean(b.field, 20), region: clean(b.region || v?.region, 20), size: clean(b.size, 10), car: clean(b.car, 30), py: int(b.py, 300), price: int(b.price, 1e9), tags, tagi: [...new Set(tags.map(t => t.item))] }; need(p.title.length > 1, '제목을 적어 주세요.'); need(!type.photo || p.photos.length, '사진을 한 장 이상 올려 주세요.'); await db.put('posts', p); return { id: p.id }
  }
  OPS.like = async (c, b) => { const id = member(c), p = await get('posts', b.id), k = p.id + '-' + id, had = await db.get('likes', k); if (had) await db.del('likes', k); else await db.put('likes', { id: k, post: p.id, user: id, at: stamp(c) }); p.likes = Math.max(0, (p.likes || 0) + (had ? -1 : 1)); await db.put('posts', p); return { on: !had, n: p.likes } }
  OPS.scrap = async (c, b) => { const m = await get('members', member(c), '먼저 이름과 휴대폰 번호를 적어 주세요.'), id = clean(b.id, 24); m.scraps ||= []; const on = !m.scraps.includes(id); m.scraps = on ? [id, ...m.scraps].slice(0, 500) : m.scraps.filter(x => x !== id); await db.put('members', m); return { on, list: m.scraps } }
  OPS.comment = async (c, b) => { member(c); const p = await get('posts', b.id), t = clean(b.t, 500); need(t, '댓글을 적어 주세요.'); need((await db.list('comments', { user: c.uid }, { n: 10 })).filter(x => stamp(c) - x.at < 60000).length < 6, '댓글을 너무 빨리 쓰고 있어요. 잠시 뒤에 써 주세요.', 429); await db.put('comments', { id: newId(), post: p.id, user: c.uid, vendor: c.vid || '', t, at: stamp(c) }); p.comments = (p.comments || 0) + 1; await db.put('posts', p); if ((p.vendor || p.user) !== (c.vid || c.uid)) await tell(c, p.vendor ? 'v:' + p.vendor : 'u:' + p.user, `댓글이 달렸어요. ${t.slice(0, 30)}`, 'post-' + p.id); return OPS.post(c, { id: p.id }) }
  OPS.commentDel = async (c, b) => { const x = await get('comments', b.id), p = await get('posts', x.post); need(c.admin || x.user === c.uid, '내 댓글만 지울 수 있어요.', 403); await db.del('comments', x.id); p.comments = Math.max(0, (p.comments || 0) - 1); await db.put('posts', p); return c.admin ? true : OPS.post(c, { id: p.id }) }
  OPS.postDel = async (c, b) => { const p = await get('posts', b.id); need(c.admin || (p.vendor ? p.vendor === c.vid : p.user === c.uid), '내 글만 지울 수 있어요.', 403); await db.del('posts', p.id); return true }

  // ---------- 알림, 신고, 문의 ----------
  const box = c => c.admin ? 'admin' : c.vid ? 'v:' + c.vid : 'u:' + member(c)
  OPS.notes = async c => { const l = await db.list('notices', { to: box(c) }, { n: 60 }), out = l.map(n => ({ ...n })); for (const n of l) if (!n.seen) { n.seen = true; await db.put('notices', n) } return out }
  OPS.report = async (c, b) => { member(c); const why = clean(b.why, 300); need(why.length > 1, '이유를 적어 주세요.'); need((await db.list('reports', { user: c.uid }, { n: 20 })).filter(r => stamp(c) - r.at < DAY).length < 20, '오늘은 더 신고할 수 없어요.', 429); await db.put('reports', { id: newId(), user: c.uid, on: clean(b.on, 20), id2: clean(b.id, 80), n: clean(b.n, 60), why, state: 'new', at: stamp(c) }); await tell(c, 'admin', '신고가 들어왔어요. ' + why.slice(0, 30), 'reports', 'report'); return true }
  OPS.inquire = async (c, b) => { const who = box(c), t = clean(b.t, 1000); need(!c.admin, '손님과 업체만 쓸 수 있어요.'); need(t.length > 4, '무엇이 궁금한지 적어 주세요.'); need((await db.list('asks', { to: who }, { n: 20 })).filter(a => stamp(c) - a.at < DAY).length < 10, '오늘은 더 보낼 수 없어요. 답을 기다려 주세요.', 429); const a = { id: newId(), to: who, by: c.vid ? (await db.get('vendors', c.vid)).name : await nameOf(c.uid), t, photos: pics(b.photos, 5), state: 'new', at: stamp(c) }; await db.put('asks', a); await tell(c, 'admin', `${a.by}님이 문의했어요. ${t.slice(0, 30)}`, 'asks', 'ask'); return a }
  OPS.asks = async c => db.list('asks', c.admin ? {} : { to: box(c) }, { n: 200 })
  OPS.askReply = async (c, b) => { boss(c); const a = await get('asks', b.id), t = clean(b.t, 1000); need(t, '답을 적어 주세요.'); a.reply = t; a.state = 'done'; a.done = stamp(c); await db.put('asks', a); await tell(c, a.to, '문의에 답이 왔어요. ' + t.slice(0, 40), 'help', 'answer'); return a }
  OPS.board = async (c, b = {}) => { const l = await db.list('news', {}, { n: 100 }); return c.admin && b.all ? l : l.filter(n => !n.off && (n.to !== 'vendor' || c.vid)) }
  OPS.newsSave = async (c, b) => { boss(c); const had = b.id ? await get('news', b.id) : null, n = { ...(had || { id: newId(), at: stamp(c) }), title: clean(b.title, 80), t: clean(b.t, 4000), to: b.to === 'vendor' ? 'vendor' : 'all', off: !!b.off }; need(n.title && n.t, '제목과 내용을 적어 주세요.'); await db.put('news', n); return n }
  OPS.newsDel = async (c, b) => { boss(c); await db.del('news', String(b.id)); return true }

  // ---------- 수수료 청구. 앱에서 결제한 돈은 정산할 때 빼므로 직접 받은 거래만 모은다 ----------
  const direct = d => d.state === 'done' && !d.paid?.app
  OPS.fees = async (c, b = {}) => {
    const v = c.admin ? await get('vendors', b.vendor) : await seller(c), now = monthOf(stamp(c)), [bills, cur, set] = await Promise.all([db.list('bills', { vendor: v.id }, { n: 60 }), db.list('deals', { vendor: v.id, m: now }, { n: 1000 }), conf()]), L = cur.filter(direct)
    return { name: v.name, rate: set.fee, on: set.billing, bank: set.info?.bank || null, late: !!v.late, now: { m: now, n: L.length, won: sum(L, d => d.fee), gross: sum(L, d => d.price), list: L.map(d => ({ id: d.id, title: d.title, price: d.price, fee: d.fee, at: d.doneAt })) }, bills: bills.sort(by(x => x.m, -1)) }
  }
  OPS.billMonth = async (c, b) => { // 지난달 수수료 청구서. 업체와 달이 이름이라 여러 번 불러도 한 장이다
    boss(c); const m = clean(b.m, 7); need(/^\d{4}-\d\d$/.test(m) && m < monthOf(stamp(c)), '지난 달만 청구할 수 있어요.'); const set = await conf(); if (!set.billing) return { n: 0 }; const L = (await db.list('deals', { m, state: 'done' }, { n: 5000 })).filter(direct), by_ = {}; for (const d of L) (by_[d.vendor] ||= []).push(d); let n = 0
    for (const [vendor, l] of Object.entries(by_)) { const id = vendor + '-' + m, w = sum(l, d => d.fee); if (w <= 0 || await db.get('bills', id)) continue; await db.put('bills', { id, vendor, m, n: l.length, gross: sum(l, d => d.price), won: w, state: 'unpaid', at: stamp(c), until: dayOf(stamp(c) + 10 * DAY) }); await tell(c, 'v:' + vendor, `${+m.slice(5)}월 수수료 ${won(w)}이 나왔어요. ${dayOf(stamp(c) + 10 * DAY).slice(5).replace('-', '월 ')}일까지 보내 주세요.`, 'fees', 'bill'); n++ }
    return { n }
  }
  OPS.bills = async (c, b = {}) => { boss(c); const l = await db.list('bills', b.m ? { m: b.m } : {}, { n: 500 }); return Promise.all(l.map(async x => ({ ...x, name: (await db.get('vendors', x.vendor))?.name || '' }))) }
  OPS.billSet = async (c, b) => { boss(c); const x = await get('bills', b.id); need(['paid', 'unpaid', 'free'].includes(b.state), '상태를 확인해 주세요.'); x.state = b.state; x.paidAt = b.state === 'paid' ? stamp(c) : 0; await db.put('bills', x); await lateSet(c, x.vendor); if (b.state === 'paid') await tell(c, 'v:' + x.vendor, `${+x.m.slice(5)}월 수수료를 받았어요. 고마워요.`, 'fees'); return x }
  const lateSet = async (c, vendor) => { const set = await conf(), v = await db.get('vendors', vendor); if (!v) return; const today = dayOf(stamp(c)), on = !!set.lock && (await db.list('bills', { vendor, state: 'unpaid' })).some(x => x.until < today); if (!!v.late !== on) { v.late = on; await db.put('vendors', v); if (on) await tell(c, 'v:' + v.id, '밀린 수수료가 있어 새 요청을 받지 못해요. 수수료를 보내면 바로 풀려요.', 'fees', 'bill') } }

  // ---------- 운영자 ----------
  OPS.adm = async c => {
    boss(c); const now = stamp(c), since = now - 6 * DAY - (now + KST) % DAY, [waits, reqs, open, quotes, on, done, off, money, fee, members, okv, rd, dd, reports, fights, asks, bills, hot] = await Promise.all([db.count('vendors', { state: 'wait' }), db.count('requests', {}), db.count('requests', { state: 'open' }), db.count('quotes', {}), db.count('deals', { state: 'on' }), db.count('deals', { state: 'done' }), db.count('deals', { state: 'off' }), db.sum('deals', { state: 'done' }, 'price'), db.sum('deals', { state: 'done' }, 'fee'), db.count('members', {}), db.count('vendors', { state: 'ok' }), db.days('requests', since), db.days('deals', since), db.count('reports', { state: 'new' }), db.count('deals', { fighting: true }), db.count('asks', { state: 'new' }), db.sum('bills', { state: 'unpaid' }, 'won'), Promise.all(K.fields.map(async f => ({ n: f.n, c: await db.count('requests', { field: f.id }) + (K.shop || K.gig || K.flows.book ? await db.count('deals', { field: f.id, type: K.gig ? 'gig' : 'book' }) : 0) })))])
    return { conf: await conf(), waits, reqs, open, quotes, avg: reqs ? Math.round(quotes / reqs * 10) / 10 : 0, on, done, off, money, fee, members, vendors: okv, reports, fights, asks, unpaid: bills, days: [0, 1, 2, 3, 4, 5, 6].map(i => { const t = since + i * DAY, k = dayOf(t); return { t, r: rd[k] || 0, d: dd[k] || 0 } }), hot: hot.sort(by(x => x.c, -1)).slice(0, 6) }
  }
  OPS.admVendors = async (c, b = {}) => { boss(c); const l = (await db.list('vendors', b.state ? { state: b.state } : {}, { n: 1000 })).filter(v => !v.gone && (!b.q || (v.name + v.biz + v.region + (v.ceo || '')).includes(clean(b.q, 30)))); return l.sort(by(v => (v.state === 'wait' ? 1e15 : 0) + v.at, -1)).map(v => ({ ...card(v), biz: v.biz, ceo: v.ceo, phone: v.phone, address: v.address || '', mail: v.mail || '', paper: v.paper || null, late: !!v.late, nts: v.nts || null, openDay: v.openDay || '' })) }
  OPS.admMembers = async (c, b = {}) => { boss(c); const q = clean(b.q, 30), l = (await db.list('members', {}, { n: 1000 })).filter(m => !q || (m.name + m.phone + (m.email || '')).includes(q)); return l.slice(0, 200).map(m => ({ id: m.id, name: m.name, phone: m.phone, email: m.email || '', at: m.at, stop: !!m.stop, vid: m.vid || '' })) }
  OPS.admMember = async (c, b) => { boss(c); const m = await get('members', b.id), [r, d] = await Promise.all([db.list('requests', { user: m.id }, { n: 30 }), db.list('deals', { user: m.id }, { n: 30 })]); return { id: m.id, name: m.name, phone: m.phone, email: m.email || '', at: m.at, stop: !!m.stop, why: m.why || '', reqs: r.map(publicReq), deals: await Promise.all(d.map(x => dealCard(c, x))) } }
  OPS.memberSet = async (c, b) => { boss(c); const m = await get('members', b.id); m.stop = !!b.stop; m.why = clean(b.why, 200); await db.put('members', m); return true }
  OPS.admReqs = async (c, b = {}) => { boss(c); const l = await db.list('requests', b.state ? { state: b.state } : {}, { n: 100, ...(b.before ? { before: +b.before } : {}) }); return Promise.all(l.map(async r => ({ ...publicReq(r), by: await nameOf(r.user) }))) }
  OPS.admReports = async c => { boss(c); return db.list('reports', {}, { n: 200 }) }
  OPS.vendorSet = async (c, b) => { boss(c); const v = await get('vendors', b.id); need(['ok', 'stop', 'no'].includes(b.state), '상태를 확인해 주세요.'); v.state = b.state; v.why = clean(b.why, 200); if (b.state === 'ok') v.okAt ||= stamp(c); await db.put('vendors', v); await tell(c, 'v:' + v.id, { ok: '입점이 승인됐어요. 이제 요청을 받을 수 있어요.', stop: '활동이 멈췄어요. ' + v.why, no: '입점이 어려워요. ' + v.why }[b.state], '', 'vendor'); return true }
  // 수수료를 올리면 활동 중인 업체에 바로 알리고 30일 뒤부터 적용한다. 내리거나 업체가 아직 없으면 바로 적용한다
  const feeSet = async (c, s, fee) => {
    if (fee === s.fee) { delete s.feeNext; return } if (s.feeNext?.fee === fee) return
    const l = c.server && fee > s.fee ? (await db.list('vendors', { state: 'ok' }, { n: 1000 })).filter(v => !v.gone) : []; if (!l.length) { s.fee = fee; delete s.feeNext; return }
    s.feeNext = { fee, from: dayOf(stamp(c) + 30 * DAY) }; for (const v of l) await tell(c, 'v:' + v.id, `수수료가 ${s.feeNext.from}부터 ${s.fee}%에서 ${fee}%로 바뀌어요. 그 전에 정해진 거래에는 지금 수수료를 적용해요.`, 'fees', 'law')
  }
  // 국세청에 물은 결과. 문을 닫은 것으로 나오면 운영자에게 알린다
  OPS.ntsSet = async (c, b) => { sys(c); const v = await get('vendors', b.id), was = v.nts?.s; v.nts = b.nts; await db.put('vendors', v); if (v.state === 'ok' && b.nts.s !== '01' && was !== b.nts.s) await tell(c, 'admin', `${v.name} 업체가 국세청에서 ${{ '02': '휴업', '03': '폐업' }[b.nts.s] || '등록되지 않은 번호'}로 나와요. 확인해 주세요.`, 'vendors', 'vendor'); return v.nts }
  OPS.confSet = async (c, b) => {
    boss(c); const s = await conf(); if (b.fee !== undefined) await feeSet(c, s, Math.min(30, int(b.fee, 30))); if (b.quotes !== undefined) { s.quotes = int(b.quotes, 30); need(s.quotes >= 1, '견적은 한 개 이상 받아야 해요.') } if (b.hours !== undefined) { s.hours = int(b.hours, 720); need(s.hours >= 1, '시간을 확인해 주세요.') } if (b.auto !== undefined) { s.auto = int(b.auto, 60); need(s.auto === 0 || s.auto >= 3, '저절로 끝나는 날은 3일 이상으로 정해 주세요.') } if (b.notice !== undefined) s.notice = clean(b.notice, 80); if (b.off) s.off = list(b.off, 40).map(x => clean(x, 20))
    for (const k of ['billing', 'lock', 'mailCheck']) if (b[k] !== undefined) s[k] = !!b[k]; if (b.pay) { s.pay = { on: !!b.pay.on }; for (const t of K.pay || []) s.pay[t] = b.pay[t] !== false }
    if (b.info) { const i = b.info; s.info = { shop: clean(i.shop, 60), owner: clean(i.owner, 30), reg: String(i.reg || '').replace(/\D/g, '').slice(0, 10), mail: clean(i.mail, 40), phone: clean(i.phone, 20), address: clean(i.address, 150), email: clean(i.email, 100), bank: i.bank?.no ? { bank: clean(i.bank.bank, 20), no: clean(i.bank.no, 30), name: clean(i.bank.name, 30) } : null }; need(!s.info.reg || bizOk(s.info.reg), '사업자등록번호를 확인해 주세요.') }
    if (b.custom) s.custom = cleanCustom(b.custom); if (b.invite) s.invite = newId(); delete s.id; await db.put('conf', { ...s, id: 'main' }); return s
  }
  OPS.reportSet = async (c, b) => {
    boss(c); const r = await get('reports', b.id); r.state = 'done'; r.did = clean(b.did, 40); if (b.did === 'hide') { const why = clean(b.why, 100); need(WHY.hide.includes(why), '가리는 까닭을 골라 주세요.'); await hide(c, r.on, r.id2, true, why) } await db.put('reports', r); return true
  }
  const TABLE = { review: 'reviews', post: 'posts', comment: 'comments', item: 'items' }
  const hide = async (c, on, id, off, why) => { const t = TABLE[on], x = t && await db.get(t, id); if (!x) return; if (on === 'item') x.off = off; else { if (on === 'review' && !!x.hide !== off) await tally(x, off ? -1 : 1); x.hide = off; x.hideWhy = off ? why : '' } await db.put(t, x); const to = x.vendor && on !== 'review' ? 'v:' + x.vendor : x.user ? 'u:' + x.user : ''; if (off && to) await tell(c, to, `올린 내용이 가려졌어요. 이유: ${why}`, '', 'answer') }
  OPS.hide = async (c, b) => { boss(c); if (b.off) need(WHY.hide.includes(b.why), '가리는 까닭을 골라 주세요.'); await hide(c, clean(b.on, 20), String(b.id), !!b.off, b.why); return true }
  // 엑셀로 내려받을 줄
  OPS.export = async (c, b) => {
    const n = { n: 5000 }, F = id => K.fields.find(f => f.id === id)?.n || K.shop?.find(f => f.id === id)?.n || '', T = { wait: '결제 전', on: '진행 중', done: '끝남', off: '취소' }, D = t => t ? new Date(t + KST).toISOString().slice(0, 16).replace('T', ' ') : ''
    if (b.what === 'deals') { if (!c.admin) await seller(c); const l = await db.list('deals', { ...(c.admin ? {} : { vendor: c.vid }), ...(b.m ? { m: clean(b.m, 7) } : {}) }, n); return { name: '거래', head: ['거래 번호', '시작', '끝남', '상태', '종류', '내용', '업체', '손님', '금액', '배송비', '수수료', '결제', '돌려준 금액'], rows: await Promise.all(l.filter(d => c.admin || d.state !== 'wait').map(async d => [d.id, D(d.at), D(d.doneAt), T[d.state], F(d.field), d.title, (await db.get('vendors', d.vendor))?.name || '', await nameOf(d.user), d.price, d.ship || 0, d.fee, d.paid ? { card: '카드', kakao: '카카오페이', naver: '네이버페이', bank: '무통장입금', phone: '휴대폰' }[d.paid.way] || d.paid.way : '직접', d.paid?.back || 0])) } }
    boss(c); if (b.what === 'vendors') { const l = await OPS.admVendors(c); return { name: '업체', head: ['상호', '대표', '사업자번호', '전화', '주소', '지역', '상태', '별점', '후기', '끝난 거래', '신청한 날'], rows: l.map(v => [v.name, v.ceo || '', v.biz || '', v.phone || '', v.address, v.region, { wait: '승인 대기', ok: '활동', stop: '멈춤', no: '거절' }[v.state], v.stars, v.reviews, v.done, D(v.at)]) } }
    if (b.what === 'members') { const l = await db.list('members', {}, n); return { name: '회원', head: ['이름', '휴대폰', '이메일', '가입한 날', '상태'], rows: l.map(m => [m.name, m.phone, m.email || '', D(m.at), m.stop ? '멈춤' : '활동']) } }
    if (b.what === 'bills') { const l = await OPS.bills(c); return { name: '수수료', head: ['달', '업체', '거래 수', '거래 금액', '수수료', '상태', '기한'], rows: l.map(x => [x.m, x.name, x.n, x.gross, x.won, { paid: '받음', unpaid: '아직', free: '받지 않음' }[x.state], x.until]) } } need(false, '내려받을 내용을 골라 주세요.')
  }

  // ---------- 하루 한 번. 끝내지 않은 것들을 정리한다 ----------
  OPS.tick = async c => {
    sys(c); const now = stamp(c), set = await conf(), out = { over: 0, auto: 0, gone: 0, nag: 0, bills: 0 }
    for (const r of await db.list('requests', { state: 'open' }, { n: 500, asc: true })) { if (r.until > now) continue; const q = await quotesOf(r.id); if (q.length && now - r.until < 7 * DAY) { if (!r.told) { r.told = true; await db.put('requests', r); await tell(c, 'u:' + r.user, `${r.title} 견적이 ${q.length}개 모였어요. 마음에 드는 곳을 골라 주세요.`, 'req-' + r.id, 'quote') } continue } r.state = 'closed'; await db.put('requests', r); out.over++; if (!q.length) await tell(c, 'u:' + r.user, `${r.title} 요청에 견적이 오지 않아 닫았어요. 내용을 조금 바꿔 다시 올려 보세요.`, 'req-' + r.id, 'quote') }
    for (const d of await db.list('deals', { state: 'on' }, { n: 1000, asc: true })) { if (d.fight) continue; const f = flowOf(d), s = f[d.step], idle = now - (d.up || d.at); if (!d.ask && s?.by === 'user' && d.step === f.length - 1 && set.auto && idle >= set.auto * DAY) { await OPS.next({ ...c, sys: true }, { id: d.id, k: s.k, as: 'user' }); out.auto++; continue } if (idle > 2 * DAY && (!d.nag || now - d.nag > 3 * DAY)) { d.nag = now; await db.put('deals', d); await tell(c, (d.ask ? 'user' : s.by) === 'user' ? 'u:' + d.user : 'v:' + d.vendor, `${d.title}. 답을 기다리고 있어요. 확인해 주세요.`, 'deal-' + d.id, 'nag'); out.nag++ } }
    for (const d of await db.list('deals', { state: 'wait' }, { n: 500, asc: true })) if (!['bank', 'asked'].includes(d.pay?.state) && now - d.at > 2 * DAY || now - d.at > 14 * DAY) { await OPS.payGone({ ...c, sys: true }, { id: d.id }); out.gone++ }
    const day = dayOf(now); if (+day.slice(8) <= 3) { const p = new Date(Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 2, 1)).toISOString().slice(0, 7); out.bills = (await OPS.billMonth({ ...c, sys: true }, { m: p })).n } for (const x of await db.list('bills', { state: 'unpaid' }, { n: 500 })) if (x.until < day) await lateSet(c, x.vendor)
    if (set.feeNext && set.feeNext.from <= day) { const s = await db.get('conf', 'main'); if (s?.feeNext) { s.fee = s.feeNext.fee; delete s.feeNext; await db.put('conf', s) } } return out
  }

  return async (c, op, b = {}) => { need(typeof op === 'string' && Object.hasOwn(OPS, op), '없는 기능이에요.', 404); return structuredClone(await OPS[op](c, b || {})) }
}

// 앞에서 고른 답에 따라 물을지 말지
export const whenOk = (s, a) => !s.when || (Array.isArray(a[s.when.k]) ? a[s.when.k].includes(s.when.is) : a[s.when.k] === s.when.is)

// ---------- 사장이 꾸민 값. 화면에 글자로만 들어가고, 모르는 자리는 버린다 ----------
const HEX = /^#[0-9a-f]{6}$/i
const q1 = s => ({ k: clean(s.k, 20).replace(/[^a-z0-9_]/gi, ''), q: clean(s.q, 60), ...(s.hint !== undefined ? { hint: clean(s.hint, 120) } : {}), ...(s.opts ? { opts: list(s.opts, 30).map(x => clean(x, 40)).filter(Boolean) } : {}), ...(s.off ? { off: true } : {}), ...(s.mine ? { mine: true, t: ['pick', 'many', 'text', 'area'].includes(s.t) ? s.t : 'text', must: !!s.must, only: list(s.only, 40).map(x => clean(x, 20)) } : {}) })
export function cleanCustom(u = {}) {
  const link = v => { const s = clean(v, 300); return /^https:\/\/[^\s"'<>]+$/.test(s) ? s : '' }, o = {}
  if (u.name) o.name = clean(u.name, 20); if (u.color && HEX.test(u.color)) o.color = u.color.toLowerCase(); if (u.logo) o.logo = pics([u.logo], 1)[0] || null; if (u.icon) o.icon = pics([u.icon], 1)[0] || null
  if (u.desc !== undefined) o.desc = clean(u.desc, 160); if (u.line !== undefined) o.line = clean(u.line, 80); if (u.sub !== undefined) o.sub = clean(u.sub, 80); if (u.cover) o.cover = pics([u.cover], 1)[0] || null; if (u.cta !== undefined) o.cta = clean(u.cta, 20)
  if (u.fields) o.fields = list(u.fields, 40).map(f => ({ id: clean(f.id, 20).replace(/[^a-z0-9]/gi, ''), n: clean(f.n, 20), ...(f.off ? { off: true } : {}), ...(f.pic ? { pic: clean(f.pic, 20).replace(/[^a-z0-9_]/gi, '') } : {}), ...(f.photo ? { photo: pics([f.photo], 1)[0] } : {}), ...(f.mine ? { mine: true } : {}) })).filter(f => f.id && f.n)
  if (u.shop) o.shop = list(u.shop, 40).map(f => ({ id: clean(f.id, 20).replace(/[^a-z0-9]/gi, ''), n: clean(f.n, 20), ...(f.off ? { off: true } : {}), ...(f.pic ? { pic: clean(f.pic, 20).replace(/[^a-z0-9_]/gi, '') } : {}), ...(f.photo ? { photo: pics([f.photo], 1)[0] } : {}), ...(f.mine ? { mine: true } : {}) })).filter(f => f.id && f.n)
  if (u.form) o.form = list(u.form, 40).map(q1).filter(s => s.k); if (u.quote) o.quote = list(u.quote, 12).map(q1).filter(s => s.k); if (u.regions) o.regions = [...new Set(list(u.regions, 300).map(x => clean(x, 20)).filter(Boolean))]; if (u.sizes) o.sizes = list(u.sizes, 20).map(x => clean(x, 10)).filter(Boolean)
  if (u.w) { o.w = {}; for (const [k, v] of Object.entries(u.w).slice(0, 20)) if (/^[a-z]+$/.test(k) && clean(v, 20)) o.w[k] = clean(v, 20) } if (u.faq) o.faq = list(u.faq, 40).map(x => [clean(x[0], 80), clean(x[1], 600)]).filter(x => x[0] && x[1]); if (u.guide) o.guide = list(u.guide, 20).map(x => [clean(x[0], 60), clean(x[1], 3000), typeof x[2] === 'string' ? clean(x[2], 40) : pics([x[2]].filter(Boolean), 1)[0] || '']).filter(x => x[0] && x[1])
  if (u.banners) o.banners = list(u.banners, 10).map(x => ({ t: clean(x.t, 60), s: clean(x.s, 80), photo: pics([x.photo].filter(Boolean), 1)[0] || null, url: link(x.url), bg: HEX.test(x.bg || '') ? x.bg : '' })).filter(x => x.t || x.photo); if (u.hide) o.hide = list(u.hide, 20).map(x => clean(x, 20)); if (u.links) o.links = { kakao: link(u.links.kakao), insta: link(u.links.insta), blog: link(u.links.blog) }
  return o
}
// 기본 설정에 사장이 꾸민 값을 얹는다. 없애면 안 되는 질문(fix)은 끌 수 없다
export function shape(K0, u) {
  if (!u) return K0; const K = { ...K0, w: { ...K0.w, ...u.w }, mine: u }
  const merge = (base, mine) => { if (!mine) return base; const by = new Map(base.map(f => [f.id, f])), out = mine.map(f => by.has(f.id) ? { ...by.get(f.id), n: f.n, ...(f.pic ? { pic: f.pic } : {}), ...(f.photo ? { photo: f.photo } : {}), off: !!f.off } : { id: f.id, n: f.n, pic: f.pic || 'form', ...(f.photo ? { photo: f.photo } : {}), mine: true, off: !!f.off }), seen = new Set(mine.map(f => f.id)); return [...out, ...base.filter(f => !seen.has(f.id))].filter(f => !f.off) }
  K.fields = merge(K0.fields, u.fields); if (!K.fields.length) K.fields = K0.fields; if (K0.shop) K.shop = merge(K0.shop, u.shop)
  const forms = (base, mine) => { if (!mine) return base; const by = new Map(base.map(s => [s.k, s])), out = [], seen = new Set(); for (const s of mine) { const b = by.get(s.k); seen.add(s.k); if (b) { if (s.off && !b.fix) continue; out.push({ ...b, q: s.q || b.q, ...(s.hint !== undefined ? { hint: s.hint } : {}), ...(s.opts?.length && b.opts && !b.keep ? { opts: s.opts } : {}) }) } else if (s.mine && s.q && !s.off && (!['pick', 'many'].includes(s.t) || s.opts?.length)) out.push({ k: s.k, t: s.t, q: s.q, hint: s.hint, opts: s.opts, must: s.must, ...(s.only?.length ? { only: s.only } : {}), mine: true, max: 300 }) } return [...out, ...base.filter(s => !seen.has(s.k))] }
  K.form = forms(K0.form, u.form); K.quote = forms(K0.quote, u.quote); if (u.regions?.length) K.regions = u.regions; if (u.sizes?.length && K0.sizes) { K.sizes = u.sizes; K.form = K.form.map(s => s.k === 'size' ? { ...s, opts: u.sizes } : s) }
  for (const k of ['name', 'line', 'sub', 'color', 'logo', 'icon', 'cover', 'cta', 'desc', 'faq', 'guide', 'banners', 'hide', 'links']) if (u[k] !== undefined && (u[k] || ['sub', 'desc'].includes(k))) K[k] = u[k]
  return K
}

// 기억 장치에만 두는 저장소. 서버(hub/store.mjs)는 같은 일을 표로 한다
export const has = (x, w) => { for (const a in w) { const b = w[a]; if (Array.isArray(b) ? !b.every(y => x[a]?.includes(y)) : a === 'fighting' ? !!x.fight !== b : a === 'day' ? (x.day ?? x.data?.day) !== b : x[a] !== b) return false } return true }
export const memory = (init = {}, save = () => {}) => {
  const T = init, t = n => T[n] ||= {}, all = (n, w = {}) => Object.values(t(n)).filter(x => has(x, w))
  return {
    raw: T, async get(n, id) { const v = t(n)[id]; return v ? structuredClone(v) : null },
    async list(n, w = {}, { n: max = 500, before, asc } = {}) { return all(n, w).filter(x => !before || x.at < before).sort((a, b) => ((b.at || 0) - (a.at || 0)) * (asc ? -1 : 1)).slice(0, max).map(x => structuredClone(x)) },
    async put(n, v) { t(n)[v.id] = structuredClone(v); save(n, v.id); return v }, async del(n, id) { delete t(n)[id]; save(n, id) },
    async count(n, w = {}) { return all(n, w).length }, async sum(n, w, f) { return sum(all(n, w), x => +x[f] || 0) }, async days(n, since) { const o = {}; for (const x of all(n)) if (x.at >= since) { const k = dayOf(x.at); o[k] = (o[k] || 0) + 1 } return o }
  }
}
