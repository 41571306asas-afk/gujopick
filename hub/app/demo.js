// 시험판에만 있는 것: 역할 바꾸기 막대, 그리고 혼자 해 볼 때 예시 업체가 대신 움직이는 일. 실제 서비스에는 들어가지 않는다.
import { S, as, draw, D, open, go } from './app.js'
import { e, ic, act, toast, won, sheet, shut } from './ui.js'
let timers = []
export const stop = () => { timers.forEach(clearTimeout); timers = []; plan.clear() }
const plan = new Map(), later = (k, ms, f) => { if (plan.has(k)) return; plan.set(k, 1); const id = S.id; timers.push(setTimeout(async () => { if (S.id !== id) return; try { await f() } catch (x) { if (!x.code) console.error(x) } plan.delete(k); if (S.id === id && !document.activeElement?.closest?.('.shbox')) draw() }, ms)) }
const rnd = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return (h % 1000) / 1000 }
const pick = (a, s) => a[Math.floor(rnd(s) * a.length)]
// 예시 업체가 부르는 값
const BASE = {
  worth: r => ({ bag: 21e5, watch: 48e5, jewel: 11e5, wear: 38e4, wallet: 31e4, shoes: 26e4, etc: 14e4 }[r.field] * ({ 새것: 1.15, '거의 새것': 1, '쓴 티가 나요': .78, '많이 썼어요': .52 }[r.a.state] || 1) * (1 + (r.a.parts?.includes('보증서') ? .07 : 0) + (r.a.parts?.includes('상자') ? .02 : 0))),
  dent: r => (11e4 + (r.a.panel?.length || 1) * 13e4) * ({ 긁혔어요: 1, 찍혔어요: .7, 찌그러졌어요: 1.35, 깨졌어요: 1.9 }[r.a.how] || 1),
  skill: r => ({ '10만원 아래': 9e4, '10만~30만원': 24e4, '30만~50만원': 42e4, '50만~100만원': 78e4, '100만원 넘음': 14e5 }[r.a.budget] || 35e4),
  hand: r => ({ clean: 26e4, move: 17e4, paint: 52e4, fix: 9e4, tap: 8e4, pt: 6e4, piano: 5e4, study: 5e4, photo: 22e4, pet: 55e3 }[r.field]) * ({ '10평 아래': .6, '20평대': 1.3, '30평대': 1.7, '40평 넘음': 2.3, 투룸: 1.8, '쓰리룸 넘음': 2.9 }[r.a.py || r.a.load] || 1),
  room: r => ({ whole: 95e4, wall: 7e4, floor: 11e4, bathr: 14e4, kitch: 21e4, light: 25e3 }[r.field]) * Math.max(10, +r.a.py || 20),
  car: r => ({ wrap: 2e6, ppf: 11e5, tint: 48e4, wheel: 9e5, light: 35e4, seat: 17e5, wash: 25e4, camp: 9e5, care: 12e4 }[r.field]) * ({ 경차: .8, 소형: .9, 대형: 1.2, SUV: 1.25, 픽업: 1.3 }[r.a.size] || 1)
}
const NOTE = { worth: ['사진으로 보기에 상태가 좋아요. 사진과 같으면 이 값 그대로 살게요.', '비슷한 물건을 지난주에 샀어요. 오늘 보내시면 오늘 입금해요.', '장식 쪽을 한 번 더 보고 싶어요. 가까이 찍은 사진이 있을까요?'], dent: ['표시한 곳을 보니 펴고 나서 한 판만 칠하면 될 것 같아요.', '안쪽 철판이 눌렸는지 봐야 해요. 더 들면 먼저 말씀드릴게요.', '부분 도색으로 해 볼게요. 색은 햇빛에서 맞춰요.'], skill: ['비슷한 작업을 해 봤어요. 첫 시안을 두 가지로 드릴게요.', '쓰실 곳에 맞춰 파일을 나눠 드려요.', '원하는 느낌의 사진이 있으면 더 정확해져요.'], hand: ['말씀하신 조건이면 이 값에 다 포함이에요. 추가 비용은 없어요.', '당일에 두 명이 갈게요.', '사진 한두 장 더 주시면 값을 더 맞춰 드릴 수 있어요.'], room: ['사진과 평수로 어림한 값이에요. 집을 보고 확정할게요.', '같은 평수를 지난달에 했어요. 자재 견본을 들고 갈게요.', '살면서 하실 수 있게 이틀로 나눠서 할게요.'], car: ['그 차는 몇 번 해 봤어요. 문 안쪽까지 넣은 값이에요.', '원하시는 색 견본을 보내 드릴게요.', '주말에도 자리가 있어요.'] }
const SAY = { worth: '네, 보내 주신 사진으로 충분해요. 궁금한 건 편하게 물어보세요.', dent: '네, 보통 이틀이면 끝나요. 맡기시면 단계마다 사진을 올려 드릴게요.', skill: '네, 가능해요. 참고할 사진이 있으면 여기에 올려 주세요.', hand: '네, 그날 갈 수 있어요. 준비물은 저희가 챙겨 가요.', room: '네, 견본을 들고 가서 보여 드릴게요.', car: '네, 그 차는 하루면 돼요. 오전에 맡기시는 게 좋아요.' }
// 할 일이 있는지 살피고 조금 뒤에 움직인다. 내 업체(두 번째 역할)는 건드리지 않아서 직접 해 볼 수 있다
export async function wake() {
  const K = S.K, id = S.id, me = { uid: 'me' }; if (!K) return
  let mine; try { mine = await as(me, 'mine') } catch { return }
  for (const r of mine.filter(r => r.state === 'open')) {
    const full = await as(me, 'req', { id: r.id }), had = full.quotes.map(q => q.vendor), all = (await as(me, 'vendors', { field: r.field })).filter(v => v.sample && v.id !== 'vme' && !had.includes(v.id) && (!full.to || full.to === v.id)).sort((a, b) => rnd(a.id + r.id) - rnd(b.id + r.id))
    if (full.quotes.filter(q => q.vendor !== 'vme').length >= (full.to ? 1 : 3)) continue
    const v = all[0]; if (v) later('q' + r.id, full.quotes.length ? 3800 : 2200, async () => { const k = v.id + r.id, spread = K.high ? .84 + rnd(k) * .3 : .82 + rnd(k) * .42, price = Math.round(BASE[id](full) * spread / 1e4) * 1e4 || 5e4; const x = {}; for (const f of K.quote) x[f.k] = f.k === 'unit' ? (['pt', 'piano', 'study'].includes(r.field) ? '한 번에' : '전체 금액') : pick(f.opts.slice(0, 3), k + f.k); await as({ vid: v.id, uid: 'bot' }, 'quote', { req: r.id, price, note: pick(NOTE[id], k), x }); if (S.role === 'user') toast(`${v.name}에서 ${won(price)} ${K.high ? '값을 불렀어요' : '견적을 보냈어요'}.`) })
  }
  for (const d of await as(me, 'deals')) { if (d.state !== 'on' || d.vendor === 'vme' || !T1(d.vendor) || d.ask || d.fight || d.now?.by !== 'vendor') continue; later('d' + d.id + d.step + (d.fixes ?? ''), 4200, async () => { const now = (await as(me, 'deal', { id: d.id })).now; if (now?.by !== 'vendor') return; await as({ vid: d.vendor, uid: 'bot' }, 'next', { id: d.id, k: now.k, data: Object.fromEntries(now.need.map(n => [n.k, n.k === 'ship' ? '예시택배 0000-0000' : '확인'])), photos: now.photo ? [id === 'dent' ? { src: 'img/car_fixed.webp' } : id === 'skill' && d.photo?.src?.startsWith('img/') ? d.photo : { src: `img/${K.fields.find(f => f.id === d.field)?.img}.webp` }] : [], t: now.photo ? '예시 사진이에요.' : '' }); if (S.role === 'user') toast(`예시 업체가 다음 단계로 넘겼어요.`) }) }
  for (const r of Object.values(peek?.rooms || {})) { if (r.user !== 'me' || r.vendor === 'vme' || !T1(r.vendor)) continue; const ms = Object.values(peek.msgs).filter(m => m.room === r.id).sort((a, b) => a.at - b.at), lastOne = ms.at(-1); if (lastOne?.who === 'user') later('c' + r.id + ms.length, 1900, () => as({ vid: r.vendor, uid: 'bot' }, 'say', { id: r.id, t: ms.filter(x => x.who === 'vendor').length > 2 ? '확인하고 바로 말씀드릴게요.' : SAY[id] })) }
}
const T1 = v => peek?.vendors?.[v]?.sample; let peek = null
export const see = T => { peek = T }
export async function bar(role) {
  const n = {}; for (const [r, c] of [['user', { uid: 'me' }], ['vendor', { vid: S.vid, uid: 'owner' }], ['admin', { admin: true, uid: 'adm' }]]) try { const b = await as(c, 'boot'); n[r] = b.notes + (r === 'admin' ? 0 : b.chats) } catch { n[r] = 0 }
  return `<div class="bar"><button class="barb" ${act('lobby')} aria-label="여섯 개 모두 보기">${ic('back', 16)}<span>모두 보기</span></button><div class="roles" role="group" aria-label="누구로 써 볼까요">${[['user', '손님'], ['vendor', S.K.w.seller === '업체' ? '업체' : S.K.w.seller], ['admin', '운영자']].map(([r, t]) => `<button ${act('role', r)} aria-pressed="${role === r}"${role === r ? ' class="on"' : ''}>${e(t)}${n[r] && role !== r ? `<i>${Math.min(99, n[r])}</i>` : ''}</button>`).join('')}</div><button class="barb" ${act('again')} aria-label="처음 상태로 돌리기">${ic('undo', 16)}<span>처음으로</span></button></div>`
}
export const acts = {
  lobby: () => { location.hash = '#all' },
  again: () => sheet(`<h2>처음 상태로 돌릴까요?</h2><p>${e(S.K.name)}에서 해 본 요청, 견적, 대화가 모두 지워지고 예시만 남아요. 되돌릴 수 없어요.</p><div class="two"><button class="btn ghost" ${act('shut')}>그만두기</button><button class="btn" ${act('againYes')}>지우고 처음부터</button></div>`),
  againYes: async () => { stop(); for (const k in S.D) if (k.startsWith(S.id + '.')) delete S.D[k]; S.vid = 'vme'; await open(S.id, true); shut(); toast('처음 상태로 돌렸어요.'); go('home') }
}
