// 주소 검색. 카카오(다음) 우편번호 서비스를 쓴다. 열쇠와 비용이 필요 없다. 주문서와 손님 회원 화면이 함께 쓴다.
const $=(s,r=document)=>r.querySelector(s),h=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
export const addrBox=(a={},o={})=>`<div class="ad" data-ad><div class="zip"><label class="f">${o.label||'주소'}${o.opt?' <small>선택</small>':''}<input name="a" readonly maxlength="120" autocomplete="off" placeholder="도로명, 건물, 지번으로 찾기" value="${h(a.a)}"></label><button type="button" data-zip>주소 검색</button></div><p class="k zn" data-zn ${a.zip?'':'hidden'}>우편번호 <b>${h(a.zip)}</b></p><label class="f" data-zb hidden>우편번호<input name="zip" inputmode="numeric" autocomplete="off" maxlength="5" placeholder="숫자 다섯 자리" value="${h(a.zip)}"></label><label class="f" data-db ${a.a?'':'hidden'}>상세 주소<input name="d" autocomplete="off" maxlength="80" placeholder="동, 호수" value="${h(a.d)}"></label><button type="button" class="link" data-hand>직접 적기</button></div>`
let ready
const get=()=>window.kakao?.Postcode||window.daum?.Postcode
const load=()=>ready||=(async()=>{for(const src of ['https://t1.kakaocdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js','https://t1.daumcdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js']){if(get())break;await new Promise(ok=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=ok;document.head.append(s);setTimeout(ok,6000)})}if(!get())ready=null;return get()})()
// form 안의 주소 칸을 켠다. pick: 주소가 정해졌을 때, fail: 검색을 열지 못했을 때
export function addrOn(form,{pick=()=>{},fail=()=>{}}={}){
 const box=$('[data-ad]',form);if(!box)return
 const A=$('[name=a]',box),Z=$('[name=zip]',box),D=$('[name=d]',box),show=()=>{const n=$('[data-zn]',box);n.hidden=!Z.value||!$('[data-zb]',box).hidden;$('b',n).textContent=Z.value;$('[data-db]',box).hidden=!A.value&&A.readOnly;if(A.readOnly)$('[data-hand]',box).hidden=!!A.value}
 const hand=()=>{A.readOnly=false;A.placeholder='도로명 주소나 지번 주소';$('[data-zb]',box).hidden=false;$('[data-hand]',box).hidden=true;show()}
 const find=async()=>{
  const b=$('[data-zip]',box);if(b.disabled)return;b.disabled=true;let P;try{P=await load()}finally{b.disabled=false}
  if(!P){hand();Z.focus();return fail('주소 검색을 열지 못했습니다. 우편번호와 주소를 직접 적어 주세요.')}
  const d=document.createElement('dialog');d.className='ad-d';d.innerHTML='<div class="in"><h2>주소 검색<button type="button" data-x>닫기</button></h2><div class="ad-p"></div></div>';document.body.append(d);d.showModal();d.onclose=()=>d.remove();$('[data-x]',d).onclick=()=>d.close()
  new P({width:'100%',height:'100%',oncomplete(x){Z.value=x.zonecode;A.value=(x.userSelectedType==='J'?x.jibunAddress||x.address:x.roadAddress||x.address)+(x.buildingName?' ('+x.buildingName+')':'');d.close();show();D.focus();A.dispatchEvent(new Event('input',{bubbles:true}));pick(Z.value)}}).embed($('.ad-p',d))
 }
 $('[data-zip]',box).onclick=find;A.onclick=()=>{if(A.readOnly)find()};A.onkeydown=e=>{if(A.readOnly&&(e.key==='Enter'||e.key===' ')){e.preventDefault();find()}}
 $('[data-hand]',box).onclick=()=>{hand();(A.value?Z:A).focus()};Z.onblur=()=>{if(/^\d{5}$/.test(Z.value.trim()))pick(Z.value.trim())};show()
}
// 적은 주소를 확인해 돌려준다. need 가 false 이면 비워 둬도 된다
export function addrOf(form,need=true){
 const A=$('[name=a]',form),Z=$('[name=zip]',form),D=$('[name=d]',form);if(!A)return null;const a=A.value.trim(),zip=Z.value.trim();if(!need&&!a&&!zip)return null
 const no=(i,m)=>{if(!i.readOnly)i.focus();throw Error(m)};if(a.length<5)no(A,'주소 검색을 눌러 주소를 넣어 주세요.');if(!/^\d{5}$/.test(zip))no(Z,'우편번호 다섯 자리를 적어 주세요.');return {zip,a,d:D.value.trim()}
}
