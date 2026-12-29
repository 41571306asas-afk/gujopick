// 이용약관, 개인정보처리방침, 배송·교환·환불을 보여 주는 창. 내용은 서버(/api/shop)가 홈페이지마다 정한다.
const h=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),day=v=>Number(v.slice(0,4))+'년 '+Number(v.slice(5,7))+'월 '+Number(v.slice(8))+'일'
const kept=new Map()
export async function legal(key=''){
 if(!kept.has(key))kept.set(key,fetch('/api/shop',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'legal',key})}).then(async r=>{const v=await r.json().catch(()=>({}));if(!r.ok)throw Error(v.error||'내용을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.');return v}))
 try{return await kept.get(key)}catch(e){kept.delete(key);throw e}
}
// 적은 글을 그대로 보여 준다. '제1조 (목적)'이나 '1. 배송' 같은 짧은 줄은 제목, '- '로 시작하는 줄은 목록이 된다
export function text(t){
 const out=[];let ul=false
 for(const raw of String(t||'').split('\n')){const l=raw.trim(),li=/^[-•·]\s+/.test(l);if(ul&&!li){out.push('</ul>');ul=false}if(!l)continue
  if(li){if(!ul){out.push('<ul>');ul=true}out.push('<li>'+h(l.replace(/^[-•·]\s+/,''))+'</li>')}
  else out.push(l.length<60&&!/[.!?]$/.test(l)&&/^(제\s*\d+\s*조|\d{1,2}\.\s)/.test(l)?'<h3>'+h(l)+'</h3>':'<p>'+h(l)+'</p>')}
 return out.join('')+(ul?'</ul>':'')
}
export const docHtml=(d,info)=>`${d.next?`<details class="lg-n"><summary>${day(d.next.from)}부터 바뀝니다. 바뀔 내용 보기</summary><div class="lg">${text(d.next.text)}</div></details>`:''}<div class="lg">${text(d.text)}${d.tail?`<p class="lg-t">${h(d.tail)}</p>`:''}</div><p class="lg-i">${h(info)}</p><p class="lg-i">적용한 날 ${day(d.from)}</p>${d.old.map(o=>`<details class="lg-o"><summary>${day(o.from)}부터 쓴 지난 내용</summary><div class="lg">${text(o.text)}</div></details>`).join('')}`
// 주문서나 가입 화면을 떠나지 않고 창으로 연다
export async function openLegal(key,k){
 const d=document.createElement('dialog');d.className='lg-d';d.innerHTML='<div class="in"><h2><span>불러오고 있습니다</span><button type="button" data-x>닫기</button></h2><div class="lg-b"></div></div>';document.body.append(d);d.showModal();d.onclose=()=>d.remove();d.onclick=e=>{if(e.target===d)d.close()};d.querySelector('[data-x]').onclick=()=>d.close()
 const t=d.querySelector('h2 span'),b=d.querySelector('.lg-b');try{const L=await legal(key),x=L.docs.find(x=>x.k===k)||L.docs[0];if(!x)throw Error('아직 올린 내용이 없습니다.');t.textContent=x.title;b.innerHTML=docHtml(x,L.info)}catch(e){t.textContent='열지 못했습니다';b.textContent=e.message}
}
// data-legal 이 붙은 단추를 누르면 창이 열린다
export const legalOn=(root,key)=>root.addEventListener('click',e=>{const b=e.target.closest('[data-legal]');if(b){e.preventDefault();openLegal(key(),b.dataset.legal)}})
