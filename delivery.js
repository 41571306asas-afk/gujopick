// 신청은 /api/account 가 저장하면서 우리에게 바로 메일을 보낸다(studio/office.mjs). 여기서는 사진처럼 저장하지 않는 첨부만 한 번 더 보낸다.
function sendExtra(body,ms){return fetch('/api/apply',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(ms)}).then(async r=>r.ok&&(await r.json()).ok===true).catch(()=>false)}
window.sendRequest=async function(a){
 const {photos,revision,...details}=a;
 const {receipt,preview}=await window.gpCall(revision?'submitRevisionRequest':'submit',revision||{...details,services:a.services||['homepage']});
 if(preview){
  alert('프리뷰에 접수했습니다. 메일은 보내지 않습니다. 내 프로젝트에서 확인하세요.')
  return {receipt,notifyStatus:'preview'}
 }
 if(photos?.length&&!await sendExtra({...details,photos,receipt},30000)){
  alert('신청은 접수됐는데 첨부한 사진이 전달되지 않았습니다. 다시 신청하지 말고 접수번호 '+receipt+'와 함께 사진을 보내 주세요.');
  return {receipt,notifyStatus:'failed'};
 }
 return {receipt,notifyStatus:'sent'};
};
// 꾸민 시안 전체(글자, 상품, 사진)를 파일로 한 통 더 보낸다. 실패해도 접수에는 영향이 없다.
async function sendDesign({key},receipt,who){
 const db=await new Promise((r,j)=>{const q=indexedDB.open('gp-wear',1);q.onupgradeneeded=()=>q.result.createObjectStore('d');q.onsuccess=()=>r(q.result);q.onerror=j});
 const draft=await new Promise((r,j)=>{const q=db.transaction('d').objectStore('d').get(key);q.onsuccess=()=>r(q.result);q.onerror=j});
 if(!draft)return;
 let text=JSON.stringify({gujopick:1,key,draft});
 if(new Blob([text]).size>3e6)text=JSON.stringify({gujopick:1,key,draft},(k,v)=>typeof v==='string'&&v.startsWith('data:')?undefined:v);
 await sendExtra({name:who.name,phone:who.phone,shop:who.shop,type:'꾸민 시안 파일',receipt,design:text},60000);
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
   if(design?.text)sendDesign(design,r.receipt,payload).catch(()=>{});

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
