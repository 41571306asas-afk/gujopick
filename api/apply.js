import {serviceCors,sameOrOfficial} from '../studio/service-domains.mjs'
import {tellOffice} from '../studio/office.mjs'
// 접수번호가 이미 있는 신청의 첨부(사진, 꾸민 시안)와, 저장하지 않는 간단 신청을 우리 메일로 보낸다. 글로만 된 신청은 api/account.js 가 저장하면서 바로 보낸다.

function clean(v, max = 500) {
  return String(v ?? "").replace(/[\r\n]+/g, " ").trim().slice(0, max);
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
      photos.push({name:"photo-"+(photos.length+1)+"."+type,content:bytes.toString("base64")});
    }
  }
  // 직접 꾸민 시안 파일. gujo.me/wear/edit.html 에서 다시 열 수 있다
  if(b.design!==undefined){
    if(typeof b.design!=="string"||b.design.length>3300000||!b.design.startsWith('{"gujopick":1,'))return res.status(400).json({error:"시안 파일을 확인해 주세요."});
    photos.push({name:"design.json",content:Buffer.from(b.design).toString("base64")});
  }
  const receipt = /^(GP|PJ|REV)-[A-Za-z0-9-]{1,40}$/.test(b.receipt||"") ? b.receipt : "GP-" + Date.now().toString(36).toUpperCase();
  const fields = {
    접수번호: receipt,
    신청종류: clean(b.type, 400) || "홈페이지 제작",
    이름: name, 연락처: phone, 이메일: clean(b.email, 80),
    가게명: clean(b.shop, 80), 업종: clean(b.industry, 50),
    선택구조: clean(b.structure, 500),
    요청사항: clean(b.message, 2000),
    예상금액: clean(b.estimate, 50),
  };
  const lines=Object.entries(fields).filter(([,v])=>v).flatMap(([k,v])=>k==="요청사항"?(v.match(/.{1,380}/gs)||[]).slice(0,4):[k+": "+v.slice(0,380)]);
  const sent=await tellOffice({subject:(b.design!==undefined?"꾸민 시안 파일 · ":photos.length?"첨부 사진 · ":"새 신청 · ")+(fields.가게명||name),reply:fields.이메일,url:"/#/admin",files:photos,
    lines:[b.design!==undefined?"고객이 직접 꾸민 시안입니다. gujo.me/wear/edit.html 의 글자 메뉴에서 파일 불러오기로 엽니다.":"새 신청이 들어왔습니다.",...lines]});
  if(!sent)return res.status(502).json({ok:false,notifyStatus:"failed",error:"메일 발송을 확인하지 못했습니다. 잠시 후 다시 시도해 주세요."});
  return res.status(200).json({ok:true,receipt,notifyStatus:"sent"});
}
