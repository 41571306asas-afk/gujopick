# 구조픽 미니 프로필
기본 배포는 로컬 미리보기와 공개 샘플만 지원합니다. MINI_LIVE가 1이 아니면 API는 모든 작업을 중단합니다. 기존 회원·신청 테이블과 독립적입니다.

## 활성화 전 점검
1. 구조픽 전용 테스트 프로젝트에서 mini.sql을 1회 적용합니다. mini-public은 완성 캐릭터와 공유 카드만 담는 공개 버킷입니다. 실제 서비스에 앞서 사진 전송, 원본 미보관, 공개 범위, 신고와 삭제 절차 및 보관 기간을 검토하세요.
2. 서버 환경에 GEMINI_API_KEY, MINI_SECRET(무작위 32바이트 이상), SUPABASE_SERVICE_ROLE_KEY, RESEND_API_KEY, MAIL_FROM(인증 발신 주소)을 설정합니다. MINI_DAILY_LIMIT 기본값은 한국 시간 하루 200건입니다. 보수적으로 실패한 생성 요청도 포함하며 모델 재시도 1회는 별도 비용이 들 수 있습니다. 인증 이메일 기준 1회이며 동일인 다계정은 판별하지 않습니다.
3. 카카오 앱의 사이트 도메인과 NEXT_PUBLIC_KAKAO_JS_KEY를 등록합니다. 없으면 기기 공유 또는 복사를 사용합니다. 실제 초대는 생성한 탭에 보관된 소유 토큰이 필요하며 7일 후 만료됩니다.
4. Vercel 함수에 node_modules/@fontsource/anton/files/anton-latin-400-normal.woff2와 node_modules/@fontsource/noto-sans-kr/files/noto-sans-kr-korean-700-normal.woff2가 포함되고 제한 시간이 150초 이상인지 확인합니다. DB 주소와 허용 Origin은 구조픽으로 고정됩니다. 승인을 받은 후에만 MINI_LIVE=1로 재빌드합니다.
5. 실사진으로 모델 접근, 단가, 지연, 유해 사진 거부, 의상 및 24개 프레임의 방향과 여백을 검증합니다. 각도 오류를 의미적으로 판별하지는 않습니다. 같은 정규화 사진과 업종은 기존 결과를 재사용합니다. 실패 시 미완성 DB 예약은 해제하지만 일부 업로드된 파일은 별도 정리가 필요합니다. 긴급 중단 시 MINI_LIVE를 제거하고 재배포합니다.
