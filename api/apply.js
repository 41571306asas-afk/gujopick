import {serviceCors,sameOrOfficial} from '../studio/service-domains.mjs'
// 구조픽 신청 접수 + 알림 메일 (Vercel Serverless Function)
// 환경변수: NOTIFY_EMAIL (기본 isk7136@nate.com), RESEND_API_KEY(선택), MAIL_FROM(선택)
const NOTIFY_EMAIL = process.env.NOTIFY_EMAIL || "isk7136@nate.com";

function clean(v, max = 500) {
  return String(v ?? "").replace(/[\r\n]+/g, " ").trim().slice(0, max);
}

async function sendViaResend(subject, text, photos) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return null;
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.MAIL_FROM || "구조픽 <onboarding@resend.dev>",
      to: [NOTIFY_EMAIL], subject, text, attachments:photos.map(p=>({filename:p.name,content:p.content})),
    }),
  });
  return r.ok;
}

async function sendViaFormSubmit(subject, fields, photos) {
  const form = new FormData();
  for(const [k,v] of Object.entries({_subject:subject,_template:"table",...fields})) form.append(k,v);
  for(const p of photos) form.append("attachment",new Blob([p.bytes],{type:p.mime}),p.name);
  const headers={Accept:"application/json",Referer:"https://gujopick.vercel.app/",Origin:"https://gujopick.vercel.app"};
  if(!photos.length)headers["Content-Type"]="application/json";
  const r=await fetch("https://formsubmit.co/ajax/"+NOTIFY_EMAIL,{
    method:"POST",headers,
    body:photos.length?form:JSON.stringify(Object.fromEntries(form)),signal:AbortSignal.timeout(12000)
  });
  const result=await r.json().catch(()=>({}));
  if(!r.ok || String(result.success)!=="true") console.warn("FormSubmit",r.status, /activation/i.test(result.message)?"activation":result.message?"rejected":"non-json");
  return r.ok && String(result.success)==="true";
}

export default async function handler(req, res) {
 if(serviceCors(req,res,'apply'))return
  if (req.method !== "POST") return res.status(405).json({ ok: false, error: "POST만 가능합니다" });
  const b = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
  if (b.company_website) return res.status(200).json({ ok: true }); // 스팸 트랩
  const name = clean(b.name, 50), phone = clean(b.phone, 30);
  if (!name || !/^[0-9\-+ ]{9,}$/.test(phone)) return res.status(400).json({ ok: false, error: "이름과 연락처를 입력해 주세요" });

  if(!/^[0-9]{9,15}$/.test(phone.replace(/\D/g,"")))return res.status(400).json({error:"연락처를 확인해 주세요."});
  const photos=[];
  if(b.photos){
    if(!Array.isArray(b.photos)||!b.photos.length||b.photos.length>10)return res.status(400).json({error:"사진 수를 확인해 주세요."});
    for(const p of b.photos){
      const bytes=Buffer.from(String(p?.dataBase64||""),"base64");
      const type=bytes.subarray(0,3).toString("hex")==="ffd8ff"?"jpeg":bytes.subarray(0,8).toString("hex")==="89504e470d0a1a0a"?"png":bytes.subarray(8,12).toString()==="WEBP"?"webp":null;
      if(!type)return res.status(400).json({error:"JPG, PNG, WebP 사진만 첨부해 주세요."});
      photos.push({name:"photo-"+(photos.length+1)+"."+type,mime:"image/"+type,bytes,content:bytes.toString("base64")});
    }
  }
  const receipt = "GP-" + Date.now().toString(36).toUpperCase();
  const fields = {
    접수번호: receipt,
    신청종류: clean(b.type, 400) || "홈페이지 제작",
    이름: name, 연락처: phone, 이메일: clean(b.email, 80),
    가게명: clean(b.shop, 80), 업종: clean(b.industry, 50),
    선택구조: clean(b.structure, 500),
    요청사항: clean(b.message, 2000),
    예상금액: clean(b.estimate, 50),
  };
  const subject = `[구조픽] 새 신청 접수 ${receipt} — ${fields.가게명 || name}`;
  const text = Object.entries(fields).map(([k, v]) => `${k}: ${v}`).join("\n");

  let sent = false;
  try { sent = (await sendViaResend(subject, text, photos)) ?? false; } catch {}
  if (!sent) { try { sent = await sendViaFormSubmit(subject, fields, photos); } catch {} }

  if(!sent)return res.status(502).json({ok:false,notifyStatus:"failed",error:"메일 발송을 확인하지 못했습니다. 잠시 후 다시 시도해 주세요."});
  return res.status(200).json({ok:true,receipt,notifyStatus:"sent"});
}
