// 지역 고르기. 1 시·도 → 2 시·군·구. 지역을 고르는 모든 칸(요청, 업체 지역, 일하러 갈 곳, 목록 거르기, 운영자 설정)이 이것 하나를 쓴다.
// 고른 값은 예전 그대로 '서울 강남구' 같은 글자다. 시·도 전체를 고르면 '서울'만 남는다.
import { S, D, draw, redraw } from './app.js'
import { KINDS } from './kinds.js'
import { groups, covers } from './regions.js'
import { $, e, ic, act, morph, sheet, shut, toast } from './ui.js'

const MAX = 40
const slot = path => { const [k, ...r] = path.split('.'), f = r.pop(); let o = D(k); for (const x of r) o = o[x] ||= {}; return [o, f] }
const val = path => { const [o, f] = slot(path); return o[f] }
const put = (path, v) => { const [o, f] = slot(path); o[f] = v }
// 운영자가 자기 플랫폼의 지역을 정할 때는 전국에서, 나머지는 운영자가 남긴 지역에서 고른다
const pool = path => groups(path.startsWith('look.') ? KINDS[S.id].regions : S.K.regions)
const whole = (all, r) => all.some(([g, l]) => g === r && l.length > 1)
const name = (all, r) => whole(all, r) ? r + ' 전체' : r

// m: one 한 곳, see 목록 거르기(전체도 고를 수 있다), many 여러 곳
function body(path, m) {
  const all = pool(path), v = val(path), on = m === 'many' ? v || [] : v ? [v] : [], open = D('pl')[path], lone = all.length === 1 && all[0][1].length > 1
  let g = open ?? (m === 'many' ? '' : String(v || '').split(' ')[0]); if (!whole(all, g)) g = lone ? all[0][0] : ''
  const l = g ? all.find(x => x[0] === g)[1] : [], has = a => on.includes(a), any = a => on.filter(x => covers(a, x)), mine = on.length === 1 && m !== 'many' ? on[0] : '', head = g || mine.split(' ')[0]
  const cell = (t, o, a, more = '', c = '') => `<button type="button" class="${[o ? 'on' : '', c].join(' ').trim()}" aria-pressed="${!!o}" ${a}>${e(t)}${more}</button>`
  const set = r => act('plSet', [path, m, r]), into = r => act('plIn', [path, r])
  const top = all.some(x => x[1].length > 1) ? `<div class="plh"><button type="button" class="${g ? '' : 'now'}"${lone ? ' disabled' : ''} ${into('')}><i>1</i><span>${e(head || '시·도')}</span></button>${ic('next', 16, 2.2)}<button type="button" class="${g ? 'now' : ''}"${g || mine.includes(' ') ? '' : ' disabled'} ${into(head)}><i>2</i><span>${e(mine && (!g || covers(g, mine)) ? mine.split(' ').slice(1).join(' ') || '전체' : '시·군·구')}</span></button></div>` : ''
  const one = () => `${m === 'see' ? cell('모든 지역', !v, set(''), '', 'w') : ''}${all.map(([n, x]) => { const k = any(n), few = x.length < 2; return cell(few ? x[0] : n, k.length, few ? set(x[0]) : into(n), m === 'many' && k.length && !few && !(has(n) && n.length > 2) ? `<em>${has(n) ? '전체' : k.length}</em>` : '') }).join('')}`
  const two = () => `${m !== 'one' || l.includes(g) ? cell(g + ' 전체', has(g), set(g), '', 'w') : ''}${l.filter(r => r !== g).map(r => cell(r.slice(g.length + 1), has(r) || m === 'many' && has(g), set(r))).join('')}`
  return `<div class="pl">${top}<div class="plg ${g ? 'in' : 'out'}" data-key="${e(g || '-')}" role="group" aria-label="${g ? e(g) + ' 시·군·구' : '시·도'}">${g ? two() : one()}</div></div>`
}
const foot = (path, m) => { const n = m === 'many' ? (val(path) || []).length : 0; return m === 'many' ? `<button type="button" class="btn" ${act('shut')}>${n ? `${n}곳 선택 완료` : '완료'}</button>` : '' }
const box = (path, m) => `<div class="plw" data-m="${m}">${body(path, m)}${foot(path, m)}</div>`
const repaint = (path, m) => { const w = $('#sheet .plw'); if (!w) return; const n = document.createElement('div'); n.innerHTML = box(path, m); morph(w, n.firstChild) }
const aim = r => (r?.querySelector('.plg .on') || r?.querySelector('.plg button'))?.focus({ preventScroll: true })

// 눌러서 여는 칸. 질문 하나만 있는 화면에서는 placeIn 으로 바로 펼쳐 보인다
export const placeBtn = (path, v, m = 'one', id = '', lab = '') => { const all = pool(path); return `<button type="button" class="plb${v ? '' : ' blank'}"${id ? ` id="${id}" aria-labelledby="${id}-l ${id}"` : ''}${lab ? ` aria-label="${e(lab)}, ${e(v ? name(all, v) : '모든 지역')}"` : ''} aria-haspopup="dialog" ${act('plOpen', [path, m])}>${e(v ? name(all, v) : m === 'see' ? '모든 지역' : '지역 고르기')}</button>` }
export const placeIn = path => body(path, 'one')
export const areaPick = (path, on = [], lab = '일하러 갈 수 있는 곳', hint = '고르지 않으면 모든 지역의 요청이 와요.') => { const all = pool(path); return `<div class="fd"><span class="lb">${e(lab)}</span><span class="hint">${e(hint)}</span>${on.length ? `<div class="chips">${on.map(r => `<button type="button" class="chip on" aria-label="${e(name(all, r))} 빼기" ${act('has', [path, r])}>${e(name(all, r))}${ic('x', 14)}</button>`).join('')}</div>` : ''}<button type="button" class="plb blank" aria-haspopup="dialog" ${act('plOpen', [path, 'many'])}>${on.length ? '지역 더 고르기' : '지역 고르기'}</button></div>` }
// 걸러 보기에서 시·군·구까지 골랐는데 아무것도 없으면 시·도 전체로 넓혀 준다
export const wider = (path, v) => v?.includes(' ') ? `<button type="button" class="btn ghost" ${act('plSet', [path, 'see', v.split(' ')[0]])}>${e(v.split(' ')[0])} 전체 보기</button>` : ''

export const acts = {
  plOpen: (_, [path, m]) => { delete D('pl')[path]; sheet(`<h2>지역 고르기</h2>${box(path, m)}`, () => repaint(path, m)); aim($('#sheet')) },
  plIn: async (el, [path, g]) => { D('pl')[path] = g; const s = el.closest('#sheet'); if (s) { repaint(path, s.querySelector('.plw').dataset.m); return aim(s) } const w = el.closest('main'); await draw(); aim(w?.isConnected ? w : $('#app')) },
  plSet: (_, [path, m, r]) => {
    if (m !== 'many') { put(path, r); delete D('pl')[path]; if ($('#sheet .plw')) shut(); return redraw() }
    const all = pool(path), g = r.split(' ')[0], l = all.find(x => x[0] === g)?.[1] || [r], on = val(path) || []; let n
    if (r === g && l.length > 1) n = on.includes(g) ? on.filter(x => x !== g) : [...on.filter(x => !covers(g, x)), g]
    else if (l.length > 1 && on.includes(g)) n = [...on.filter(x => x !== g), r]
    else { n = on.includes(r) ? on.filter(x => x !== r) : [...on, r]; if (l.length > 1 && l.every(x => n.includes(x))) n = [...n.filter(x => !covers(g, x)), g] }
    if (n.length > MAX && n.length > on.length && !path.startsWith('look.')) return toast(`${MAX}곳까지 고를 수 있어요. 전체로 고르면 한 곳으로 세요.`, true)
    put(path, n); return redraw()
  }
}
