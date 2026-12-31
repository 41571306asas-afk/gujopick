(()=>{
 const endpoint='/api/kakao'
 const qs=new URLSearchParams(location.search)
 const result=qs.get('kakao')
 let status
 const ask=()=>fetch(endpoint+'?status=1',{cache:'no-store'}).then(r=>r.json()).catch(()=>({enabled:false}))
 const config=()=>status??=ask()
 const messages={
  state:'로그인 요청이 만료됐어요. 다시 시도해 주세요.',cancel:'카카오 인증을 취소했어요.',
  existing:'이미 가입한 이메일이에요. 이메일로 로그인한 뒤 마이페이지의 내 정보에서 카카오를 연결해 주세요.',
  conflict:'이미 다른 계정에 연결되어 있어요. 기존 로그인 방법을 이용해 주세요.',
  email:'인증된 카카오계정 이메일이 필요해요. 이메일로 가입하거나 로그인한 뒤 마이페이지의 내 정보에서 카카오를 연결할 수도 있어요.',
  blocked:'현재 이용할 수 없는 계정이에요. 고객센터에 문의해 주세요.',
  linked:'카카오 계정을 연결했어요. 다음부터 카카오로 로그인할 수 있어요.',
  expired:'가입 시간이 만료됐어요. 카카오 로그인을 다시 시작해 주세요.',
  profile:'이름, 연락처, 가입 경로와 필수 동의를 확인해 주세요.',
  unavailable:'카카오 로그인에 연결할 수 없어요. 잠시 후 다시 시도해 주세요.'
 }
 async function post(body){
  const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
  const data=await r.json()
  if(!r.ok)throw Error(Object.hasOwn(messages,data.error)?messages[data.error]:messages.unavailable)
  return data
 }
 function signup(){
  const box=document.createElement('dialog')
  box.setAttribute('aria-label','카카오로 구조픽 가입')
  box.innerHTML=`<style>dialog.gp-k-join{margin:auto;padding:24px;border:0;border-radius:24px;background:white;color:#191f28;width:min(420px,94vw);max-height:92dvh;overflow:auto}dialog.gp-k-join::backdrop{background:#10182888}.gp-k-join form{display:grid;gap:14px;font-size:15px}.gp-k-join input:not([type=checkbox]),.gp-k-join select{display:block;padding:12px;border-radius:10px;background:#f3f5f7;width:100%;color:#191f28;font:inherit;margin-top:5px;border:1.5px solid transparent;outline:none;box-shadow:none}.gp-k-join input:not([type=checkbox]):focus,.gp-k-join select:focus{border-color:#2975f9;background:#fff}.gp-k-join label:has(>input:not([type=checkbox])){outline:none}.gp-k-join button{padding:13px;border-radius:12px;font-weight:bold;cursor:pointer}.gp-k-join a{color:#2563eb;text-decoration:underline}</style>
  <form><h2 style="font-size:22px;font-weight:800">카카오로 구조픽 가입</h2>
  <p>인증된 카카오계정 이메일로 가입합니다.</p>
  <label>이름<input name="name" autocomplete="name" maxlength="50" required></label>
  <label>연락처<input name="phone" type="tel" autocomplete="tel" maxlength="20" required></label>
  <label>가게명 (선택)<input name="shopName" autocomplete="organization" maxlength="80"></label>
  <label>구조픽을 알게 된 경로<select name="discoverySource" required><option value="">선택해 주세요</option><option>네이버 검색</option><option>인스타그램</option><option>지인 추천</option><option>광고</option><option>기타</option></select></label>
  <label><input type="checkbox" name="agree" required> [필수] 회원 관리와 로그인에 필요한 카카오 회원번호, 이메일, 이름, 연락처, 가입 경로와 입력한 가게명 수집·이용에 동의합니다. <a href="/privacy" target="_blank" rel="noopener">개인정보처리방침</a></label>
  <p role="alert" style="color:#b42318"></p>
  <button style="background:#fee500;color:#191919" type="submit">가입 완료</button><button type="button">취소</button></form>`
  box.className='gp-k-join'
  document.body.append(box)
  const form=box.querySelector('form')
  form.querySelector('[type=button]').onclick=()=>box.close()
  box.onclose=()=>box.remove()
  form.onsubmit=async e=>{
   e.preventDefault()
   const fields=Object.fromEntries(new FormData(form))
   const error=form.querySelector('[role=alert]'),btn=form.querySelector('[type=submit]')
   const phone=fields.phone.replace(/[^0-9]/g,'')
   if(!fields.name.trim()||!/^[0-9]{9,15}$/.test(phone)){error.textContent=messages.profile;return}
   btn.disabled=true
   try{const d=await post({...fields,phone,agree:fields.agree==='on',intent:'signup'});if(d.success){location.replace('/#/mypage');location.reload()}}
   catch(err){error.textContent=err.message;btn.disabled=false}
  }
  box.showModal()
 }
 let opened=false
 customElements.define('gp-kakao',class extends HTMLElement{
  async connectedCallback(){
   const link=this.hasAttribute('link')
   const {enabled,pending,linked}=await(link?ask():config()) // 화면을 새로 열지 않고 로그인한 뒤에도 지금 회원으로 다시 묻는다
   const top=this.hasAttribute('top')
   if(!enabled&&top)this.style.display='none'
   // 이미 카카오로 이어진 회원과 카카오를 쓸 수 없는 관리자에게는 연결 단추를 보이지 않는다. 방금 연결했으면 그 안내만 남긴다
   const done=link&&linked===true
   if(done&&result!=='linked')this.style.display='none'
   if(!enabled||!this.isConnected||this.shadowRoot||done&&result!=='linked')return
   const root=this.attachShadow({mode:'open'})
   root.innerHTML=`<style>:host{display:block;margin:16px 0}button{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;background:#fee500;color:rgba(0,0,0,.85);border:0;border-radius:12px;min-height:52px;line-height:1.4;font-family:inherit;font-size:16px;font-weight:700;cursor:pointer}button:disabled{opacity:.6}p{font-size:14px;line-height:1.5;color:#4e5968}p:empty{display:none}:host([top]) p{margin:8px 0 0;text-align:center}div{display:flex;align-items:center;gap:12px;margin-top:22px;color:#6b7684;font-size:14px}div::before,div::after{content:'';flex:1;height:1px;background:#e5e8ec}</style>
    <button type="button"><svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24"><path fill="#000" d="M12 2.5c-6.1 0-11 3.8-11 8.5 0 3 2 5.6 5.1 7.1l-1.2 4c-.1.4.3.6.6.4l4.8-3.2 1.7.2c6.1 0 11-3.8 11-8.5S18.1 2.5 12 2.5Z"/></svg><span></span></button><p role="status"></p>${top?'<div>또는 이메일로 '+(this.getAttribute('word')==='회원가입'?'가입':'로그인')+'</div>':''}`
   const button=root.querySelector('button'),hint=root.querySelector('p')
   if(done){button.remove();hint.textContent=messages.linked;return}
   root.querySelector('span').textContent=link?'카카오 계정 연결':'카카오 로그인'
   if(Object.hasOwn(messages,result))hint.textContent=messages[result]
   else if(top)hint.textContent='처음이어도 이 버튼으로 바로 가입할 수 있어요.'
   if(!link&&pending&&result==='signup'&&!opened){opened=true;signup()}
   button.onclick=async()=>{
    if(link&&!confirm('현재 구조픽 계정에 다음 화면에서 인증하는 카카오 계정을 연결할까요?'))return
    button.disabled=true
    try{const d=await post({intent:link?'link':'login'});location.assign(d.url)}
    catch(e){hint.textContent=e.message;button.disabled=false}
   }
  }
 })
})()
