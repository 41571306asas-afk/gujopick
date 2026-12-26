// 구조픽 신청 접수 + 알림 메일 (Vercel Serverless Function)
// 환경변수: NOTIFY_EMAIL (기본 isk7136@nate.com), RESEND_API_KEY(선택), MAIL_FROM(선택)
const NOTIFY_EMAIL = process.env.NOTIFY_EMAIL || "isk7136@nate.com";

function clean(v, max = 500) {
  return String(v ?? "").replace(/[\r\n]+/g, " ").trim().slice(0, max);
}

async function sendViaResend(subject, text) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return null;
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.MAIL_FROM || "구조픽 <onboarding@resend.dev>",
      to: [NOTIFY_EMAIL], subject, text,
    }),
  });
  return r.ok;
}

async function sendViaFormSubmit(subject, fields) {
  // FormSubmit AJAX: 수신 주소 최초 1회 활성화 메일 클릭 필요 (isk7136@nate.com은 기존 활성화 이력 있음)
  const r = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(NOTIFY_EMAIL)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ _subject: subject, _template: "table", ...fields }),
  });
  const data = await r.json().catch(() => ({}));
  return String(data.success) === "true";
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ ok: false, error: "POST만 가능합니다" });
  const b = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
  if (b.company_website) return res.status(200).json({ ok: true }); // 스팸 트랩
  const name = clean(b.name, 50), phone = clean(b.phone, 30);
  if (!name || !/^[0-9\-+ ]{9,}$/.test(phone)) return res.status(400).json({ ok: false, error: "이름과 연락처를 입력해 주세요" });

  const receipt = "GP-" + Date.now().toString(36).toUpperCase();
  const fields = {
    접수번호: receipt,
    신청종류: clean(b.type, 50) || "홈페이지 제작",
    이름: name, 연락처: phone, 이메일: clean(b.email, 80),
    가게명: clean(b.shop, 80), 업종: clean(b.industry, 50),
    선택구조: clean(b.structure, 80),
    요청사항: clean(b.message, 2000),
    예상금액: clean(b.estimate, 50),
  };
  const subject = `[구조픽] 새 신청 접수 ${receipt} — ${fields.가게명 || name}`;
  const text = Object.entries(fields).map(([k, v]) => `${k}: ${v}`).join("\n");

  let sent = false;
  try { sent = (await sendViaResend(subject, text)) ?? false; } catch {}
  if (!sent) { try { sent = await sendViaFormSubmit(subject, fields); } catch {} }

  // 메일 실패해도 접수는 성공으로 응답하되 상태를 함께 반환 (관리자 재발송 판단용)
  return res.status(200).json({ ok: true, receipt, notifyStatus: sent ? "sent" : "failed" });
}
