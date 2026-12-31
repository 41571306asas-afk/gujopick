// 여섯 플랫폼의 차이만 적는 곳. 묻는 말, 순서, 값의 방향, 색. 움직이는 방식은 core.js 하나를 함께 쓴다.
import { REGION } from './regions.js'
const day = { k: 'day', t: 'date', q: '날짜', must: true }, time = { k: 'time', t: 'time', q: '시간', must: true }, memo = { k: 'memo', t: 'area', q: '더 알려 줄 것이 있나요?', ph: '적지 않아도 돼요', max: 500 }, region = { k: 'region', t: 'region', fix: true, q: '어느 동네예요?', must: true }
const ship = [{ k: 'name', t: 'text', q: '받는 사람', must: true }, { k: 'phone', t: 'tel', q: '휴대폰 번호', must: true }, { k: 'addr', t: 'text', q: '주소', must: true }, { k: 'memo', t: 'text', q: '배송 메모' }]
const goods = [
  { k: 'check', n: '주문', by: 'vendor', btn: '주문 확인했어요', u: '업체가 주문을 확인하고 있어요.', v: '새 주문이에요. 물건을 준비해 주세요.', done: '업체가 주문을 확인했어요.' },
  { k: 'send', n: '준비', by: 'vendor', btn: '보냈어요', need: [{ k: 'ship', t: 'text', q: '택배사와 송장 번호', must: true }], u: '물건을 준비하고 있어요.', v: '보내고 나서 송장 번호를 적어 주세요.', done: '물건을 보냈어요.' },
  { k: 'got', n: '배송', by: 'user', btn: '잘 받았어요', u: '물건이 가고 있어요. 받으면 눌러 주세요.', v: '손님이 받으면 거래가 끝나요.', done: '손님이 물건을 받았어요.' }]
const book = [
  { k: 'ok', n: '예약 접수', by: 'vendor', btn: '예약 확정하기', u: '업체가 예약을 확인하고 있어요.', v: '시간이 되는지 보고 확정해 주세요.', done: '예약이 확정됐어요.' },
  { k: 'in', n: '예약 확정', by: 'vendor', btn: '차 받았어요', u: '예약한 시간에 차를 가져가세요.', v: '차가 오면 눌러 주세요.', done: '차를 맡겼어요.' },
  { k: 'fin', n: '작업 중', by: 'vendor', btn: '작업 끝났어요', photo: true, re: true, u: '작업하고 있어요. 사진이 올라오면 알려 드려요.', v: '끝난 모습을 찍어 올려 주세요.', done: '작업이 끝났어요.' },
  { k: 'out', n: '작업 끝', by: 'user', btn: '차 찾았어요', u: '차를 찾고 나서 눌러 주세요.', v: '손님이 차를 찾으면 끝나요.', done: '차를 찾았어요.' }]

export const KINDS = {
  worth: {
    id: 'worth', name: '값어치', what: '명품 견적 비교', ref: '크리', mode: 'app', line: '명품 팔 때,\n값부터 견줘 보세요', photo: 'bag_grey', high: true, fee: 5, minPhotos: 3, backOnNo: true, regions: REGION,
    w: { ask: '판매하기', req: '견적 요청', vendor: '매입 업체', seller: '업체', pick: '이 업체에 팔기', quote: '부른 값', mine: '나의 견적', join: '매입 업체 입점' },
    tabs: [['home', '홈', 'home'], ['reviews', '후기', 'star'], ['mine', '나의 견적', 'doc'], ['my', '마이', 'me']],
    fields: [['bag', '가방', 'bag_red'], ['watch', '시계', 'watch_blue'], ['jewel', '주얼리', 'ring'], ['wear', '의류', 'jacket'], ['wallet', '지갑', 'wallet'], ['shoes', '신발', 'heels'], ['etc', '소품', 'sunglass']].map(([id, n, img]) => ({ id, n, img })),
    titleOf: a => a.name, slots: ['앞면', '모서리', '장식이나 각인'],
    form: [{ k: 'photos', fix: true, t: 'photos', q: '사진을 올려 주세요', hint: '앞면, 모서리, 장식이나 각인. 세 장이면 충분해요.' }, { k: 'name', fix: true, t: 'text', q: '브랜드와 제품 이름', ph: '예: 레더 사첼 미니 그레이', must: true, max: 40 }, { k: 'state', t: 'pick', q: '상태는 어때요?', opts: ['새것', '거의 새것', '쓴 티가 나요', '많이 썼어요'], must: true }, { k: 'bought', t: 'pick', q: '언제 샀나요?', opts: ['올해', '작년', '2~3년 전', '4년 넘음', '선물이라 몰라요'], must: true }, { k: 'parts', t: 'many', q: '같이 있는 것', opts: ['보증서', '영수증', '상자', '더스트백', '설명서'] }, { k: 'flaw', t: 'area', q: '흠이 있으면 적어 주세요', ph: '모서리 까짐, 끈 변색. 미리 적으면 나중에 값이 깎이지 않아요.', max: 300 }, { ...region, hint: '방문이나 퀵을 고를 때 써요.' }],
    quote: [{ k: 'way', t: 'pick', q: '받는 방법', opts: ['퀵, 방문, 택배 모두', '방문만', '택배만', '퀵만'], must: true }, { k: 'pay', t: 'pick', q: '입금', opts: ['확인하고 바로', '당일', '다음 날'], must: true }],
    flows: { quote: [
      { k: 'way', n: '업체 고름', by: 'user', btn: '이렇게 보낼게요', need: [{ k: 'way', t: 'pick', q: '보내는 방법', opts: ['퀵', '택배', '매장 방문'], must: true }, day, { k: 'addr', t: 'text', q: '물건 가져갈 주소', ph: '매장 방문이면 비워 두세요' }], u: '물건을 어떻게 보낼지 골라 주세요.', v: '손님이 보내는 방법을 고르고 있어요.', done: '보내는 방법을 정했어요.' },
      { k: 'got', n: '보내는 중', by: 'vendor', btn: '물건 받았어요', u: '물건이 업체로 가고 있어요.', v: '물건이 도착하면 눌러 주세요.', done: '업체가 물건을 받았어요.' },
      { k: 'check', n: '확인 중', by: 'vendor', btn: '이 값으로 살게요', re: true, u: '업체가 물건을 확인하고 있어요.', v: '사진과 같은지 보고, 다르면 이유와 함께 값을 다시 제안해 주세요.', done: '확인이 끝났어요. 이 값으로 사기로 했어요.' },
      { k: 'paid', n: '입금 대기', by: 'vendor', btn: '입금했어요', u: '업체가 입금하면 알려 드려요.', v: '손님 계좌로 보내고 눌러 주세요.', done: '업체가 입금했어요.' },
      { k: 'end', n: '입금 완료', by: 'user', btn: '입금 확인했어요', u: '통장을 확인하고 눌러 주세요.', v: '손님이 확인하면 끝나요.', done: '손님이 입금을 확인했어요.' }] },
    cancelBefore: { quote: 1 },
    faq: [['견적을 받으면 꼭 팔아야 하나요?', '아니요. 마음에 드는 값이 없으면 요청을 닫으면 돼요. 비용은 없어요.'], ['업체가 나중에 값을 깎으면요?', '이유와 사진을 보내야 하고, 받아들여야만 값이 바뀌어요. 싫으면 물건을 돌려받아요.'], ['내 연락처는 언제 보이나요?', '업체를 고른 뒤 그 업체에만 보여요.'], ['업체끼리 서로 값을 보나요?', '못 봐요. 그래서 처음부터 제대로 불러요.']]
  },
  dent: {
    id: 'dent', name: '문콕', what: '차 수리 견적 비교', ref: '카닥', mode: 'app', line: '맡기기 전에\n세 곳은 물어보세요', photo: 'car_scratch', fee: 7, minPhotos: 1, regions: REGION,
    w: { ask: '무료 견적 받기', req: '수리 견적', vendor: '정비소', seller: '정비소', pick: '여기에 맡기기', quote: '수리비', mine: '이용내역', join: '정비소 입점' },
    tabs: [['home', '홈', 'home'], ['mine', '이용내역', 'doc'], ['chats', '상담', 'chat'], ['my', '더보기', 'more']],
    fields: [{ id: 'body', n: '외장 수리', img: 'car_dent' }, { id: 'oil', n: '엔진오일', img: 'engine', ask: false }, { id: 'battery', n: '배터리', img: 'bonnet', ask: false }, { id: 'tire', n: '타이어', img: 'tyre', ask: false }],
    titleOf: a => `${a.car} ${a.panel?.[0] || ''}${a.panel?.length > 1 ? ` 외 ${a.panel.length - 1}곳` : ''}`, slots: ['멀리서 한 장', '가까이 한 장'], mark: true, sizes: ['경차', '소형', '중형', '대형', 'SUV'],
    form: [{ k: 'panel', fix: true, t: 'panel', q: '다친 곳을 눌러 주세요', hint: '여러 곳을 고를 수 있어요.', must: true, miss: '다친 곳을 한 군데 이상 눌러 주세요.' }, { k: 'photos', fix: true, t: 'photos', q: '사진을 올리고 다친 곳을 문질러 주세요', hint: '정비소가 표시한 곳을 보고 값을 불러요.' }, { k: 'car', fix: true, t: 'text', q: '차 이름과 연식', ph: '예: 쏘나타 2021', must: true, max: 30 }, { k: 'how', t: 'pick', q: '어떻게 다쳤나요?', opts: ['긁혔어요', '찍혔어요', '찌그러졌어요', '깨졌어요'], must: true }, { k: 'pay', t: 'pick', q: '수리비는 어떻게 낼까요?', opts: ['내 돈으로', '보험으로', '아직 몰라요'], must: true }, { k: 'want', t: 'many', q: '필요한 것이 있나요?', opts: ['빌려주는 차', '차 가지러 와 주세요', '되도록 빨리', '새 부품으로'] }, region, memo],
    quote: [{ k: 'days', t: 'pick', q: '걸리는 날', opts: ['당일', '하루', '이틀', '사흘', '나흘 넘음'], must: true }, { k: 'rent', t: 'pick', q: '빌려주는 차', opts: ['무료', '유료', '없음'], must: true }, { k: 'as', t: 'pick', q: '보증', opts: ['6개월', '1년', '2년'], must: true }],
    flows: { quote: [
      { k: 'day', n: '정비소 고름', by: 'user', btn: '이 시간에 맡길게요', need: [day, time], u: '차를 언제 맡길지 골라 주세요.', v: '손님이 맡길 시간을 고르고 있어요.', done: '맡길 시간을 정했어요.' },
      ...book.map(s => s.k === 'fin' ? { ...s, n: '수리 중', btn: '수리 끝났어요', u: '수리하고 있어요. 단계마다 사진이 올라와요.', v: '수리한 모습을 찍어 올려 주세요. 추가 비용은 손님이 허락해야 붙일 수 있어요.', done: '수리가 끝났어요.' } : s.k === 'out' ? { ...s, n: '수리 끝' } : s)], book },
    cancelBefore: { quote: 1, book: 1 },
    guide: [['보험으로 할까, 내 돈으로 할까', '수리비가 자기부담금보다 조금 많은 정도라면 보험을 쓰지 않는 편이 나을 때가 많아요. 견적을 먼저 받고 보험사에 오르는 보험료를 물어본 다음 정하세요.', 'car_polish'], ['긁힌 자국, 도색 없이 될까', '손톱으로 긁어서 걸리지 않으면 광택으로 지워질 수 있어요. 걸리면 칠까지 벗겨진 거라 부분 도색이 필요해요.', 'car_sand'], ['견적 사진 잘 찍는 법', '그늘에서 멀리 한 장, 비스듬히 가까이 한 장. 비스듬히 찍으면 찌그러진 깊이가 보여서 값이 정확해져요.', 'car_scratch']],
    faq: [['견적 받는 데 돈이 드나요?', '아니요. 마음에 드는 곳이 없으면 요청을 닫으면 돼요.'], ['맡긴 뒤에 수리비가 늘면요?', '정비소가 이유와 사진을 보내고 허락해야만 늘어요.'], ['사진만 보고 정확한가요?', '표시한 곳과 사진으로 부르는 값이라 차를 본 뒤 달라질 수 있어요.']]
  },
  skill: {
    id: 'skill', name: '솜씨장', what: '재능 장터', ref: '크몽', mode: 'web', line: '이름 말고 솜씨부터 고르세요', photo: 'swatch', fee: 12, gig: true, pay: ['gig', 'quote'], regions: ['온라인', ...REGION],
    w: { ask: '맞춤 의뢰하기', req: '의뢰', vendor: '전문가', seller: '전문가', pick: '이 전문가에게 맡기기', quote: '제안한 값', mine: '내 의뢰', join: '전문가 등록' },
    tabs: [['home', '홈', 'home'], ['search', '찾기', 'find'], ['chats', '메시지', 'chat'], ['deals', '내 주문', 'doc'], ['my', '마이', 'me']],
    nav: [['search', '서비스'], ['ask', '맞춤 의뢰'], ['reviews', '후기']],
    fields: [['logo', '로고', 'lg_bullfit'], ['web', '홈페이지', 'wb_table'], ['food', '음식 사진', 'fd_burger_after'], ['video', '영상 편집', 'video'], ['shoot', '촬영', 'camera'], ['ads', '마케팅', 'chart'], ['voice', '성우, 녹음', 'mic'], ['draw', '일러스트', 'brush']].map(([id, n, img]) => ({ id, n, img })),
    titleOf: (a, f) => a.what || f.n, words: ['로고', '메뉴 사진', '홈페이지', '영상', '명함', '블로그'],
    form: [{ k: 'what', fix: true, t: 'text', q: '무엇이 필요하세요?', ph: '예: 고깃집 로고와 간판', must: true, max: 50 }, { k: 'detail', t: 'area', q: '자세히 알려 주세요', ph: '가게 분위기, 좋아하는 색, 쓸 곳을 적으면 제안이 정확해져요.', must: true, max: 800 }, { k: 'budget', t: 'pick', q: '예산', opts: ['10만원 아래', '10만~30만원', '30만~50만원', '50만~100만원', '100만원 넘음', '제안을 보고 정할게요'], must: true }, { k: 'due', t: 'pick', q: '언제까지 필요하세요?', opts: ['사흘 안', '일주일 안', '보름 안', '한 달 안', '급하지 않아요'], must: true }, { k: 'photos', t: 'photos', q: '참고할 사진이 있나요?', hint: '없어도 돼요.' }],
    quote: [{ k: 'days', t: 'pick', q: '걸리는 날', opts: ['하루', '사흘', '일주일', '보름', '한 달'], must: true }, { k: 'fix', t: 'pick', q: '수정 횟수', opts: ['1번', '2번', '3번', '5번', '될 때까지'], must: true }],
    flows: {
      gig: [
        { k: 'start', n: '주문', by: 'vendor', btn: '작업 시작할게요', u: '전문가가 주문을 확인하고 있어요.', v: '필요한 내용을 읽고 작업을 시작해 주세요.', done: '작업을 시작했어요.' },
        { k: 'draft', n: '작업 중', by: 'vendor', btn: '작업물 보내기', photo: true, file: true, u: '전문가가 만들고 있어요.', v: '작업물을 올려 주세요. 손님이 보고 고칠 곳을 말하거나 완성을 눌러요.', done: '작업물이 도착했어요.' },
        { k: 'ok', n: '확인', by: 'user', btn: '마음에 들어요, 완성', fix: 1, u: '작업물을 보고 고칠 곳을 말하거나 완성을 눌러 주세요.', v: '손님이 작업물을 보고 있어요.', done: '손님이 완성을 눌렀어요.' }],
      quote: [
        { k: 'start', n: '전문가 고름', by: 'vendor', btn: '작업 시작할게요', u: '전문가가 확인하고 있어요.', v: '내용을 읽고 작업을 시작해 주세요.', done: '작업을 시작했어요.' },
        { k: 'draft', n: '작업 중', by: 'vendor', btn: '작업물 보내기', photo: true, file: true, u: '전문가가 만들고 있어요.', v: '작업물을 올려 주세요.', done: '작업물이 도착했어요.' },
        { k: 'ok', n: '확인', by: 'user', btn: '마음에 들어요, 완성', fix: 1, u: '작업물을 보고 고칠 곳을 말하거나 완성을 눌러 주세요.', v: '손님이 작업물을 보고 있어요.', done: '손님이 완성을 눌렀어요.' }]
    },
    cancelBefore: { gig: 0, quote: 0 },
    faq: [['돈은 언제 전문가에게 가나요?', '완성을 누른 다음에 정산돼요. 그전에는 전문가가 받을 수 없어요.'], ['마음에 안 들면요?', '구성에 적힌 횟수만큼 고쳐 달라고 할 수 있어요.']]
  },
  hand: {
    id: 'hand', name: '일손', what: '동네 일손 찾기', ref: '숨고', mode: 'app', line: '필요한 일손,\n값부터 받아 보세요', photo: 'paint', fee: 8, steps: true, pay: ['quote'], regions: REGION,
    w: { ask: '견적 받기', req: '요청', vendor: '일꾼', seller: '일꾼', pick: '이 분께 맡기기', quote: '견적', mine: '받은 견적', join: '일꾼으로 가입' },
    tabs: [['home', '홈', 'home'], ['vendors', '일꾼 찾기', 'find'], ['mine', '받은 견적', 'doc'], ['chats', '채팅', 'chat'], ['my', '마이', 'me']],
    fields: [['clean', '입주 청소', 'spray'], ['move', '소형 이사', 'boxes'], ['paint', '도배, 페인트', 'paint'], ['fix', '집 수리', 'drill'], ['tap', '수도, 배관', 'tap'], ['pt', '운동 수업', 'gym'], ['piano', '피아노', 'piano'], ['study', '과외', 'books'], ['photo', '사진 촬영', 'camera'], ['pet', '강아지 미용', 'pet-towel']].map(([id, n, img]) => ({ id, n, img })),
    groups: [['이사하는 날', ['clean', 'move', 'paint']], ['집이 고장 났을 때', ['fix', 'tap']], ['새해에는 꼭', ['pt', 'piano', 'study']], ['우리 식구 챙기기', ['photo', 'pet']]],
    titleOf: (a, f) => [f.n, a.py || a.load || a.dog || a.goal, a.house].filter(Boolean).join(', '),
    form: [
      { k: 'py', t: 'pick', only: ['clean', 'paint'], q: '집이 몇 평인가요?', opts: ['10평 아래', '10평대', '20평대', '30평대', '40평 넘음'], must: true },
      { k: 'load', t: 'pick', only: ['move'], q: '짐이 얼마나 되나요?', opts: ['상자 몇 개', '원룸 한 칸', '투룸', '쓰리룸 넘음'], must: true },
      { k: 'house', t: 'pick', only: ['clean', 'move', 'paint', 'fix', 'tap'], q: '어떤 집인가요?', opts: ['원룸', '빌라', '아파트', '주택', '사무실'], must: true },
      { k: 'lift', t: 'pick', only: ['move'], q: '엘리베이터가 있나요?', opts: ['둘 다 있어요', '한쪽만 있어요', '둘 다 없어요'], must: true },
      { k: 'what', t: 'many', only: ['fix'], q: '무엇을 고칠까요?', opts: ['전등, 콘센트', '문, 손잡이', '선반, 커튼 달기', '실리콘, 타일', '가구 조립', '그 밖에'], must: true },
      { k: 'leak', t: 'pick', only: ['tap'], q: '어떤 상황인가요?', opts: ['물이 새요', '막혔어요', '새로 달고 싶어요', '녹물이 나와요'], must: true },
      { k: 'goal', t: 'pick', only: ['pt', 'piano', 'study'], q: '얼마나 해 봤나요?', opts: ['처음이에요', '조금 해 봤어요', '꽤 했어요'], must: true },
      { k: 'where', t: 'pick', only: ['pt', 'piano', 'study', 'photo'], q: '어디서 할까요?', opts: ['우리 집', '선생님이 있는 곳', '온라인', '상관없어요'], must: true },
      { k: 'dog', t: 'pick', only: ['pet'], q: '강아지 몸무게는요?', opts: ['5kg 아래', '5~10kg', '10kg 넘음'], must: true },
      { k: 'when', fix: true, keep: true, t: 'pick', q: '언제 필요하세요?', opts: ['되도록 빨리', '일주일 안', '한 달 안', '날짜를 정했어요'], must: true },
      { k: 'day', fix: true, t: 'date', q: '며칠인가요?', when: { k: 'when', is: '날짜를 정했어요' }, must: true }, region,
      { k: 'photos', t: 'photos', only: ['clean', 'move', 'paint', 'fix', 'tap', 'pet'], q: '사진이 있으면 올려 주세요', hint: '사진이 있으면 값이 정확해져요. 없어도 돼요.' }, memo],
    quote: [{ k: 'unit', t: 'pick', q: '값의 기준', opts: ['전체 금액', '한 시간에', '한 번에', '한 달에'], must: true }, { k: 'come', t: 'pick', q: '갈 수 있는 때', opts: ['오늘', '내일', '이번 주', '다음 주'], must: true }],
    flows: { quote: [
      { k: 'day', n: '일꾼 고름', by: 'user', btn: '이때 와 주세요', need: [day, time, { k: 'addr', t: 'text', q: '자세한 주소', must: true }], u: '언제 어디로 오면 되는지 알려 주세요.', v: '손님이 날짜를 고르고 있어요.', done: '날짜와 주소를 정했어요.' },
      { k: 'ok', n: '날짜 확인', by: 'vendor', btn: '갈게요, 확정', u: '일꾼이 날짜를 확인하고 있어요.', v: '갈 수 있으면 확정해 주세요.', done: '날짜가 확정됐어요.' },
      { k: 'fin', n: '약속', by: 'vendor', btn: '일 끝났어요', re: true, u: '약속한 날에 만나요.', v: '일이 끝나면 눌러 주세요. 일이 늘면 값을 다시 제안할 수 있어요.', done: '일이 끝났어요.' },
      { k: 'end', n: '일 끝', by: 'user', btn: '잘 끝났어요', u: '일이 잘 끝났는지 보고 눌러 주세요.', v: '손님이 확인하면 끝나요.', done: '손님이 확인했어요.' }] },
    cancelBefore: { quote: 2 }, posts: [{ id: 'case', n: '작업 사례', by: 'vendor', photo: true }, { id: 'talk', n: '동네 이야기', by: 'user' }],
    faq: [['견적은 몇 개나 오나요?', '한 요청에 열 개까지 와요. 이틀이 지나면 더 오지 않아요.'], ['꼭 골라야 하나요?', '아니요. 받아만 보고 닫아도 돼요.']]
  },
  room: {
    id: 'room', name: '방구경', what: '집 꾸미기', ref: '오늘의집', mode: 'web', line: '남의 집 구경하다가 그대로 사는 곳', photo: 'rm_brick', fee: 8, pay: ['goods'], regions: REGION, ship,
    w: { ask: '시공 견적 받기', req: '시공 요청', vendor: '시공 업체', seller: '업체', pick: '이 업체에 맡기기', quote: '견적', mine: '시공 견적', join: '업체 입점' },
    tabs: [['home', '집구경', 'home'], ['shop', '쇼핑', 'bag'], ['works', '시공', 'tool'], ['scraps', '스크랩', 'mark'], ['my', '마이', 'me']],
    nav: [['home', '집구경'], ['houses', '집들이'], ['shop', '쇼핑'], ['works', '시공'], ['board', '질문']],
    fields: [['whole', '집 전체', 'rm_wall'], ['wall', '도배, 페인트', 'paint'], ['floor', '바닥', 'rm_mono'], ['bathr', '욕실', 'bath'], ['kitch', '주방', 'kitchen'], ['light', '조명', 'pendant']].map(([id, n, img]) => ({ id, n, img })),
    shop: [['sofa', '소파', 'sofa_green'], ['chair', '의자', 'chair_cream'], ['table', '테이블', 'table_white'], ['lampx', '조명', 'lamp'], ['fabric', '패브릭', 'pillow'], ['green', '식물, 소품', 'plant']].map(([id, n, img]) => ({ id, n, img })),
    titleOf: (a, f) => `${a.house || '집'} ${a.py ? a.py + '평 ' : ''}${f.n}`,
    form: [{ k: 'house', fix: true, t: 'pick', q: '어떤 집인가요?', opts: ['아파트', '빌라', '주택', '원룸', '사무실'], must: true }, { k: 'py', fix: true, t: 'num', q: '몇 평인가요?', unit: '평', must: true, ph: '24' }, { k: 'living', t: 'pick', q: '살면서 하나요?', opts: ['비어 있어요', '살고 있어요', '이사 전이에요'], must: true }, { k: 'when', t: 'pick', q: '언제 하고 싶으세요?', opts: ['한 달 안', '두세 달 안', '날짜가 정해졌어요', '아직 몰라요'], must: true }, { k: 'budget', t: 'pick', q: '예산', opts: ['300만원 아래', '300만~1,000만원', '1,000만~3,000만원', '3,000만원 넘음', '견적을 보고 정할게요'], must: true }, region, { k: 'photos', t: 'photos', q: '지금 집 사진', hint: '고칠 곳이 보이게 찍어 주세요. 없어도 돼요.' }, memo],
    quote: [{ k: 'days', t: 'pick', q: '공사 기간', opts: ['하루', '사흘', '일주일', '보름', '한 달'], must: true }, { k: 'as', t: 'pick', q: '하자 보증', opts: ['1년', '2년', '3년'], must: true }],
    flows: { goods, quote: [
      { k: 'day', n: '업체 고름', by: 'user', btn: '이날 보러 와 주세요', need: [day, time, { k: 'addr', t: 'text', q: '집 주소', must: true }], u: '업체가 집을 보러 갈 날을 골라 주세요.', v: '손님이 방문할 날을 고르고 있어요.', done: '방문할 날을 정했어요.' },
      { k: 'see', n: '방문 약속', by: 'vendor', btn: '집 보고 왔어요, 이 값으로 할게요', re: true, u: '업체가 집을 보고 값을 확정해요.', v: '집을 보고 값이 달라지면 이유와 함께 다시 제안해 주세요.', done: '집을 보고 값을 확정했어요.' },
      { k: 'fin', n: '공사', by: 'vendor', btn: '공사 끝났어요', photo: true, re: true, u: '공사하고 있어요. 사진이 올라와요.', v: '끝난 모습을 찍어 올려 주세요.', done: '공사가 끝났어요.' },
      { k: 'end', n: '확인', by: 'user', btn: '잘 됐어요', u: '집을 둘러보고 눌러 주세요.', v: '손님이 확인하면 끝나요.', done: '손님이 확인했어요.' }] },
    cancelBefore: { goods: 0, quote: 1 }, posts: [{ id: 'photo', n: '집 사진', by: 'user', photo: true, tag: true }, { id: 'house', n: '집들이', by: 'user', photo: true, tag: true }, { id: 'talk', n: '질문', by: 'user' }, { id: 'case', n: '시공 사례', by: 'vendor', photo: true }],
    faq: [['사진 속 물건은 누가 파나요?', '입점한 업체가 팔아요. 상품 화면에서 업체 정보를 볼 수 있어요.']]
  },
  car: {
    id: 'car', name: '차구경', what: '자동차 꾸미기', ref: '오늘의카', mode: 'app', line: '내 차에 맞는 것만\n보여 드려요', photo: 'cr_truck', fee: 8, pay: ['goods'], regions: REGION, ship,
    w: { ask: '추천 상담 받기', req: '상담', vendor: '시공 업체', seller: '업체', pick: '여기서 할게요', quote: '견적', mine: '상담과 예약', join: '업체 입점' },
    tabs: [['home', '홈', 'home'], ['cases', '시공후기', 'car'], ['prices', '예상견적', 'won'], ['vendors', '업체찾기', 'map'], ['my', '마이', 'me']],
    nav: [['home', '홈'], ['cases', '시공후기'], ['shop', '용품'], ['prices', '예상견적'], ['vendors', '업체찾기'], ['owners', '오너 리뷰'], ['board', '게시판']],
    fields: [['wrap', '랩핑', 'cr_blue'], ['ppf', 'PPF', 'cr_white'], ['tint', '썬팅', 'cr_bmw'], ['wheel', '휠, 타이어', 'tyre'], ['light', '실내등', 'cr_carbon'], ['seat', '시트', 'cr_inner'], ['wash', '세차, 광택', 'cr_foam'], ['camp', '캠핑', 'cr_truck'], ['care', '경정비', 'wrench']].map(([id, n, img]) => ({ id, n, img })), maint: ['care', 'wash', 'wheel'],
    shop: [['in', '실내', 'cr_seat'], ['out', '외장', 'cr_roof'], ['clean', '세차', 'cr_wash'], ['camping', '캠핑', 'cr_forest']].map(([id, n, img]) => ({ id, n, img })), sizes: ['경차', '소형', '중형', '대형', 'SUV', '픽업'],
    titleOf: (a, f) => `${a.car} ${f.n}`,
    form: [{ k: 'car', fix: true, t: 'text', q: '어떤 차인가요?', ph: '예: 쏘렌토 2023', must: true, max: 30 }, { k: 'size', t: 'pick', q: '차 크기', opts: ['경차', '소형', '중형', '대형', 'SUV', '픽업'], must: true }, { k: 'want', t: 'area', q: '어떻게 하고 싶으세요?', ph: '예: 무광 검정으로 전체 랩핑, 휠도 같은 색', must: true, max: 400 }, { k: 'budget', t: 'pick', q: '예산', opts: ['50만원 아래', '50만~100만원', '100만~300만원', '300만원 넘음', '견적을 보고 정할게요'], must: true }, region, { k: 'photos', t: 'photos', q: '차 사진이나 하고 싶은 모습', hint: '없어도 돼요.' }],
    quote: [{ k: 'days', t: 'pick', q: '걸리는 날', opts: ['당일', '하루', '이틀', '사흘', '일주일'], must: true }, { k: 'as', t: 'pick', q: '보증', opts: ['6개월', '1년', '3년', '5년'], must: true }],
    flows: { goods, book, quote: [{ k: 'day', n: '업체 고름', by: 'user', btn: '이 시간에 갈게요', need: [day, time], u: '차를 언제 가져갈지 골라 주세요.', v: '손님이 시간을 고르고 있어요.', done: '방문할 시간을 정했어요.' }, ...book] },
    cancelBefore: { goods: 0, book: 1, quote: 2 }, posts: [{ id: 'case', n: '시공후기', by: 'vendor', photo: true }, { id: 'owner', n: '오너 리뷰', by: 'user', photo: true }, { id: 'talk', n: '게시판', by: 'user' }],
    faq: [['예상견적은 정확한가요?', '업체가 직접 올린 값이에요. 차 상태에 따라 달라지면 업체가 먼저 이유를 알리고 허락을 받아요.']]
  }
}

// 분야마다 한 벌로 맞춘 그림
const PIC = { worth: { bag: 'c_bag', watch: 'c_watch', jewel: 'c_ring', wear: 'c_jacket', wallet: 'c_wallet', shoes: 'c_heels', etc: 'c_sun' }, dent: { body: 'car', oil: 'oil', battery: 'battery', tire: 'tyre' }, skill: { logo: 'pen', web: 'laptop', food: 'burger', video: 'film', shoot: 'cam', ads: 'horn', voice: 'mic', draw: 'pal' }, hand: { clean: 'spray', move: 'box', paint: 'roller', fix: 'hammer', tap: 'tap', pt: 'gym', piano: 'piano', study: 'books', photo: 'cam', pet: 'dog' }, room: { whole: 'home', wall: 'roller', floor: 'floor', bathr: 'tap', kitch: 'pot', light: 'bulb', sofa: 'sofa', chair: 'chair', table: 'table', lampx: 'lampx', fabric: 'cush', green: 'plant' }, car: { wrap: 'wrap', ppf: 'shield2', tint: 'tint', wheel: 'tyre', light: 'bulb', seat: 'seat', wash: 'bucket', camp: 'tent', care: 'wrench', in: 'seat', out: 'car', clean: 'bucket', camping: 'tent' } }
const FACE = { worth: 'c_bag', dent: 'car', skill: 'pen', hand: 'hammer', room: 'sofa', car: 'tyre' }
for (const K of Object.values(KINDS)) { K.face = FACE[K.id]; for (const f of [...K.fields, ...(K.shop || [])]) f.pic = PIC[K.id][f.id] }
