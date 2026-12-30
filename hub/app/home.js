// 플랫폼마다 다른 첫 화면과 목록 화면
import { S, D, ask, go, at, link, draw, call } from './app.js'
import { e, ic, im, pic, mono, won, man, num, ago, left, stars, empty, act, sheet, shut, carPick, nearBy, LIVE, src } from './ui.js'
import { icard, pcard, trow, rcard, vcard, field } from './user.js'
import { rvRule } from './more.js'
const F = id => S.K.fields.find(f => f.id === id) || S.K.shop?.find(f => f.id === id) || { n: '' }
// 첫 화면의 구역. 사장이 끈 구역과, 아직 보여 줄 것이 없는 구역은 나오지 않는다
export const PARTS = { reviews: ['이렇게 팔았어요', '이만큼 아꼈어요', '맡긴 분들의 후기'], wall: ['지금 올라온 견적', '지금 올라온 맞춤 의뢰'], guide: ['차 주인이 알면 좋은 것'], near: ['가까운 정비소', '가까운 일꾼', '추천 업체', '추천 정비소', '추천 일꾼'], faq: ['자주 묻는 질문'], top: ['많이 찾는 서비스', '많이 팔린 것'], quick: ['닷새 안에 받을 수 있어요'], groups: ['이럴 때 많이 불러요'], cases: ['작업 사례', '이렇게 고쳤어요', '시공후기'], talk: ['동네 이야기', '타 본 사람 이야기'], photo: ['요즘 집 사진'], deals: ['오늘의 특가'], houses: ['집들이'] }
const KEY = Object.fromEntries(Object.entries(PARTS).flatMap(([k, l]) => l.map(t => [t, k])))
const sec = (t, body, more = '', c = '') => !body || S.path !== 'x' && S.K.hide?.includes(KEY[t]) ? '' : `<section class="hs ${c}"><div class="sh"><h2>${t}</h2>${more}</div>${body}</section>`
const any = (l, f) => l?.length ? f(l) : ''
// 사장이 적은 첫 문구. 없으면 디자인의 원래 문구
const line = d => S.K.mine?.line ? e(S.K.mine.line).replace(/\n/g, '<br>') : d, sub = d => S.K.mine?.sub !== undefined ? e(S.K.mine.sub) : d, cta = d => S.K.mine?.cta ? e(S.K.mine.cta) : d
const banners = () => any(S.K.banners, l => `<div class="bans mine hs">${l.map(b => `<${b.url ? `a href="${e(b.url)}" target="_blank" rel="noopener"` : 'div'} class="ban my"${b.bg ? ` style="background:${b.bg}"` : ''}><span>${b.s ? `<small>${e(b.s)}</small>` : ''}<b>${e(b.t)}</b></span>${b.photo ? im(b.photo) : ''}</${b.url ? 'a' : 'div'}>`).join('')}</div>`)
const first = () => LIVE && S.boot.me && !S.boot.me.vid && S.who?.owner ? `<section class="hs"><div class="note1"><b>아직 손님에게 보일 내용이 적어요.</b> 업체가 입점하고 후기가 쌓이면 이 화면이 채워져요. 운영자 화면에서 초대 링크로 첫 업체를 불러 보세요.</div></section>` : ''
const all = (p, t = '모두 보기') => link(p, `${t}${ic('next', 15)}`, 'more')
export const tile = (f, c = '') => `<span class="tile">${f.photo ? im(f.photo, '', 'own') : pic(f.pic, f.pic?.startsWith('c_') ? 'ph1' : '')}</span>`
const cats = (l, to, c = '', plus = '') => `<div class="cats ${c}">${l.filter(f => !S.boot.conf.off.includes(f.id)).map(f => link(to(f), `${tile(f)}<span>${e(f.n)}</span>`)).join('')}${plus}</div>`
const steps = l => `<ol class="steps">${l.map(([t, d]) => `<li><b>${t}</b><p>${d}</p></li>`).join('')}</ol>`
const faq = () => `<div class="faq">${S.K.faq.map(([q, a]) => `<details><summary>${e(q)}</summary><p>${e(a)}</p></details>`).join('')}</div>`
const join = (t, p) => S.boot.me?.vid || S.K.hide?.includes('join') ? '' : `<section class="join"><div><h2>${t}</h2><p>${p}</p></div>${link('apply', '자세히', 'btn')}</section>`
const ban = (to, small, b, p, c = '') => link(to, `<span><small>${small}</small><b>${b}</b></span>${pic(p)}`, 'ban ' + c)
const wall = l => !l.length ? '' : `<div class="wall">${l.map(r => link(['ask', r.field], `${r.photo ? im(r.photo) : `<span class="noimg">${ic('doc', 20)}</span>`}<div class="g"><b>${e(r.title)}</b><p class="mut">${r.region ? e(r.region) + ', ' : ''}${ago(r.at)}</p></div><span class="cntb${r.n ? '' : ' z'}">${r.n ? `견적 ${r.n}` : '대기 중'}</span>`, 'row')).join('')}</div>`
const rcar = l => !l.length ? '' : `<div class="car">${l.map(r => `<article class="rc" data-key="${r.id}">${src(r.photo) ? `<div class="ph">${im(r.photo)}</div>` : ''}<b>${e(r.title)}</b><p class="tn pr">${man(r.price)}원</p>${r.gain > 0 ? `<p class="gain">${S.K.high ? `${man(r.gain)}원 더 받았어요` : `${man(r.gain)}원 아꼈어요`}</p>` : ''}<p class="q3">${e(r.t)}</p></article>`).join('')}</div>`
const pcs = l => !l.length ? '' : `<div class="car pcs">${l.map(p => link(['post', p.id], `${im(p.photos[0])}<b>${e(p.title)}</b><small>${e(p.region)}${p.price ? `, ${man(p.price)}원` : ''}</small>`, 'pp')).join('')}</div>`
const pf = p => `<article class="pf" data-key="${p.id}">${link(['post', p.id], `${im(p.photos[0], p.title)}<span class="by"><b>${e(p.title)}</b>${e(p.by)}</span>`)}<button class="sv${S.boot.scraps.includes(p.id) ? ' on' : ''}" aria-pressed="${S.boot.scraps.includes(p.id)}" aria-label="${e(p.title)} 스크랩" ${act('scrap', p.id)}>${ic('mark', 20)}</button></article>`

const HOME = {
  // 크리: 한 줄 약속, 물건 종류, 판 사람 이야기, 지금 올라온 견적, 안내 세 칸
  async worth() {
    const [r, w] = await Promise.all([ask('reviews', { n: 7 }), ask('wall', { n: 6 })])
    return { html: `${link('ask', `<h1>${line('내 명품,<br>값부터 견줘 보고<br>파세요')}</h1><span class="go">${cta('견적 받기')}${ic('next', 15)}</span>${S.K.cover ? im(S.K.cover, '', 'pic3') : pic('c_watch')}`, 'hw')}${banners()}${first()}
${sec('어떤 명품을 파시나요?', cats(S.K.fields, f => ['ask', f.id], '', link('help', `<span class="tile">${pic('pick')}</span><span>이용 안내</span>`)))}
${sec('이렇게 팔았어요', rcar(r.list) + rvRule(), all('reviews'))}
${sec('지금 올라온 견적', wall(w.list), `<span class="mut">모두 ${num(w.total)}건</span>`, 'band')}
<div class="bans hs">${ban('ask', '파는 사람은', '수수료 0원', 'zero')}${ban('ask', '가지러 갈게요', '퀵, 택배, 매장 방문', 'scoot')}${ban('help', '궁금한 점', '자주 묻는 질문', 'ask')}</div>${join('명품을 사시나요?', '사고 싶은 물건에만 값을 불러요.')}`, fab: `<div class="fab">${link('ask', `${ic('plus', 19, 2.2)}${S.K.w.ask}`, 'btn')}</div>` }
  },
  // 카닥: 큰 수리 견적 칸, 소모품 세 칸, 안내 띠, 수리 사례, 오너 이야기, 정비소 모집
  async dent() {
    const [r, vs] = await Promise.all([ask('reviews', { n: 6, field: 'body' }), ask('vendors')]), low = f => Math.min(...vs.flatMap(v => v.prices.filter(p => p.field === f).map(p => p.p))), d = D('ask'), sel = d.a?.panel || []
    return { html: `<section class="hd"><h1>${line('어디를 다쳤나요?')}</h1><p>${sub('다친 곳을 누르면 정비소가 수리비를 보내요.')}</p>${carPick(sel, true, d.v || 0).replaceAll('data-do="many"', 'data-do="panelGo"')}${sel.length ? `<p class="sel" aria-live="polite">${e(sel.join(', '))}</p>` : ''}${link(['ask', 'body'], cta(e(S.K.w.ask)), 'btn')}</section>${banners()}${first()}
<div class="tri">${S.K.fields.filter(f => f.ask === false).map(f => link(['prices', f.id], `<b>${e(f.n)}</b><span class="tn">${Number.isFinite(low(f.id)) ? man(low(f.id)) + '원부터' : ''}</span>${pic(f.pic)}`)).join('')}</div>
<div class="hs t0">${ban('help', '맡긴 뒤에 수리비가 늘면', '허락해야만 붙어요', 'shield', 'ti')}</div>
${sec('이만큼 아꼈어요', rcar(r.list) + rvRule(), all('reviews'))}
${sec('차 주인이 알면 좋은 것', `<div class="guide">${S.K.guide.map(([t, , p], i) => `<button ${act('guide', i)}><span>${e(t)}</span>${p?.src ? im(p) : pic(['zero', 'roller', 'cam'][i % 3])}</button>`).join('')}</div>`)}
${sec((!LIVE || S.boot.me?.region ? '가까운' : '추천') + ' 정비소', any(vs, l => `<div class="list">${l.sort(nearBy).slice(0, 3).map(vcard).join('')}</div>`), all('vendors'))}
${sec('자주 묻는 질문', faq())}${join('정비소를 하시나요?', '사진을 보고 할 수 있는 차에만 값을 불러요.')}` }
  },
  // 크몽: 검색, 분야, 많이 찾는 서비스, 빨리 되는 서비스, 후기와 의뢰
  async skill() {
    const [is, r, w] = await Promise.all([ask('items'), ask('reviews', { n: 6 }), ask('wall', { n: 4 })]), quick = is.slice(4).filter(i => Math.min(...i.packs.map(p => p.d)) <= 5), top = is.find(i => i.id === 'g5') || is[0]
    return { html: `<section class="hk"><div><h1>${line('가게에 필요한 솜씨,<br>여기서 찾으세요')}</h1><form class="find" data-submit="srch">${ic('find', 21, 2)}<input id="hq" type="text" placeholder="무엇이 필요하세요?" data-in="sr.q" value="${e(D('sr').q || '')}" aria-label="서비스 찾기"><button class="btn sm">찾기</button></form><div class="chips">${S.K.words.map(x => `<button class="chip" ${act('srchw', x)}>${e(x)}</button>`).join('')}</div></div>${top ? link(['item', top.id], `${im(top.photos[0], top.name)}<div><b>${e(top.name)}</b><span>${won(top.price)}부터, ${e(top.vname)}</span></div>`, 'show') : S.K.cover ? `<div class="show">${im(S.K.cover)}</div>` : ''}</section>${banners()}${first()}
<section class="hs">${cats(S.K.fields, f => ['search', f.id], 'eight')}</section>
${sec('많이 찾는 서비스', any(is.slice(0, 4), l => `<div class="gridi">${l.map(i => icard(i)).join('')}</div>`), all('search'), 'band')}
${sec('닷새 안에 받을 수 있어요', any(quick.slice(0, 4), l => `<div class="gridi">${l.map(i => icard(i)).join('')}</div>`), `<button class="more" ${act('srchd', 5)}>모두 보기${ic('next', 15)}</button>`)}
<div class="duo">${sec('맡긴 분들의 후기', r.list.length ? r.list.slice(0, 3).map(rcard).join('') + rvRule() : '', all('reviews'), 'band')}${sec('지금 올라온 맞춤 의뢰', `${wall(w.list)}<p class="mut">찾는 서비스가 없으면 의뢰를 올리세요. 전문가가 값과 날짜를 제안해요.</p>${link('ask', S.K.w.ask, 'btn tint')}`)}</div>
${join('솜씨가 있으세요?', '서비스를 올리면 손님이 직접 주문해요.')}` }
  },
  // 숨고: 무엇이 필요한지 묻기, 서비스 칸, 상황별 묶음, 일꾼, 사례와 후기, 가입
  async hand() {
    const q = (D('hq').q || '').trim(), l = S.K.fields.filter(f => !q || (f.n + (WORDS[f.id] || '')).includes(q)), [cs, r, ps, vs] = await Promise.all([ask('posts', { type: 'case' }), ask('reviews', { n: 6 }), ask('posts', { type: 'talk', n: 3 }), ask('vendors')])
    return { html: `<section class="hh"><h1>${line('어떤 일손이 필요하세요?')}</h1><form class="find" data-submit="hfind">${ic('find', 20, 2)}<input id="hq" type="text" placeholder="청소, 이사, 물 새요" data-in="hq.q" data-live="hlive" value="${e(D('hq').q || '')}" aria-label="일 찾기"></form></section>
<section class="hs t0">${l.length ? cats(l, f => ['ask', f.id], 'five') : empty('찾는 일이 없어요', '다른 말로 찾아 보세요.')}</section>
<div class="hs">${ban('help', '고르기 전까지', '연락처는 보이지 않아요', 'shield', 'ti')}</div>${banners()}${first()}
${sec('이럴 때 많이 불러요', `<div class="car grp">${S.K.groups.map(([t, ids]) => [t, ids.filter(i => F(i).pic)]).filter(g => g[1].length).map(([t, ids]) => `<div class="gc"><b>${t}</b>${ids.map(i => link(['ask', i], `${pic(F(i).pic)}<span>${e(F(i).n)}</span>${ic('next', 16)}`)).join('')}</div>`).join('')}</div>`)}
${sec((!LIVE || S.boot.me?.region ? '가까운' : '추천') + ' 일꾼', any(vs, l => `<div class="list">${l.sort(nearBy).slice(0, 3).map(vcard).join('')}</div>`), all('vendors'), 'band')}
${sec('작업 사례', pcs(cs), all('cases'))}
${sec('맡긴 분들의 후기', r.list.length ? r.list.slice(0, 3).map(rcard).join('') + rvRule() : '', all('reviews'), 'band')}
${sec('동네 이야기', any(ps, l => `<div class="list">${l.map(trow).join('')}</div>`), all('board'))}
${join('일손이 되어 주실래요?', '사업자 확인만 끝나면 요청이 와요.')}` }
  },
  // 오늘의집: 큰 집 사진, 바로 가기, 사진, 집들이, 상품 종류, 특가, 시공, 많이 팔린 것
  async room() {
    const [ph, hs, is, cs] = await Promise.all([ask('posts', { type: 'photo' }), ask('posts', { type: 'house' }), ask('items'), ask('posts', { type: 'case' })]), h = hs[0], d = D('rk'), rank = is.filter(i => !d.f || i.field === d.f).slice(0, 4), deals = is.filter(i => i.deal)
    return { html: `${S.K.mine?.line ? `<h1 class="pt">${line('')}</h1>` : ''}${h || ph.length ? '' : `<section class="hr one">${S.K.cover ? im(S.K.cover) : pic(S.K.face)}<div><h1>${line('우리 집을 처음으로<br>올려 보세요')}</h1><p>${sub('사진 속 물건은 그 자리에서 살 수 있어요.')}</p>${link(['write', 'house'], '집들이 올리기', 'btn')}</div></section>`}<section class="hr${h || ph.length ? '' : ' none'}">${h ? link(['post', h.id], `${im(h.photos[0], h.title)}<div><h1>${e(h.title)}</h1><p>${e(h.by)}의 집들이</p></div>`) : ''}<div class="side">${ph.slice(0, 2).map(p => link(['post', p.id], im(p.photos[0], p.title))).join('')}</div></section>
<nav class="hs" aria-label="바로 가기"><div class="cats eight">${[['shop', '쇼핑', 'bag'], ['houses', '집들이', 'home'], ['works', '시공', 'roller'], [['ask'], '시공 견적', 'form'], ['board', '질문', 'chat'], [['write', 'photo'], '사진 올리기', 'cam'], ['scraps', '스크랩', 'heart'], ['deals', '내 주문', 'box']].map(([p, t, i]) => link(p, `<span class="tile">${pic(i)}</span><span>${t}</span>`)).join('')}</div></nav>${banners()}${first()}
${sec('요즘 집 사진', any(ph.slice(0, 6), l => `<div class="feed">${l.map(pf).join('')}</div>`), '', 'band')}
${deals.length ? sec('오늘의 특가', `<div class="gridi">${deals.slice(0, 4).map(i => icard(i)).join('')}</div>`, all('shop')) : ''}
${sec('집들이', any(hs, l => `<div class="gridp n3">${l.slice(0, 6).map(pcard).join('')}</div>`), all('houses'), 'band')}
${sec('이렇게 고쳤어요', !cs.length ? '' : `<div class="gridp n2">${cs.slice(0, 4).map(p => link(['post', p.id], `${im(p.photos[0])}<b>${e(p.title)}</b><small>${e(p.region)}, ${man(p.price)}원</small>`, 'pp')).join('')}</div>`, all('works'))}
${sec('많이 팔린 것', !is.length ? '' : `<div class="chips scr">${[{ id: '', n: '전체' }, ...S.K.shop].map(x => `<button class="chip${(d.f || '') === x.id ? ' on' : ''}" aria-pressed="${(d.f || '') === x.id}" ${act('pick', ['rk.f', x.id])}>${e(x.n)}</button>`).join('')}</div><div class="gridi">${rank.map((i, n) => icard(i, n + 1)).join('')}</div>`, '', 'band')}
${join('가구를 팔거나 시공을 하시나요?', '구경하던 손님이 바로 찾아와요.')}` }
  },
  // 오늘의카: 추천 업체 큰 사진, 숫자, 시공 종류, 특가, 시공후기, 추천 업체
  async car() {
    const d = D('cm'), mt = d.m === '정비', sz = S.boot.car?.size, fs = S.K.fields.filter(f => S.K.maint.includes(f.id) === mt), [vs, cs, is, os, rv] = await Promise.all([ask('vendors'), ask('posts', { type: 'case', size: sz }), ask('items', { deal: true }), ask('posts', { type: 'owner', n: 3 }), ask('reviews', { n: 1 })]), v2 = vs.filter(v => v.fields.some(f => fs.some(x => x.id === f)))
    const vh = v2.filter(v => src(v.photo)), c2 = cs.filter(p => fs.some(f => f.id === p.field)), none = !cs.length
    return { head: `<button class="mycar" ${act('carAsk')}>${S.boot.car ? e(S.boot.car.name) : '내 차 등록'}${ic('down', 14, 2.2)}</button>`, html: `${vh.length ? '' : `<section class="hr one">${S.K.cover ? im(S.K.cover) : pic(S.K.face)}<div><h1>${line('내 차에 맞는 것만<br>보여 드려요')}</h1><p>${sub('하고 싶은 것을 적으면 업체가 값을 보내요.')}</p>${link('ask', cta(e(S.K.w.ask)), 'btn')}</div></section>`}${S.K.mine?.line && vh.length ? `<h1 class="pt">${line('')}</h1>` : ''}<section class="car heroc${vh.length ? '' : ' none'}">${vh.slice(0, 5).map(v => link(['vendor', v.id], `${im(v.photo)}<div><p>${e(v.region)}에서 ${e(F(v.fields[0]).n)} 찾는다면</p><h2>${e(v.name)}</h2><span class="cta">시공후기 보기</span></div>`)).join('')}</section>
${banners()}${first()}<div class="nums3${cs.length + rv.n ? '' : ' none'}"><div><b class="tn">${cs.length}</b><span>${sz ? e(sz) + ' ' : ''}시공후기</span></div><div><b class="tn">${vs.length}</b><span>시공 업체</span></div><div><b class="tn">${rv.stars.toFixed(1)}</b><span>평균 별점</span></div></div>
<section class="hs"><div class="sh"><h2>무엇을 할까요?</h2><div class="seg mini">${['꾸미기', '정비'].map(x => `<button class="${(d.m || '꾸미기') === x ? 'on' : ''}" aria-pressed="${(d.m || '꾸미기') === x}" ${act('pick', ['cm.m', x])}>${x}</button>`).join('')}</div></div>${cats(fs, f => ['cases', f.id], 'three')}</section>
${sec(sz ? `${e(sz)} 시공후기` : '시공후기', none ? '' : c2.length ? `<div class="gridp">${c2.slice(0, 4).map(ccard).join('')}</div>` : empty('이 차에 맞는 후기가 아직 없어요'), all('cases'), 'band')}
${is.length ? sec('오늘의 특가', `<div class="gridi">${is.map(i => icard(i)).join('')}</div>`, all('shop')) : ''}
<div class="hs">${ban('ask', '무엇을 할지 못 정했나요?', '업체에 물어보고 견적 받기', 'chat', 'ti')}</div>
${sec('추천 업체', any(v2.slice(0, 3), l => `<div class="list">${l.map(vcard).join('')}</div>`), all('vendors'), 'band')}
${sec('타 본 사람 이야기', any(os, l => `<div class="list">${l.map(trow).join('')}</div>`), all('owners'))}
${join('시공 업체를 하시나요?', '값표와 시공후기를 올리면 예약이 들어와요.')}` }
  }
}
const WORDS = { clean: '입주 이사 청소 곰팡이 먼지', move: '용달 짐 원룸 이사', paint: '벽지 페인트 도배 칠', fix: '전등 문 선반 커튼 조립 고장', tap: '물 새 수도 막힘 변기 배관', pt: '헬스 피티 다이어트 운동', piano: '음악 악기 레슨', study: '영어 수학 공부', photo: '돌잔치 스냅 촬영', pet: '강아지 애견 고양이' }
export const ccard = p => `<article class="cc" data-key="${p.id}">${link(['post', p.id], `${im(p.photos[0], p.title)}<b>${e(p.title)}</b><p class="mut">${e(p.car || p.by)}${p.region ? `, ${e(p.region)}` : ''}</p>${p.price ? `<p class="pr tn">${won(p.price)}</p>` : ''}`)}<button class="sv${S.boot.scraps.includes(p.id) ? ' on' : ''}" aria-pressed="${S.boot.scraps.includes(p.id)}" aria-label="${e(p.title)} 스크랩" ${act('scrap', p.id)}>${ic('mark', 19)}</button></article>`
const chips = (path, l, v) => `<div class="chips scr">${[{ id: '', n: '전체' }, ...l].map(x => `<button class="chip${(v || '') === x.id ? ' on' : ''}" aria-pressed="${(v || '') === x.id}" ${act('pick', [path, x.id])}>${e(x.n)}</button>`).join('')}</div>`
const sel = (path, v, l, lab) => `<select data-in="${path}" data-go="1" aria-label="${lab}">${l.map(([a, b]) => `<option value="${a}"${(v || '') === String(a) ? ' selected' : ''}>${b}</option>`).join('')}</select>`
const seen = (d, f) => { if (f && d.seen !== f) { d.seen = f; d.f = f } return d }
const SORT = [['', '많이 팔린 순'], ['star', '별점 높은 순'], ['low', '낮은 값'], ['high', '높은 값'], ['new', '새로 온 순']]

export const screens = {
  home: async () => ({ title: '', tabs: true, ...await HOME[S.id]() }),
  async search(f) { const d = seen(D('sr'), f), l = await ask('items', { field: d.f, q: d.q, max: +d.m || 0, days: +d.d || 0, sort: d.s }); return { title: '찾기', tabs: true, html: `<form class="find" data-submit="srch">${ic('find', 20)}<input id="sq" type="text" placeholder="로고, 메뉴 사진, 홈페이지" data-in="sr.q" value="${e(d.q || '')}" aria-label="서비스 찾기"><button class="btn sm">찾기</button></form>${chips('sr.f', S.K.fields, d.f)}<div class="line2"><p class="mut">${l.length}개</p>${sel('sr.m', d.m, [['', '값 상관없음'], [100000, '10만원까지'], [300000, '30만원까지'], [500000, '50만원까지']], '값')}${sel('sr.d', d.d, [['', '날짜 상관없음'], [2, '이틀 안'], [5, '닷새 안'], [7, '일주일 안']], '걸리는 날')}${sel('sr.s', d.s, SORT, '순서')}</div>${l.length ? `<div class="gridi">${l.map(i => icard(i)).join('')}</div>` : empty('찾는 서비스가 없어요', '맞춤 의뢰를 올리면 전문가가 먼저 제안해요.', link('ask', S.K.w.ask, 'btn'))}` } },
  async shop(f) { const d = seen(D('sh'), f), sz = S.boot.car?.size, l = await ask('items', { type: 'goods', field: d.f, q: d.q, sort: d.s, fit: sz && !d.all ? sz : '' }); return { title: S.id === 'car' ? '용품' : '쇼핑', tabs: true, html: `<form class="find" data-submit="find">${ic('find', 20)}<input id="shq" type="text" placeholder="찾는 물건" data-in="sh.q" value="${e(d.q || '')}" aria-label="상품 찾기"></form>${cats(S.K.shop, x => ['shop', x.id], S.K.shop.length > 4 ? 'six' : '').replaceAll(`href="${at('shop', d.f || '-')}"`, `aria-current="true" href="${at('shop', d.f || '-')}"`)}<div class="line2"><p class="mut">${d.f ? e(F(d.f).n) + ' ' : ''}${l.length}개${d.f ? ` <button class="lk in" ${act('pick', ['sh.f', ''])}>전체 보기</button>` : ''}</p>${sz ? `<label class="ck"><input type="checkbox" data-in="sh.all" data-live="redraw"${d.all ? ' checked' : ''}>안 맞는 것도 보기</label>` : ''}${sel('sh.s', d.s, SORT, '순서')}</div>${l.length ? `<div class="gridi">${l.map(i => icard(i)).join('')}</div>` : empty('맞는 물건이 없어요')}` } },
  async houses() { const d = D('hs'), l = (await ask('posts', { type: 'house', sort: d.s })).filter(p => !d.p || (d.p === '1' ? p.py < 10 : d.p === '2' ? p.py >= 10 && p.py < 20 : p.py >= 20)); return { title: '집들이', tabs: true, html: `<div class="sh"><h1 class="pt">집들이</h1>${link(['write', 'house'], '우리 집 올리기', 'btn sm')}</div>${chips('hs.p', [{ id: '1', n: '10평 아래' }, { id: '2', n: '10평대' }, { id: '3', n: '20평 넘음' }], d.p)}<div class="gridp wide">${l.map(pcard).join('') || empty('맞는 집이 없어요')}</div>` } },
  async works() { const d = D('wk'), [l, v, r] = await Promise.all([ask('posts', { type: 'case', field: d.f }), ask('vendors', { field: d.f || '' }), ask('reviews', { field: d.f })]), v2 = v.filter(x => x.fields.some(f => f !== 'whole' || x.tags.length)); return { title: '시공', tabs: true, html: `<section class="join top"><div><h1>집 고치기 전에 값부터</h1><p>평수와 사진을 올리면 업체들이 견적을 보내요.</p></div>${link('ask', S.K.w.ask, 'btn')}</section>${chips('wk.f', S.K.fields, d.f)}${sec('시공 사례', l.length ? `<div class="gridp${l.length < 3 ? ' n2' : ''}">${l.map(p => link(['post', p.id], `${im(p.photos[0])}<b>${e(p.title)}</b><small>${e(p.region)}${p.price ? `, ${man(p.price)}원` : ''}</small>`, 'pp')).join('')}</div>` : empty('아직 사례가 없어요'))}<div class="duo">${sec('시공 업체', `<div class="list">${v2.map(vcard).join('')}</div>`)}${sec('시공 후기', (r.list.filter(x => !x.item).map(rcard).join('') || '<p class="mut">아직 후기가 없어요.</p>') + rvRule())}</div>` } },
  async cases(f) { const d = seen(D('cs'), f), sz = S.boot.car?.size, l = await ask('posts', { type: 'case', field: d.f, region: d.r, size: sz && !d.all ? sz : '', sort: d.s }); return { title: S.id === 'car' ? '시공후기' : '작업 사례', tabs: true, html: `<h1 class="pt">${S.id === 'car' ? '시공후기' : '작업 사례'}</h1>${chips('cs.f', S.K.fields, d.f)}<div class="line2"><p class="mut">${l.length}개</p>${sz ? `<label class="ck"><input type="checkbox" data-in="cs.all" data-live="redraw"${d.all ? ' checked' : ''}>다른 차도 보기</label>` : ''}${sel('cs.r', d.r, [['', '모든 지역'], ...[...new Set(S.K.regions.map(r => r.split(' ')[0]))].map(r => [e(r), e(r)])], '지역')}${sel('cs.s', d.s, [['', '새로 온 순'], ['like', '좋아요 순']], '순서')}</div>${l.length ? `<div class="gridp">${l.map(ccard).join('')}</div>` : empty('조건에 맞는 것이 없어요')}` } },
  async owners() { const l = await ask('posts', { type: 'owner' }); return { title: '오너 리뷰', tabs: true, html: `<div class="sh"><h1 class="pt">오너 리뷰</h1>${link(['write', 'owner'], '쓰기', 'btn sm')}</div>${l.length ? `<div class="gridp">${l.map(ccard).join('')}</div>` : empty('첫 이야기를 올려 주세요')}` } },
  // 오늘의카의 예상견적처럼 업체마다 값표를 펼쳐 놓는다. 문콕에서는 소모품 값을 견주는 화면으로 쓴다
  async prices(f) {
    const d = seen(D('pr'), f), car = S.id === 'car', sz = d.z || S.boot.car?.size || (car ? '중형' : ''), fs = S.K.fields.filter(x => car || x.ask === false), vs = await ask('vendors', { field: d.f, region: d.r, sort: d.s === 'low' ? '' : d.s }), rows = vs.map(v => ({ v, l: v.prices.filter(p => (!d.f || p.field === d.f) && (!p.size || !sz || p.size === sz)) })).filter(x => x.l.length)
    if (d.s === 'low' || !car && !d.s) rows.sort((a, b) => Math.min(...a.l.map(p => p.p)) - Math.min(...b.l.map(p => p.p)))
    return { title: car ? '예상견적' : F(d.f).n || '소모품', tabs: car, back: !car, html: `${car ? '<h1 class="pt">예상견적</h1>' : ''}${chips('pr.f', fs, d.f)}${car ? `<div class="fd"><span class="lb">차 크기</span><div class="chips scr">${S.K.sizes.map(x => `<button class="chip${sz === x ? ' on' : ''}" aria-pressed="${sz === x}" ${act('pick', ['pr.z', x])}>${x}</button>`).join('')}</div></div>` : ''}<div class="line2"><p class="mut">${rows.length}곳</p>${sel('pr.r', d.r, [['', '모든 지역'], ...[...new Set(S.K.regions.map(r => r.split(' ')[0]))].map(r => [e(r), e(r)])], '지역')}${sel('pr.s', d.s, car ? [['', '후기 많은 순'], ['low', '낮은 값'], ['near', '가까운 순']] : [['', '낮은 값'], ['near', '가까운 순']], '순서')}</div>
${rows.map(({ v, l }) => `<article class="pcd" data-key="${v.id}">${link(['vendor', v.id], `${mono(v.name)}<span><b>${e(v.name)}</b><small>${e(v.region)}${v.km ? `, ${v.km}km` : ''}</small></span>${stars(v.stars, v.reviews)}`, 'who')}<ul class="plist">${l.map(p => `<li><span>${e(p.n)}</span><b class="tn">${won(p.p)}</b><button class="btn sm" ${act('bookAsk', [v.id, p.id, p.n, p.p, v.name])}>예약</button></li>`).join('')}</ul></article>`).join('') || empty('조건에 맞는 곳이 없어요')}${car ? link('ask', '원하는 시공이 없으면 상담 받기', 'btn ghost') : ''}` }
  }
}
export const acts = {
  turn: (_, n) => { const d = D('ask'); d.v = ((d.v || 0) + n + 4) % 4; draw() },
  guide: (_, i) => { const [t, b, p] = S.K.guide[i]; sheet(`<h2>${e(t)}</h2><div class="strip one">${im(p?.src ? p : { src: `img/${p}.webp` })}</div><p class="pre">${e(b)}</p><button class="btn" ${act('shut')}>알겠어요</button>`) },
  panelGo: (_, [, n]) => { const d = D('ask'), a = d.a ||= {}, l = a.panel ||= []; a.panel = l.includes(n) ? l.filter(x => x !== n) : [...l, n]; d.field = 'body'; draw() },
  srch: () => S.path === 'search' ? draw() : go('search'), srchw: (_, w) => { D('sr').q = w; D('sr').f = ''; go('search') }, srchd: (_, n) => { Object.assign(D('sr'), { d: String(n), q: '', f: '' }); go('search') },
  hfind: () => { const q = (D('hq').q || '').trim(), f = S.K.fields.find(f => (f.n + (WORDS[f.id] || '')).includes(q)); f && q ? go('ask', f.id) : draw() }, hlive: () => draw(), redraw: () => draw()
}
// ---------- 여섯 개 모아 보기 ----------
export const lobby = (KINDS, nosave) => `<main class="lob"><header><h1>웹플랫폼 여섯 개를<br>직접 써 보세요</h1><p>손님으로 요청을 올리면 예시 업체들이 몇 초 안에 견적을 보내요. 맨 위에서 업체와 운영자로도 바꿔 볼 수 있어요.</p></header><div class="lgrid">${Object.values(KINDS).map(K => `<a class="lc k-${K.id}" href="#${K.id}-home"><h2>${e(K.name)}</h2><p class="lw">${e(K.what)}</p><p>${e(LOB[K.id])}</p>${pic(K.face)}</a>`).join('')}</div><footer><p>업체, 이름, 값, 후기는 지어낸 예시예요. 해 본 내용은 이 기기의 브라우저에만 남아요. 결제는 아직 연결하지 않아서 돈이 나가지 않아요.</p>${nosave ? '<p><b>이 브라우저는 저장을 막아 두어서 창을 닫으면 처음으로 돌아가요.</b></p>' : ''}</footer></main>`
const LOB = { worth: '업체들이 부른 값을 견줘 보고 팔아요.', dent: '다친 곳을 누르면 수리비가 와요.', skill: '구성을 고르고 바로 맡겨요.', hand: '몇 가지 답하면 견적이 와요.', room: '사진 속 물건을 눌러 바로 사요.', car: '내 차에 맞는 값을 보고 예약해요.' }
