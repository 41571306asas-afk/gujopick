// 사업자등록번호를 국세청에 묻는다. 공공데이터포털 '국세청_사업자등록정보 진위확인 및 상태조회 서비스'(무료, 한 번에 100건, 하루 100만 건).
// 켜는 방법: data.go.kr 에서 활용신청 → 일반 인증키(Decoding)를 Vercel 환경변수 NTS_SERVICE_KEY 에 넣고 다시 배포. 키가 없으면 번호 형식만 본다.
import {No,bizOk} from './app/core.js'
const env=process.env,BASE='https://api.odcloud.kr/api/nts-businessman/v1/',mock=()=>env.NTS_SERVICE_KEY==='mock'&&!env.VERCEL
export const on=()=>!!env.NTS_SERVICE_KEY&&(env.NTS_SERVICE_KEY!=='mock'||mock())
export const digits=v=>String(v||'').replace(/\D/g,'')
export const dayOk=v=>{const d=digits(v);if(!/^(19|20)\d{6}$/.test(d))return false;const t=new Date(d.slice(0,4)+'-'+d.slice(4,6)+'-'+d.slice(6)+'T00:00:00Z');return !isNaN(t)&&t.toISOString().slice(0,10).replaceAll('-','')===d&&t.getTime()<=Date.now()+864e5}
// 시험용 답. 끝자리로 정한다
const fake=(path,b)=>({data:path==='status'?b.b_no.map(n=>({b_no:n,b_stt_cd:n[0]==='9'?'03':n[0]==='8'?'':'01'})):b.businesses.map(x=>({b_no:x.b_no,valid:x.p_nm.includes('다른')||x.start_dt==='20000101'?'02':'01'}))})
async function ask(path,body,send=fetch){
 if(mock())return fake(path,body)
 const r=await send(BASE+path+'?serviceKey='+encodeURIComponent(env.NTS_SERVICE_KEY),{method:'POST',redirect:'error',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(6000)})
 const d=await r.json().catch(()=>null);if(!r.ok||!Array.isArray(d?.data))throw Error('nts '+r.status);return d
}
// 여러 곳의 영업 상태. '01' 영업 중, '02' 휴업, '03' 폐업, '' 등록되지 않음
export async function states(list,send){const out={};for(let i=0;i<list.length;i+=100)for(const x of (await ask('status',{b_no:list.slice(i,i+100)},send)).data)out[digits(x.b_no)]=String(x.b_stt_cd||'');return out}
// 한 곳을 자세히. 대표자 이름과 개업일까지 맞는지 본다
export async function look(no,{ceo='',open=''}={},send){
 const n=digits(no),s=(await states([n],send))[n]??'';let same=null
 if(s&&ceo&&dayOk(open))same=(await ask('validate',{businesses:[{b_no:n,start_dt:digits(open),p_nm:String(ceo).trim()}]},send)).data[0]?.valid==='01'
 return {s,same,at:Date.now()}
}
export const why=x=>x.s==='03'?'폐업한 사업자등록번호예요.':x.s==='02'?'휴업 중인 사업자등록번호예요. 영업을 다시 시작한 뒤에 신청해 주세요.':x.s===''?'국세청에 등록되지 않은 번호예요. 새로 등록했다면 하루나 이틀 뒤에 다시 해 주세요.':x.same===false?'대표자 이름이나 개업일이 국세청 정보와 달라요. 사업자등록증에 적힌 그대로 넣어 주세요.':''
// 입점 신청 때. 국세청이 답하지 않으면 신청은 받고, 운영자가 나중에 다시 조회한다
export async function gate(b,send){
 if(!on()||!bizOk(digits(b.biz)))return null
 if(!dayOk(b.openDay))throw new No('사업자등록증에 적힌 개업일을 숫자 8자리로 넣어 주세요. 예: 20210315')
 let x;try{x=await look(b.biz,{ceo:b.ceo,open:b.openDay},send)}catch(e){console.warn('nts',String(e.message).slice(0,60));return null}
 const m=why(x);if(m)throw new No(m);return x
}
