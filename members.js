// Same-device continuity for existing gujopick customers. No staff privileges.
(()=>{
 const get=(k,d)=>{try{return JSON.parse(localStorage.getItem('gp_'+k))??d}catch{return d}};
 const set=(k,v)=>localStorage.setItem('gp_'+k,JSON.stringify(v));
 const users=()=>get('users',[]),apps=()=>get('applications',[]);
 const current=()=>users().find(u=>u.email===get('user',{})?.email&&u.role==='customer');
 const clean=u=>u&&({name:u.name,phone:u.phone||'',shopName:u.shopName||'',email:u.email,role:'customer',id:u.email});
 const requireUser=()=>{const u=current();if(!u)throw Error('로그인이 필요합니다.');return u};
 const hash=async(password,salt)=>{
  const enc=new TextEncoder(),sub=crypto.subtle;
  const bytes=salt?await sub.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc.encode(salt),iterations:600000},await sub.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveBits']),256):await sub.digest('SHA-256',enc.encode('gujopick:'+password));
  return Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('');
 };
 const save=u=>set('users',[...users().filter(x=>x.email!==u.email),u]);
 const sign=u=>{const user=clean(u);set('user',user);return {user,token:crypto.randomUUID()}};
 const setPassword=async(u,p)=>{if(p.length<6)throw Error('비밀번호는 6자 이상 입력해 주세요.');u.salt=crypto.randomUUID();u.pw=await hash(p,u.salt);save(u);return sign(u)};
 window.rememberRequest=(a,receipt,services)=>{
  try{set('applications',[{id:receipt,receipt,code:receipt,shopName:a.shopName,shop:a.shopName,name:a.name||a.shopName,phone:a.phone,industry:a.industry||a.businessType,message:a.message,services,type:services.join(', '),createdAt:new Date().toISOString(),status:'new',notifyStatus:'sent',userEmail:current()?.email||''},...apps()])}catch{}
 };
 window.memberActions={
  getViewerAccess:async()=>({isOwner:false,user:clean(current())||null,role:current()?'customer':'guest'}),
  logout:async()=>localStorage.removeItem('gp_user'),
  async register(a){
   const email=a.email.toLowerCase();
   if(users().some(u=>u.email===email))throw Error('이미 가입된 이메일입니다.');
   return setPassword({email,role:'customer',name:a.name,phone:a.phone,shopName:a.shopName,createdAt:new Date().toISOString()},a.password);
  },
  async login(a){
   const u=users().find(x=>x.email===a.email.toLowerCase()&&x.role==='customer');
   if(!u||u.pw!==await hash(a.password,u.salt))throw Error('이 브라우저에 등록한 이메일과 비밀번호를 확인해 주세요.');
   return u.salt?sign(u):setPassword(u,a.password);
  },
  async updateProfile({name,phone,shopName}){const u={...requireUser(),name,phone,shopName};save(u);set('user',clean(u))},
  async changePassword({currentPassword,newPassword}){const u=requireUser();if(await hash(currentPassword,u.salt)!==u.pw)throw Error('현재 비밀번호를 확인해 주세요.');return setPassword(u,newPassword)},
  async claimApplication({code}){const u=requireUser(),rows=apps(),a=rows.find(x=>!x.userEmail&&x.code===code);if(!a)throw Error('이 브라우저의 미연결 접수번호를 확인해 주세요.');a.userEmail=u.email;set('applications',rows);return a},
  async getMyPage(){
   const user=clean(requireUser());
   return {user,applications:apps().filter(a=>a.userEmail===user.email).map(a=>({...a,id:a.id||a.receipt,shopName:a.shopName||a.shop,services:a.services||['homepage']})),contracts:[],customers:[],payments:[],performanceRecords:[],revisionRequests:get('revisions',[]).filter(r=>r.email===user.email)};
  },
  async submitRevisionRequest(a){const u=requireUser();const r=await sendRequest({...clean(u),shop:u.shopName,type:'수정 요청 '+a.category,message:a.content});set('revisions',[{email:u.email,id:r.receipt,category:a.category,content:a.content,status:'new',createdAt:new Date().toISOString()},...get('revisions',[])])}
 };
})();
