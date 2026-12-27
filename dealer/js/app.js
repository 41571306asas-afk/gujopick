// Ties data, screens and the 3D hall together. Every screen is a hash address, so links and the back button work.
import { openStore, demoStore } from './store.js'
import { DEMO } from './config.js'
import { TYPES, compose } from './presets.js'
import { EMPTY_SHOP, visible, hallCars, modelOf, title, uid } from './schema.js'
import * as shop from './shop.js'
import * as admin from './admin.js'
const { $, $$, esc } = shop, root = document.documentElement, calm = matchMedia('(prefers-reduced-motion:reduce)').matches
const app = globalThis.dealer = { store: null, cars: [], shop: { ...EMPTY_SHOP }, leads: [], room: null, toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(e.t); e.t = setTimeout(() => e.classList.remove('on'), 3200) } }
let built = '', back = 0, came = '', shown = []

// ---------- 3D hall ----------
const vis = (e, o) => { e.style.setProperty('--o', o.toFixed(3)); e.style.visibility = o > .01 ? 'visible' : 'hidden' }, sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x) }
function overlay(s, wk) { const N = shown.length, w = 1 - sm(0, .3, wk); vis($('#cover'), (1 - sm(.04, .2, s)) * w); vis($('#demo'), (1 - sm(.04, .2, s)) * w); vis($('#exit'), sm(N + 1.7, N + 2.05, s) * w); vis($('#ruler'), sm(1.5, 1.9, s) * (1 - sm(N + 1.5, N + 1.8, s)) * w); $('#ruler').style.setProperty('--x', Math.min(1, Math.max(0, (s - 1.5) / N))); $$('#infos article').forEach((e, i) => vis(e, (1 - sm(.2, .34, Math.abs(s - 2 - i))) * w)); $$('#ticks button').forEach((e, i) => e.classList.toggle('on', Math.abs(s - 2 - i) < .5)) }
function flat(why) { document.body.classList.add('no3d'); $('#hallNote').textContent = why || ''; $('#load').hidden = true; $('#goIn').hidden = true }
async function raise() {
  shown = hallCars(app.cars); const sig = JSON.stringify([app.shop.sign, shown.map(c => [c.id, c.show, modelOf(c.show.model).photo ? shop.pic(c).slice(-90) : ''])]); shop.infos(shown); $('#show').style.setProperty('--n', shown.length); $$('.stop').forEach(e => e.remove())
  if (!shown.length) { built = ''; return flat('') } if (sig === built) return; built = sig
  try {
    const { Showroom, VIEWS } = await import('./hall.js'); if (!app.room) { app.room = new Showroom($('#gl'), $('#show'), $('#show .pin'), { frame: overlay, touch: () => mark(-1), lost: () => flat('그래픽 메모리가 부족해 3D 전시관을 끄고 매물만 보여드립니다.') }); $('#views').innerHTML = VIEWS.map((v, i) => `<button data-v="${i}">${v[0]}</button>`).join('') }
    document.body.classList.remove('no3d'); $('#load').hidden = false; $('#goIn').hidden = false; $('#goIn').disabled = true; try { await Promise.race([document.fonts.load('40px "Archivo Black"', 'Ghost 296'), new Promise(r => setTimeout(r, 2500))]) } catch {}
    if (!await app.room.build(shown.map(c => ({ ...c, photo: shop.pic(c) })), app.shop.sign || app.shop.name, p => $('#load').style.setProperty('--p', p))) return
    shown.forEach((_, i) => { const e = document.createElement('i'); e.className = 'stop'; e.style.setProperty('--k', (2 + i) / app.room.end); $('#show').append(e) }); $('#load').hidden = true; $('#goIn').disabled = false; document.body.classList.add('lit'); if (/^#\/(hall|spin)/.test(location.hash)) route()
  } catch (e) { console.warn(e); flat('이 기기에서는 3D 전시관을 열 수 없어 매물만 보여드립니다.') }
}
const mark = i => $$('#views button').forEach((b, j) => b.classList.toggle('on', i === j))
function walk(i) { const c = shown[i]; if (!c) return; if (modelOf(c.show.model).photo) return location.hash = '#/car/' + c.id; if (!app.room?.enter(i)) return app.toast('3D 전시관을 아직 준비하고 있습니다.'); $('#wNote').textContent = modelOf(c.show.model).cover ? '천을 씌운 모습입니다. 실차 사진은 매물 상세에서 확인하세요.' : '연출용 3D 모델입니다. 휠, 옵션, 차량 상태는 실차 사진으로 확인하세요.'; $('#wName').textContent = title(c); $('#wGo').href = '#/car/' + c.id; $('#walk').hidden = false; document.body.classList.add('walking'); mark(0); app.at = i }
function unwalk() { if (!document.body.classList.contains('walking')) return; $('#walk').hidden = true; document.body.classList.remove('walking'); const i = app.at; app.room.leave(); if (document.body.dataset.view === 'home') scrollTo(0, app.room.toY(2 + i)); app.room.scrolled() }

// ---------- scrolling ----------
let ride = 0; const halt = () => { ride++; root.classList.remove('ride') }
function glide(y, ms = 900) { halt(); const id = ride, y0 = scrollY, t0 = performance.now(); if (calm) return scrollTo(0, y); root.classList.add('ride'); (function f(t) { if (id !== ride) return; const k = Math.min(1, Math.max(0, (t - t0) / ms)); scrollTo(0, y0 + (y - y0) * (k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2)); if (k < 1) requestAnimationFrame(f); else root.classList.remove('ride') })(t0) }
for (const e of ['wheel', 'touchstart', 'keydown']) addEventListener(e, halt, { passive: true })
addEventListener('scroll', () => app.room?.scrolled(), { passive: true }); addEventListener('resize', () => app.room?.layout())

// ---------- addresses ----------
let first = true
function route() {
  if (location.hash.startsWith('#/type/')) { const t = location.hash.slice(7); history.replaceState(null, '', '#/'); if (DEMO && TYPES.some(x => x.id === t) && t !== app.type) return pick(t) }
  const [, a = '', b = '', c = ''] = location.hash.split('/'), was = document.body.dataset.view, view = a === 'car' ? 'detail' : a === 'admin' ? 'admin' : 'home'
  if (was === 'home' && view !== 'home' && !document.body.classList.contains('walking')) back = scrollY; if (document.body.classList.contains('walking') && a !== 'spin') unwalk()
  document.body.dataset.view = view; for (const id of ['home', 'detail', 'admin']) $('#' + id).hidden = id !== view; app.room?.rest(view === 'home'); $('#nav').classList.remove('open'); $('#menuBtn').setAttribute('aria-expanded', false); $$('#nav a').forEach(e => e.classList.toggle('on', e.getAttribute('href') === '#/' + a))
  if (view === 'detail') { shop.detail(app.cars.find(x => x.id === b && visible(x)), app.shop, document.body.classList.contains('no3d') && app.room ? -1 : hallCars(app.cars).findIndex(x => x.id === b), DEMO); scrollTo(0, 0) } else if (view === 'admin') { admin.render(b, c); scrollTo(0, 0) }
  else { app.room?.layout(); if (a === 'list' || a === 'visit') { const y = $('#' + a).getBoundingClientRect().top + scrollY; was === 'home' && !first && Math.abs(y - scrollY) < innerHeight * 2.5 ? glide(y) : scrollTo(0, y) } else if (a === 'hall') { if (app.room?.st.ready) glide(app.room.toY(2), was === 'home' ? 6200 : 1) } else if (a === 'spin') { const i = shown.findIndex(x => x.id === b); if (i >= 0 && app.room?.st.ready) { scrollTo(0, app.room.toY(2 + i)); walk(i) } } else if (was !== 'home') scrollTo(0, back) }
  first = false
}
addEventListener('hashchange', route)

// ---------- taps ----------
document.addEventListener('click', async e => {
  const b = e.target.closest('button,a'); if (!b) return; const d = b.dataset
  if (b.href?.startsWith('data:')) { // browsers refuse to open data: addresses in a tab, so a file added in the demo opens as a blob
    e.preventDefault(); const [h, x] = b.href.split(','), u = URL.createObjectURL(new Blob([Uint8Array.from(atob(x), c => c.charCodeAt(0))], { type: h.slice(5).split(';')[0] })), w = open(u, '_blank'); if (!w) app.toast('이 화면에서는 새 창을 열 수 없습니다.'); return setTimeout(() => URL.revokeObjectURL(u), 6e4)
  }
  if (b.matches('#nav a,.name,#goList') && b.getAttribute('href') === location.hash) { e.preventDefault(); route() } if (b.className === 'name' && document.body.dataset.view === 'home') setTimeout(() => glide(0))
  if (b.id === 'menuBtn') b.setAttribute('aria-expanded', $('#nav').classList.toggle('open')); else if (b.id === 'goIn') glide(app.room.toY(2), 6200)
  else if (b.closest('#ticks')) glide(app.room.toY(2 + +d.i), 900 + 300 * Math.abs(+d.i + 2 - app.room.st.ss)); else if (b.closest('#infos') && d.i) { scrollTo(0, app.room.toY(2 + +d.i)); walk(+d.i) }
  else if (b.id === 'spin') { came = location.hash; location.hash = '#/spin/' + hallCars(app.cars)[+d.i].id } else if (b.id === 'back') { if (came) { const h = came; came = ''; location.hash = h } else { unwalk(); if (location.hash.startsWith('#/spin')) history.replaceState(null, '', '#/') } }
  else if (d.v) { app.room.view(+d.v); mark(+d.v) } else if (b.id === 'prev' || b.id === 'next') { const d = b.id === 'next' ? 1 : shown.length - 1; let i = app.at; do i = (i + d) % shown.length; while (modelOf(shown[i].show.model).photo && i !== app.at); walk(i) }
  else if (d.p) { const c = app.cars.find(x => '#/car/' + x.id === location.hash); $('#big').src = shop.pic(c, +d.p); $$('.thumbs button').forEach(x => x.classList.toggle('on', x === b)) } else if (b.id === 'toAsk') { $('#ask').scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'center' }); $('#askName').focus({ preventScroll: true }) }
  else if (d.type) pick(d.type); else if (b.id === 'reset') { app.store.reset(); app.toast('이 유형을 처음 상태로 되돌렸습니다.'); if (document.body.dataset.view === 'admin') route() }
  else if (b.id === 'clear') { $('#filter').reset(); shop.list(app.cars) }
})
addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('walking')) $('#back').click() })
for (const k of ['input', 'change']) $('#filter').addEventListener(k, () => shop.list(app.cars)); $('#filter').addEventListener('submit', e => e.preventDefault())
$('#detail').addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target, c = app.cars.find(x => '#/car/' + x.id === location.hash), out = $('#askMsgOut'), v = new FormData(f), b = $('button', f); b.disabled = true; out.textContent = '보내는 중입니다.'
  try { const id = uid(); await app.store.save('leads', id, { id, carId: c.id, car: `${title(c)} (${c.plate})`, name: v.get('name').trim(), phone: v.get('phone').trim(), msg: v.get('msg').trim(), at: Date.now(), done: false }); f.reset(); out.innerHTML = DEMO ? '체험판 문의함에 담았습니다. <a href="#/admin/leads">관리 화면에서 보기</a>' : '신청을 보냈습니다. 매장에서 연락드립니다.' } catch { out.textContent = `보내지 못했습니다. ${app.shop.phone || '매장'}로 전화해 주세요.` } b.disabled = false
})

// ---------- start ----------
const later = (f, ms) => { let t; return () => { clearTimeout(t); t = setTimeout(f, ms) } }, lift = later(() => { if (document.body.dataset.view === 'home') raise() }, 60)
let off = []
function connect() {
  off.forEach(f => f?.()); off = []; app.cars = []; app.leads = []; const live = app.store
  const bad = () => { if (live === app.store && !app.cars.length) { $('#none').hidden = false; $('#none p').textContent = '매물을 불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.'; $('#clear').hidden = true } }
  const fresh = k => { if (live !== app.store) return; if (k === 'shop' || k === 'cars') { shop.shopView(app.shop); shop.filters(app.cars.filter(visible)); shop.list(app.cars); const n = app.cars.filter(visible).length; $('#goList').textContent = n ? `매물 ${n}대 보기` : '매물 보기'; $('#exitN').textContent = `전체 매물 ${n}대`; lift() } const v = document.body.dataset.view; if (v === 'admin') admin.refresh(); else if (v === 'detail' && !$('#ask')?.contains(document.activeElement) && !$('#askMsgOut')?.textContent) { const y = scrollY; route(); scrollTo(0, y) } }
  off.push(live.watch('shop', L => { app.shop = { ...EMPTY_SHOP, ...(L.find(x => x.id === 'main') || {}) }; fresh('shop') }, bad), live.watch('cars', L => { app.cars = L; fresh('cars') }, bad)); if (live.canEdit) off.push(live.watch('leads', L => { app.leads = L; fresh('leads') }))
}
// demo: another kind of dealer. The screen stays where it is, only the shop changes.
function pick(type) {
  if (type === app.type) return; if (document.body.classList.contains('walking')) unwalk(); app.type = type; app.store = demoStore(type, compose); $('#filter').reset(); connect(); $$('[data-type]').forEach(b => { b.classList.toggle('on', b.dataset.type === type); b.setAttribute('aria-pressed', b.dataset.type === type) })
  const v = document.body.dataset.view; if (v === 'home') { halt(); scrollTo(0, 0) } else if (v === 'detail') location.hash = '#/list'; else route()
}
async function start() {
  admin.setup(app); $('#demo').hidden = !DEMO; app.demo = DEMO
  if (DEMO) { const want = /^#\/type\/(\w+)/.exec(location.hash)?.[1]; $('#types').innerHTML = TYPES.map(t => `<button data-type="${t.id}">${t.label}</button>`).join(''); pick(TYPES.some(t => t.id === want) ? want : TYPES[0].id); if (want) history.replaceState(null, '', '#/') }
  else { app.store = await openStore(); connect() }
  $('#toAdmin').hidden = !app.store.canEdit; if (app.store.offline) $('#mark').textContent = '저장소에 연결하지 못해 예시 매물을 보여드립니다. 여기서는 저장되지 않습니다.'
  if (location.hash.length > 2) route(); app.started = true
}
addEventListener('hashchange', () => lift()); start()
