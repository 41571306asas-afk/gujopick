// 제작 방식과 금액. 화면, 서버, 견적서, 입금 확인이 모두 이 표만 쓴다. 금액은 고객 화면에서 받지 않고 저장된 시안에서 다시 구한다.
// 처음 공개한 때부터 무료로 열어 두는 시간. 화면 문구는 모두 FREE 를 쓴다.
export const FREE_MS=86400000,FREE='하루'
export const WAYS={
 trade:{label:'업종만 적고 만들기',price:99000,terms:'업종 맞춤 홈페이지 제작 1회 99,000원'},
 sample:{label:'디자인 견본으로 만들기',price:99000,terms:'디자인 견본 홈페이지 제작 1회 99,000원'},
 url:{label:'참고 사이트로 만들기',price:199000,terms:'참고 사이트 디자인 홈페이지 제작 1회 총 199,000원 (기본 제작비 포함)'}
}
// 웹플랫폼(hub/). 가입, 거래, 정산이 들어 있는 플랫폼 하나를 통째로 산다. 달마다 내는 돈은 없다
WAYS.hub={label:'웹플랫폼 만들기',price:990000,terms:'웹플랫폼 제작 1회 990,000원 (가입, 요청과 견적, 채팅, 거래, 후기, 입점사와 운영자 화면 포함)'}
export const REFER='refer'
// 참고 사이트를 분석해 만든 시안인지는 시안 자체로 안다. 시안을 그대로 두고 금액만 낮출 수 없다.
export const isRefer=doc=>doc?.tpl?.id===REFER
export const wayOf=(doc,way)=>isRefer(doc)?doc.ref?.shot?'shot':'url':way==='trade'?'trade':'sample'
// 화면 사진(캡처)을 참고한 시안은 주소 분석이 되지 않은 고객을 위한 길이라 기본 제작비만 받는다.
WAYS.shot={label:'화면 사진을 참고해 만들기',price:99000,terms:'화면 사진 참고 홈페이지 제작 1회 99,000원'}
export const priceOf=way=>(WAYS[way]||WAYS.sample).price
// 만들고 미리 본 뒤에 결제하므로 단순 변심은 환불하지 않는다. 결제 창에서 따로 알리고 동의를 받고, 견적과 계약서에도 남긴다. 기준 전체는 이용약관의 '홈페이지 환불 기준'
export const NOBACK='결제하고 홈페이지가 열린 뒤에는 단순 변심으로 환불되지 않습니다.',FIXBACK='작동하지 않거나 안내와 다르면 구조픽이 먼저 고치고, 고치지 못하면 전액 환불합니다.'
export const termsOf=way=>(WAYS[way]||WAYS.sample).terms+' · 직접 편집 포함 · 도메인 구매 별도 · 자동 결제 없음 · 환불: '+(way==='hub'?NOBACK.replace('홈페이지가','플랫폼이'):NOBACK)+' '+FIXBACK
// 남은 시간. 23시간 5분처럼 적는다.
export const span=ms=>{const m=Math.max(1,Math.ceil(ms/60000)),t=Math.floor(m/60);return [t?t+'시간':'',m%60?m%60+'분':''].filter(Boolean).join(' ')}
export const won=n=>Number(n||0).toLocaleString('ko-KR')+'원'
