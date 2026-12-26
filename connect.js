window.connectGujopick=(names,price)=>{
 async function post(url,body){
  const data=JSON.stringify(body);
  if(new Blob([data]).size>4200000)throw Error('첨부 사진은 합계 3MB까지 가능합니다. 크기를 줄여 주세요.');
  const response=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:data});
  const result=await response.json();
  if(!response.ok)throw Error(result.error||'전송 실패. 다시 시도해 주세요.');
  return result;
 }
 async function apply(a){
  const photo=!!a.photos, count=a.photos?.length||0;
  const type=photo?'메뉴 사진 변환':a.services.map(id=>names()[id]||id).join(', ');
  const result=await post('/api/apply',{type,name:a.name,phone:a.phone,shop:a.shopName,industry:a.industry,
   structure:photo?[a.style,a.plan,a.usage].join(' / '):'',photos:a.photos,
   message:[a.message,a.desiredBackground,a.posterText].filter(Boolean).join(' / ')});
  if(result.notifyStatus!=='sent')throw Error('메일 발송을 확인하지 못했습니다. 잠시 후 다시 시도해 주세요.');
  return {id:result.receipt,claimCode:result.receipt,style:a.style,plan:a.plan,photoCount:count,...(photo?price(a.plan,count):{})};
 }
 const api={
  getViewerAccess:async()=>({isOwner:false,user:null,role:'guest'}),
  submitApplication:apply,submitPhotoTransformApplication:apply,
  chatConsult:async a=>({reply:consult(a.messages.at(-1).content),recommendations:[],suggestedQuestions:[],needsConsultation:false}),
  async runSearchCheckup(a){
   const r=await post('/api/search-check',{shop:a.shopName,region:a.address});
   const ids={hours_phone:'hours-phone',menu_price:'menu-price',review:'reviews',booking_order:'reservation-order'};
   return {...a,checkedAt:r.checkedAt,summary:r.source,items:r.items.map(i=>({id:ids[i.key]||i.key,status:i.status==='notfound'?'not_found':i.status,evidence:i.note,sources:/^https?:\/\//.test(i.evidence)?[{url:i.evidence,title:i.label}]:[]}))};
  }
 };
 return new Proxy(api,{get:(o,k)=>o[k]||asyncUnavailable});
 async function asyncUnavailable(){throw Error('계정 서비스 연결 준비 중입니다. 비회원으로 신청해 주세요.')}
};
function accountRoute(){
 if(/^#\/(login|signup|mypage|admin|photo\/jobs)$/.test(location.hash))
  location.replace('/order.html'+(location.hash==='#/photo/jobs'?'#/mypage':location.hash));
}
accountRoute();addEventListener('hashchange',accountRoute);
