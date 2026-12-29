// 세무용 엑셀. 결제한 달을 기준으로 판매와 환불을 따로 한 줄씩 적는다. 손님 이름과 연락처는 넣지 않는다.
import {deflateRawSync} from 'node:zlib'
import {check} from '../studio/workflow.mjs'
import {shopDoc,rows,sellers,METHOD} from './orders.mjs'
import {month,kday} from './fees.mjs'
// ---- 엑셀 파일(.xlsx) 만들기. 칸: 글자, 숫자, {d:'2026-12-30'} 날짜, {f:'SUM(A2:A9)',v:값} 수식
const T=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^n>>>1:n>>>1;return n>>>0}),crc=b=>{let c=~0;for(const x of b)c=T[(c^x)&255]^c>>>8;return ~c>>>0}
function zip(files){
 const out=[],dir=[];let at=0
 for(const [name,body] of files){
  const n=Buffer.from(name),raw=Buffer.from(body),z=deflateRawSync(raw),h=Buffer.alloc(30),c=Buffer.alloc(46)
  h.writeUInt32LE(0x04034b50);h.writeUInt16LE(20,4);h.writeUInt16LE(0x800,6);h.writeUInt16LE(8,8);h.writeUInt16LE(33,12);h.writeUInt32LE(crc(raw),14);h.writeUInt32LE(z.length,18);h.writeUInt32LE(raw.length,22);h.writeUInt16LE(n.length,26)
  c.writeUInt32LE(0x02014b50);c.writeUInt16LE(20,4);h.copy(c,6,4,30);c.writeUInt32LE(at,42);out.push(h,n,z);dir.push(c,n);at+=30+n.length+z.length
 }
 const d=Buffer.concat(dir),e=Buffer.alloc(22);e.writeUInt32LE(0x06054b50);e.writeUInt16LE(files.length,8);e.writeUInt16LE(files.length,10);e.writeUInt32LE(d.length,12);e.writeUInt32LE(at,16);return Buffer.concat([...out,d,e])
}
const x=v=>String(v??'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g,'').replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';'),col=i=>i<26?String.fromCharCode(65+i):'A'+String.fromCharCode(39+i),X='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n',NS='http://schemas.openxmlformats.org/'
const cell=(v,at,head,last)=>{const s=head?1:0
 if(v===''||v===null||v===undefined)return `<c r="${at}" s="${last?4:s}"/>`
 if(typeof v==='number')return `<c r="${at}" s="${last?4:2}"><v>${v}</v></c>`
 if(v.d)return `<c r="${at}" s="3"><v>${Math.round(Date.parse(v.d+'T00:00:00Z')/864e5)+25569}</v></c>`
 if(v.f)return `<c r="${at}" s="4"><f>${x(v.f)}</f><v>${v.v}</v></c>`
 return `<c r="${at}" s="${last?5:s}" t="inlineStr"><is><t xml:space="preserve">${x(v)}</t></is></c>`}
// 시트: {name,width:[...],rows:[[머리],...],total:마지막 줄이 합계인지,plain:머리와 거르기 없는 글 시트}
export function xlsx(sheets){
 const page=(s,i)=>`${X}<worksheet xmlns="${NS}spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"${i?'':' tabSelected="1"'}>${s.plain?'':'<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>'}</sheetView></sheetViews><cols>${s.width.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${s.rows.map((r,j)=>`<row r="${j+1}">${r.map((v,c)=>cell(v,col(c)+(j+1),!s.plain&&!j,s.total&&j===s.rows.length-1)).join('')}</row>`).join('')}</sheetData>${s.plain||s.rows.length<2?'':`<autoFilter ref="A1:${col(s.width.length-1)}${s.rows.length-(s.total?1:0)}"/>`}</worksheet>`
 const font=(b='')=>`<font>${b}<sz val="11"/><name val="맑은 고딕"/></font>`,xf=(n,f,l,a='')=>`<xf numFmtId="${n}" fontId="${f}" fillId="${l}" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1"${a?' applyAlignment="1">'+a+'</xf>':'/>'}`
 return zip([
  ['[Content_Types].xml',`${X}<Types xmlns="${NS}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
  ['_rels/.rels',`${X}<Relationships xmlns="${NS}package/2006/relationships"><Relationship Id="rId1" Type="${NS}officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
  ['xl/workbook.xml',`${X}<workbook xmlns="${NS}spreadsheetml/2006/main" xmlns:r="${NS}officeDocument/2006/relationships"><sheets>${sheets.map((s,i)=>`<sheet name="${x(s.name)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets></workbook>`],
  ['xl/_rels/workbook.xml.rels',`${X}<Relationships xmlns="${NS}package/2006/relationships">${sheets.map((_,i)=>`<Relationship Id="rId${i+1}" Type="${NS}officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length+1}" Type="${NS}officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
  ['xl/styles.xml',`${X}<styleSheet xmlns="${NS}spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="yyyy\\-mm\\-dd"/></numFmts><fonts count="2">${font()}${font('<b/>')}</fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE8EFFD"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF2F4F6"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="6">${xf(0,0,0)}${xf(0,1,2,'<alignment vertical="center"/>')}${xf(3,0,0)}${xf(164,0,0,'<alignment horizontal="left"/>')}${xf(3,1,3)}${xf(0,1,3)}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
  ...sheets.map((s,i)=>['xl/worksheets/sheet'+(i+1)+'.xml',page(s,i)])])
}
// ---- 한 달 치 줄 모으기. site 를 주면 그 홈페이지만
const pool=async(L,fn)=>{const out=[];for(let i=0;i<L.length;i+=12)out.push(...await Promise.all(L.slice(i,i+12).map(fn)));return out}
export async function lines(m,site=''){
 const S=(await sellers()).filter(x=>!site||x.site===site)
 return (await pool(S,async s=>{
  const out=[],shop=await shopDoc(s.site)
  for(const L of await pool((shop.months||[]).filter(k=>k<=m).slice(-14),k=>rows(s.site,k)))for(const r of L)if(r.paid){
   const base={site:s.site,shop:s.shop||'',owner:s.owner||'',reg:s.reg||'',id:r.id,n:r.n+(r.c>1?' 외 '+(r.c-1)+'건':''),w:METHOD[r.w]||'신용카드',phone:r.w==='phone',own:!!r.b,deal:shop.deal?.at?kday(shop.deal.at):'',bill:r.bill||''},back=r.back||[],sum=k=>back.reduce((n,x)=>n+x[k],0)
   if(month(r.paid)===m)out.push({...base,kind:'판매',d:kday(r.paid),won:r.total,fee:r.fee.fee+sum('fee'),vat:r.fee.vat+sum('vat'),pg:r.fee.pg+sum('pg')})
   for(const x of back)if(month(x.at)===m)out.push({...base,kind:'환불',d:kday(x.at),won:-x.won,fee:-x.fee,vat:-x.vat,pg:-x.pg})
  }
  return out})).flat().sort((a,b)=>a.d.localeCompare(b.d)||a.id.localeCompare(b.id))
}
const reg=v=>String(v||'').replace(/^(\d{3})(\d\d)(\d{5})$/,'$1-$2-$3')
const total=(R,from,n)=>['합계',...Array(from-1).fill(''),...Array.from({length:n},(_,i)=>{const c=from+i;return {f:`SUM(${col(c)}2:${col(c)}${R.length})`,v:R.slice(1).reduce((a,r)=>a+(Number(r[c])||0),0)}})]
export async function book(m,site=''){
 check(/^20\d\d-(0[1-9]|1[0-2])$/.test(m),'달을 골라 주세요.',400)
 const L=await lines(m,site),by=new Map();for(const l of L){const k=l.site;if(!by.has(k))by.set(k,{...l,c:0,card:0,direct:0,fee:0,vat:0,pg:0});const x=by.get(k);if(l.kind==='판매')x.c++;x[l.own?'direct':'card']+=l.won;x.fee+=l.fee;x.vat+=l.vat;x.pg+=l.pg;x.toSend=(x.toSend||0)+(l.own?0:l.won-l.fee-l.vat-l.pg);x.toGet=(x.toGet||0)+(l.own?l.fee+l.vat:0)}
 const cell=L.some(l=>l.phone),own=cell?'휴대폰·무통장':'무통장입금'
 const ends=site?['정산 받을 금액','따로 낼 수수료']:['판매자에게 보낼 금액','판매자에게 따로 받을 수수료']
 const A=[['판매자','대표자','사업자등록번호','판매 건수','카드 결제 (구조픽이 받음)',own+' (판매자가 받음)','판매 합계','구조픽 수수료 (공급가액)','수수료 부가세','카드사 수수료',...ends,'수수료 동의일'],...[...by.values()].sort((a,b)=>(b.card+b.direct)-(a.card+a.direct)).map(x=>[x.shop,x.owner,reg(x.reg),x.c,x.card,x.direct,x.card+x.direct,x.fee,x.vat,x.pg,x.toSend,x.toGet,x.deal?{d:x.deal}:''])]
 const O=[['구분','날짜','주문번호','판매자','사업자등록번호','내용','결제 수단','돈 받은 곳','결제 금액','구조픽 수수료 (공급가액)','수수료 부가세','카드사 수수료',...ends,'정산일·청구번호'],...L.map(l=>[l.kind,{d:l.d},l.id,l.shop,reg(l.reg),l.n,l.w,l.own?'판매자':'구조픽',l.won,l.fee,l.vat,l.pg,l.own?0:l.won-l.fee-l.vat-l.pg,l.own?l.fee+l.vat:0,l.bill])]
 if(A.length>1)A.push(total(A,3,9).concat(''));if(O.length>1)O.push(total(O,8,6).concat(''))
 const N=[['이 자료의 기준'],[m.replace('-','년 ')+'월에 결제되거나 환불된 주문입니다. 날짜는 한국 시간입니다.'],['환불은 음수로 따로 적었습니다. 지난달 주문을 이번 달에 환불했다면 이번 달에 있습니다.'],['카드, 카카오페이, 네이버페이는 구조픽이 받아 판매자에게 보낸 돈이고, '+(cell?'휴대폰결제와 무통장입금은':'무통장입금은')+' 판매자가 바로 받은 돈입니다.'],...(cell?[['휴대폰결제에서 페이앱이 떼는 수수료는 들어 있지 않습니다. 페이앱 관리자에서 확인하세요.']]:[]),['신고에 쓰기 전에 세무사에게 확인하세요.']]
 return xlsx([{name:site?'합계':'판매자별',width:[22,12,18,13,29,33,14,28,17,15,25,31,15],rows:A,total:A.length>1},{name:'주문별',width:[9,13,19,22,18,32,13,14,14,28,17,15,25,31,21],rows:O,total:O.length>1},{name:'안내',width:[126],rows:N,plain:true}])
}
// 사장님의 손님 목록
export function peopleBook(L){
 const tel=v=>String(v||'').replace(/^(01\d|02|0\d\d)(\d{3,4})(\d{4})$/,'$1-$2-$3'),R=[['이름','구분','휴대폰','이메일','가입일·첫 주문일','주문 수','결제 금액','마지막 주문','광고 수신 동의','메모'],...L.map(x=>[x.n,{M:'회원',X:'탈퇴한 회원'}[x.k]||'비회원',tel(x.p),x.e,{d:kday(x.at)},x.c,x.won,x.last?{d:kday(x.last)}:'',x.mk?'동의':'',x.memo||''])]
 return xlsx([{name:'손님',width:[14,13,17,30,19,10,14,14,16,50],rows:R},{name:'안내',width:[100],rows:[['손님 정보를 다룰 때'],['주문 처리와 상담처럼 손님이 맡긴 목적에만 쓰세요.'],['광고 문자나 메일은 수신에 동의한 손님에게만 보내야 합니다.'],['다 쓴 파일은 지워 주세요.']],plain:true}])
}
