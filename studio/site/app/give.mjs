// 사장님에게 넘기기: 보내는 창과 받는 화면. 실제로 옮기는 일은 서버(studio/site/give.mjs)가 한다.
import {$,h,api,toast,dialog,ask,LOGIN,JOIN,TRYHOST} from './kit.mjs'
const day=v=>new Date(v).toLocaleDateString('ko-KR',{month:'long',day:'numeric'})
export const giveable=s=>!s.order||!s.order.paid&&!s.order.paying&&s.order.status!=='입금 대기'
export function giveBox(s,done){
 const d=dialog(`<div class="dlg gv"><h2>사장님에게 넘기기</h2><p>링크를 받은 사장님이 자기 계정으로 로그인하면 <b>${h(s.shop||'이 홈페이지')}</b>가 사장님 것이 됩니다.</p><ul class="ck"><li>넘긴 뒤에는 내 목록에서 사라지고, 고치기와 결제는 사장님이 해요.</li><li>나에게는 상호와 결제 여부만 보여요.</li>${s.order?.tried?'<li>지금 공개한 주소는 닫히고, 사장님이 공개할 때 새 주소가 열려요.</li>':''}</ul><div data-out>${s.give?`<p class="hint">${day(s.give.until)}까지 쓸 수 있는 링크를 이미 만들었어요. 새로 만들면 앞의 링크는 쓸 수 없어요.</p>`:''}</div><div class="acts">${s.give?'<button type="button" data-keep>링크 거두기</button>':'<button type="button" data-close>닫기</button>'}<button type="button" class="go" data-make>${s.give?'새 링크 만들기':'링크 만들기'}</button></div></div>`)
 const out=$('[data-out]',d),make=$('[data-make]',d)
 $('[data-keep]',d)?.addEventListener('click',()=>api('site.keep',{id:s.id}).then(()=>{d.close();toast('링크를 거뒀습니다. 이제 그 주소로는 받을 수 없습니다.');done()}).catch(e=>toast(e.message)))
 make.onclick=async()=>{
  make.disabled=true
  try{
   const r=await api('site.give',{id:s.id}),link=location.origin+'/maker.html#/take/'+r.k,say=(s.shop||'홈페이지')+' 홈페이지를 만들었어요. 아래 주소에서 받아 주세요.'
   out.innerHTML=`<label class="gv-u">사장님에게 보낼 주소<input readonly value="${h(link)}"></label><p class="hint">${day(r.until)}까지, 한 번만 쓸 수 있어요. 주소를 아는 사람이 받게 되니 사장님에게만 보내 주세요.</p>`
   const box=$('input',out);box.onfocus=()=>box.select();$('.acts',d).innerHTML=`<button type="button" data-close>닫기</button>${navigator.share?'<button type="button" data-share>보내기</button>':''}<button type="button" class="go" data-copy>주소 복사</button>`
   $('[data-copy]',d).onclick=()=>navigator.clipboard.writeText(link).then(()=>toast('주소를 복사했습니다.'),()=>{box.focus();toast('주소를 길게 눌러 복사해 주세요.')})
   $('[data-share]',d)?.addEventListener('click',()=>navigator.share({title:s.shop||'홈페이지',text:say,url:link}).catch(()=>{}));done(true)
  }catch(e){make.disabled=false;toast(e.message)}
 }
}
// 받는 화면. 로그인하기 전에도 무엇을 받는지 먼저 보여 준다.
export async function takePage(app,k,{bar,me,thumb,enter,again}){
 const page=b=>app.innerHTML=bar('홈페이지 받기','')+`<main class="page box gv-p">${b}</main>`
 let x;try{x=await api('site.look',{k})}catch(e){return page(`<h1>받을 수 없는 링크입니다</h1><p>${h(e.message)}</p><p><a class="btnlike sub" href="#/new">홈페이지 새로 만들기</a></p>`)}
 const guest=me.role==='guest',act=x.mine?`<p class="hint">내가 만든 홈페이지예요. 이 화면은 받을 사장님에게 이렇게 보입니다.</p><p><a class="btnlike sub" href="#/sites">내 홈페이지로</a></p>`:guest?`<p class="gv-go"><a class="btnlike" href="${LOGIN}">로그인하고 받기</a> <a class="btnlike sub" href="${JOIN}">회원가입하고 받기</a></p>${TRYHOST?'<p><button type="button" class="link" data-in>시험용: 아이디 없이 받아 보기</button></p>':''}`:'<p class="gv-go"><button type="button" class="btnlike" data-take>내 홈페이지로 받기</button></p>'
 page(`<h1>${h(x.shop||'홈페이지')}<br>홈페이지를 받아 주세요</h1><p>사장님을 위해 만들어 둔 홈페이지예요. 받으면 글과 사진, 가격을 직접 고칠 수 있습니다.</p><img src="${h(thumb(x.tpl.id))}" alt="${h(x.tpl.title)} 디자인" width="880" height="660"><ul class="ck"><li>받는 데는 돈이 들지 않아요. 고치고 하루 동안 공개해 본 뒤에 결제할지 정하세요.</li><li>상호와 사업자 정보는 사장님 것으로 바꿔 주세요.</li><li>만든 분에게는 상호와 결제 여부만 보여요.</li></ul>${act}<p class="hint">${day(x.until)}까지 받을 수 있어요.</p>`)
 $('[data-in]')?.addEventListener('click',async e=>{if(await enter(e.target))again()})
 $('[data-take]')?.addEventListener('click',async e=>{const b=e.target;if(!await ask('이 계정으로 받을까요?',`${me.email||'지금 로그인한 계정'} 계정의 홈페이지가 됩니다. 다른 계정으로 받으려면 먼저 로그인을 바꿔 주세요.`,'받기'))return;b.disabled=true;try{const r=await api('site.take',{k});location.hash='#/edit/'+r.id;toast('홈페이지를 받았습니다. 상호와 연락처부터 확인해 주세요.')}catch(y){b.disabled=false;toast(y.message)}})
}
