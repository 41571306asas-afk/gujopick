// 전국 시군구(2026년 7월 1일 개편 뒤 기준: 인천 2군 9구, 전남광주통합특별시). 사장이 꾸미기에서 자기 지역만 남길 수 있다.
const L = {
  서울: '강남구 강동구 강북구 강서구 관악구 광진구 구로구 금천구 노원구 도봉구 동대문구 동작구 마포구 서대문구 서초구 성동구 성북구 송파구 양천구 영등포구 용산구 은평구 종로구 중구 중랑구',
  경기: '가평군 고양시 과천시 광명시 광주시 구리시 군포시 김포시 남양주시 동두천시 부천시 성남시 수원시 시흥시 안산시 안성시 안양시 양주시 양평군 여주시 연천군 오산시 용인시 의왕시 의정부시 이천시 파주시 평택시 포천시 하남시 화성시',
  인천: '강화군 검단구 계양구 남동구 미추홀구 부평구 서해구 연수구 영종구 옹진군 제물포구',
  부산: '강서구 금정구 기장군 남구 동구 동래구 부산진구 북구 사상구 사하구 서구 수영구 연제구 영도구 중구 해운대구',
  대구: '군위군 남구 달서구 달성군 동구 북구 서구 수성구 중구',
  대전: '대덕구 동구 서구 유성구 중구',
  울산: '남구 동구 북구 울주군 중구',
  세종: '',
  강원: '강릉시 고성군 동해시 삼척시 속초시 양구군 양양군 영월군 원주시 인제군 정선군 철원군 춘천시 태백시 평창군 홍천군 화천군 횡성군',
  충북: '괴산군 단양군 보은군 영동군 옥천군 음성군 제천시 증평군 진천군 청주시 충주시',
  충남: '계룡시 공주시 금산군 논산시 당진시 보령시 부여군 서산시 서천군 아산시 예산군 천안시 청양군 태안군 홍성군',
  전북: '고창군 군산시 김제시 남원시 무주군 부안군 순창군 완주군 익산시 임실군 장수군 전주시 정읍시 진안군',
  전남광주: '강진군 고흥군 곡성군 광산구 광양시 구례군 나주시 남구 담양군 동구 목포시 무안군 보성군 북구 서구 순천시 신안군 여수시 영광군 영암군 완도군 장성군 장흥군 진도군 함평군 해남군 화순군',
  경북: '경산시 경주시 고령군 구미시 김천시 문경시 봉화군 상주시 성주군 안동시 영덕군 영양군 영주시 영천시 예천군 울릉군 울진군 의성군 청도군 청송군 칠곡군 포항시',
  경남: '거제시 거창군 고성군 김해시 남해군 밀양시 사천시 산청군 양산시 의령군 진주시 창녕군 창원시 통영시 하동군 함안군 함양군 합천군',
  제주: '서귀포시 제주시'
}
export const REGION = Object.entries(L).flatMap(([a, b]) => b ? b.split(' ').map(x => a + ' ' + x) : [a])
// 큰 지역(서울, 경기)만 고른 것은 그 안의 모든 곳을 뜻한다
export const covers = (area, region) => area === region || String(region || '').startsWith(area + ' ')
// 얼마나 가까운가: 0 같은 시군구, 1 그곳까지 일하러 옴, 2 같은 시도, 3 먼 곳. 거리를 재지 않고 지역 이름으로만 본다
export const far = (v, region) => !region ? 3 : v.region === region ? 0 : v.areas?.some(a => covers(a, region)) ? 1 : String(v.region || '').split(' ')[0] === region.split(' ')[0] ? 2 : 3
// 고르는 칸에 넣을 묶음. 시도마다 두 곳 이상이면 묶어서 보여 준다
export const groups = l => { const m = new Map(); for (const r of l) { const g = r.split(' ')[0]; m.set(g, [...(m.get(g) || []), r]) } return [...m] }
// 운영자 설정: 목록(시·군·구 하나하나)을 짧게 접고, 저장할 때 다시 편다. 빈 목록은 전국이다
export const fold = (l, base) => { const has = new Set(l); if (base.every(r => has.has(r)) && l.length === base.length) return []; const G = groups(base), out = []; for (const [g, x] of G) if (x.length > 1 && x.every(r => has.has(r))) { out.push(g); x.forEach(r => has.delete(r)) } else for (const r of x) if (has.delete(r)) out.push(r); return [...out, ...has] }
export const spread = (l, base) => { const G = new Map(groups(base)); const all = new Set(l.flatMap(r => !base.includes(r) && G.get(r)?.length > 1 ? G.get(r) : [r])); return [...base.filter(r => all.delete(r)), ...all] }
