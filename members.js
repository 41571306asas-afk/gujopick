(()=>{
 async function call(op,args={}){
  const {token,...p}=args;
  const r=await fetch('/api/account',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,p}),credentials:'same-origin',cache:'no-store'});
  const d=await r.json();
  if(!r.ok||d.error)throw Error(d.error||'처리하지 못했습니다. 다시 시도해 주세요.');
  return d;
 }
 window.gpCall=call;
 const auth=async(op,a)=>{
  if(op==='register'&&a.email.trim().toLowerCase()==='isk7136@nate.com'){
   a.invite=prompt('관리자 이메일로 받은 일회용 인증번호를 입력해 주세요.')?.trim();
   if(!a.invite)throw Error('관리자 인증번호를 입력해 주세요.');
  }
  const d=await call(op,a);
  return {...d,token:crypto.randomUUID(),user:d.user?.role==='owner'?{...d.user,role:'staff'}:d.user};
 };
 const api={login:a=>auth('login',a),register:a=>auth('register',a),changePassword:a=>auth('changePassword',a),
 async submitRevisionRequest(a){
  const {user:u}=await call('getViewerAccess');
  return sendRequest({name:u.name,phone:u.phone,shop:u.shopName,email:u.email,type:'수정 요청 '+a.category,message:a.content,revision:{category:a.category,content:a.content}});
 }};
 for(const op of ['getViewerAccess','logout','getMyPage','getAdminData','claimApplication','updateProfile','setUserActive','updateApplication','createApplication','deleteApplication','updateRevisionRequest'])api[op]=a=>call(op,a);
 window.memberActions=api;
})();
