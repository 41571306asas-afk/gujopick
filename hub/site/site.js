// 웹플랫폼 소개와 만들기. 금액과 주소 검사는 모두 서버(/api/hub)가 정한다.
const K=[
 ['worth','명품 견적 비교','손님이 사진을 올리면 매입 업체들이 값을 불러요. 가장 높은 값을 고르면 거래가 시작돼요.','#ecedf0'],
 ['dent','차 수리 견적','다친 곳을 차 그림에서 누르고 사진을 올리면 정비소들이 수리비를 보내요.','#dfeaff'],
 ['skill','재능 장터','전문가가 서비스와 값을 올리고, 손님은 바로 주문하거나 맞춤으로 의뢰해요.','#dff3ea'],
 ['hand','동네 일손 찾기','청소, 이사, 수리, 과외처럼 필요한 일을 적으면 일꾼들이 값을 보내요.','#fff0c2'],
 ['room','집 꾸미기','집 사진을 구경하다가 사진 속 물건을 사고, 시공 견적도 받아요.','#d9eff0'],
 ['car','자동차 꾸미기','내 차에 맞는 시공후기와 용품을 보고, 업체 시간을 골라 예약해요.','#fde4e4']]
const $=s=>document.querySelector(s),h=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),f=$('#form'),SAVE='gp-platform-draft'
const api=async b=>{const r=await fetch('/api/hub',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}).catch(()=>{throw Error('인터넷 연결을 확인해 주세요.')}),d=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(Error(d.error||'잠시 문제가 생겼어요. 다시 해 주세요.'),{code:r.status});return d.r}
$('#list').innerHTML=K.map(([id,n,t,c])=>`<li class="kd" style="--k:${c}"><div class="pic"><img src="/platform/shots/${id}.webp" alt="${n} 견본의 첫 화면" width="600" height="1230" loading="lazy"></div><div class="tx"><h3>${n}</h3><p>${t}</p><div class="a"><a class="btn sm soft" href="/platform/demo#${id}-home" target="_blank" rel="noopener">견본 써 보기</a><button class="btn sm" type="button" data-kind="${id}">만들기</button></div></div></li>`).join('')
$('#pick').innerHTML=K.map(([id,n])=>`<label><input type="radio" name="kind" value="${id}">${n}</label>`).join('')
const read=()=>({kind:f.kind.value,name:f.name.value.trim(),slug:f.slug.value.trim().toLowerCase(),owner:f.owner.value.trim(),phone:f.phone.value.trim(),agree:f.agree.checked}),keep=()=>{try{sessionStorage.setItem(SAVE,JSON.stringify(read()))}catch{}}
try{const d=JSON.parse(sessionStorage.getItem(SAVE)||'null');if(d){for(const k of ['name','slug','owner','phone'])f.elements[k].value=d[k]||'';if(d.kind)f.elements.kind.value=d.kind;f.agree.checked=!!d.agree}}catch{}
document.addEventListener('click',e=>{const b=e.target.closest('[data-kind]');if(!b)return;f.elements.kind.value=b.dataset.kind;keep();location.hash='make'})
const err=m=>{$('.err').textContent=m;if(m&&innerWidth<701)document.activeElement?.blur?.()},note=(t,c)=>{const p=$('#slugs');p.textContent=t;p.className=c}
// 다른 화면에서 종류를 고르고 온 경우(#make-dent)
{const k=(/^#make-([a-z]+)$/.exec(location.hash)||[])[1];if(k&&K.some(x=>x[0]===k)){f.elements.kind.value=k;keep();history.replaceState(null,'','#make')}}
// 만들기 창. 주소 끝의 #make 와 함께 열고 닫아서 휴대폰의 뒤로 가기로도 닫힌다. 적던 내용은 keep 이 지킨다
const box=$('#mk');let here=false
const sync=first=>{const on=location.hash==='#make';if(on&&!box.open){here=!first;box.showModal();document.documentElement.classList.add('still');(f.kind.value&&matchMedia('(pointer:fine)').matches?f.elements.name:$('#mk-t')).focus({preventScroll:true})}else if(!on&&box.open)box.close()}
const shut=()=>{if(location.hash!=='#make')return box.close();if(here)history.back();else{history.replaceState(null,'',location.pathname+location.search);box.close()}}
box.addEventListener('close',()=>document.documentElement.classList.remove('still'));box.addEventListener('cancel',e=>{e.preventDefault();shut()});$('.x').onclick=shut
{let on=null;box.addEventListener('pointerdown',e=>{on=e.target});box.addEventListener('click',e=>{if(e.target===box&&on===box)shut()})}
addEventListener('hashchange',()=>sync());sync(true)
let timer
f.addEventListener('input',e=>{keep();$('.err').textContent='';if(e.target.name==='slug'){clearTimeout(timer);const s=f.slug.value.trim();if(!s)return note('주소는 한글, 영문, 숫자로 정해요. 나중에 바꿀 수 있어요.','');timer=setTimeout(()=>api({op:'slugFree',slug:s}).then(r=>{if(f.slug.value.trim()===s)note(r.ok?'쓸 수 있는 주소예요.':r.why,r.ok?'ok':'no')}).catch(()=>{}),350)}})
// 미리보기 배포에서는 시험용 계정으로 바로 들어간다. 운영 서버는 이 요청을 받지 않는다
const trial=()=>/\.vercel\.app$/.test(location.hostname)?fetch('/api/account',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'guest',p:{}})}).then(r=>r.ok,()=>false):Promise.resolve(false)
const login=()=>{keep();try{sessionStorage.setItem('gp-login-back',JSON.stringify({to:'/platform#make',at:Date.now()}))}catch{}location.href='/#/login'}
f.addEventListener('submit',async e=>{
 e.preventDefault();const d=read(),b=f.querySelector('.btn');const bad=!d.kind?'어떤 플랫폼을 만들지 골라 주세요.':d.name.length<2?'플랫폼 이름을 두 글자 이상 적어 주세요.':d.slug.length<3?'주소를 세 글자 이상 적어 주세요.':d.owner.length<2?'만드는 분 이름을 적어 주세요.':!/^0\d{8,10}$/.test(d.phone.replace(/\D/g,''))?'전화번호를 확인해 주세요.':!d.agree?'이용약관에 동의해 주세요.':'';if(bad)return err(bad);b.disabled=true;b.textContent='만드는 중'
 try{const r=await api({op:'make',...d});try{sessionStorage.removeItem(SAVE)}catch{}location.href=r.url;return}catch(x){if(x.code===401){if(await trial()){b.disabled=false;return f.requestSubmit()}return login()}err(x.message)}finally{b.disabled=false;b.textContent='하루 무료로 열기'}
})
const till=v=>{const d=new Date(v);return new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',month:'long',day:'numeric',hour:'numeric',minute:'2-digit'}).format(d)}
api({op:'hubs'}).then(r=>{
 if(!r.hubs.length){$('#who').textContent='만들기';$('#who').href='#make';return}
 $('#mine').hidden=false;$('#hubs').innerHTML=r.hubs.map(x=>`<li><div><b>${h(x.name)}</b><p>${h((K.find(k=>k[0]===x.kind)||[])[1]||'')}, ${x.paid?'운영 중':x.open?till(x.until)+'까지 무료로 열려 있어요':'무료로 여는 시간이 끝났어요'}</p></div><a class="btn sm soft" href="${h(x.url)}">손님 화면</a><a class="btn sm" href="${h(x.admin)}">${x.open?'운영하기':'구매하고 다시 열기'}</a></li>`).join('');if(location.hash==='#mine')$('#mine').scrollIntoView()
}).catch(x=>{if(x.code===401){const a=$('#who');a.textContent='로그인';a.href='/#/login';a.onclick=e=>{e.preventDefault();login()}}})
