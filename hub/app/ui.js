// 화면을 그리는 데 쓰는 작은 도구들. 값은 모두 e() 를 거쳐 글자로만 들어간다.
// 실제 플랫폼이면 서버가 화면에 적어 준 값이 있고(hub/page.mjs), 견본이면 없다
export const LIVE = (() => { try { return JSON.parse(document.getElementById('hub')?.textContent || 'null') } catch { return null } })()
if (LIVE) { const q = new URLSearchParams(location.search); LIVE.invite = q.get('invite') || ''; LIVE.look = q.has('look'); LIVE.so = q.get('so') || ''; if (LIVE.so) { q.delete('so'); history.replaceState(null, '', location.pathname + (q.size ? '?' + q : '') + location.hash) } }
const BASE = LIVE?.asset || window.HUB_BASE || '' // 우리가 넣어 둔 그림이 있는 곳
export const asset = s => typeof s === 'string' && s.startsWith('img/') ? BASE + s : s
export const e = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
export const $ = (s, r = document) => r.querySelector(s)
export const $$ = (s, r = document) => [...r.querySelectorAll(s)]
export const num = n => Number(n || 0).toLocaleString('ko-KR')
export const won = n => num(n) + '원'
export const man = n => { n = Number(n || 0); if (n >= 1e8) return (n / 1e8).toFixed(1).replace('.0', '') + '억'; return n >= 1e4 ? num(Math.round(n / 1e3) / 10).replace('.0', '') + '만' : num(n) }
export const ago = t => { const m = (Date.now() - t) / 6e4; return m < 1 ? '방금' : m < 60 ? Math.floor(m) + '분 전' : m < 1440 ? Math.floor(m / 60) + '시간 전' : m < 43200 ? Math.floor(m / 1440) + '일 전' : new Date(t).toLocaleDateString('ko-KR') }
export const left = t => { const s = Math.max(0, Math.floor((t - Date.now()) / 1000)); return s ? `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor(s % 3600 / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` : '끝났어요' }
export const day = t => { const d = new Date(t); return `${d.getMonth() + 1}월 ${d.getDate()}일` }
export const clock = t => new Date(t).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' })
const I = {
  home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', star: 'M12 4l2.5 5.2 5.7.8-4.1 4 1 5.6-5.1-2.7-5.1 2.7 1-5.6-4.1-4 5.7-.8z', doc: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5', me: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4.500 20.500c1-4 4-5.500 7.500-5.500s6.500 1.500 7.500 5.500', chat: 'M4 5h16v11h-9l-5 4v-4H4z', more: 'M5 12h.01M12 12h.01M19 12h.01', find: 'M11 18a7 7 0 100-14 7 7 0 000 14zM16.500 16.500L21 21', bag: 'M5 8h14l1 13H4zM9 8V6a3 3 0 016 0v2', tool: 'M5 4h13.500v4.500H5zM18.500 6H21v5.500h-9V14M10.500 14h3v6.500h-3z', mark: 'M6 3h12v18l-6-5-6 5z', car: 'M3 16v-4l3-6h12l3 6v4M3 16h18M3 16v3h3v-3M18 16v3h3v-3M7 12h10', won: 'M4 7l3.500 11L12 8l4.500 10L20 7M3 12h18', map: 'M12 21s7-6.500 7-12a7 7 0 10-14 0c0 5.500 7 12 7 12zM12 11.500a2.500 2.500 0 100-5 2.500 2.500 0 000 5z', bell: 'M6 17V11a6 6 0 0112 0v6l2 2H4zM10 21h4', plus: 'M12 5v14M5 12h14', back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', down: 'M5 9l7 7 7-7', x: 'M6 6l12 12M18 6L6 18', check: 'M5 12.500l4.500 4.500L19 7', cam: 'M4 8h4l1.500-3h5L16 8h4v11H4zM12 16.500a3.500 3.500 0 100-7 3.500 3.500 0 000 7z', heart: 'M12 20S4 15 4 9.500A4.300 4.300 0 0112 7a4.300 4.300 0 018 2.500C20 15 12 20 12 20z', phone: 'M6 3h4l2 5-3 2a12 12 0 005 5l2-3 5 2v4a2 2 0 01-2 2A17 17 0 014 5a2 2 0 012-2z', cart: 'M3 4h3l2.500 11h10L21 7H7M9 20h.01M17 20h.01', shop: 'M4 9l1.500-5h13L20 9M4 9v11h16V9M4 9h16M9 20v-6h6v6', flag: 'M5 21V4h12l-2 4 2 4H5', set: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 9.500a2.500 2.500 0 100-5 2.500 2.500 0 000 5zM8 19.500a2.500 2.500 0 100-5 2.500 2.500 0 000 5z', out: 'M10 4H5v16h5M14 8l5 4-5 4M19 12H9', pen: 'M4 20l1-5L16 4l4 4L9 19z', send: 'M4 12l16-8-5 16-3-7z', undo: 'M9 7L4 12l5 5M4 12h10a5 5 0 010 10h-2'
}
for (const k in I) I[k] = I[k].replace(/(\d)\.(\d)00/g, '$1.$2')
export const ic = (n, s = 22, w = 1.8) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${n === 'more' ? 3.4 : w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${I[n] || I.more}"/></svg>`
const FL = {
  home: '<path d="M12.7 3.6a1.1 1.1 0 00-1.4 0L4 9.600a1.500 1.500 0 00-.5 1.100V19a1.500 1.500 0 001.500 1.500h3.700V15a1 1 0 011-1h4.600a1 1 0 011 1v5.500H19a1.500 1.500 0 001.500-1.500v-8.300a1.500 1.500 0 00-.5-1.100z"/>',
  star: '<path d="M12 3.200l2.700 5.600 6.100.9-4.400 4.300 1 6.100-5.400-2.900-5.400 2.900 1-6.100-4.400-4.300 6.100-.9z"/>', doc: '<path fill-rule="evenodd" d="M6.500 3h11A1.500 1.500 0 0119 4.500v15a1.500 1.500 0 01-1.500 1.500h-11A1.500 1.500 0 015 19.500v-15A1.500 1.500 0 016.500 3zM8.500 8a.9.9 0 000 1.800h7a.9.9 0 000-1.800zm0 4.200a.9.9 0 000 1.800H13a.9.9 0 000-1.800z"/>',
  me: '<circle cx="12" cy="8" r="4.300"/><path d="M12 13.800c-4.300 0-7.600 2.300-8.200 5.500-.2 1 .5 1.700 1.500 1.700h13.400c1 0 1.700-.7 1.500-1.700-.6-3.200-3.900-5.500-8.200-5.500z"/>', chat: '<path d="M12 3.500c-5 0-9 3.300-9 7.500 0 2.500 1.400 4.600 3.500 6l-.8 3.200c-.1.500.4.9.8.6l3.900-2.500c.5.1 1 .1 1.600.1 5 0 9-3.300 9-7.400S17 3.500 12 3.500z"/>',
  more: '<circle cx="5" cy="12" r="2.200"/><circle cx="12" cy="12" r="2.200"/><circle cx="19" cy="12" r="2.200"/>', bag: '<path fill-rule="evenodd" d="M8 7V6.500a4 4 0 018 0V7h2.200a1 1 0 011 .9l1 11.900a1.100 1.100 0 01-1.100 1.200H4.900a1.100 1.100 0 01-1.100-1.200l1-11.900a1 1 0 011-.9zm1.800 0h4.400v-.5a2.200 2.200 0 00-4.400 0z"/>', mark: '<path d="M6.500 3h11A1.500 1.500 0 0119 4.500V20a1 1 0 01-1.600.8L12 16.700l-5.400 4.100A1 1 0 015 20V4.500A1.500 1.500 0 016.500 3z"/>',
  car: '<path fill-rule="evenodd" d="M6.200 5h11.600a1.500 1.500 0 011.400 1l1.700 4.600c.7.400 1.100 1.100 1.100 1.900V19a1 1 0 01-1 1h-1.500a1 1 0 01-1-1v-1.500h-13V19a1 1 0 01-1 1H3a1 1 0 01-1-1v-6.500c0-.8.4-1.500 1.100-1.900L4.800 6a1.500 1.500 0 011.400-1zm.6 1.900l-1.200 3.300h12.800l-1.200-3.300zM6 12.800a1.300 1.300 0 100 2.600 1.300 1.300 0 000-2.600zm12 0a1.300 1.300 0 100 2.600 1.300 1.300 0 000-2.600z"/>', map: '<path fill-rule="evenodd" d="M12 2.500A7.500 7.500 0 004.500 10c0 5.300 5.600 10.200 6.900 11.200a1 1 0 001.200 0c1.300-1 6.900-5.900 6.900-11.200A7.500 7.500 0 0012 2.500zm0 4.700a2.800 2.800 0 110 5.600 2.800 2.800 0 010-5.600z"/>',
  tool: '<path d="M14 3h4.500A1.500 1.500 0 0120 4.500v3A1.500 1.500 0 0118.500 9H12v2.200h.5a1 1 0 011 1V20a1.500 1.500 0 01-3 0v-7.800a1 1 0 011-1H10.200V8.200a1 1 0 011-1h.300V6.300H5.500A1.500 1.500 0 014 4.800V4.500A1.500 1.500 0 015.500 3z"/>'
}
for (const k in FL) FL[k] = FL[k].replace(/(\d?\.\d)00/g, '$1')
export const icf = (n, s = 24) => FL[n] ? `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${FL[n]}</svg>` : ic(n, s, 2.6)
export const pic = (n, c = '') => `<img class="pic3 ${c}" src="${BASE}img/i/${e(n)}.webp" alt="" loading="lazy" decoding="async">`
const HUE = ['#EAF1FF #2F5FD0', '#FDEFE6 #B4531B', '#E8F6EF #1C7A50', '#F3EDFF #6A45C9', '#FFF3D1 #8A6100', '#FCE9EE #B83A5E', '#E5F5F7 #12747F']
export const mono = (n, c = '') => { let h = 0; for (const x of String(n)) h = (h * 31 + x.charCodeAt(0)) >>> 0; const [b, f] = HUE[h % HUE.length].split(' '); return `<span class="mono ${c}" style="background:${b};color:${f}" aria-hidden="true">${e(String(n || '?').trim()[0])}</span>` }
export const src = p => e(asset(p?.see || p?.src || (typeof p === 'string' ? p : ''))) // 사진 주소
export const im = (p, alt = '', c = '') => src(p) ? `<img src="${src(p)}" alt="${e(alt)}" loading="lazy" decoding="async"${c ? ` class="${c}"` : ''}>` : `<span class="noimg ${c}" aria-hidden="true">${ic('cam', 20)}</span>`
export const stars = (n, c = 0) => n ? `<span class="stars" aria-label="별점 ${n}점"><svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${I.star}"/></svg><b>${Number(n).toFixed(1)}</b>${c ? `<span>(${num(c)})</span>` : ''}</span>` : '<span class="mut">후기 없음</span>'
export const marks = p => `<div class="mk">${im(p)}${p.marks?.length ? `<svg viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">${p.marks.map(m => `<polyline points="${m.map(a => `${Math.round(a[0] * 1000)},${Math.round(a[1] * 1000)}`).join(' ')}"/>`).join('')}</svg>` : ''}</div>`
export const empty = (t, s = '', btn = '') => `<div class="empty"><p class="b">${t}</p>${s ? `<p>${s}</p>` : ''}${btn}</div>`
export const act = (name, a) => `data-do="${name}"${a === undefined ? '' : ` data-a="${e(JSON.stringify(a))}"`}`
// 바뀐 곳만 고친다. 누르던 칸과 스크롤, 사진이 그대로 남는다
export function morph(a, b) {
  if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName || a.dataset?.key !== b.dataset?.key) { a.replaceWith(b); return }
  if (a.nodeType !== 1) { if (a.data !== b.data) a.data = b.data; return }
  for (const x of [...a.attributes]) if (!b.hasAttribute(x.name) && x.name !== 'open') a.removeAttribute(x.name)
  for (const x of b.attributes) if (a.getAttribute(x.name) !== x.value) a.setAttribute(x.name, x.value)
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(a.nodeName)) { if (a.type !== 'file' && a !== document.activeElement) { if (a.type === 'checkbox' || a.type === 'radio') a.checked = b.checked; else if (a.nodeName === 'SELECT') { morphKids(a, b); a.value = b.value; return } else if (a.value !== b.value) a.value = b.value } if (a.nodeName !== 'SELECT') return }
  morphKids(a, b)
}
function morphKids(a, b) { const A = [...a.childNodes], B = [...b.childNodes]; B.forEach((y, i) => A[i] ? morph(A[i], y) : a.appendChild(y)); A.slice(B.length).forEach(x => x.remove()) }
let tt; export function toast(t, bad) { const d = $('#toast'); d.textContent = t; d.className = 'on' + (bad ? ' bad' : ''); clearTimeout(tt); tt = setTimeout(() => d.className = '', bad ? 4200 : 2600) }
export const last = { redo: null }
export const hush = () => { $('#toast').className = '' }
export function sheet(html, redo) { const d = $('#sheet'); last.redo = redo || null; d.innerHTML = `<div class="shbox" role="dialog" aria-modal="true"><button type="button" class="shx" aria-label="닫기" data-do="shut">${ic('x')}</button>${html}</div>`; d.classList.add('on'); document.documentElement.classList.add('lock'); $('input,textarea,select,button:not(.shx)', d)?.focus({ preventScroll: true }) }
export function shut() { last.redo = null; $('#sheet').classList.remove('on'); $('#sheet').innerHTML = ''; document.documentElement.classList.remove('lock') }
// 사진은 기기에서 먼저 줄인다
export const shrink = (f, max = 1100) => new Promise((ok, no) => { const u = URL.createObjectURL(f), i = new Image(); i.onload = () => { const k = Math.min(1, max / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); let s = c.toDataURL('image/webp', .74); if (!s.startsWith('data:image/webp')) s = c.toDataURL('image/jpeg', .76); ok({ src: s }) }; i.onerror = () => no(Error('이 사진은 열 수 없어요. JPG나 PNG로 올려 주세요.')); i.src = u })
// 자동차. 3D로 만든 그림 위에 판마다 누를 수 있는 자리를 얹는다. 네 방향을 돌려 본다
import { CAR } from './carmap.js'
export const VIEWS = [['앞, 왼쪽', 'F', 0, ' 왼쪽'], ['뒤, 왼쪽', 'R', 0, ' 왼쪽'], ['뒤, 오른쪽', 'R', 1, ' 오른쪽'], ['앞, 오른쪽', 'F', 1, ' 오른쪽']]
const PN = { 1: '앞 범퍼', 2: '보닛', 3: '지붕', 4: '트렁크', 5: '뒤 범퍼', 6: '앞 휀다', 7: '앞문', 8: '뒷문', 9: '뒤 휀다' }
const nameOf = (id, v) => PN[id] + (id > 5 ? VIEWS[v][3] : '')
export const PANELS = [...[1, 2, 3, 4, 5].map(i => PN[i]), ...[' 왼쪽', ' 오른쪽'].flatMap(s => [6, 7, 8, 9].map(i => PN[i] + s))]
const seenIn = (n, v) => Object.keys(CAR[VIEWS[v][1]]).some(id => nameOf(id, v) === n)
export function carPick(sel, live = true, view = 0) {
  if (!live) view = [0, 1, 2, 3].map(v => [sel.filter(n => seenIn(n, v)).length, -v]).sort((a, b) => b[0] - a[0] || b[1] - a[1])[0][1] * -1
  const [t, k, f] = VIEWS[view], M = CAR[k]
  return `<div class="cp${live ? '' : ' still'}"><div class="cpi${f ? ' fl' : ''}" data-key="v${view}"><img src="${BASE}img/car/${k}.webp" alt="" width="900" height="560">${Object.keys(M).filter(id => sel.includes(nameOf(id, view))).map(id => `<img class="hit" src="${BASE}img/car/${k}${id}.webp" alt="" data-key="${k}${id}">`).join('')}${live ? `<svg viewBox="0 0 900 560" role="group" aria-label="다친 곳 고르기">${Object.entries(M).map(([id, d]) => { const n = nameOf(id, view); return `<path class="pn" d="${d}" tabindex="0" role="button" aria-pressed="${sel.includes(n)}" aria-label="${n}" data-do="many" data-a="${e(JSON.stringify(['panel', n]))}"/>` }).join('')}</svg>` : ''}</div>${live ? `<div class="turn"><button type="button" aria-label="차 돌리기, 반대로" ${act('turn', -1)}>${ic('back', 18)}</button><span aria-live="polite">${t}</span><button type="button" aria-label="차 돌리기" ${act('turn', 1)}>${ic('next', 18)}</button></div>` : ''}</div>`
}

// 사장이 고른 색을 단추와 글자에 얹는다. 흰 바탕에서 읽기 어려운 밝은 색이면 글자 색만 더 진하게 쓴다
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), lum = c => { const [r, g, b] = c.map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b }, con = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05) }, hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')
export function paint(K) {
  const st = document.documentElement.style, k = ['--c', '--on', '--t', '--ti', '--up']; let box = document.getElementById('paint'); if (!box) { box = document.createElement('style'); box.id = 'paint'; document.head.append(box) }
  if (!K?.color) { box.textContent = ''; return } const c = rgb(K.color), W = [255, 255, 255], on = con(c, W) >= 3 ? '#fff' : '#17181a'; let t = c; while (con(t, W) < 4.6) t = t.map(v => v * .92)
  box.textContent = `body[class]{--c:${K.color};--on:${on};--t:${hex(t)};--ti:${hex(c.map(v => v + (255 - v) * .9))};--up:${hex(t)}}`
}
// 가까운 순. 견본은 지어낸 거리로, 실제 플랫폼은 지역 이름으로 견준다
export const nearBy = (a, b) => (a.km ?? a.gap * 1e3) - (b.km ?? b.gap * 1e3)
