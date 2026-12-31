// 실제 플랫폼에서만 쓰는 것: 서버에 물어보기, 가입과 로그인, 휴대폰 알림, 새 소식을 알아서 받아 오기.
import { S, D, drop, call, ask, go, at, draw, press, idle } from './app.js'
import { $, e, ic, act, toast, sheet, shut, left, LIVE } from './ui.js'
import { field } from './user.js'
const H = LIVE?.h
async function post(b) {
  let r, d; try { r = await fetch('/api/hub', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ h: H, ...b }) }) } catch { throw Object.assign(Error('인터넷 연결을 확인해 주세요.'), { code: 1 }) }
  try { d = await r.json() } catch { throw Object.assign(Error('잠시 문제가 생겼어요. 다시 해 주세요.'), { code: r.status || 1 }) } if (!r.ok) throw Object.assign(Error(d.error || '잠시 문제가 생겼어요. 다시 해 주세요.'), { code: d.code || r.status }); return d
}
// 한 화면이 한꺼번에 묻는 것은 모아서 한 번에 다녀온다
let wait = [], timer = 0
export function send(op, b, as) { if (['pic', 'fileNew'].includes(op) || AUTH.has(op)) return post({ op, b, as }).then(d => d.r); return new Promise((ok, no) => { wait.push({ op, b, as, ok, no }); timer ||= setTimeout(flush, 0) }) }
async function flush() {
  const L = wait; wait = []; timer = 0; for (const as of new Set(L.map(x => x.as))) { const G = L.filter(x => x.as === as); for (let i = 0; i < G.length; i += 10) { const g = G.slice(i, i + 10); if (g.length === 1) post({ op: g[0].op, b: g[0].b, as }).then(d => g[0].ok(d.r), g[0].no); else post({ as, batch: g.map(x => ({ op: x.op, b: x.b })) }).then(d => g.forEach((x, n) => d.batch[n].error ? x.no(Object.assign(Error(d.batch[n].error), { code: d.batch[n].code })) : x.ok(d.batch[n].r)), er => g.forEach(x => x.no(er))) } }
}
const AUTH = new Set(['signup', 'login', 'logout', 'code', 'reset', 'password', 'leave', 'social', 'hand', 'peek', 'finish', 'tie'])
export async function hello() { S.who = await send('me', {}, 'user'); S.vid = S.who.me?.vid || '' }

// ---------- 가입과 로그인 ----------
const err = m => `<p class="err" role="alert" id="aerr">${e(m || '')}</p>`, fail = x => { const p = $('#aerr'); if (p) { p.textContent = x.message; p.scrollIntoView({ block: 'nearest' }) } else toast(x.message, true) }
const NAMES = { kakao: '카카오로 시작하기', naver: '네이버로 시작하기', google: '구글로 시작하기' }
const social = () => LIVE.social?.length ? `<div class="soc">${LIVE.social.map(p => `<button type="button" class="so ${p}" ${act('social', p)}>${NAMES[p]}</button>`).join('')}</div><p class="or"><span>또는</span></p>` : ''
const doc = (k, t) => `<a href="${at('legal', k)}" target="_blank" rel="noopener">${t}</a>`
const agree = d => `<label class="ck"><input type="checkbox" data-in="au.age"${d.age ? ' checked' : ''}><span>만 14세 이상이에요</span></label><label class="ck"><input type="checkbox" data-in="au.agree"${d.agree ? ' checked' : ''}><span>${doc('use', '이용약관')}과 ${doc('privacy', '개인정보처리방침')}에 동의해요</span></label><label class="ck"><input type="checkbox" data-in="au.mk"${d.mk ? ' checked' : ''}><span>새 소식을 이메일로 받을게요 (선택)</span></label>`
export function login(m = '') { const d = D('au'); sheet(`<h2>로그인</h2>${social()}<form data-submit="loginGo" class="form in">${field({ t: 'email', q: '이메일' }, 'au.email', d.email)}${field({ t: 'pw', q: '비밀번호' }, 'au.password', '')}${err(m)}<button class="btn">로그인</button></form><div class="alt"><button type="button" class="lk" ${act('joinOpen')}>회원가입</button><button type="button" class="lk" ${act('codeOpen')}>비밀번호 찾기</button></div>`) }
const join = () => { const d = D('au'); sheet(`<h2>회원가입</h2>${social()}<form data-submit="joinGo" class="form in">${field({ t: 'email', q: '이메일' }, 'au.email', d.email)}${field({ t: 'newpw', q: '비밀번호', hint: '영문과 숫자를 섞어 8자 이상' }, 'au.password', '')}${field({ t: 'text', q: '이름', hint: '업체를 고르기 전에는 가운데를 가려요.', max: 20 }, 'au.name', d.name, 'autocomplete="name"')}${field({ t: 'tel', q: '휴대폰 번호', hint: '고른 업체에만 보여요.' }, 'au.phone', d.phone, 'autocomplete="tel"')}${agree(d)}${err()}<button class="btn">가입하기</button></form><div class="alt"><button type="button" class="lk" ${act('loginOpen')}>이미 가입했어요</button></div>`) }
const joined = async t => { shut(); drop('au'); S.who = null; S.boot = null; toast(t); const again = S.retry; S.retry = null; await draw(); if (again) setTimeout(again, 80) }
export const gate = role => role === 'admin' ? { title: '운영자 화면', html: `<div class="empty"><p class="b">운영자만 볼 수 있어요</p><p>플랫폼을 만든 구조픽 계정으로 로그인하거나, 운영을 맡은 직원이면 이 플랫폼 계정으로 로그인해 주세요.</p>${new URL(LIVE.url).pathname === '/' ? `<a class="btn" href="https://gujo.me/app/${encodeURIComponent(LIVE.h)}?boss=1#adm-board">운영 화면 열기</a>` : `<button class="btn" ${act('bossLogin')}>구조픽 로그인</button>`}<button class="btn ghost" ${act('loginOpen')}>직원 로그인</button><button class="lk" ${act('fresh')}>로그인했어요, 다시 확인</button></div>` } : { title: '로그인', tabs: true, html: `<div class="empty"><p class="b">로그인하면 볼 수 있어요</p><p>요청과 견적, 거래를 한곳에서 모아 봐요.</p><button class="btn" ${act('loginOpen')}>로그인</button><button class="btn ghost" ${act('joinOpen')}>회원가입</button></div>` }

// 간편 로그인에서 돌아왔을 때. 처음이면 빈 곳만 채우고, 같은 이메일로 가입한 적이 있으면 비밀번호로 한 번만 잇는다
const KEEP = 'hub-draft-' + H
export const draft = () => { try { const v = JSON.parse(sessionStorage.getItem(KEEP) || 'null'); sessionStorage.removeItem(KEEP); if (v && typeof v === 'object') S.D = v } catch { } }
// 도메인을 연결한 플랫폼은 gujo.me 에서 받은 표를 들고 온다. 화면을 그리기 전에 표를 내고 로그인한다
export async function hand() { const [, t] = /^hand-([a-f0-9]{64})$/.exec(LIVE?.so || '') || []; if (t) try { const r = await send('hand', { t }, 'user'); LIVE.so = r.to === 'hello' ? '' : r.to } catch (x) { LIVE.so = 'no:' + x.message } }
export async function arrive() {
  const s = LIVE?.so || ''; if (!s) return; LIVE.so = ''; if (s.startsWith('no:')) return login(s.slice(3)); if (s === 'login') return login(); const [, k, t] = /^(new|link)-([a-f0-9]{64})$/.exec(s) || []; if (!k) return login('로그인을 마치지 못했어요. 다시 해 주세요.')
  let v; try { v = await send('peek', { t }, 'user') } catch (x) { return login(x.message) } S.so = t; const d = D('au'); Object.assign(d, { name: v.name, phone: v.phone, email: v.email || v.loose })
  if (v.ask) return sheet(`<h2>${e(v.by)} 계정 잇기</h2><p>${e(v.email)}로 이미 가입했어요. 비밀번호를 한 번만 넣으면 다음부터 바로 로그인돼요.</p><form data-submit="tieGo" class="form in">${field({ t: 'pw', q: '비밀번호' }, 'au.password', '')}${err()}<button class="btn">잇기</button></form><div class="alt"><button type="button" class="lk" ${act('codeOpen')}>비밀번호 찾기</button></div>`)
  sheet(`<h2>조금만 더 적어 주세요</h2><form data-submit="finishGo" class="form in">${v.email ? `<p class="mut">${e(v.by)} 이메일 ${e(v.email)}</p>` : field({ t: 'email', q: '이메일' }, 'au.email', d.email)}${field({ t: 'text', q: '이름', hint: '업체를 고르기 전에는 가운데를 가려요.', max: 20 }, 'au.name', d.name, 'autocomplete="name"')}${field({ t: 'tel', q: '휴대폰 번호', hint: '고른 업체에만 보여요.' }, 'au.phone', d.phone, 'autocomplete="tel"')}${agree(d)}${err()}<button class="btn">가입하기</button></form>`)
}
// ---------- 위쪽 띠: 무료로 여는 동안의 안내와, 역할이 여럿인 사람의 화면 바꾸기 ----------
export function bar(role) {
  const w = LIVE.look ? {} : S.who || {}, r = [['user', '손님 화면'], w.me?.vid && ['vendor', S.K.w.seller + ' 화면'], w.admin && ['admin', '운영자 화면']].filter(Boolean), trial = !LIVE.look && !LIVE.paid && LIVE.until ? `<p class="trialb">무료로 열어 둔 플랫폼이에요. 남은 시간 <b class="tn" data-until="${Date.parse(LIVE.until)}">${left(Date.parse(LIVE.until))}</b></p>` : ''
  document.documentElement.classList.toggle('nobar', r.length < 2 && !trial)
  return `${trial}${r.length > 1 ? `<div class="bar"><div class="roles" role="group" aria-label="화면 바꾸기">${r.map(([k, t]) => `<button ${act('role', k)} aria-pressed="${role === k}"${role === k ? ' class="on"' : ''}>${e(t)}</button>`).join('')}</div></div>` : ''}`
}

// ---------- 새 소식. 보고 있을 때만 묻고, 적고 있거나 창이 떠 있으면 건드리지 않는다 ----------
let beat = 0; const FAST = new Set(['chat']), MID = new Set(['req', 'deal', 'inbox', 'deals', 'mine', 'chats', 'board', 'bills', 'asks', 'fights'])
const typing = () => { const a = document.activeElement; return a?.matches?.('input:not([type=checkbox]),textarea,select') && !(S.path === 'chat' && a.id === 'say') }
export const seen = () => { beat = 0 }
if (LIVE) { setInterval(async () => { if (document.hidden || !idle() || typing()) return; beat++; const p = S.path, n = FAST.has(p) ? 1 : MID.has(p) ? 4 : 0; if (n) { if (beat % n === 0) { S.dirty = beat % 5 === 0; draw() } } else if (beat % 8 === 0 && (S.who?.me || S.role === 'admin')) { const old = S.boot, b = await ask('boot').catch(() => null); if (b && S.boot === old && old && (b.notes !== old.notes || b.chats !== old.chats)) { S.boot = b; draw() } } }, 4000); document.addEventListener('visibilitychange', () => { if (!document.hidden && idle() && !typing()) { S.dirty = true; draw() } }) }

// ---------- 휴대폰 알림 ----------
const bytes = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))
export const canPush = () => !!LIVE && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
const reg = () => navigator.serviceWorker.register('/hub-sw.js', { scope: LIVE.scope })
export async function pushState() { if (!canPush()) return { can: false }; const r = await navigator.serviceWorker.getRegistration(LIVE.scope), s = await r?.pushManager.getSubscription(), v = await ask('push', { op: 'state', address: s?.endpoint || '' }).catch(() => null); return { can: true, on: !!(s && v?.on), key: v?.key, block: Notification.permission === 'denied' } }
// 알림을 아직 안 켠 사람에게 켤 자리에서 한 번 권한다. 켜면 메일 없이 바로 알 수 있다
let nope = false
export function bell(why) {
  if (!LIVE || nope) return ''
  if (canPush()) return Notification.permission === 'default' ? `<div class="note1 bell">${ic('bell')}<div class="g"><b>${e(why)}</b><p>휴대폰 알림을 켜면 화면을 닫아도 와요.</p></div><button type="button" class="btn sm" ${act('pushOn')}>알림 켜기</button><button type="button" class="icb" aria-label="닫기" ${act('bellOff')}>${ic('x', 16)}</button></div>` : ''
  return /iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone ? `<div class="note1 bell">${ic('bell')}<div class="g"><b>${e(why)}</b><p>아이폰은 사파리의 공유 단추에서 ‘홈 화면에 추가’를 누르고, 새로 생긴 아이콘으로 열면 알림을 켤 수 있어요.</p></div><button type="button" class="icb" aria-label="닫기" ${act('bellOff')}>${ic('x', 16)}</button></div>` : ''
}
export const acts = {
  bellOff: () => { nope = true; draw() },
  loginOpen: () => login(), joinOpen: () => join(),
  loginGo: async () => { const d = D('au'); try { await send('login', { email: d.email, password: d.password }, 'user') } catch (x) { return fail(x) } await joined('로그인했어요.') },
  joinGo: async () => { const d = D('au'); let r; try { r = await send('signup', { ...d }, 'user') } catch (x) { return fail(x) } if (r.code) return sheet(`<h2>이메일을 확인해 주세요</h2><p>${e(d.email)}로 인증번호 여섯 자리를 보냈어요.</p><form data-submit="joinGo" class="form in">${field({ t: 'code', q: '인증번호' }, 'au.code', '')}${err()}<button class="btn">가입 마치기</button></form>`); await joined('가입했어요. 반가워요.') },
  logout: async () => { await send('logout', {}, 'user'); S.role = 'user'; S.who = null; S.boot = null; S.D = {}; toast('로그아웃했어요.'); go('home'); draw() },
  codeOpen: () => sheet(`<h2>비밀번호 찾기</h2><p>가입한 이메일로 인증번호를 보내 드려요.</p><form data-submit="codeGo" class="form in">${field({ t: 'email', q: '이메일' }, 'au.email', D('au').email)}${err()}<button class="btn">인증번호 받기</button></form>`),
  codeGo: async () => { const d = D('au'); try { await send('code', { email: d.email }, 'user') } catch (x) { return fail(x) } sheet(`<h2>새 비밀번호</h2><p>${e(d.email)}로 가입했다면 인증번호가 도착해요. 10분 안에 넣어 주세요.</p><form data-submit="resetGo" class="form in">${field({ t: 'code', q: '인증번호' }, 'au.code', '')}${field({ t: 'newpw', q: '새 비밀번호', hint: '영문과 숫자를 섞어 8자 이상' }, 'au.password', '')}${err()}<button class="btn">바꾸고 로그인</button></form>`) },
  resetGo: async () => { const d = D('au'); try { await send('reset', { email: d.email, code: d.code, password: d.password }, 'user') } catch (x) { return fail(x) } await joined('비밀번호를 바꿨어요.') },
  pwOpen: () => sheet(`<h2>비밀번호 바꾸기</h2><form data-submit="pwGo" class="form in">${field({ t: 'pw', q: '지금 비밀번호', hint: '간편 로그인으로 가입했다면 비워 두세요.' }, 'au.old', '')}${field({ t: 'newpw', q: '새 비밀번호', hint: '영문과 숫자를 섞어 8자 이상' }, 'au.password', '')}${err()}<button class="btn">바꾸기</button></form>`),
  pwGo: async () => { const d = D('au'); try { await send('password', { old: d.old, password: d.password }, 'user') } catch (x) { return fail(x) } drop('au'); shut(); toast('비밀번호를 바꿨어요. 다른 기기에서는 다시 로그인해야 해요.') },
  leaveOpen: () => sheet(`<h2>탈퇴할까요?</h2><p>이름, 연락처, 스크랩이 지워지고 되돌릴 수 없어요. 지난 거래 기록은 법에 따라 이름 없이 남아요.</p><form data-submit="leaveGo" class="form in">${field({ t: 'pw', q: '비밀번호', hint: '간편 로그인으로 가입했다면 비워 두세요.' }, 'au.password', '')}${err()}<button class="btn">탈퇴하기</button></form>`),
  leaveGo: async () => { try { await send('leave', { password: D('au').password, sure: true }, 'user') } catch (x) { return fail(x) } shut(); S.role = 'user'; S.who = null; S.boot = null; S.D = {}; toast('탈퇴했어요. 그동안 고마웠어요.'); go('home'); draw() },
  social: async (_, p) => { try { const r = await send('social', { p, back: location.hash }, 'user'); try { const { [S.id + '.au']: _, ...d } = S.D; sessionStorage.setItem(KEEP, JSON.stringify(d)) } catch { } location.href = r.go } catch (x) { fail(x) } },
  finishGo: async () => { const d = D('au'); let r; try { r = await send('finish', { ...d, t: S.so }, 'user') } catch (x) { return fail(x) } if (r.code) return sheet(`<h2>이메일을 확인해 주세요</h2><p>${e(d.email)}로 인증번호 여섯 자리를 보냈어요.</p><form data-submit="finishGo" class="form in">${field({ t: 'code', q: '인증번호' }, 'au.code', '')}${err()}<button class="btn">가입 마치기</button></form>`); await joined('가입했어요. 반가워요.') },
  tieGo: async () => { const d = D('au'); try { await send('tie', { t: S.so, email: d.email, password: d.password }, 'user') } catch (x) { return fail(x) } await joined('이었어요. 다음부터 바로 로그인돼요.') },
  bossLogin: () => { try { sessionStorage.setItem('gp-login-back', JSON.stringify({ to: location.pathname + location.search + location.hash, at: Date.now() })) } catch { } location.href = '/#/login' },
  fresh: () => { S.who = null; S.boot = null; draw() },
  pushOn: async () => { if (await Notification.requestPermission() !== 'granted') return toast('브라우저 설정에서 알림을 허용해 주세요.', true); const r = await reg(); await navigator.serviceWorker.ready.catch(() => { }); const v = await ask('push', { op: 'state', address: '' }), s = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(v.key) }); await call('push', { op: 'on', sub: s.toJSON() }); toast('알림을 켰어요.'); draw() },
  pushOff: async () => { const r = await navigator.serviceWorker.getRegistration(LIVE.scope), s = await r?.pushManager.getSubscription(); if (s) { await call('push', { op: 'off', address: s.endpoint }); await s.unsubscribe() } toast('알림을 껐어요.'); draw() },
  payGo: async (_, id) => { const r = await call('pay', { id }); location.href = r.url }
}
// 결제가 필요한 거래면 공통 결제 화면으로 간다. 견본에서는 결제한 것으로 치고 넘어간다
export async function payOr(r, then) { if (LIVE && r.pay) { const id = r.id || r.ids[0]; toast('결제 화면으로 가요.'); const p = await call('pay', { id }); location.href = p.url; return new Promise(() => { }) } return then() }
