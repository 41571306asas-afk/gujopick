// 외부 라이브러리 없이 .xlsx 한 장을 만든다. 압축하지 않은 ZIP 안에 정해진 XML만 넣는다.
import {crc32} from 'node:zlib'
const esc=v=>String(v??'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))
function zip(files){
 const parts=[],index=[];let at=0
 for(const [file,text] of files){
  const n=Buffer.from(file),b=Buffer.from(text),h=Buffer.alloc(30),c=Buffer.alloc(46),sum=crc32(b)
  h.writeUInt32LE(0x04034b50,0);h.writeUInt16LE(20,4);h.writeUInt16LE(0x800,6);h.writeUInt16LE(0x5c21,12);h.writeUInt32LE(sum,14);h.writeUInt32LE(b.length,18);h.writeUInt32LE(b.length,22);h.writeUInt16LE(n.length,26)
  c.writeUInt32LE(0x02014b50,0);c.writeUInt16LE(20,4);h.copy(c,6,4,28);c.writeUInt32LE(at,42)
  parts.push(h,n,b);index.push(c,n);at+=30+n.length+b.length
 }
 const dir=Buffer.concat(index),end=Buffer.alloc(22)
 end.writeUInt32LE(0x06054b50,0);end.writeUInt16LE(files.length,8);end.writeUInt16LE(files.length,10);end.writeUInt32LE(dir.length,12);end.writeUInt32LE(at,16)
 return Buffer.concat([...parts,dir,end])
}
const kinds={first:'신규',repeat:'반복',refund:'환불 차감',cost:'외주비 반영',adjust:'수동 조정'}
export function book(d){
 const kst=t=>new Date(Date.parse(t)+32400000).toISOString().slice(0,16).replace('T',' ')
 const rows=[['적립 일시','고객','주문번호','상품','결제금액','구분','적용률(%)','포인트','정산일','상태 및 사유'],...d.items.map(x=>[kst(x.at),x.shop,x.receipt,x.product,x.amount,kinds[x.kind]||x.kind,x.rate,x.points,x.period||d.period,[x.status,x.reason].filter(Boolean).join(' ')])]
 if(d.net!==undefined)rows.push([],...[['적립 합계',d.plus],['차감 합계',d.minus],['지난달 이월',d.carry_in],['지급 대상(세전)',d.payable],['소득세',-d.tax],['지방소득세',-d.local_tax],['실지급액',d.net]].map(([k,v])=>['','','','','','',k,v]))
 const xml=rows.map((r,i)=>'<row r="'+(i+1)+'">'+r.map((v,j)=>{const ref=String.fromCharCode(65+j)+(i+1);return v===null||v===undefined||v===''?'':typeof v==='number'?'<c r="'+ref+'" s="1"><v>'+v+'</v></c>':'<c r="'+ref+'"'+(i?'':' s="2"')+' t="inlineStr"><is><t xml:space="preserve">'+esc(v)+'</t></is></c>'}).join('')+'</row>').join('')
 const head='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',ns='http://schemas.openxmlformats.org/',main=ns+'spreadsheetml/2006/main',rel=ns+'officeDocument/2006/relationships',type='application/vnd.openxmlformats-officedocument.spreadsheetml.'
 return zip([
  ['[Content_Types].xml',head+'<Types xmlns="'+ns+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="'+type+'sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="'+type+'worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="'+type+'styles+xml"/></Types>'],
  ['_rels/.rels',head+'<Relationships xmlns="'+ns+'package/2006/relationships"><Relationship Id="rId1" Type="'+rel+'/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
  ['xl/workbook.xml',head+'<workbook xmlns="'+main+'" xmlns:r="'+rel+'"><sheets><sheet name="인센티브" sheetId="1" r:id="rId1"/></sheets></workbook>'],
  ['xl/_rels/workbook.xml.rels',head+'<Relationships xmlns="'+ns+'package/2006/relationships"><Relationship Id="rId1" Type="'+rel+'/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="'+rel+'/styles" Target="styles.xml"/></Relationships>'],
  ['xl/styles.xml',head+'<styleSheet xmlns="'+main+'"><fonts count="2"><font><sz val="11"/><name val="맑은 고딕"/></font><font><b/><sz val="11"/><name val="맑은 고딕"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="3"><xf xfId="0"/><xf xfId="0" numFmtId="3" applyNumberFormat="1"/><xf xfId="0" fontId="1" applyFont="1"/></cellXfs></styleSheet>'],
  ['xl/worksheets/sheet1.xml',head+'<worksheet xmlns="'+main+'"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>'+[17,20,42,14,13,12,16,13,13,26].map((w,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>').join('')+'</cols><sheetData>'+xml+'</sheetData></worksheet>']])
}
