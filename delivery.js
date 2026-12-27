// Use the activated site origin for FormSubmit. Never retry an uncertain response.
window.sendRequest=async function(a){
 const {photos,revision,...details}=a;
 const {receipt,preview}=await window.gpCall(revision?'submitRevisionRequest':'submit',revision||{...details,services:a.services||['homepage']});
 if(preview){
  alert('프리뷰에 접수했습니다. 메일은 보내지 않습니다. 내 프로젝트에서 확인하세요.')
  return {receipt,notifyStatus:'preview'}
 }
 try {
 const fields={_subject:'[구조픽] '+receipt+' '+a.type,_template:'table',접수번호:receipt,신청종류:a.type,이름:a.name,연락처:a.phone,이메일:a.email||'',가게명:a.shop,업종:a.industry||'',선택구조:a.structure||'',요청사항:a.message||'',예상금액:a.estimate||''};
 const headers={Accept:'application/json'};
 let body;
 if(a.photos?.length){
  body=new FormData();
  for(const [k,v] of Object.entries(fields))body.append(k,v);
  for(const [i,p] of a.photos.entries()){
   const bytes=Uint8Array.from(atob(p.dataBase64),c=>c.charCodeAt(0));
   body.append('attachment',new Blob([bytes],{type:p.contentType}),p.fileName||'photo-'+i+'.jpg');
  }
 }else{headers['Content-Type']='application/json';body=JSON.stringify(fields)}
 const r=await fetch('https://formsubmit.co/ajax/isk7136@nate.com',{method:'POST',headers,body,signal:AbortSignal.timeout(30000)});
 const d=await r.json().catch(()=>({}));
 if(r.ok&&String(d.success)==='true')return {receipt,notifyStatus:'sent'};
 if(d.success===false||d.success==='false'){
  const resp=await fetch('/api/apply',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(a)});
  const info=await resp.json();
  if(resp.ok&&info.notifyStatus==='sent')return {receipt,notifyStatus:'sent'};
 }
 } catch {}
 alert('신청 내역이 저장됐습니다. 메일 알림은 확인되지 않았습니다. 중복 신청하지 마세요. 접수번호 '+receipt);
 return {receipt,notifyStatus:'failed'};
};
// 꾸민 시안 전체(글자, 상품, 사진)를 파일로 한 통 더 보낸다. 실패해도 접수에는 영향이 없다.
async function sendDesign({key},receipt){
 const db=await new Promise((r,j)=>{const q=indexedDB.open('gp-wear',1);q.onupgradeneeded=()=>q.result.createObjectStore('d');q.onsuccess=()=>r(q.result);q.onerror=j});
 const draft=await new Promise((r,j)=>{const q=db.transaction('d').objectStore('d').get(key);q.onsuccess=()=>r(q.result);q.onerror=j});
 if(!draft)return;
 let text=JSON.stringify({gujopick:1,key,draft});
 if(text.length>8e6)text=JSON.stringify({gujopick:1,key,draft},(k,v)=>typeof v==='string'&&v.startsWith('data:')?undefined:v);
 const f=new FormData();
 f.append('_subject','[구조픽] '+receipt+' 꾸민 시안 파일');f.append('_template','table');f.append('접수번호',receipt);f.append('여는 방법','gujopick.com/wear/edit.html 의 글자 메뉴에서 파일 불러오기');
 f.append('attachment',new Blob([text],{type:'application/json'}),receipt+'-design.json');
 await fetch('https://formsubmit.co/ajax/isk7136@nate.com',{method:'POST',headers:{Accept:'application/json'},body:f,signal:AbortSignal.timeout(60000)});
}
window.websiteActions=(describe,calc,options)=>{
 const sent=new Map();
 return {
  listApplications:async()=>({isOwner:false,applications:[]}),
  async submitApplication(a){
   const custom=a.productionMethod==='custom';
   const totals=calc(Object.fromEntries((a.options||[]).map(o=>[o.id,o.qty])));
   const extras=(a.options||[]).map(v=>options().find(x=>x.id===v.id)?.name+' × '+v.qty).join(', ');
   // 고른 배경색과 직접 꾸민 시안을 함께 접수한다
   let design=null;
   try{const d=JSON.parse(localStorage.getItem('gp-design')||'null');if(!custom&&d?.sample===a.sampleId)design=d}catch{}
   const bg=window.gpBackground?.()||'',look=[bg&&!design?.text?.includes('배경색')?'배경색 '+bg:'',design?.text&&'[직접 꾸민 시안] '+design.text];
   const payload={name:a.shopName,shop:a.shopName,phone:a.phone,email:a.email,industry:a.businessType,
   type:custom?'홈페이지 주문제작':'홈페이지 구조 제작',structure:custom?'주문제작':describe(a.sampleId),
   message:[a.message,...look,a.instagram&&'인스타그램 '+a.instagram,a.referenceSite&&'참고 '+a.referenceSite,a.requiredFeatures,a.desiredSchedule,a.undecided?'옵션 미정':extras].filter(Boolean).join(' / '),
   estimate:custom?'별도 문의':totals.estimateTotal+'원 + 월 '+totals.monthlyTotal+'원'};
   const r=await sendRequest(payload);
   sent.set(r.receipt,payload);
   if(design?.text)sendDesign(design,r.receipt).catch(()=>{});

   return {...r,id:r.receipt,receiptCode:r.receipt,productionMethod:a.productionMethod,...totals};
  },
  async requestAddon({applicationId,addonId}){
   const a=sent.get(applicationId);
   if(!a){
    if(!applicationId)throw Error('접수번호를 확인해 주세요.')
    throw Error('추가 문의가 전송되지 않았습니다. 내 프로젝트에서 접수번호 '+applicationId+'와 함께 문의해 주세요.')
   }
   return sendRequest({...a,type:'추가 옵션 문의',message:applicationId+' / '+(options().find(o=>o.id===addonId)?.name||addonId)});
  }
 };
};
