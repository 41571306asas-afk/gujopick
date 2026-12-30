// 견본이 쓰는 저장. 이 기기 안에만 둔다. 실제 플랫폼에서는 부르지 않는다.
import { KINDS } from './kinds.js'
import { makeCore, memory, shape } from './core.js'
import { seed } from './seed.js'
const box = () => new Promise((ok, no) => { const r = indexedDB.open('gp-hub', 1); r.onupgradeneeded = () => r.result.createObjectStore('k'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) })
const disk = async (mode, f) => { const d = await box(); return new Promise((ok, no) => { const t = d.transaction('k', mode), q = f(t.objectStore('k')); t.oncomplete = () => ok(q.result); t.onerror = () => no(t.error) }) }
const VER = 5, raws = {}, timers = {}
export const custom = id => raws[id]?.conf?.main?.custom
export async function open(id, fresh, S, Demo) {
  const keep = () => { clearTimeout(timers[id]); timers[id] = setTimeout(() => disk('readwrite', s => s.put({ v: VER, T: raws[id] }, id)).catch(() => { S.nosave = true }), 250) }
  let T = null; if (!raws[id] || fresh) { if (!fresh) try { const v = await disk('readonly', s => s.get(id)); if (v?.v === VER) T = v.T } catch { S.nosave = true } raws[id] = T || seed(KINDS[id]) }
  Demo.see(raws[id]); if (fresh) keep(); const db = memory(raws[id], keep); return (c, op, b) => makeCore(shape(KINDS[id], custom(id)), db)(c, op, b)
}
// 두 번째 역할로 맡을 업체: 예시 업체나, 직접 입점을 신청한 업체
export async function vendorOf(S) { S.newVid = Object.values(raws[S.id].vendors).find(v => !v.sample && !v.gone)?.id || ''; if (S.vid !== 'vme' && S.vid !== S.newVid) S.vid = 'vme' }
