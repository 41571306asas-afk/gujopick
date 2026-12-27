// 고객 홈페이지용 데이터 창구. 매물은 편집 화면에서 고친 목록에서 오고, 상담 신청은 문의함으로 간다.
const gp = globalThis.$gp, n = v => Number(v) || 0
export const fileUrl = f => f?.url || ''
export async function openStore() {
  const { SHOP, CARS, STAFF, accent } = globalThis.GP_DEALER, now = Date.now()
  const staff = STAFF.map((s, i) => ({ id: 's' + i, name: s[0], no: s[1], phone: s[2] })), who = v => staff.find(s => s.name === v)?.id || ''
  const cars = CARS.map((c, i) => ({ ...c, id: 'c' + (i + 1), created: now - i * 864e5, staff: who(c.staff), sample: false, noOption: !c.options?.length, status: Object.entries({ '판매중': 'sale', '예약중': 'hold', '판매완료': 'sold', '숨김': 'hidden' }).find(x => x[0] === c.status)?.[1] || 'sale',
    photos: (c.photos || []).filter(p => p.pic).map(p => ({ url: p.pic, render: !gp.own(p.pic) })), report: c.report ? { url: c.report, name: '성능·상태점검기록부' } : null, fees: { broker: n(c.broker), agency: n(c.agency), manage: n(c.manage), insure: n(c.insure) },
    show: { on: !!c.hall, order: i, model: c.model3d, paint: n(c.paint), finish: 'gloss', wall: c.wall, name: c.wname } }))
  const shop = { id: 'main', ...SHOP, accent: accent(), kakao: gp.info.kakao || '', ceo: '', bizno: '', staff }
  return { mode: 'site', canEdit: false, watch(k, f) { f(k === 'shop' ? [shop] : k === 'cars' ? cars : []); return () => {} },
    async save(k, id, d) { await gp.send({ name: d.name, phone: d.phone, message: '[' + d.car + '] ' + (d.msg || '상담 신청') }) } }
}
