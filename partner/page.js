// 파트너 모집 화면: 넘기기 시연.
{
const $=i=>document.getElementById(i),st=$('st'),still=matchMedia('(prefers-reduced-motion:reduce)').matches;let hand=false
const SAY=['단추를 눌러 넘겨 보세요','사장님 휴대폰에 링크가 도착했어요','이제 사장님 홈페이지예요']
const at=n=>{st.dataset.at=n;$('cap').textContent=SAY[n];$('give').disabled=n>0;$('give').textContent=n>1?'넘긴 홈페이지예요':n?'사장님이 받기를 기다려요':'사장님에게 넘기기';$('s0').textContent=n>1?'사장님이 받았어요':n?'링크를 보냈어요':'결제 전 · 내가 만드는 중'}
$('give').onclick=()=>{hand=true;at(1)};$('take').onclick=()=>{hand=true;at(2);setTimeout(()=>{if(st.dataset.at==='2')at(0)},5200)}
// 손대기 전에는 한 번만 저절로 넘겨 보인다
const nap=ms=>new Promise(r=>setTimeout(r,ms));if(!still)new IntersectionObserver(async([e],o)=>{if(!e.isIntersecting)return;o.disconnect();for(const [n,ms] of [[1,1900],[2,2300],[0,4200]]){await nap(ms);if(hand)return;at(n)}},{threshold:.5}).observe(st)
}
