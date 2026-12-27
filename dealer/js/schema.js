// What a listing holds, what the law asks a dealer to show with it, and how the money adds up.

// What can stand in the hall. dir = folder under cars/. Real models may be used commercially (CC BY 4.0); near = how close the visitor may come, for a model with fewer points; the covered
// shapes are sheets draped over three of them, for any car that has no model; 'photo' hangs the listing's own photo on the light wall.
export const MODELS = [
  { id: 'ferrari-296', dir: 1, name: 'Ferrari 296 GTB', by: 'saba.tchanturia1', src: 'https://sketchfab.com/3d-models/ferrari-296-gtb-9bf45e6115f24b2ca23813b76df16b11' },
  { id: 'mclaren-720s', dir: 2, name: 'McLaren 720S', by: 'Ddiaz Design', src: 'https://sketchfab.com/3d-models/2017-mclaren-720s-738727995dd7489086975659fe852637' },
  { id: 'rr-ghost', dir: 3, name: 'Rolls-Royce Ghost', by: 'kurojishi', src: 'https://sketchfab.com/3d-models/rolls-royce-ghost-1f614e803fc24946b83bdc2dd9926d62' },
  { id: 'rr-cullinan', dir: 4, name: 'Rolls-Royce Cullinan', by: 'DEMON_SCARY1235 / Merc_TV', src: 'https://sketchfab.com/3d-models/rolls-royce-cullinan-2018-ab7e7e11a9ff48f1a147370c8c6c20f0' },
  { id: 'volvo-s90', dir: 12, name: 'Volvo S90', by: 'lazercar', src: 'https://sketchfab.com/3d-models/volvo-s90-recharge-free-9462b07c10244fd4a28d86846dc9e3a9' },
  { id: 'audi-a7', dir: 13, name: 'Audi A7 스포트백', by: 'Chrisaelus', src: 'https://sketchfab.com/3d-models/audi-a7-sportback-2018-55-tfsi-8a045bc6d5744992828026d7ff78c735' },
  { id: 'audi-etron-gt', dir: 14, name: 'Audi e-tron GT', by: 'gbarzu', src: 'https://sketchfab.com/3d-models/audi-e-tron-gt-made-with-blender-a48a8c4ac4474c47b8ddf5bba754db40' },
  { id: 'audi-q3', dir: 15, name: 'Audi Q3 스포트백', by: '3DCars4U', src: 'https://sketchfab.com/3d-models/audi-q3-sportback-a0159b9bee094c2d8f9b9d5694c94f45' },
  { id: 'mercedes-e-w212', dir: 16, name: 'Mercedes-Benz E 클래스 (W212)', by: 'Peter_D', src: 'https://sketchfab.com/3d-models/mercedes-e-class-w212-119c5e10733142b197aa53b86f6aeb04' },
  { id: 'bmw-3-touring', dir: 17, name: 'BMW 3시리즈 투어링 (F31)', by: 'Naveen Manja', src: 'https://sketchfab.com/3d-models/bmw-3-car-demo-93fce305fc644254a20f01fda89abe97' },
  { id: 'mercedes-eqe', dir: 18, name: 'Mercedes-AMG EQE', by: 'Casacade Models', src: 'https://sketchfab.com/3d-models/mercedes-benz-eqe-amg-1f1dfa0adfc943039d3870a5b958f069' },
  { id: 'porsche-911-4s', dir: 19, name: 'Porsche 911 카레라 4S (991)', by: 'Lionsharp Studios', src: 'https://sketchfab.com/3d-models/free-porsche-911-carrera-4s-d01b254483794de3819786d93e0e1ebf', lic: 'CC BY-SA 4.0' },
  { id: 'porsche-911-ts', dir: 20, name: 'Porsche 911 터보 S (992)', by: 'SeKali', src: 'https://sketchfab.com/3d-models/porsche-911-turbo-s-68d8ef218d7e42adbd4425dc43629705' },
  { id: 'huracan-2020', dir: 21, name: 'Lamborghini 우라칸 EVO', by: 'Kirigami', src: 'https://sketchfab.com/3d-models/lamborghini-huracan-2020-370b7cce49864e0fb4651879d0fee18c' },
  { id: 'aston-db11', dir: 22, name: 'Aston Martin DB11', by: 'Hari Prasath R', src: 'https://sketchfab.com/3d-models/2017-aston-martin-db11-52l-twin-turbo-v12-936854ba7dde46f09a47d355d433808c' },
  { id: 'genesis-g70', dir: 23, name: '제네시스 G70', by: 'Lucas.Karlsmoen', src: 'https://sketchfab.com/3d-models/genesis-g70-ded2c8428fb9499ebd2bfc69c5592b02' },
  { id: 'kia-k5-2021', dir: 24, name: '기아 K5 (3세대)', by: 'ua1k', src: 'https://sketchfab.com/3d-models/kia-optima-k5-2021-3d-modele-98b27f2c284146b7b64698f094c0f7d5', more: '바퀴는 제네시스 G70 모델(Lucas.Karlsmoen, CC BY 4.0)에서 가져옴' },
  { id: 'kia-k5-2010', dir: 25, name: '기아 K5 (1세대)', by: 'Savelliy 07', src: 'https://sketchfab.com/3d-models/kia-optima-k5-a50e6423aa49488bb1e6936979884748' },
  { id: 'hyundai-tucson15', dir: 27, name: '현대 투싼 (3세대)', by: 'razor24', src: 'https://sketchfab.com/3d-models/2015-hyundai-tucson-7674a3bd168a451daf73fc0a33d39589' },
  { id: 'hyundai-kona22', dir: 28, name: '현대 코나', by: 'Techno Kunal Gamerz', src: 'https://sketchfab.com/3d-models/hyundai-kona-2022-7d1d7fda8e0a445491ddff8634d8de95' },
  { id: 'hyundai-starex', dir: 29, name: '현대 그랜드 스타렉스', by: 'beastblox124', src: 'https://sketchfab.com/3d-models/hyundai-starex-2018-0cd483437f464f00b0d892d4cf31e479', more: '바퀴는 제네시스 G70 모델(Lucas.Karlsmoen, CC BY 4.0)에서 가져옴' },
  { id: 'hyundai-i30fd', dir: 30, name: '현대 i30 (1세대)', by: 'D3NK', src: 'https://sketchfab.com/3d-models/2011-hyundai-i30-fd-036a13aefc3f48c5ba996aa2361b429e' },
  { id: 'kia-sportage', dir: 31, name: '기아 스포티지 R', by: 'farhad.Guli', src: 'https://sketchfab.com/3d-models/kia-sportage-sl-2011-2014-f15205a444fb42f7a2ebf6765a36026a' },
  { id: 'cover-sedan', dir: 8, name: '천을 씌운 세단', cover: true }, { id: 'cover-suv', dir: 9, name: '천을 씌운 SUV', cover: true }, { id: 'cover-sports', dir: 10, name: '천을 씌운 스포츠카', cover: true },
  { id: 'photo', name: '벽에 실차 사진 걸기', photo: true },
]
export const modelOf = id => MODELS.find(m => m.id === id)
export const PAINTS = [ // name, facing colour, edge colour, metallic share, flake
  ['블랙', '#121215', '#020203', .3, .7], ['화이트', '#f1f1ee', '#d9d9d5', .02, .1], ['티타늄', '#9a9186', '#6f675d', .75, 1], ['실버', '#c3c6ca', '#8d9196', .7, 1],
  ['레드', '#c0080f', '#8f0408', .2, .6], ['오렌지', '#ff7d10', '#ef6206', .16, .5], ['그린', '#0d5c3e', '#083f2c', .3, .8], ['블루', '#1a55cc', '#0f3a98', .22, .6],
]
export const WALLS = [['블루', '#1f6ae6'], ['레드', '#c10712'], ['옐로', '#f0ae00'], ['그린', '#0a7a52'], ['오렌지', '#f26a00'], ['스카이', '#6f83a8'], ['화이트', '#f2f3f5']]
export const BODIES = ['경차', '세단', '해치백', '왜건', 'SUV', '승합', '스포츠카', '화물'], HOME = /현대|기아|제네시스|KGM|KG모빌리티|쌍용|르노|쉐보레|대우|Hyundai|Kia|Genesis/i, origin = c => HOME.test(c.maker || '') ? '국산' : '수입'
export const FUELS = ['가솔린', '디젤', '하이브리드', 'LPG', '전기', '수소'], GEARS = ['자동', '수동', 'DCT', 'CVT'], STATUS = { sale: '판매중', hold: '예약중', sold: '판매완료', hidden: '숨김' }
export const FEES = [['broker', '매매 알선수수료'], ['agency', '등록신청 대행수수료'], ['manage', '관리비용'], ['insure', '성능·상태점검 책임보험료']]

const has = v => v !== undefined && v !== null && String(v).trim() !== ''
export const title = c => [c.maker, c.model].filter(has).join(' ') || '이름 없는 매물'
export const won = n => Math.round(n || 0).toLocaleString('ko-KR') + '원'
export const man = n => { n = Math.round(n || 0); const e = Math.floor(n / 10000), r = n % 10000; return (e ? e + '억' + (r ? ' ' : '') : '') + (r || !e ? r.toLocaleString('ko-KR') + '만' : '') + '원' }
export const km = n => has(n) ? Number(n).toLocaleString('ko-KR') + ' km' : ''
export const total = c => (Number(c.price) || 0) * 10000 + FEES.reduce((s, [k]) => s + (Number(c.fees?.[k]) || 0), 0)
export const days = d => Math.floor((Date.now() - new Date(d + 'T00:00:00').getTime()) / 864e5)

// The seven items a dealer's internet listing must show (자동차관리법 시행규칙 제120조 제4항, 과태료는 2026-06-03부터), then the total cost
// that the rule announced on 2026-11-24 would add. Returns what is still empty in each.
export function checks(c, shop) {
  const staff = (shop.staff || []).find(s => s.id === c.staff), need = (...L) => L.filter(([v]) => !has(v)).map(x => x[1]), old = has(c.reportDate) ? days(c.reportDate) : 0
  return [
    ['자동차등록번호', need([c.plate, '등록번호'])],
    ['주요 제원과 선택사양', need([c.maker, '제조사'], [c.model, '모델'], [c.year, '연식'], [c.km, '주행거리'], [c.fuel, '연료'], [c.gear, '변속기'], [/전기|수소/.test(c.fuel) || c.cc, '배기량'], [c.options?.length || c.noOption || '', '선택사양'])],
    ['압류·저당', need([c.seizure, '압류'], [c.mortgage, '저당'])],
    ['성능·상태점검기록부', [...need([c.report?.url || c.report?.id, '기록부 파일'], [c.reportDate, '점검일']), ...(old > 120 ? [`점검 후 ${old}일 지남(120일 이내여야 함)`] : [])]],
    ['제시신고번호', need([c.offer, '제시신고번호'])],
    ['매매업자·매매사업조합', need([shop.name, '상호'], [shop.address, '매장 주소'], [shop.phone, '매장 전화'], [shop.union, '조합명'], [shop.unionPhone, '조합 전화'])],
    ['종사원과 매매유형', need([staff?.name, '담당 종사원'], [staff ? staff.no : 1, '종사원 사원증번호'], [c.deal, '매매유형'], [c.deal === '매매알선' ? c.owner : 1, '실제 보유 매매업자'])],
  ].map(([name, miss]) => ({ name, miss }))
}
export const costMissing = c => [...(Number(c.price) > 0 ? [] : ['매매금액']), ...FEES.filter(([k]) => !has(c.fees?.[k])).map(f => f[1])]
export const ready = (c, shop) => checks(c, shop).every(x => !x.miss.length) && !costMissing(c).length
export const visible = c => c.status && c.status !== 'hidden'
// cars that stand in the 3D hall, in order, seven at most
export const hallCars = cars => cars.filter(c => visible(c) && c.status !== 'sold' && c.show?.on && modelOf(c.show.model) && (!modelOf(c.show.model).photo || c.photos?.length)).sort((a, b) => (a.show.order ?? 99) - (b.show.order ?? 99)).slice(0, 7)
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
export const EMPTY_SHOP = { name: '', sign: '', accent: '#1f63d8', line: '', intro: '', phone: '', kakao: '', address: '', hours: '', ceo: '', bizno: '', union: '', unionPhone: '', staff: [] }
