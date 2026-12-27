// What the dealer sees: listings, the 3D hall, the shop, enquiries. A listing stays hidden until everything the law asks for is filled in.
import { MODELS, PAINTS, WALLS, FUELS, GEARS, BODIES, STATUS, FEES, EMPTY_SHOP, title, won, man, km, total, checks, costMissing, ready, hallCars, uid, modelOf } from './schema.js'
import { fileUrl } from './store.js'
import { $, $$, esc, pic } from './shop.js'
const el = $('#admin'), FIN = { gloss: '유광', satin: '새틴', matte: '무광' }, opt = (L, v, none) => (none ? `<option value="">${none}</option>` : '') + L.map(x => Array.isArray(x) ? x : [x, x]).map(([a, b]) => `<option value="${esc(a)}"${String(a) === String(v ?? '') ? ' selected' : ''}>${esc(b)}</option>`).join('')
const TABS = [['', '매물'], ['hall', '3D 전시관'], ['shop', '매장 정보'], ['leads', '문의']]
let A, D = null, fresh = false, gone = [], cur = ''

export function setup(app) { A = app; el.addEventListener('click', click); el.addEventListener('change', change); el.addEventListener('input', input); el.addEventListener('submit', e => { e.preventDefault(); e.target.id === 'carForm' ? saveCar() : e.target.id === 'shopForm' && saveShop() }) }
export function render(tab = '', id) {
  cur = tab; if (!A.store.canEdit) { el.innerHTML = '<div class="wrap"><h1>관리 화면</h1><p>이 페이지의 편집 권한을 받은 사람만 볼 수 있습니다.</p></div>'; return }
  if (tab === 'car') return editor(id)
  const n = A.leads.filter(l => !l.done).length; el.innerHTML = `<div class="wrap"><div class="ahead"><h1>${esc(A.shop.name || '내 매장')} 관리</h1><a class="btn" href="#/">손님 화면 보기</a></div>${A.demo ? `<p class="tryit">체험판입니다. 마음껏 바꿔 보세요. 바꾼 내용은 이 브라우저에만 남고 다른 사람에게는 보이지 않습니다. <button id="reset">처음 상태로</button></p>` : ''}<nav class="tabs">${TABS.map(([k, v]) => `<a href="#/admin${k && '/' + k}"${k === tab ? ' class="on"' : ''}>${v}${k === 'leads' && n ? ` <b>${n}</b>` : ''}</a>`).join('')}</nav><div id="pane"></div></div>`; pane()
}
// refreshes the open tab after data changed somewhere, but never under a form that is being typed in
export function refresh() { if (cur === 'car' || (cur === 'shop' && $('#shopForm')) || !$('#pane')) return; if (el.contains(document.activeElement) && /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)) return; render(cur) }
const pane = () => $('#pane').innerHTML = { '': cars, hall, shop: shopForm, leads }[cur]?.() ?? ''

// ---------- listings ----------
const lack = c => [...checks(c, A.shop).filter(x => x.miss.length).map(x => x.name), ...(costMissing(c).length ? ['총비용'] : [])]
function cars() {
  const L = [...A.cars].sort((a, b) => (b.created || 0) - (a.created || 0)), n = k => L.filter(c => c.status === k).length
  return `<div class="bar2"><p>판매중 <b>${n('sale')}</b> 예약중 <b>${n('hold')}</b> 판매완료 <b>${n('sold')}</b> 숨김 <b>${n('hidden')}</b></p><a class="btn main" href="#/admin/car/new">매물 등록</a></div>${L.length ? '' : '<p class="empty">등록된 매물이 없습니다. 첫 매물을 등록해 보세요.</p>'}<ul class="rows">${L.map(c => { const m = lack(c); return `<li data-id="${esc(c.id)}"><a class="thumb" href="#/admin/car/${esc(c.id)}">${pic(c) ? `<img src="${esc(pic(c))}" alt="">` : '사진 없음'}</a><div><a href="#/admin/car/${esc(c.id)}"><b>${esc(title(c))}</b> ${esc(c.grade)}</a><span>${esc([c.year && c.year + '년식', km(c.km), c.plate].filter(Boolean).join(' · '))}</span><span>${man(c.price)}</span>${m.length ? `<span class="warn">미입력: ${esc(m.join(', '))}</span>` : ''}</div><label><span class="sr">상태</span><select data-status>${opt(Object.entries(STATUS), c.status)}</select></label></li>` }).join('')}</ul>`
}
const F = (k, name, type = 'text', L, hint) => ({ k, name, type, L, hint })
const FORM = [
  ['차량', [F('maker', '제조사'), F('model', '모델'), F('grade', '세부 등급'), F('body', '차종', 'select', BODIES), F('color', '색상'), F('year', '연식(년)', 'number'), F('month', '연식(월)', 'number'), F('km', '주행거리(km)', 'number'), F('cc', '배기량(cc)', 'number', null, '전기차는 비워 두세요'), F('fuel', '연료', 'select', FUELS), F('gear', '변속기', 'select', GEARS), F('options', '선택사양', 'wide', null, '쉼표로 나눠 적어 주세요'), F('noOption', '선택사양이 없는 차량', 'check')]],
  ['가격과 비용', [F('price', '매매금액(만원)', 'number'), ...FEES.map(([k, n]) => F('fees.' + k, n + '(원)', 'number', null, k === 'broker' ? '내 차를 직접 파는 매물이면 0' : '')), F('insNote', '보험료 할인·할증률', 'text', null, '예: 할인 10%')]],
  ['법정 표시 정보', [F('plate', '자동차등록번호'), F('offer', '제시신고번호'), F('seizure', '압류', 'text', null, '없으면 "없음"'), F('mortgage', '저당', 'text', null, '없으면 "없음"'), F('accident', '사고 이력'), F('reportDate', '성능점검일', 'date'), F('deal', '매매유형', 'select', ['직접매도', '매매알선']), F('owner', '실제 보유 매매업자', 'text', null, '매매알선일 때만'), F('staff', '담당 종사원', 'staff')]],
]
const get = (o, k) => k.split('.').reduce((a, b) => a?.[b], o), put = (o, k, v) => { const p = k.split('.'), l = p.pop(); let t = o; for (const x of p) t = t[x] ||= {}; t[l] = v }
const field = f => { const v = get(D, f.k), id = 'f_' + f.k.replace('.', '_'), h = f.hint ? `<small>${f.hint}</small>` : ''
  if (f.type === 'check') return `<label class="chk"><input type="checkbox" id="${id}" data-k="${f.k}"${v ? ' checked' : ''}><span>${f.name}</span></label>`
  if (f.type === 'select') return `<label><span>${f.name}</span><select id="${id}" data-k="${f.k}">${opt(f.L, v, '선택')}</select>${h}</label>`
  if (f.type === 'staff') return `<label><span>${f.name}</span><select id="${id}" data-k="staff">${opt((A.shop.staff || []).map(s => [s.id, s.name || '이름 없음']), v, '선택')}</select><small>매장 정보에서 추가합니다</small></label>`
  return `<label${f.type === 'wide' ? ' class="full"' : ''}><span>${f.name}</span><input id="${id}" data-k="${f.k}" type="${f.type === 'wide' ? 'text' : f.type}"${f.type === 'number' ? ' inputmode="numeric" min="0"' : ''} value="${esc(Array.isArray(v) ? v.join(', ') : v)}">${h}</label>` }
function editor(id) {
  const old = A.cars.find(c => c.id === id); fresh = id === 'new'; if (!fresh && !old) { el.innerHTML = '<div class="wrap"><p>매물을 찾을 수 없습니다.</p><a class="btn" href="#/admin">매물 목록</a></div>'; return }
  D = fresh ? { id: uid(), status: 'hidden', photos: [], options: [], fees: {}, deal: '직접매도', created: Date.now(), show: { on: false, model: '', paint: 0, finish: 'gloss', wall: WALLS[0][1], name: '' } } : structuredClone(old); D.show ||= { on: false, model: '', paint: 0, finish: 'gloss', wall: WALLS[0][1], name: '' }; gone = []
  el.innerHTML = `<div class="wrap"><a class="btn text" href="#/admin">← 매물 목록</a><h1>${fresh ? '매물 등록' : esc(title(D))}</h1><form id="carForm" novalidate><div class="cols"><div><fieldset><legend>사진</legend><div id="ph"></div><label class="btn up"><input type="file" id="addPhoto" accept="image/*" multiple><span>사진 추가</span></label><small>첫 사진이 대표 사진입니다. 긴 변 1,600px로 줄여 올립니다.</small></fieldset>${FORM.map(([n, L]) => `<fieldset><legend>${n}</legend><div class="grid">${L.map(field).join('')}</div>${n.startsWith('법정') ? '<div id="rep"></div>' : ''}</fieldset>`).join('')}<fieldset><legend>딜러 메모</legend><label class="full"><span class="sr">딜러 메모</span><textarea id="f_note" data-k="note" rows="3">${esc(D.note)}</textarea></label></fieldset></div><aside id="side"></aside></div></form></div>`; photos(); report(); side()
}
const photos = () => $('#ph').innerHTML = D.photos.map((p, i) => `<figure><img src="${esc(fileUrl(p))}" alt="사진 ${i + 1}">${i ? '' : '<em>대표</em>'}<div>${i ? `<button type="button" data-ph="up" data-i="${i}">앞으로</button>` : ''}<button type="button" data-ph="del" data-i="${i}">삭제</button></div></figure>`).join('')
const report = () => $('#rep').innerHTML = `<label class="btn up"><input type="file" id="addReport" accept="application/pdf,image/*"><span>${D.report ? '점검기록부 바꾸기' : '점검기록부 올리기'}</span></label>${D.report ? ` <a href="${esc(fileUrl(D.report))}" target="_blank" rel="noopener">${esc(D.report.name || '올린 파일')}</a>` : ''}`
function side() {
  const L = checks(D, A.shop), cm = costMissing(D), ok = ready(D, A.shop)
  $('#side').innerHTML = `<h2>공개 전 확인</h2><ul class="check">${L.map(x => `<li class="${x.miss.length ? '' : 'ok'}"><b>${x.name}</b>${x.miss.length ? `<span>${esc(x.miss.join(', '))}</span>` : ''}</li>`).join('')}<li class="${cm.length ? '' : 'ok'}"><b>총비용 표시(시행 예정)</b>${cm.length ? `<span>${esc(cm.join(', '))}</span>` : `<span class="sum">${won(total(D))}</span>`}</li></ul><label><span>상태</span><select id="f_status" data-k="status">${opt(Object.entries(STATUS), ok ? D.status : 'hidden')}</select></label>${ok ? '' : '<p class="warn">빠진 항목을 채우기 전에는 숨김으로만 저장됩니다.</p>'}<button class="btn main" id="saveCar">저장</button>${fresh ? '' : '<button type="button" class="btn danger" id="delCar">매물 삭제</button>'}`
  if (!ok) $$('#f_status option').forEach(o => o.disabled = o.value !== 'hidden')
}
async function saveCar() {
  if (!title(D) || !D.model) return A.toast('모델 이름을 적어 주세요.'); if (!ready(D, A.shop)) D.status = 'hidden'; const b = $('#saveCar'); b.disabled = true; b.textContent = '저장하는 중'
  try { D.updated = Date.now(); const d = structuredClone(D); if (d.sample && d.photos.some(p => !p.render)) d.sample = false; await A.store.save('cars', D.id, d); gone.forEach(p => A.store.drop(p)); A.toast(d.status === 'hidden' ? '숨김 상태로 저장했습니다.' : '저장했습니다. 손님 화면에 바로 보입니다.'); location.hash = '#/admin' } catch (e) { b.disabled = false; b.textContent = '저장'; A.toast('저장하지 못했습니다. ' + (e.message || '')) }
}

// ---------- hall ----------
function hall() {
  const L = A.cars.filter(c => c.status !== 'hidden' && c.status !== 'sold').sort((a, b) => (b.show?.on ? 1 : 0) - (a.show?.on ? 1 : 0) || (a.show?.order ?? 99) - (b.show?.order ?? 99)), on = hallCars(A.cars).length
  return `<div class="bar2"><p>최대 7대 중 ${on}대 전시 중. 위에 있는 차부터 입구 쪽에 섭니다.</p><a class="btn main" href="#/hall">전시관 보기</a></div><p class="hint">3D 모델이 없는 차종은 천을 씌워 세우거나, 올린 실차 사진을 벽에 크게 걸 수 있습니다.</p><ul class="stand">${L.map(c => { const s = c.show || {}, m = modelOf(s.model); return `<li data-id="${esc(c.id)}" class="${s.on && m ? 'on' : ''}"><div class="h"><b>${esc(title(c))}</b><span>${esc(c.color)} · ${esc(c.plate)}</span></div><label><span>세우는 방법</span><select data-s="model">${opt(MODELS.map(x => [x.id, x.name]), s.model, '없음')}</select></label>${m ? `${m.photo ? '' : `<label><span>${m.cover ? '천 색' : '도장'}</span><select data-s="paint">${opt(PAINTS.map((p, i) => [i, p[0]]), s.paint)}</select></label>`}${m.photo || m.cover ? '' : `<label><span>마감</span><select data-s="finish">${opt(Object.entries(FIN), s.finish)}</select></label>`}<label><span>벽 글자</span><input data-s="name" value="${esc(s.name)}" maxlength="14"></label><div class="sw" role="group" aria-label="벽 색">${WALLS.map(([n, h]) => `<button type="button" data-wall="${h}" style="--c:${h}" aria-label="${n}"${h === s.wall ? ' class="on"' : ''}></button>`).join('')}</div><div class="ord"><button type="button" class="btn" data-move="-1">위로</button><button type="button" class="btn" data-move="1">아래로</button><label class="chk"><input type="checkbox" data-s="on"${s.on ? ' checked' : ''}><span>전시</span></label></div>` : ''}</li>` }).join('')}</ul>`
}
async function setShow(id, patch) {
  if (modelOf(patch.model)?.photo && !A.cars.find(x => x.id === id).photos?.length) { A.toast('먼저 매물에 사진을 올려 주세요.'); return render(cur) }
  const c = structuredClone(A.cars.find(x => x.id === id)); c.show = { paint: 0, finish: 'gloss', wall: WALLS[0][1], name: c.model || '', order: 99, ...c.show, ...patch }; if (patch.on && hallCars(A.cars).filter(x => x.id !== id).length >= 7) { A.toast('전시관에는 7대까지 세울 수 있습니다.'); return render(cur) }
  await A.store.save('cars', id, c).catch(() => A.toast('저장하지 못했습니다.'))
}
async function move(id, d) { const L = hallCars(A.cars), i = L.findIndex(c => c.id === id), j = i + d; if (i < 0 || j < 0 || j >= L.length) return; [L[i], L[j]] = [L[j], L[i]]; for (const [k, c] of L.entries()) if (c.show.order !== k + 1) await setShow(c.id, { order: k + 1 }) }

// ---------- shop, enquiries ----------
const SHOP = [['name', '상호'], ['sign', '전시관 간판 글자'], ['line', '첫 화면 문구'], ['phone', '전화번호'], ['kakao', '카카오톡 채널 주소(https://)'], ['address', '주소'], ['hours', '영업시간'], ['ceo', '대표자'], ['bizno', '사업자등록번호'], ['union', '매매사업조합'], ['unionPhone', '조합 전화번호']]
const staffRow = s => `<li data-staff="${esc(s.id)}"><label><span>종사원</span><input data-f="name" value="${esc(s.name)}"></label><label><span>사원증번호</span><input data-f="no" value="${esc(s.no)}"></label><label><span>전화</span><input data-f="phone" value="${esc(s.phone)}"></label><button type="button" class="btn" data-del-staff>빼기</button></li>`
const shopForm = () => { const s = { ...EMPTY_SHOP, ...A.shop }; return `<form id="shopForm" novalidate><fieldset><legend>매장</legend><div class="grid">${SHOP.map(([k, n]) => `<label><span>${n}</span><input id="s_${k}" name="${k}" value="${esc(s[k])}"></label>`).join('')}<label><span>대표 색</span><input type="color" id="s_accent" name="accent" value="${esc(s.accent)}"></label><label class="full"><span>매장 소개</span><textarea id="s_intro" name="intro" rows="3">${esc(s.intro)}</textarea></label></div></fieldset><fieldset><legend>종사원</legend><ul class="staff" id="staff">${s.staff.map(staffRow).join('')}</ul><button type="button" class="btn" id="addStaff">종사원 추가</button></fieldset><button class="btn main" id="saveShop">매장 정보 저장</button></form>` }
async function saveShop() { const f = $('#shopForm'), d = { ...EMPTY_SHOP, ...A.shop, ...Object.fromEntries(new FormData(f)), staff: $$('#staff li').map(li => ({ id: li.dataset.staff, ...Object.fromEntries($$('input', li).map(i => [i.dataset.f, i.value.trim()])) })) }; d.sample = false; await A.store.save('shop', 'main', d).then(() => A.toast('매장 정보를 저장했습니다.'), () => A.toast('저장하지 못했습니다.')) }
const leads = () => { const L = [...A.leads].sort((a, b) => b.at - a.at); return L.length ? `<ul class="leads">${L.map(l => `<li data-id="${esc(l.id)}" class="${l.done ? 'done' : ''}"><div><b>${esc(l.name)}</b> <a href="tel:${esc(String(l.phone).replace(/[^\d+]/g, ''))}">${esc(l.phone)}</a><span>${esc(l.car)} · ${new Date(l.at).toLocaleString('ko-KR', { dateStyle: 'medium', timeStyle: 'short' })}</span>${l.msg ? `<p>${esc(l.msg)}</p>` : ''}</div><button class="btn" data-lead="done">${l.done ? '다시 열기' : '상담 완료'}</button><button class="btn danger" data-lead="del">삭제</button></li>`).join('')}</ul>` : '<p class="empty">들어온 문의가 없습니다. 손님이 매물에서 상담을 신청하면 여기에 쌓입니다.</p>' }

// ---------- events ----------
let sure = null; const twice = (b, f) => { if (sure === b) { sure = null; f() } else { sure = b; const t = b.textContent; b.textContent = '한 번 더 누르면 삭제'; setTimeout(() => { if (sure === b) { sure = null; b.textContent = t } }, 3000) } }
function click(e) {
  const b = e.target.closest('button'); if (!b) return; const id = b.closest('[data-id]')?.dataset.id
  if (b.dataset.ph) { const i = +b.dataset.i; b.dataset.ph === 'del' ? gone.push(...D.photos.splice(i, 1)) : D.photos.splice(i - 1, 0, ...D.photos.splice(i, 1)); photos() }
  else if (b.id === 'delCar') twice(b, async () => { await A.store.remove('cars', D.id).then(() => { D.photos.forEach(p => A.store.drop(p)); A.toast('매물을 삭제했습니다.'); location.hash = '#/admin' }, () => A.toast('삭제하지 못했습니다.')) })
  else if (b.dataset.wall) setShow(id, { wall: b.dataset.wall }); else if (b.dataset.move) move(id, +b.dataset.move)
  else if (b.id === 'addStaff') $('#staff').insertAdjacentHTML('beforeend', staffRow({ id: uid() })); else if (b.hasAttribute('data-del-staff')) b.closest('li').remove()
  else if (b.dataset.lead) { const l = A.leads.find(x => x.id === id); b.dataset.lead === 'del' ? twice(b, () => A.store.remove('leads', id)) : A.store.save('leads', id, { ...l, done: !l.done }).catch(() => A.toast('저장하지 못했습니다.')) }
}
function input(e) { const k = e.target.dataset.k; if (!k || !D || e.target.tagName === 'SELECT') return; const t = e.target, v = t.type === 'checkbox' ? t.checked : t.type === 'number' ? (t.value === '' ? '' : +t.value) : k === 'options' ? t.value.split(',').map(x => x.trim()).filter(Boolean) : t.value; put(D, k, v); side() }
async function change(e) {
  const t = e.target, id = t.closest('[data-id]')?.dataset.id
  if (t.id === 'addPhoto' || t.id === 'addReport') { const files = [...t.files]; t.value = ''; for (const [i, f] of files.entries()) { A.toast(`${files.length}개 중 ${i + 1}번째를 올리는 중입니다.`); try { const r = await A.store.upload(f); if (t.id === 'addPhoto') { D.photos.push(r); photos() } else { if (D.report) gone.push(D.report); D.report = r; report() } side() } catch (x) { A.toast('올리지 못했습니다. ' + (x.message || '')) } } if (files.length) A.toast('다 올렸습니다. 저장을 눌러야 반영됩니다.') }
  else if (t.dataset.k && t.tagName === 'SELECT') { put(D, t.dataset.k, t.value); if (t.dataset.k !== 'status') side() }
  else if (t.hasAttribute('data-status')) { const c = A.cars.find(x => x.id === id); if (t.value !== 'hidden' && !ready(c, A.shop)) { t.value = 'hidden'; A.toast('미입력: ' + lack(c).join(', ')); if (c.status === 'hidden') return } await A.store.save('cars', id, { ...c, status: t.value, updated: Date.now() }).catch(() => A.toast('저장하지 못했습니다.')) }
  else if (t.dataset.s) { const k = t.dataset.s; await setShow(id, { [k]: k === 'on' ? t.checked : k === 'paint' ? +t.value : t.value }) }
}
