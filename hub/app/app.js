// 뼈대: 길 찾기, 누르기, 적기, 자료 얻기. 화면은 call()과 ask()로만 자료를 얻고 바꾼다.
// 실제 플랫폼(LIVE)은 서버에 물어보고, 견본은 이 기기 안의 예시 자료로 같은 엔진(core.js)을 돌린다.
import { KINDS } from './kinds.js'
import { shape } from './core.js'
import { $, $$, e, morph, toast, sheet, shut, shrink, act, last as box1, hush, LIVE, paint } from './ui.js'
import * as User from './user.js'
import * as Home from './home.js'
import * as More from './more.js'
import * as Desk from './desk.js'
import * as Boss from './boss.js'
import * as Live from './live.js'
import * as Place from './place.js'

export const S = { id: '', K: null, role: 'user', vid: 'vme', boot: null, D: {}, tops: {}, path: '', dirty: true, who: null, live: LIVE }
let run, busy = false, Demo = null, Local = null
// 견본에서만 예시 자료를 부른다. 두 파일이 이 파일을 다시 부르므로 다 읽은 뒤에 연결한다
const ready = LIVE ? Promise.resolve() : Promise.all([import('./demo.js'), import('./local.js')]).then(([d, l]) => { Demo = d; Local = l; Object.assign(acts, d.acts) })
export async function open(id, fresh) { S.id = id; if (LIVE) { S.K = shape(KINDS[id], LIVE.custom); return } run = await Local.open(id, fresh, S, Demo); reshape() }
// 사장이 꾸민 값은 저장하자마자 화면에 얹는다
export const reshape = u => { if (LIVE && u !== undefined) LIVE.custom = u; S.K = shape(KINDS[S.id], LIVE ? LIVE.custom : Local.custom(S.id)); paint(S.K) }
export const who = () => S.role === 'admin' ? { admin: true, uid: LIVE ? '' : 'adm' } : S.role === 'vendor' ? { vid: S.vid, uid: 'owner' } : { uid: 'me' }
export const as = (c, op, b) => run(c, op, b)
export class Stop extends Error { constructor(m, code) { super(m); this.code = code } }
const get = (op, b, c) => LIVE ? Live.send(op, b, S.role) : run(c || who(), op, b)
// 로그인하기 전에 고른 사진은 적던 칸에 들고 있다가, 보낼 때 올린다
const lift = async v => { if (!v || typeof v !== 'object') return; if (typeof v.src === 'string' && v.src.startsWith('data:')) v.src = (await get('pic', { src: v.src })).src; else for (const k in v) await lift(v[k]) }
export async function call(op, b, c) { S.dirty = true; try { if (LIVE && op !== 'pic' && !op.startsWith('look')) await lift(b); return await get(op, b, c) } catch (x) { if (!x.code) console.error(x); if (LIVE && x.code === 401 && S.role !== 'admin') { S.again = true; Live.login(); throw new Stop(x.message, 401) } toast(x.code ? x.message : '잠시 문제가 생겼어요. 다시 해 주세요.', true); throw new Stop(x.message, x.code) } }
export const ask = (op, b) => get(op, b)

// ---------- 적는 칸 ----------
export const D = k => S.D[S.id + '.' + k] ||= {}
export const drop = k => { delete S.D[S.id + '.' + k] }
const put = (path, v) => { const [k, ...r] = path.split('.'); let o = D(k); while (r.length > 1) o = o[r[0]] ||= {}, r.shift(); o[r[0]] = v }
document.addEventListener('input', x => { const t = x.target.closest('[data-in]'); if (!t) return; const v = t.type === 'checkbox' ? t.checked : t.value; put(t.dataset.in, v); if (t.dataset.live) acts[t.dataset.live]?.(t, v) })
document.addEventListener('change', async x => {
  const t = x.target; if (t.matches('select[data-in]')) { put(t.dataset.in, t.value); if (t.dataset.go) draw() }
  if (S.K?.steps && t.dataset.in?.startsWith('ask.')) draw()
  if (t.matches('input[type=file][data-pics]')) {
    const files = [...t.files].slice(0, 10); t.value = ''; if (!files.length) return; const [k, ...f0] = t.dataset.pics.split('.'), path = f0.length ? f0 : ['photos'], many = t.multiple, lab = t.closest('label'); let o = D(k); while (path.length > 1) o = o[path[0]] ||= {}, path.shift(); const f = path[0]
    lab?.classList.add('wait'); try { for (const f1 of files) { let p = await shrink(f1, LIVE ? 1600 : 1100); if (LIVE && (S.who?.me || S.role === 'admin' || t.dataset.paper)) p = { src: (await get('pic', { src: p.src, paper: !!t.dataset.paper })).src, ...(t.dataset.paper ? { see: p.src } : {}) }; o[f] = many ? [...(o[f] || []), p].slice(0, 10) : [p] } } catch (er) { if (LIVE && er.code === 401) Live.login(); else toast(er.message, true) } lab?.classList.remove('wait'); redraw()
  }
})
document.addEventListener('submit', x => { const n = x.target.dataset.submit; if (n === 'no') return; x.preventDefault(); if (n) press(n, x.target) })
document.addEventListener('click', x => { const b = x.target.closest('[data-do]'); if (!b) { if (x.target.id === 'sheet') shut(); return } if (b.tagName === 'A') x.preventDefault(); press(b.dataset.do, b, x) })
document.addEventListener('keydown', x => { if (x.key === 'Escape') shut(); if ((x.key === 'Enter' || x.key === ' ') && x.target.matches?.('[role=button][data-do]')) { x.preventDefault(); press(x.target.dataset.do, x.target, x) } })
const free = new Set(['go', 'back', 'shut', 'pick', 'many', 'tab', 'role'])
export async function press(n, el, ev) {
  if (busy && !free.has(n)) return; const f = acts[n]; if (!f) return; let a; try { a = el.dataset.a ? JSON.parse(el.dataset.a) : undefined } catch { a = undefined }
  if (!free.has(n)) { busy = true; if (el.matches?.('button')) el.classList.add('wait') }
  try { await f(el, a, ev) } catch (x) { if (x instanceof Stop) { if (x.code === 401 && S.again) { S.again = false; S.retry = () => press(n, el, ev) } } else { console.error(x); toast(x.code ? x.message : '잠시 문제가 생겼어요. 다시 해 주세요.', true) } }
  finally { if (!free.has(n)) { busy = false; el.classList?.remove('wait') } }
}
export const idle = () => !busy && !$('#sheet').classList.contains('on')

// ---------- 길. 견본은 #플랫폼-화면, 실제 플랫폼은 #화면(손님) #v-화면(업체) #adm-화면(운영자) ----------
const ROLE = { v: 'vendor', adm: 'admin' }, HEAD = { user: '', vendor: 'v', admin: 'adm' }, HOME = { user: 'home', vendor: 'inbox', admin: 'board' }
export const at = (...p) => '#' + [LIVE ? HEAD[S.role] : S.id, ...p].filter(x => x !== undefined && x !== '').join('-')
export const go = (...p) => { const h = at(...p); if (location.hash === h) draw(true); else location.hash = h }
export const link = (p, inner, c = '', more = '') => `<a href="${at(...[].concat(p))}" class="${c}" ${more}>${inner}</a>`
const hist = []
export const acts = {
  go: (_, a) => go(...[].concat(a)), shut: () => shut(),
  back: () => { shut(); hist.pop(); const p = hist.pop(); location.hash = p && p !== location.hash ? p : at(HOME[S.role]) },
  role: (_, r) => { hush(); S.role = r; drop('chat'); if (!LIVE && r === 'vendor' && !S.vid) S.vid = 'vme'; S.boot = null; go(HOME[r]) },
  pick: (el, [path, v]) => { const [k, ...r] = path.split('.'), o = D(k), f = r.at(-1); let t = o; for (const x of r.slice(0, -1)) t = t[x] ||= {}; t[f] = t[f] === v && el.dataset.off ? undefined : v; redraw() },
  many: (_, [k, v]) => { const a = D('ask').a ||= {}, l = a[k] ||= []; a[k] = l.includes(v) ? l.filter(x => x !== v) : [...l, v]; draw() },
  has: (_, [path, v]) => { const [k, ...r] = path.split('.'), f = r.pop(); let o = D(k); for (const x of r) o = o[x] ||= {}; const l = o[f] ||= []; o[f] = l.includes(v) ? l.filter(x => x !== v) : [...l, v]; redraw() },
  unpic: (_, [k, i]) => { const [d, ...r] = k.split('.'), f = r.pop() || 'photos'; let o = D(d); for (const x of r) o = o[x] ||= {}; o[f].splice(i, 1); redraw() }
}
export const redraw = () => { if (box1.redo) box1.redo(); return draw() }
export const reg = o => Object.assign(acts, o)
reg(User.acts); reg(Home.acts); reg(More.acts); reg(Desk.acts); reg(Boss.acts); reg(Live.acts); reg(Place.acts)
const SCREENS = { user: { ...User.screens, ...Home.screens, ...More.screens }, vendor: { ...Desk.screens, ...More.shared }, admin: { ...Boss.screens, ...More.shared } }

// ---------- 그리기 ----------
let turn = 0, last = ''
const route = () => { let p = decodeURIComponent(location.hash.slice(1)).split('-'); if (!LIVE) return p; const r = ROLE[p[0]]; if (r) p = p.slice(1); if (S.role !== (r || 'user')) { S.role = r || 'user'; S.boot = null } return [LIVE.kind, ...p] }
export async function draw(top) {
  const me = ++turn, app = $('#app'), [id, s0, ...rest] = route(), h = location.hash; let scr = s0, arg = rest
  if (!KINDS[id]) { S.id = ''; document.title = '웹플랫폼 여섯 개'; document.body.className = 'lobby'; paint(null); app.innerHTML = Home.lobby(KINDS, S.nosave); $('#bar').innerHTML = ''; return scrollTo(0, 0) }
  if (S.id !== id) { Demo?.stop(); await open(id); S.boot = null; if (me !== turn) return }
  if (['chat'].includes(scr)) arg = [arg.join('-')] // 대화방 이름에는 - 가 들어 있다
  if (!LIVE) await Local.vendorOf(S, D)
  const K = S.K, role = S.role; let out
  try { if (LIVE && !S.who) await Live.hello(); if (!S.boot || S.dirty || !LIVE) { S.boot = await ask('boot'); S.dirty = false; if (!LIVE) S.boot.conf.custom = Local.custom(id) || null; if (LIVE && S.boot.conf.custom !== undefined && JSON.stringify(S.boot.conf.custom) !== JSON.stringify(LIVE.custom ?? null)) reshape(S.boot.conf.custom) } if (me !== turn) return; const F = SCREENS[role], f = Object.hasOwn(F, scr || '') ? F[scr] : F[scr = HOME[role]]; out = await f(...arg) }
  catch (x) { if (!x.code) console.error(x); out = x.code === 401 && LIVE ? Live.gate(role) : { title: '열 수 없어요', back: true, html: `<div class="empty"><p class="b">${e(x.code ? x.message : '화면을 여는 중에 문제가 생겼어요.')}</p><button class="btn ghost" ${act('back')}>돌아가기</button></div>` } }
  if (me !== turn) return
  S.path = scr; document.title = `${out.title ? out.title + ', ' : ''}${K.name}`; document.body.className = `k-${id} r-${role} m-${K.mode}${LIVE ? ' live' : ''}`
  $('#bar').innerHTML = LIVE ? Live.bar(role) : await Demo.bar(role); if (me !== turn) return
  const n = document.createElement('div'); n.id = 'app'; n.innerHTML = role === 'user' ? User.shell(out, scr) : Desk.shell(out, scr, role)
  const moved = last !== h + role; if (moved) { S.tops[last] = scrollY; app.innerHTML = ''; hist.push(h || at('home')); if (hist.length > 40) hist.shift() }
  morph(app, n); if (moved) { scrollTo(0, top ? 0 : S.tops[h + role] && hist.at(-3) === h ? S.tops[h + role] : 0); last = h + role; for (const x of $$('.sideb nav .on,.nav .on', app)) x.parentElement.scrollLeft = x.offsetLeft - x.parentElement.offsetLeft - 60 }
  out.after?.(); if (Demo) Demo.wake(); else Live.seen(scr)
}
addEventListener('hashchange', () => { shut(); ready.then(() => draw()) })
setInterval(() => { for (const t of $$('[data-until]')) { const m = +t.dataset.until - Date.now(); t.textContent = m > 0 ? new Date(m).toISOString().slice(11, 19).replace(/^(\d\d)/, () => String(Math.floor(m / 36e5)).padStart(2, '0')) : '끝났어요' } }, 1000)
// 꾸미기 화면 옆의 미리 보기. 같은 주소의 운영자 화면이 보낸 값만 받는다
if (LIVE?.look) { addEventListener('message', x => { if (x.origin !== location.origin || !x.data?.look) return; reshape(x.data.look); S.boot && (S.boot.conf.custom = x.data.look); draw() }); parent !== window && parent.postMessage({ ready: 1 }, location.origin) }
// 견본: 새 판이 올라와도 적던 내용을 잃지 않는다
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ D: JSON.parse(JSON.stringify(S.D, (k, v) => k === 'src' && String(v).length > 2e5 ? undefined : v)), role: S.role, vid: S.vid }))
const start = d => { if (d?.D) S.D = d.D; if (d?.role) S.role = d.role; if (d?.vid) S.vid = d.vid; if (LIVE) { Live.draft(); paint(shape(KINDS[LIVE.kind], LIVE.custom)); if (LIVE.go && !location.hash) history.replaceState(null, '', '#' + LIVE.go) } ready.then(() => LIVE?.so && Live.hand()).then(() => draw()).then(() => LIVE?.so && Live.arrive()) }
if (hot?.ready) hot.ready(start); else start(hot?.data)
