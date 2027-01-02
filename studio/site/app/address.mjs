// 홈페이지 주소(아이디.gujo.me) 적는 칸. 공개할 때와 관리페이지 설정에서 함께 쓴다.
import {$,h,api,dialog,toast} from './kit.mjs'
export const addrField=(v='',hint='영문과 숫자로 적어 주세요. 나중에 바꿔도 예전 주소로 들어온 손님은 새 주소로 이어집니다.')=>`<label>홈페이지 주소<span class="adr"><input name="addr" value="${h(v)}" maxlength="40" autocomplete="off" autocapitalize="off" spellcheck="false" inputmode="url" placeholder="myshop" aria-describedby="adr-say"><em>.gujo.me</em></span></label><p class="adr-say" id="adr-say" role="status">${h(hint)}</p>`
// 적는 동안 써도 되는 이름인지 바로 알려 준다. good() 은 지금 적은 이름을 써도 될 때만 그 이름을 준다
export function bindAddr(f,site,{now='',shop='',fill=false}={}){
 const i=f.elements.addr,say=$('.adr-say',f),base=say.textContent;let t=0,n=0,last={name:now,ok:true}
 const note=(m,c='')=>{say.textContent=m;say.className='adr-say'+(c?' '+c:'')}
 const check=async()=>{
  const v=i.value.trim(),mine=++n;if(!v){last={name:'',ok:false};note('주소를 적어 주세요.','no');return last}
  if(v===now){last={name:now,ok:true};note(base);return last}
  const r=await api('site.addr',{id:site,check:true,name:v}).catch(e=>({ok:false,name:v,why:e.message}));if(mine!==n)return last
  last=r;note(r.ok?'쓸 수 있는 주소입니다.':r.why,r.ok?'ok':'no');return r
 }
 i.addEventListener('input',()=>{clearTimeout(t);n++;const v=i.value.toLowerCase().replace(/\s/g,'');if(v!==i.value)i.value=v;last={name:v,ok:false};t=setTimeout(check,350)})
 if(fill)api('site.addr',{id:site,check:true,shop}).then(r=>{if(!i.value&&r.name){i.value=r.name;last={name:r.name,ok:true};note('상호로 정해 본 주소입니다. 쓰고 싶은 아이디로 바꿔도 됩니다.')}}).catch(()=>{})
 return async()=>{clearTimeout(t);const r=last.ok&&i.value.trim()===last.name?last:await check();if(!r.ok)i.focus();return r.ok?r.name:''}
}
export function addrDialog(site,now,done){
 const d=dialog(`<form class="dlg"><h2>홈페이지 주소 ${now?'바꾸기':'정하기'}</h2>${addrField(now)}<div class="acts"><button type="button" data-close>닫기</button><button class="go">${now?'바꾸기':'정하기'}</button></div></form>`),f=$('form',d),good=bindAddr(f,site,{now,fill:!now})
 f.onsubmit=async e=>{e.preventDefault();const b=$('.go',f);b.disabled=true;try{const a=await good();if(!a)return;if(a===now)return d.close();await api('site.addr',{id:site,name:a});d.close();toast(now?'주소를 바꿨습니다. 예전 주소도 새 주소로 이어집니다.':'주소를 정했습니다.');await done(a)}catch(x){toast(x.message)}finally{b.disabled=false}}
}
