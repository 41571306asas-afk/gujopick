// 구조픽 무료 검색 점검 API
// POST { shop, region } -> 공개 웹 검색(네이버 통합검색 + 네이버 플레이스 공개 페이지)으로
// 7개 항목을 점검해 { key, label, status, evidence, note } 배열을 돌려준다.
//
// 설계 원칙
// - 외부 API 키 없이 동작한다. (Bing RSS는 봇 차단으로 무관한 결과, DuckDuckGo는 캡차 차단이라 제외)
// - 확인되지 않은 항목은 점수화하지 않고 'unknown'으로 정직하게 표시한다.
// - 'notfound'는 근거가 있을 때만 쓴다. (플레이스 카드 없음, 플레이스에 미등록 등)
// - 각 fetch 타임아웃 8초, 실패한 항목은 unknown.

export const config = { maxDuration: 30 };

const FETCH_TIMEOUT_MS = 8000;
const UA_DESKTOP =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const UA_MOBILE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';

// ---------------------------------------------------------------------------
// 공통 유틸
// ---------------------------------------------------------------------------

async function fetchHtml(url, ua) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': ua,
        'Accept-Language': 'ko-KR,ko;q=0.9',
        Accept: 'text/html,application/xhtml+xml',
      },
      redirect: 'follow',
      signal: ctrl.signal,
    });
    if (!res.ok) return null;
    const html = await res.text();
    // 차단 페이지 감지 (정상 페이지 설정에도 'captcha' 문자열이 있어 구체적 문구만 본다)
    if (html.length < 5000 || /비정상적인 접근|로봇이 아닙니다|자동입력 방지문자/.test(html)) return null;
    return html;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function naverSearchUrl(query) {
  return `https://search.naver.com/search.naver?query=${encodeURIComponent(query)}`;
}

function decodeEntities(s) {
  return s
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

function stripTags(html) {
  return decodeEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' '),
  ).replace(/\s+/g, ' ');
}

// 이름 비교용 정규화: 공백·기호 제거, 소문자
function normName(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/[\s\-_·.,'"()[\]{}]/g, '');
}

function nameMatches(shop, candidate) {
  const a = normName(shop);
  const b = normName(candidate);
  if (!a || !b) return false;
  return a === b || a.includes(b) || b.includes(a);
}

const item = (key, label, status, evidence, note) => ({ key, label, status, evidence, note });

// ---------------------------------------------------------------------------
// 1) 네이버 통합검색 결과에서 플레이스 카드 찾기
//    - id="place-main-section-root" 안의 entry=plt 링크가 대표 플레이스 카드다.
//    - entry=rbp 는 '비슷한 장소' 추천이라 제외한다.
// ---------------------------------------------------------------------------

function parsePlaceCard(searchHtml, shop) {
  if (!searchHtml) return { state: 'fetch_failed' };
  const rootIdx = searchHtml.indexOf('id="place-main-section-root"');
  if (rootIdx === -1) return { state: 'no_card' };

  const segment = searchHtml.slice(rootIdx, rootIdx + 80000);
  const linkRe =
    /<a href="https:\/\/map\.naver\.com\/p\/entry\/place\/(\d+)[^"]*?entry=plt[^"]*"[^>]*>([^<]*)<\/a>/g;
  let m;
  while ((m = linkRe.exec(segment)) !== null) {
    const placeId = m[1];
    const anchorName = decodeEntities(m[2]).trim();
    if (nameMatches(shop, anchorName)) {
      return { state: 'found', placeId, anchorName, segment };
    }
    // 카드는 있는데 이름이 다르면 다른 업체일 수 있다.
    return { state: 'name_mismatch', placeId, anchorName, segment };
  }
  return { state: 'no_card' };
}

// 플레이스 상세 페이지를 못 가져왔을 때 카드 텍스트에서 최소 정보만 추출 (폴백)
function parseCardText(segment) {
  if (!segment) return {};
  const text = stripTags(segment.slice(0, 60000));
  const phone = text.match(/전화번호\s*(0\d{1,3}-\d{3,4}-\d{4})/)?.[1] || null;
  const hasHours = /영업시간\s*(영업 중|영업종료|휴무|\d{1,2}:\d{2})/.test(text);
  const menuCount = Number(text.match(/메뉴\s*(\d+)\s/)?.[1] || 0);
  const hasPrice = /[\d,]+ ?원/.test(text);
  const reviewText = text.match(/리뷰\s*([\d,]+(?:\.\d+)?만?)/)?.[1] || null;
  return { phone, hasHours, menuCount, hasPrice, reviewText };
}

// ---------------------------------------------------------------------------
// 2) m.place.naver.com 공개 페이지의 __APOLLO_STATE__ JSON 파싱
// ---------------------------------------------------------------------------

function extractApolloState(html) {
  const marker = 'window.__APOLLO_STATE__';
  const i = html.indexOf(marker);
  if (i === -1) return null;
  const start = html.indexOf('{', i);
  if (start === -1) return null;
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let k = start; k < html.length; k++) {
    const c = html[k];
    if (inStr) {
      if (esc) esc = false;
      else if (c === '\\') esc = true;
      else if (c === '"') inStr = false;
    } else if (c === '"') inStr = true;
    else if (c === '{') depth++;
    else if (c === '}') {
      depth--;
      if (depth === 0) {
        try {
          return JSON.parse(html.slice(start, k + 1));
        } catch {
          return null;
        }
      }
    }
  }
  return null;
}

// 객체 트리에서 키의 첫 번째 값을 깊이 우선으로 찾는다.
function deepFind(obj, key) {
  if (!obj || typeof obj !== 'object') return undefined;
  if (!Array.isArray(obj) && key in obj) return obj[key];
  for (const v of Object.values(obj)) {
    const r = deepFind(v, key);
    if (r !== undefined) return r;
  }
  return undefined;
}

function parsePlaceDetail(html) {
  if (!html) return null;
  const state = extractApolloState(html);
  if (!state) return null;

  const baseKey = Object.keys(state).find((k) => k.startsWith('PlaceDetailBase:'));
  const base = baseKey ? state[baseKey] : {};
  const menus = Object.values(state).filter(
    (v) => v && typeof v === 'object' && v.__typename === 'PlaceMenuItem',
  );

  const homepages = deepFind(state, 'homepages') || null;
  const homepageUrls = [];
  if (homepages) {
    if (homepages.repr?.url) homepageUrls.push(homepages.repr.url);
    for (const e of homepages.etc || []) {
      if (e?.url) homepageUrls.push(e.url);
    }
  }

  const newHours = deepFind(state, 'newBusinessHours');
  const hasHours = Array.isArray(newHours)
    ? newHours.some((h) => Array.isArray(h?.businessHours) && h.businessHours.length > 0)
    : false;

  const naverBooking = deepFind(state, 'naverBooking');
  const naverOrder = deepFind(state, 'naverOrder') || {};
  const orderKinds = [
    naverOrder.isPickup && '포장 주문',
    naverOrder.isTableOrder && '테이블 주문',
    naverOrder.isPreOrder && '미리 주문',
    naverOrder.isDelivery && '배달 주문',
  ].filter(Boolean);

  return {
    name: base.name || null,
    category: base.category || null,
    address: base.roadAddress || base.address || null,
    phone: base.phone || base.virtualPhone || null,
    hasHours,
    menus: menus.map((m) => ({
      name: m.name,
      price: m.price?.displayText || null,
    })),
    visitorReviews: base.visitorReviewsTotal ?? null,
    blogReviews: base.cafeBlogReviewsTotal ?? null,
    homepageUrls,
    bookingUrl: naverBooking?.naverBookingUrl || null,
    orderKinds,
    hasSmartOrder: deepFind(state, 'hasSmartOrder') === true,
  };
}

// ---------------------------------------------------------------------------
// 3) 인스타그램 검색 결과에서 계정 찾기
//    핸들이 있어도 가게 이름이 가까이(±500자) 있을 때만 인정한다.
//    (없는 가게를 검색해도 무관한 인스타 링크가 섞여 나오기 때문)
// ---------------------------------------------------------------------------

function findInstagramInSearch(searchHtml, shop) {
  if (!searchHtml) return { state: 'fetch_failed' };
  const text = stripTags(searchHtml);
  const handles = new Map(); // handle -> 이름 근접 여부
  const re = /instagram\.com\/([A-Za-z0-9_.]{2,30})/g;
  let m;
  const shopNorm = normName(shop);
  while ((m = re.exec(text)) !== null) {
    const handle = m[1].replace(/\.$/, '');
    if (['p', 'reel', 'reels', 'explore', 'accounts', 'stories'].includes(handle)) continue;
    const windowText = normName(text.slice(Math.max(0, m.index - 500), m.index + 500));
    const near = shopNorm.length >= 2 && windowText.includes(shopNorm);
    handles.set(handle, handles.get(handle) || near);
  }
  if (handles.size === 0) return { state: 'none' };
  for (const [handle, near] of handles) {
    if (near) return { state: 'found', handle };
  }
  return { state: 'unverified', handles: [...handles.keys()] };
}

// 블로그 리뷰: 제목(앵커 텍스트)에 가게 이름이 든 블로그 글만 인정
function findBlogReviews(searchHtml, shop) {
  if (!searchHtml) return [];
  const found = [];
  const re = /<a href="(https:\/\/blog\.naver\.com\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/g;
  let m;
  const seen = new Set();
  while ((m = re.exec(searchHtml)) !== null) {
    const url = decodeEntities(m[1]);
    const text = stripTags(m[2]).trim();
    if (seen.has(url) || !text) continue;
    if (nameMatches(shop, text) || normName(text).includes(normName(shop))) {
      seen.add(url);
      found.push(url);
    }
  }
  return found;
}

// ---------------------------------------------------------------------------
// 지역 일치 확인: 시/도 단위 토큰이 주소와 다르면 다른 지역 업체로 본다.
// (동네 이름만 입력한 경우는 주소 표기와 다를 수 있어 강제하지 않는다)
// ---------------------------------------------------------------------------

const SIDO = [
  '서울', '부산', '대구', '인천', '광주', '대전', '울산', '세종',
  '경기', '강원', '충북', '충남', '전북', '전남', '경북', '경남', '제주',
];

function regionConflict(region, address) {
  if (!region || !address) return false;
  const regionSido = SIDO.find((s) => region.includes(s));
  if (!regionSido) return false;
  return !address.includes(regionSido);
}

// ---------------------------------------------------------------------------
// 핸들러
// ---------------------------------------------------------------------------

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'POST 요청만 지원합니다.' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ error: 'JSON 형식이 올바르지 않습니다.' });
    }
  }
  const shop = typeof body?.shop === 'string' ? body.shop.trim() : '';
  const region = typeof body?.region === 'string' ? body.region.trim() : '';
  if (!shop || shop.length > 60) {
    return res.status(400).json({ error: '가게 이름(shop)을 60자 이내로 입력해 주세요.' });
  }
  if (region.length > 60) {
    return res.status(400).json({ error: '지역(region)은 60자 이내로 입력해 주세요.' });
  }

  const baseQuery = region ? `${shop} ${region}` : shop;

  // 메인 검색 + 인스타그램 검색 병렬 실행
  const [mainHtml, igHtml] = await Promise.all([
    fetchHtml(naverSearchUrl(baseQuery), UA_DESKTOP),
    fetchHtml(naverSearchUrl(`${baseQuery} 인스타그램`), UA_DESKTOP),
  ]);

  const card = parsePlaceCard(mainHtml, shop);
  const placeUrl =
    card.placeId != null ? `https://map.naver.com/p/entry/place/${card.placeId}` : null;

  // 플레이스 상세 (카드가 이름까지 일치할 때만)
  let detail = null;
  if (card.state === 'found') {
    const detailHtml = await fetchHtml(
      `https://m.place.naver.com/place/${card.placeId}/home`,
      UA_MOBILE,
    );
    detail = parsePlaceDetail(detailHtml);
    // 상세 페이지의 이름이 검색 카드와 다르면 신뢰하지 않는다.
    if (detail && detail.name && !nameMatches(shop, detail.name)) detail = null;
  }
  const cardText = card.state === 'found' ? parseCardText(card.segment) : {};
  const placeFound = card.state === 'found';
  const conflict = placeFound && detail && regionConflict(region, detail.address);

  const items = [];

  // 1. 네이버 플레이스 등록
  if (card.state === 'fetch_failed') {
    items.push(item('place', '네이버 플레이스 등록', 'unknown', null,
      '검색 결과를 불러오지 못해 확인하지 못했어요. 잠시 후 다시 시도해 주세요.'));
  } else if (card.state === 'no_card') {
    items.push(item('place', '네이버 플레이스 등록', 'notfound', null,
      `"${baseQuery}" 검색 결과에 네이버 플레이스 카드가 없어요. 등록이 안 됐거나 가게 이름·지역 표기가 다를 수 있어요.`));
  } else if (card.state === 'name_mismatch') {
    items.push(item('place', '네이버 플레이스 등록', 'unknown', placeUrl,
      `검색 결과에 "${card.anchorName}" 플레이스가 나왔지만 입력한 이름과 달라 같은 가게인지 확정하지 못했어요.`));
  } else if (conflict) {
    items.push(item('place', '네이버 플레이스 등록', 'unknown', placeUrl,
      `같은 이름의 플레이스가 있지만 주소(${detail.address})가 입력한 지역과 달라 같은 가게인지 확정하지 못했어요.`));
  } else {
    const bits = [detail?.category, detail?.address].filter(Boolean).join(' · ');
    items.push(item('place', '네이버 플레이스 등록', 'found', placeUrl,
      bits ? `플레이스에 등록돼 있어요. (${bits})` : '플레이스에 등록돼 있어요.'));
  }

  // 플레이스 기반 항목들을 확정할 수 있는 상태인지
  const placeUsable = placeFound && !conflict;
  const noPlaceNote = card.state === 'fetch_failed'
    ? '검색 결과를 불러오지 못해 확인하지 못했어요.'
    : '네이버 플레이스가 확인되지 않아 이 항목은 확정할 수 없어요.';

  // 2. 영업시간·전화
  {
    const phone = detail?.phone || cardText.phone || null;
    const hasHours = detail ? detail.hasHours : cardText.hasHours;
    if (placeUsable && (detail || cardText.phone || cardText.hasHours)) {
      if (hasHours && phone) {
        items.push(item('hours_phone', '영업시간·전화', 'found', placeUrl,
          `영업시간과 전화번호(${phone})가 플레이스에 등록돼 있어요.`));
      } else if (hasHours || phone) {
        items.push(item('hours_phone', '영업시간·전화', 'found', placeUrl,
          hasHours
            ? '영업시간은 등록돼 있지만 전화번호가 플레이스에 없어요.'
            : `전화번호(${phone})는 있지만 영업시간이 플레이스에 등록돼 있지 않아요.`));
      } else {
        items.push(item('hours_phone', '영업시간·전화', 'notfound', placeUrl,
          '플레이스에 영업시간과 전화번호가 등록돼 있지 않아요.'));
      }
    } else {
      items.push(item('hours_phone', '영업시간·전화', 'unknown', null, noPlaceNote));
    }
  }

  // 3. 메뉴·가격
  {
    if (placeUsable && detail) {
      const priced = detail.menus.filter((m) => m.price);
      if (detail.menus.length > 0 && priced.length > 0) {
        const sample = priced[0];
        items.push(item('menu_price', '메뉴·가격', 'found', placeUrl,
          `메뉴 ${detail.menus.length}개 중 ${priced.length}개에 가격이 표시돼 있어요. (예: ${sample.name} ${sample.price})`));
      } else if (detail.menus.length > 0) {
        items.push(item('menu_price', '메뉴·가격', 'found', placeUrl,
          `메뉴 ${detail.menus.length}개가 등록돼 있지만 가격 표시가 없어요.`));
      } else {
        items.push(item('menu_price', '메뉴·가격', 'notfound', placeUrl,
          '플레이스에 메뉴가 등록돼 있지 않아요.'));
      }
    } else if (placeUsable && cardText.menuCount > 0) {
      items.push(item('menu_price', '메뉴·가격', 'found', placeUrl,
        `플레이스에 메뉴 ${cardText.menuCount}개가 보여요.${cardText.hasPrice ? ' 가격도 표시돼 있어요.' : ''}`));
    } else {
      items.push(item('menu_price', '메뉴·가격', 'unknown', null, noPlaceNote));
    }
  }

  // 4. 리뷰
  {
    if (placeUsable && detail && (detail.visitorReviews != null || detail.blogReviews != null)) {
      const v = detail.visitorReviews ?? 0;
      const b = detail.blogReviews ?? 0;
      if (v + b > 0) {
        items.push(item('review', '리뷰', 'found', placeUrl,
          `방문자 리뷰 ${v.toLocaleString('ko-KR')}개, 블로그 리뷰 ${b.toLocaleString('ko-KR')}개가 플레이스에 쌓여 있어요.`));
      } else {
        items.push(item('review', '리뷰', 'notfound', placeUrl,
          '플레이스에 아직 리뷰가 없어요.'));
      }
    } else if (placeUsable && cardText.reviewText) {
      items.push(item('review', '리뷰', 'found', placeUrl,
        `플레이스에 리뷰 ${cardText.reviewText}개가 표시돼 있어요.`));
    } else {
      const blogs = findBlogReviews(mainHtml, shop);
      if (blogs.length > 0) {
        items.push(item('review', '리뷰', 'found', blogs[0],
          `가게 이름이 들어간 블로그 리뷰 글이 검색에서 ${blogs.length}건 확인됐어요.`));
      } else {
        items.push(item('review', '리뷰', 'unknown', null,
          card.state === 'fetch_failed' ? noPlaceNote : '검색에서 리뷰를 확정할 수 없었어요.'));
      }
    }
  }

  // 5. 홈페이지 / 6. 인스타그램 (플레이스 등록 링크 우선 판정)
  const homepageUrls = detail?.homepageUrls || [];
  const igFromPlace = homepageUrls.find((u) => /instagram\.com\//i.test(u));
  const siteFromPlace = homepageUrls.find(
    (u) => !/instagram\.com\//i.test(u) && !/(blog|cafe)\.naver\.com/i.test(u),
  );

  if (siteFromPlace) {
    const isStore = /smartstore\.naver\.com/i.test(siteFromPlace);
    items.push(item('homepage', '홈페이지', 'found', siteFromPlace,
      isStore
        ? '플레이스에 스마트스토어가 대표 링크로 등록돼 있어요.'
        : '플레이스에 홈페이지가 대표 링크로 등록돼 있어요.'));
  } else if (placeUsable && detail) {
    items.push(item('homepage', '홈페이지', 'notfound', null,
      igFromPlace
        ? '플레이스의 대표 링크가 인스타그램뿐이라 별도 홈페이지는 확인되지 않았어요.'
        : '플레이스에 홈페이지 링크가 등록돼 있지 않아요.'));
  } else {
    items.push(item('homepage', '홈페이지', 'unknown', null,
      '검색만으로는 공식 홈페이지인지 확정할 수 없어 확인하지 못했어요.'));
  }

  if (igFromPlace) {
    const handle = igFromPlace.match(/instagram\.com\/([A-Za-z0-9_.]+)/i)?.[1];
    items.push(item('instagram', '인스타그램', 'found',
      handle ? `https://www.instagram.com/${handle}/` : igFromPlace,
      '플레이스에 인스타그램 계정이 등록돼 있어요.'));
  } else {
    const ig = findInstagramInSearch(igHtml, shop);
    if (ig.state === 'found') {
      items.push(item('instagram', '인스타그램', 'found',
        `https://www.instagram.com/${ig.handle}/`,
        '검색 결과에서 가게 이름과 함께 인스타그램 계정이 확인됐어요.'));
    } else if (ig.state === 'none' && placeUsable) {
      items.push(item('instagram', '인스타그램', 'notfound', null,
        '플레이스에도, 검색 결과에도 인스타그램 계정이 확인되지 않았어요.'));
    } else if (ig.state === 'fetch_failed') {
      items.push(item('instagram', '인스타그램', 'unknown', null,
        '검색 결과를 불러오지 못해 확인하지 못했어요.'));
    } else {
      items.push(item('instagram', '인스타그램', 'unknown', null,
        '검색에서 이 가게의 인스타그램 계정인지 확정할 수 없었어요.'));
    }
  }

  // 7. 예약·주문 연결
  {
    if (placeUsable && detail) {
      const kinds = [...(detail.bookingUrl ? ['네이버 예약'] : []), ...detail.orderKinds];
      if (detail.hasSmartOrder && detail.orderKinds.length === 0) kinds.push('스마트주문');
      if (kinds.length > 0) {
        items.push(item('booking_order', '예약·주문 연결', 'found',
          detail.bookingUrl || placeUrl,
          `${kinds.join(', ')} — 플레이스에 연결돼 있어요.`));
      } else {
        items.push(item('booking_order', '예약·주문 연결', 'notfound', placeUrl,
          '네이버 예약·주문이 플레이스에 연결돼 있지 않아요. (전화 예약이나 타 플랫폼은 확인 범위 밖이에요.)'));
      }
    } else {
      items.push(item('booking_order', '예약·주문 연결', 'unknown', null, noPlaceNote));
    }
  }

  return res.status(200).json({
    shop,
    region: region || null,
    checkedAt: new Date().toISOString(),
    source: '네이버 통합검색 · 네이버 플레이스 공개 정보',
    items,
  });
}
