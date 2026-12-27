import fs from 'node:fs'
import {runInNewContext} from 'node:vm'
import {parseHTML} from 'linkedom'
const shell=fs.readFileSync('me-service.html','utf8')
const renderer=shell.split('<script>')[1].split('</script>')[0]
const window={}
runInNewContext(fs.readFileSync('me-templates.js','utf8'),{window})
export const templates=window.GP_ME_TEMPLATES
export function mePage(path){
 const {document}=parseHTML(shell)
 runInNewContext(renderer,{window,document,location:{pathname:path,hash:''},ResizeObserver:class{observe(){}},localStorage:{getItem:()=>null}},{timeout:2000})
 const app=document.querySelector('#app')
 if(!app.querySelector('h1')||!app.textContent.trim())throw Error('ME render failed '+path)
 // The client mounts the interactive preview. Avoid downloading its iframe twice.
 for(const iframe of app.querySelectorAll('iframe'))iframe.replaceWith(Object.assign(document.createElement('a'),{href:iframe.getAttribute('src'),textContent:'디자인 미리보기'}))
 return app.innerHTML
}
export const advice={
 'used-car':['매물 문의를 받기 전','차량별로 주행거리와 최초 등록일의 기준일을 적으세요. 판매 중인 차와 출고된 차를 분리하고, 문의 버튼에 차량 번호 대신 매물 관리번호를 표시하면 상담할 차를 찾기 쉽습니다.'],
 cafe:['메뉴를 보러 온 손님이라면','첫 방문객은 대표 음료 가격과 위치를, 재방문객은 오늘 영업 여부를 먼저 찾습니다. 휴무 공지와 라스트 오더를 분리하고 포장 주문 마감 시간이 다르면 메뉴 옆에 따로 표시하세요.'],
 restaurant:['단체 손님이 예약할 때','최대 인원과 좌석 배치, 주차 가능 시간을 한 화면에 모으세요. 브레이크 타임 직전에도 주문할 수 있는지, 예약 접수 후 언제 확정되는지 적어 두면 방문 전 혼선을 줄일 수 있습니다.'],
 bakery:['케이크 수령일을 고를 때','픽업 날짜를 정하기 전에 크기별 가격과 주문 마감일을 보여주세요. 당일 판매 빵의 나오는 시간과 예약 제품의 수령 시간을 구분하고, 레터링 글자 수와 보관 안내를 함께 적습니다.'],
 'hair-salon':['스타일 사진에서 예약까지','사진마다 담당 디자이너와 시술 종류를 표시하고 해당 디자이너의 예약 링크로 연결하세요. 모발 길이에 따른 추가 비용과 탈색 여부에 따른 예상 소요 시간을 구분하면 상담에 도움이 됩니다.'],
 'nail-salon':['이달의 아트를 업데이트할 때','디자인마다 번호를 붙이고 색상 변경 가능 여부, 파츠 추가 비용, 타샵 제거 비용을 따로 표시하세요. 지난달 디자인을 계속 받을 수 있다면 적용 가격과 예약 소요 시간도 갱신하세요.'],
 pilates:['첫 체험 수업을 신청할 때','기구별 정원과 개인·그룹 수업의 차이를 먼저 보여주세요. 체험 가능한 시간대와 정규 시간표를 구분하고 첫 수업 준비물, 도착 시간, 일정 변경 마감 기준을 안내하세요.'],
 gym:['회원권을 비교하는 순서','기간별 총액 옆에 가입비와 운동복·락커 포함 여부를 표시하세요. 무인 이용 가능 시간과 상담 가능 시간을 나누고, 방문 상담 링크는 센터 위치와 가까이 두세요.'],
 bar:['늦은 시간 방문하는 손님을 위해','자정을 넘겨 영업하면 종료 시간을 다음 날로 명시하세요. 바 좌석과 테이블별 인원, 최소 주문 조건과 주방 마감 시간을 함께 안내하면 일행 규모에 맞춰 선택하기 쉽습니다.'],
 company:['기업 담당자가 견적을 요청하기까지','납품 가능한 범위와 작업 절차를 먼저 설명하고 공개 허가를 받은 프로젝트만 사례로 연결하세요. 견적 요청에는 수량·일정·희망 규격 등 산출에 필요한 항목만 남기세요.'],
 'car-detailing':['작업 전후를 비교할 때','같은 각도와 조명에서 촬영한 사진을 짝지어 보여주세요. 차급별 기본 비용과 오염도에 따른 추가 작업, 입고 후 차량을 다시 찾는 시간까지 안내하면 일정 조율이 쉬워집니다.'],
 supercar:['전시 차량과 주문 차량 구분','사진에는 실제 전시 모델의 트림과 선택 사양을 표시하세요. 즉시 확인 가능한 재고와 주문 제작 사양을 나누고 시승 가능 여부와 상담 절차를 모델별로 연결하세요.'],
 'fashion-mall':['사이즈 선택에서 교환까지','착용 사진 옆에 모델의 착용 사이즈를 적고 실측표에는 단면과 둘레를 구분하세요. 색상별 재고가 달라진다면 최신 상태를 확인할 수 있는 상품 페이지로 바로 연결합니다.'],
 'traditional-bar':['술과 안주를 함께 고를 때','주종별 도수와 잔·병 판매 단위를 구분하고 추천 안주를 연결하세요. 계절 한정 주류에는 입고 확인일을 표시하고, 예약이 필요한 코스는 주문 마감 시간을 따로 안내합니다.']
}
