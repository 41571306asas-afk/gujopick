// 고객 홈페이지 맨 아래에서 여는 이용약관, 개인정보처리방침, 배송·교환·환불 화면
import {legal,docHtml} from '/legal.js'
const h=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),app=document.querySelector('#app'),key=new URLSearchParams(location.search).get('s')||''
let L
function draw(){
 const d=L.docs.find(x=>'#'+x.k===location.hash)||L.docs[0];if(!d){app.innerHTML='<div class="one"><section><p>아직 올린 내용이 없습니다.</p></section></div>';return}
 document.title=d.title+' | '+L.shop;app.innerHTML=`<div class="one wide"><nav class="tabs" aria-label="약관과 정책">${L.docs.map(x=>`<a href="#${x.k}" ${x===d?'aria-current="page"':''}>${h(x.title)}</a>`).join('')}</nav><section><h1>${h(d.title)}</h1>${docHtml(d,L.info)}</section></div>`;scrollTo(0,0)
}
legal(key).then(v=>{L=v;const a=document.querySelector('#home'),b=document.querySelector('#side');a.textContent=L.shop||'홈페이지';if(L.url){a.href=b.href=L.url;b.hidden=false}draw();addEventListener('hashchange',draw)}).catch(e=>{app.innerHTML=`<div class="one"><section><h1>열지 못했습니다</h1><p>${h(e.message)}</p></section></div>`})
