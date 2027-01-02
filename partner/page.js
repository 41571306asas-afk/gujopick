// 파트너 모집 화면: 넘기기 시연과 신청.
{
const $=i=>document.getElementById(i),st=$('st'),still=matchMedia('(prefers-reduced-motion:reduce)').matches;let hand=false
const SAY=['단추를 눌러 넘겨 보세요','사장님 휴대폰에 링크가 도착했어요','이제 사장님 홈페이지예요']
const at=n=>{st.dataset.at=n;$('cap').textContent=SAY[n];$('give').disabled=n>0;$('give').textContent=n>1?'넘긴 홈페이지예요':n?'사장님이 받기를 기다려요':'사장님에게 넘기기';$('s0').textContent=n>1?'사장님이 받았어요':n?'링크를 보냈어요':'결제 전 · 내가 만드는 중'}
$('give').onclick=()=>{hand=true;at(1)};$('take').onclick=()=>{hand=true;at(2);setTimeout(()=>{if(st.dataset.at==='2')at(0)},5200)}
// 손대기 전에는 한 번만 저절로 넘겨 보인다
const nap=ms=>new Promise(r=>setTimeout(r,ms));if(!still)new IntersectionObserver(async([e],o)=>{if(!e.isIntersecting)return;o.disconnect();for(const [n,ms] of [[1,1900],[2,2300],[0,4200]]){await nap(ms);if(hand)return;at(n)}},{threshold:.5}).observe(st)

const f=$('form'),ok=$('ok'),live=/(^|\.)gujo\.me$/.test(location.hostname)
f.onsubmit=async e=>{
 e.preventDefault();const v=Object.fromEntries(new FormData(f)),b=f.querySelector('.btn')
 if(!live){ok.textContent='미리보기 화면이라 접수되지 않아요. 정식으로 열면 이 내용이 구조픽 메일로 들어옵니다.';return}
 b.disabled=true;ok.textContent=''
 try{const r=await fetch('/api/apply',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({type:'구조픽 파트너 신청',name:v.name,phone:v.phone,industry:v.job,message:[v.link&&'만들어 본 것: '+v.link,v.memo].filter(Boolean).join(' / ')})}),j=await r.json().catch(()=>({}));if(!r.ok)throw Error(j.error||'신청하지 못했습니다. 잠시 뒤 다시 시도해 주세요.');f.reset();ok.textContent='신청을 받았습니다. 내용을 보고 전화로 연락드릴게요.'}
 catch(x){ok.textContent=x.message||'인터넷 연결을 확인해 주세요.'}
 b.disabled=false
}
}
