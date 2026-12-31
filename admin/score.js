// 총관리자의 검색 성적표(#/admin, 메뉴 ‘검색 성적표’). 월 구독 고객의 한 달 숫자를 적으면 고객 마이페이지(my/page.js in_score)에 나온다.
// 구조픽에서 만든 홈페이지는 방문과 문의를 서버(own.month)가 세어 채우고, 담당자는 플레이스 조회만 적으면 된다. 적고 지우는 권한은 서버와 DB가 다시 확인한다.
(()=>{
if(customElements.get('gp-admin-score'))return
const h=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),num=n=>Number(n).toLocaleString('ko-KR')
const pic=d=>'<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>',PREV=pic('M14.5 5.5 8 12l6.5 6.5'),NEXT=pic('M9.5 5.5 16 12l-6.5 6.5'),PLUS=pic('M12 5.5v13M5.5 12h13'),CLOSE=pic('M6 6l12 12M18 6 6 18')
const now=()=>new Date(Date.now()+324e5).toISOString().slice(0,7),move=(m,n)=>new Date(Date.UTC(+m.slice(0,4),+m.slice(5)-1+n,1)).toISOString().slice(0,7),name=m=>m.slice(0,4)+'년 '+ +m.slice(5)+'월',short=m=>+m.slice(5)+'월'
const NUM=[['placeViews','플레이스 조회','회'],['homepageVisits','홈페이지 방문','회'],['inquiries','문의','건']]
const vals=x=>NUM.filter(([k])=>x[k]!=null).map(([k,t,u])=>'<span>'+t.replace('플레이스 조회','플레이스').replace('홈페이지 방문','홈페이지')+' <b>'+num(x[k])+u+'</b></span>').join('')
class Score extends HTMLElement{
 static observedAttributes=['stamp']
 attributeChangedCallback(a,old){if(this.on&&old!==null&&!this.box.open){this.rows=this.H.data.performanceRecords||[];this.draw()}}
 connectedCallback(){
  if(this.on)return this.draw();this.on=true;this.month=move(now(),-1);this.rows=this.H.data.performanceRecords||[]
  this.innerHTML='<div class="sc"><div class="sc-top"><div class="sc-m"><button type="button" data-mv="-1" aria-label="이전 달">'+PREV+'</button><b aria-live="polite"></b><button type="button" data-mv="1" aria-label="다음 달">'+NEXT+'</button></div><button type="button" class="sc-b main" data-add>'+PLUS+'성적표 적기</button></div><section class="sc-c"></section></div><dialog class="sc-d" aria-labelledby="sc-h"></dialog>'
  this.box=this.querySelector('dialog');this.onclick=e=>this.tap(e);this.oninput=e=>this.typed(e);this.onchange=e=>this.picked(e);this.onsubmit=e=>{e.preventDefault();this.save()};this.draw()
 }
 get H(){return window.gpAdminHome}
 who(id){return this.H.data.members.find(m=>m.id===id)}
 // 한 번이라도 적은 가게는 다음 달에도 적을 가게로 보고, 아직 안 적은 곳을 위에 둔다
 draw(){
  const m=this.month,by=new Map();for(const x of this.rows){const k=x.userId+'|'+x.shopName;if(!by.has(k))by.set(k,{u:x.userId,shop:x.shopName,first:x.period});const v=by.get(k);if(x.period===m)v.x=x;if(x.period<v.first)v.first=x.period}
  const L=[...by.values()].filter(v=>v.x||v.first<m).sort((a,b)=>!!a.x-!!b.x||a.shop.localeCompare(b.shop,'ko')),left=L.filter(v=>!v.x).length
  this.querySelector('.sc-m b').textContent=name(m);this.querySelector('[data-mv="1"]').disabled=m>=now()
  this.querySelector('.sc-c').innerHTML=!L.length?'<div class="sc-0"><b>'+(this.rows.length?short(m)+'에 적은 성적표가 없습니다':'아직 적은 성적표가 없습니다')+'</b><p>‘성적표 적기’에서 고객을 고르고 숫자를 적으면 고객 마이페이지에 바로 나옵니다. 한 번 적은 가게는 다음 달부터 이 목록에 저절로 올라옵니다.</p></div>'
   :'<header><h3>'+short(m)+' 성적표</h3><p>'+(left?left+'곳을 아직 적지 않았습니다':'모두 적었습니다')+'</p></header><ul>'+L.map(v=>{const p=this.who(v.u);return '<li><div class="sc-n"><b>'+h(v.shop||p?.name||'이름 없는 가게')+'</b><small>'+h([v.shop&&p?.name,p?.email].filter(Boolean).join(', '))+'</small></div>'+(v.x?'<div class="sc-v">'+vals(v.x)+'</div><button type="button" class="sc-b" data-id="'+v.x.id+'" aria-label="'+h(v.shop||p?.name)+' 고치기">고치기</button>':'<div class="sc-v"><em>아직 안 적음</em></div><button type="button" class="sc-b go" data-u="'+h(v.u)+'" data-shop="'+h(v.shop)+'" aria-label="'+h(v.shop||p?.name)+' 적기">적기</button>')+'</li>'}).join('')+'</ul>'
 }
 open(f){
  this.f={id:'',userId:'',shopName:'',period:this.month,...f};this.sites=null;this.touched=new Set(f?.id?NUM.map(n=>n[0]):[]);this.auto=''
  const M=this.H.data.members.filter(m=>m.active).sort((a,b)=>(a.role==='owner')-(b.role==='owner')||(a.name||'').localeCompare(b.name||'','ko')),months=Array.from({length:12},(_,i)=>move(now(),-i)),x=this.f;if(!months.includes(x.period))months.push(x.period)
  this.box.innerHTML='<form novalidate><header><h3 id="sc-h">'+(x.id?'성적표 고치기':'성적표 적기')+'</h3><button type="button" data-x aria-label="닫기">'+CLOSE+'</button></header>'
   +(x.id?'<p class="sc-who"><b>'+h(this.who(x.userId)?.name||'')+'</b>'+h(this.who(x.userId)?.email||'')+'</p>':'<label>고객<select name="userId"><option value="">고객을 골라 주세요</option>'+M.map(m=>'<option value="'+h(m.id)+'"'+(m.id===x.userId?' selected':'')+'>'+h([m.name,m.shopName&&m.shopName!==m.name?m.shopName:'',m.email].filter(Boolean).join(', '))+'</option>').join('')+'</select></label>')
   +'<div class="sc-two"><label>달<select name="period">'+months.map(m=>'<option value="'+m+'"'+(m===x.period?' selected':'')+'>'+name(m)+'</option>').join('')+'</select></label><label>가게 이름<input name="shopName" maxlength="80" autocomplete="off" value="'+h(x.shopName)+'"></label></div><div class="sc-auto" aria-live="polite"></div>'
   +'<div class="sc-three">'+NUM.map(([k,t,u])=>'<label>'+t+'<span><input name="'+k+'" inputmode="numeric" autocomplete="off" maxlength="11" value="'+(x[k]!=null?num(x[k]):'')+'"><i>'+u+'</i></span></label>').join('')+'</div><p class="sc-help">플레이스 조회는 네이버 스마트플레이스 통계에서 보고 적습니다. 모르는 숫자는 비워 두면 고객 화면에 나오지 않습니다.</p>'
   +'<label>고객에게 남길 말 (선택)<textarea name="memo" rows="3" maxlength="500" placeholder="연말 메뉴 소식을 올린 뒤에 조회가 늘었어요.">'+h(x.memo||'')+'</textarea></label><p class="sc-no" role="alert"></p><footer>'+(x.id?'<button type="button" class="sc-b" data-del>지우기</button>':'')+'<button class="sc-b main">저장</button></footer></form>'
  this.form=this.box.querySelector('form');if(!this.box.open)this.box.showModal()
  if(x.userId)this.count();(this.form.elements[x.userId?'placeViews':'userId']).focus()
 }
 say(t){this.box.querySelector('.sc-no').textContent=t}
 // 구조픽 홈페이지에서 센 방문과 문의. 직접 적은 칸은 건드리지 않는다
 async count(){
  const E=this.form.elements,uid=this.f.id?this.f.userId:E.userId.value,month=E.period.value,box=this.box.querySelector('.sc-auto'),key=this.key=uid+month;this.sites=null;if(!uid){box.innerHTML='';return}
  box.innerHTML='<p>홈페이지 방문과 문의를 세는 중입니다.</p>'
  let r;try{r=await fetch('/api/projects',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'own.month',uid,month})}).then(async x=>{const j=await x.json();if(!x.ok||j.error)throw Error(j.error);return j})}catch{if(this.key===key)box.innerHTML='<p>홈페이지 숫자를 불러오지 못했습니다. 직접 적어 주세요.</p>';return}
  if(this.key!==key||!this.box.open)return;this.got=r;this.sites=r.sites
  if(!r.sites.length){this.clear();box.innerHTML='<p>공개한 구조픽 홈페이지가 없어 방문과 문의는 직접 적습니다.</p>';return}
  this.at=Math.max(0,r.sites.findIndex(s=>s.shop===E.shopName.value.trim()));this.put()
 }
 clear(){for(const k of ['homepageVisits','inquiries'])if(!this.touched.has(k))this.form.elements[k].value=''}
 put(pick){
  const E=this.form.elements,s=this.sites[this.at],r=this.got,box=this.box.querySelector('.sc-auto'),fresh={homepageVisits:s.visits,inquiries:s.asks}
  if(!this.f.id&&(pick||!this.touched.has('shopName')&&!E.shopName.value))E.shopName.value=s.shop
  if(pick&&!this.f.id&&this.load())return
  if(r.whole)for(const k in fresh){if(!this.touched.has(k)||pick&&!this.f.id)E[k].value=num(fresh[k])}else this.clear()
  const same=Object.keys(fresh).every(k=>E[k].value===num(fresh[k])),said=r.month===now()?'오늘까지 ':''
  box.innerHTML=(this.sites.length>1?'<div class="sc-ch" role="group" aria-label="홈페이지">'+this.sites.map((x,i)=>'<button type="button" data-s="'+i+'" aria-pressed="'+(i===this.at)+'">'+h(x.shop||'이름 없는 홈페이지')+'</button>').join('')+'</div>':'')
   +(!r.whole?'<p>방문과 문의는 90일 동안만 남아서 이 달은 셀 수 없습니다. 적어 둔 숫자가 있으면 직접 적어 주세요.</p>':same?'<p>방문과 문의는 구조픽 홈페이지에서 '+said+'센 숫자로 채웠습니다.</p>':'<p>구조픽 홈페이지에서 '+said+'센 숫자는 방문 '+num(s.visits)+'회, 문의 '+num(s.asks)+'건입니다.<button type="button" data-fill>이 숫자로 채우기</button></p>')
 }
 // 고른 고객, 달, 가게에 이미 적은 것이 있으면 그것을 고치는 화면으로 바꾼다
 load(){
  if(this.f.id)return false;const E=this.form.elements,x=this.rows.find(x=>x.userId===E.userId.value&&x.period===E.period.value&&x.shopName===E.shopName.value.trim())
  if(!x)return false;this.open(x);this.say('이미 적은 성적표가 있어 불러왔습니다.');return true
 }
 typed(e){
  const t=e.target,k=t.name;if(!k)return;this.touched.add(k);this.say('')
  if(NUM.some(n=>n[0]===k)){const d=t.value.replace(/\D/g,'').slice(0,8),v=d?num(d):'';if(t.value!==v){const back=t.value.length-t.selectionStart;t.value=v;t.setSelectionRange(Math.max(0,v.length-back),Math.max(0,v.length-back))}}
 }
 picked(e){
  const k=e.target.name;if(k==='userId'){const E=this.form.elements;this.touched.delete('shopName');E.shopName.value=this.rows.find(x=>x.userId===E.userId.value)?.shopName??(this.who(E.userId.value)?.shopName||'')}
  if(!['userId','period','shopName'].includes(k))return
  if(this.load())return;if(k!=='shopName')this.count()
 }
 async tap(e){
  const b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset
  if('mv' in d){this.month=move(this.month,+d.mv);return this.draw()}
  if('add' in d)return this.open()
  if('id' in d)return this.open(this.rows.find(x=>x.id===+d.id))
  if('u' in d)return this.open({userId:d.u,shopName:d.shop})
  if('x' in d)return this.box.close()
  if('s' in d){this.at=+d.s;return this.put(true)}
  if('fill' in d){const s=this.sites[this.at],E=this.form.elements;E.homepageVisits.value=num(s.visits);E.inquiries.value=num(s.asks);return this.put()}
  if('del' in d){if(!('sure' in d)){d.sure='';b.classList.add('hot');b.textContent='한 번 더 누르면 지웁니다';return}return this.send(b,'scoreDrop',{id:this.f.id})}
 }
 save(){
  const E=this.form.elements,v={id:String(this.f.id||''),userId:this.f.id?this.f.userId:E.userId.value,period:E.period.value,shopName:E.shopName.value.trim(),memo:E.memo.value.trim()};for(const [k] of NUM)v[k]=E[k].value.replace(/\D/g,'')
  if(!v.userId){this.say('고객을 골라 주세요.');return E.userId.focus()}
  if(NUM.every(([k])=>!v[k])){this.say('숫자를 하나는 적어 주세요.');return E.placeViews.focus()}
  return this.send(this.form.querySelector('.main'),'scoreSave',v)
 }
 async send(b,op,v){
  if(this.busy)return;this.busy=true;const word=b.textContent;b.disabled=true;b.textContent='잠시만 기다려 주세요';this.say('')
  try{const r=await window.gpCall(op,v);this.rows=r.rows;if(v.period)this.month=v.period;this.box.close();this.draw();this.H.refresh?.()}
  catch(e){this.say(e.message);b.disabled=false;b.textContent=word}finally{this.busy=false}
 }
}
customElements.define('gp-admin-score',Score)
})()
