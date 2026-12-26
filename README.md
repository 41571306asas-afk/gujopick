# 구조픽 (gujopick)

시안 먼저 보고 마음에 들면 그때 결제하는 소상공인 홈페이지 제작 서비스.
회사 메인 + 홈페이지 신청 + 구조픽 포토를 하나의 일반 웹 프로젝트로 통합한 GitHub 이전본.

## 구조
- `public/` — 정적 페이지 (index.html / styles.css / app.js)
- `api/apply.js` — 신청 접수 + 알림 메일 서버리스 함수 (Vercel)
  - `RESEND_API_KEY`가 있으면 Resend로, 없으면 FormSubmit으로 isk7136@nate.com에 발송
  - 수신 주소 변경: 환경변수 `NOTIFY_EMAIL`

## 배포 (무료, Vercel)
1. https://vercel.com 로그인 (GitHub 계정으로 가입)
2. Add New → Project → `41571306asas-afk/gujopick` Import
3. Framework Preset: Other, Root Directory: `./` 그대로 Deploy
4. 배포 후 `https://gujopick.vercel.app` 형태 주소 발급 (무료)
5. (선택) Settings → Environment Variables에 `RESEND_API_KEY`, `NOTIFY_EMAIL` 등록 후 Redeploy

## 도메인 연결
1. 도메인 구매 후(예: gujopick.kr — 구매는 승인 후) Vercel Project → Settings → Domains → Add
2. 안내되는 DNS 레코드(A/CNAME)를 도메인 등록기관에 입력
3. 전파 후 자동 HTTPS 적용

## 카카오 연동 (고객 사이트 포함)
- 카카오채널 상담 버튼: 채널 URL 링크만으로 가능 (심사 없음)
- 알림톡: 고객 사업자 명의로 발신프로필 등록 + 템플릿 심사 필요. 코드는 `api/`에 함수 추가 방식으로 확장 가능

## 주의
- 기존 resellze(itpick) 저장소와 무관하며 건드리지 않음
- 사업자 정보는 확정 후 푸터에 표기
- 신청 데이터는 현재 메일로만 수신. DB(Supabase 무료 등) 연결 시 관리자·회원 시스템 복원 가능
