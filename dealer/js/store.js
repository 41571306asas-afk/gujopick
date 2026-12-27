// Everything the site remembers goes through here, so the place it is kept can change without touching the screens.
// "db": the page's own database and file store (private preview). "local": memory only, filled from sample.json (development, or no connection).
const within = (p, ms) => Promise.race([p, new Promise(r => setTimeout(() => r(null), ms))])
const shrink = async (file, side = 1600) => { // photos from a phone are far larger than a listing needs
  if (!/^image\/(jpeg|png|webp|heic|heif|avif)$/.test(file.type)) return file
  const b = await createImageBitmap(file).catch(() => null); if (!b) return file
  const k = Math.min(1, side / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height)
  return new Promise(r => c.toBlob(x => r(x || file), 'image/jpeg', .84))
}
export const fileUrl = f => f?.id ? '/_blob/' + f.id : f?.url || ''

// the demo: kept in this browser, one copy per kind of dealer, thrown away with reset()
const asData = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b) })
export function demoStore(type, compose) {
  const key = 'gujopick-dealer-2-' + type, read = () => { try { const d = JSON.parse(localStorage.getItem(key)); return d?.cars && d.shop ? d : null } catch { return null } }, first = () => ({ ...compose(type) })
  let D = read() || first(), touched = !!read(); const W = { cars: [], shop: [], leads: [] }, tell = k => W[k].forEach(f => f(structuredClone(D[k])))
  const keep = old => { try { localStorage.setItem(key, JSON.stringify(D)); touched = true } catch (e) { if (e.name !== 'QuotaExceededError') return; D = old; throw new Error('이 브라우저에 더 담을 수 없습니다. 사진 수를 줄여 주세요.') } }
  return { mode: 'demo', canEdit: true, get touched() { return touched }, watch(k, f) { W[k].push(f); f(structuredClone(D[k])); return () => { W[k] = W[k].filter(x => x !== f) } },
    async save(k, id, d) { const old = D, L = D[k].filter(x => x.id !== id), i = D[k].findIndex(x => x.id === id), n = { ...structuredClone(d), id }; i < 0 ? L.push(n) : L.splice(i, 0, n); D = { ...D, [k]: L }; keep(old); tell(k) }, async remove(k, id) { const old = D; D = { ...D, [k]: D[k].filter(x => x.id !== id) }; keep(old); tell(k) },
    async upload(file) { const b = await shrink(file, 1000); if (b.size > 9e5) throw new Error('체험판에서는 900KB까지 올릴 수 있습니다.'); return { url: await asData(b), name: file.name } }, async drop() {},
    reset() { try { localStorage.removeItem(key) } catch {} D = first(); touched = false; for (const k in W) tell(k) } }
}
function local(seed, offline) {
  const D = { cars: new Map(), shop: new Map(), leads: new Map() }, W = { cars: [], shop: [], leads: [] }; for (const k in D) for (const d of seed[k] || []) D[k].set(d.id, d)
  const tell = k => W[k].forEach(f => f([...D[k].values()].map(d => ({ ...d }))))
  return { mode: 'local', offline, canEdit: !offline, watch(k, f) { W[k].push(f); f([...D[k].values()]) }, async save(k, id, d) { if (offline) throw new Error('저장소에 연결되지 않았습니다.'); D[k].set(id, { ...structuredClone(d), id }); tell(k) }, async remove(k, id) { D[k].delete(id); tell(k) },
    async upload(file) { return { url: URL.createObjectURL(await shrink(file)), name: file.name } }, async drop() {} }
}
async function remote(db) {
  const user = await claude.use('user').catch(() => null), assets = await claude.use('assets').catch(() => null), canEdit = (await user?.canEdit?.().catch(() => false)) ?? false, queue = new Map()
  // one write at a time per document
  const once = (key, f) => { const p = (queue.get(key) || Promise.resolve()).catch(() => {}).then(f); queue.set(key, p); return p }
  // enquiries carry a name and a phone number: each visitor writes only to leads/<own id>, and only editors can read the others
  const owner = new Map(), box = async (key, f) => { const r = db.doc('leads/' + key), now = await r.get(), items = structuredClone(now.data()?.items || {}); f(items); await r.set({ items }) }
  return { mode: 'db', canEdit, watch(k, f, bad) { const t = setTimeout(() => bad?.(), 10000); return db.collection(k).onSnapshot(s => { if (s.metadata.fromCache && s.empty) return; clearTimeout(t)
      if (k !== 'leads') return f(s.docs.map(d => ({ ...structuredClone(d.data()), id: d.id }))); owner.clear(); f(s.docs.flatMap(d => Object.entries(d.data().items || {}).map(([id, l]) => (owner.set(id, d.id), { ...l, id })))) }, e => { clearTimeout(t); bad?.(e) }) },
    save: (k, id, d) => { d = JSON.parse(JSON.stringify(d)); return once(k === 'leads' ? k : k + id, async () => { if (k !== 'leads') return db.doc(`${k}/${id}`).set(d); const me = owner.get(id) || await user?.id?.(); if (!me) throw new Error('로그인한 뒤 신청할 수 있습니다.'); await box(me, L => { L[id] = d }) }) },
    remove: (k, id) => once(k === 'leads' ? k : k + id, () => k === 'leads' ? box(owner.get(id), L => { delete L[id] }) : db.doc(`${k}/${id}`).delete()),
    async upload(file) { if (!assets) throw new Error('이 계정으로는 파일을 올릴 수 없습니다.'); const b = await shrink(file), r = await assets.upload(b); return { id: r.id, name: file.name } }, async drop(f) { if (f?.id && assets) await assets.delete(f.id).catch(() => {}) } }
}
export async function openStore() {
  const db = globalThis.claude?.use ? await within(claude.use('db').catch(() => null), 8000) : null
  if (db) return remote(db)
  const seed = await fetch('sample.json').then(r => r.json()).catch(() => ({})); return local(seed, !!globalThis.claude) // inside the viewer without a connection: show the samples, save nothing
}
