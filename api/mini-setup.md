# 미니 프로필 운영
구조픽 Production의 GEMINI_API_KEY 및 ZOHO_CPAAS_API_KEY(Zoho CPaaS 인증 메일 발송 전용)를 등록한 후 재배포합니다. MAIL_FROM 기본값은 hello@gujopick.com입니다. MINI_LIVE=0으로 다시 배포하면 생성을 중지합니다. MINI_DAILY_LIMIT는 한국 시간 기준 제출 한도이며 기본 200건입니다. 모델 오류 시 재시도 1회가 추가 과금될 수 있습니다. 인증한 이메일당 한 번이며 다계정을 구분하지 않습니다.
서버는 Vercel OIDC로 구조픽 Supabase mini-production 함수에 접근합니다. 브라우저에는 DB 관리 키와 서명용 시드가 전달되지 않습니다. DB 마이그레이션은 _mini-schema.sql과 mini_profile_internal_signing_key입니다. 프로필 이미지와 카드는 mini-public에 공개되며 원본은 저장하지 않습니다. 인증과 생성 점검 시 /api/mini?op=status는 모델 메타데이터 및 DB 접근만 확인합니다. 실제 생성, 결제 상태 및 이메일 수신은 따로 검증해야 합니다.
