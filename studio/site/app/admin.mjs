// 관리자 화면: 홈페이지 견본 관리. 코드는 등록할 수 없고, 승인된 섹션의 조합과 데이터만 다룬다.
import {$,$$,h,ic,api,toast,dialog,ask,addPhoto,pageOf,thumb,url,styles} from './kit.mjs'
import {INFO,FONTS,ACTIONS,compose,matchIndustry} from '../model.mjs'
import {blocks,looks} from '../blocks.mjs'
import {composeOrig} from '../orig-model.mjs'
import {validatePackage,FLAGS,PLACES} from '../package.mjs'
import {industries,packages,latest} from '../../../templates/registry.mjs'
import {peoplePage,personPage} from './people.mjs'
const app=$('#app');let db,find='',cat='',kind=''
const PERM=[['move','순서 이동'],['hide','숨기기'],['remove','삭제'],['text','문구 수정'],['image','사진 교체'],['variant','모양 변경']],PLACE={hero:'업종 대표 사진',process:'업종 과정 사진',store:'업종 매장 사진',product:'업종 대표 상품 사진',product2:'업종 상품 사진 2',product3:'업종 상품 사진 3',scene1:'넓은 배경 사진 1',scene2:'넓은 배경 사진 2',scene3:'넓은 배경 사진 3',detail:'업종 소품 사진'}
const source={repo:'기본 견본',custom:'관리자 견본',legacy:'기존 방식',orig:'원본 화면 견본'}
const bar=(t,x='')=>`<header class="bar"><a class="ic" href="${t==='홈페이지 견본 관리'?'/projects.html':'#/'}" aria-label="뒤로">${ic('back','').match(/<svg.*svg>/)[0]}</a><b>${h(t)}</b><span class="sp"></span>${x}</header>`
const ownBar=t=>bar(t).replace('href="#/"','href="'+(location.hash.startsWith('#/person')?'#/people':'/projects.html')+'"')
async function load(){db=await api('tpl.list')}
async function route(){
 const [,w,who,tab]=location.hash.split('/');app.onclick=null;scrollTo(0,0);document.title=(w==='people'||w==='person'?'고객별 홈페이지':'홈페이지 견본 관리')+' | 구조픽'
 if(w==='people')return peoplePage(app,ownBar);if(w==='person'&&who)return personPage(app,ownBar,who,tab)
 try{await load()}catch(e){app.innerHTML=bar('홈페이지 견본 관리')+`<main class="page box"><h1>${e.status===401?'관리자 로그인이 필요합니다':'열 수 없습니다'}</h1><p>${h(e.message)}</p>${e.status===401?'<p><a class="btnlike" href="/#/login">로그인</a></p>':''}</main>`;return}
 const [,p,id]=location.hash.split('/');if(p==='edit'&&id)return edit(id);list()
}
function list(){
 app.innerHTML=bar('홈페이지 견본 관리','<button type="button" class="ghost" data-import>패키지 가져오기</button><button type="button" class="go" data-new>새 견본</button>')+`<main class="page"><h1>견본 ${db.rows.length}개</h1><p>공개한 견본만 고객에게 보입니다. 수정하거나 지워도 이미 만든 고객 홈페이지는 바뀌지 않습니다.</p><div class="tools"><input type="search" placeholder="이름, ID, 카테고리로 찾기" aria-label="견본 찾기" value="${h(find)}"><select data-cat aria-label="카테고리"><option value="">모든 카테고리</option>${[...new Set(db.rows.map(r=>r.category))].map(c=>`<option ${c===cat?'selected':''}>${h(c)}</option>`).join('')}</select><select data-kind aria-label="종류"><option value="">모든 종류</option>${Object.entries(source).map(([k,l])=>`<option value="${k}" ${k===kind?'selected':''}>${l}</option>`).join('')}</select></div><div class="adm"></div></main>`
 const draw=()=>{const q=find.trim().toLowerCase();$('.adm').innerHTML=db.rows.filter(r=>(!cat||r.category===cat)&&(!kind||r.source===kind)&&(!q||[r.title,r.id,r.category].join(' ').toLowerCase().includes(q))).map(row).join('')||'<p>찾는 견본이 없습니다.</p>'}
 draw();$('.tools input').oninput=e=>{find=e.target.value;draw()};$('[data-cat]').onchange=e=>{cat=e.target.value;draw()};$('[data-kind]').onchange=e=>{kind=e.target.value;draw()}
 $('.adm').onchange=async e=>{
  const t=e.target,id=t.closest('.adm-r').dataset.id,r=db.rows.find(x=>x.id===id),k=t.name,p={}
  if(k==='public')p.public=t.checked;else if(k==='price')p.price=t.value;else if(k==='order')p.order=Math.round(+t.value);else if(k==='flag')p.flags=$$('[name=flag]:checked',t.closest('.adm-r')).map(x=>x.value)
  try{await api('tpl.meta',{id,patch:p});Object.assign(r,p);toast('저장했습니다.')}catch(x){toast(x.message);await load();draw()}
 }
 app.onclick=click
}
const row=r=>`<article class="adm-r" data-id="${h(r.id)}"><div class="tb" style="${r.thumbs?.pc?`background-image:url('${h(/^img-/.test(r.thumbs.pc)?'/api/studio?id='+r.thumbs.pc:r.thumbs.pc)}')`:''}"></div><div><h3>${h(r.title)}<span class="tag2 ${r.public?'':'off'}">${r.public?'공개':'비공개'}</span><span class="tag2">${source[r.source]}</span></h3><p>${h(r.category)} · ${h(r.id)} · 버전 ${h(r.version||'배포 전')}${r.draft?' · 배포 안 한 수정본 '+h(r.draft):''} · 사용 중 ${r.uses}곳</p><div class="set"><label><input type="checkbox" name="public" ${r.public?'checked':''}> 공개</label><select name="price" aria-label="요금"><option value="free">무료</option><option value="paid" ${r.price==='paid'?'selected':''}>유료</option></select><label>순서 <input type="number" name="order" min="0" max="99999" value="${r.order}"></label>${Object.entries(db.flags).map(([k,l])=>`<label><input type="checkbox" name="flag" value="${k}" ${r.flags.includes(k)?'checked':''}> ${l}</label>`).join('')}</div></div><div class="acts">${r.engine===2?`<button type="button" data-do="view">미리보기</button>${r.kind==='orig'?'':'<button type="button" data-do="dup">복제</button>'}${r.source==='custom'?`<button type="button" data-do="edit">수정</button>${r.draft?'<button type="button" class="go" data-do="release">배포</button>':''}${r.versions.length>1?'<button type="button" data-do="versions">버전</button>':''}`:''}${r.kind==='orig'?'':'<button type="button" data-do="export">내보내기</button>'}`:''}<button type="button" data-do="info">기본 정보</button><button type="button" class="bad" data-do="remove">${r.source==='custom'?'삭제':'목록에서 내리기'}</button></div></article>`
async function click(e){
 const t=e.target.closest('button');if(!t||t.closest('dialog'))return
 if('new' in t.dataset)return create();if('import' in t.dataset)return importPkg()
 const a=t.dataset.do;if(!a)return;const id=t.closest('.adm-r').dataset.id,r=db.rows.find(x=>x.id===id)
 try{
  if(a==='edit')return location.hash='#/edit/'+id
  if(a==='view')return view((await api('tpl.get',{id,...(r.draft?{version:'draft'}:{})})).pkg)
  if(a==='dup')return create(r)
  if(a==='info')return info(r)
  if(a==='export'){const {pkg}=await api('tpl.get',{id,...(r.draft?{version:'draft'}:{})}),l=document.createElement('a');l.href=URL.createObjectURL(new Blob([JSON.stringify(pkg,null,1)],{type:'application/json'}));l.download=id+'-'+pkg.manifest.version+'.json';l.click();return}
  if(a==='release'){if(!await ask('버전 '+r.draft+'을 배포할까요?','새로 만드는 홈페이지부터 적용됩니다. 이미 만든 고객 홈페이지는 그대로입니다.','배포'))return;await api('tpl.release',{id});toast('배포했습니다. 공개를 켜면 고객에게 보입니다.')}
  if(a==='versions'){const d=dialog(`<div class="dlg"><h2>새 홈페이지에 쓸 버전</h2><div class="opt">${r.versions.slice().reverse().map(v=>`<button type="button" data-v="${v}" aria-pressed="${v===r.version}">${v}${v===r.version?' · 사용 중':''}</button>`).join('')}</div></div>`);$('.opt',d).onclick=async x=>{const v=x.target.dataset.v;if(!v)return;d.close();try{await api('tpl.rollback',{id,version:v});await load();list();toast(v+' 버전으로 바꿨습니다.')}catch(y){toast(y.message)}};return}
  if(a==='remove'){if(!await ask(r.source==='custom'?'견본을 삭제할까요?':'목록에서 내릴까요?',(r.uses?`이 견본으로 만든 홈페이지 ${r.uses}곳은 그대로 운영됩니다. `:'')+(r.source==='custom'?'삭제한 견본은 새로 고를 수 없습니다.':'공개를 다시 켜면 되돌아옵니다.'),r.source==='custom'?'삭제':'내리기'))return;await api('tpl.remove',{id})}
  await load();list()
 }catch(x){toast(x.message)}
}
function info(r){
 const d=dialog(`<form class="dlg"><h2>기본 정보</h2><label>이름<input name="title" maxlength="40" required value="${h(r.title)}"></label><label>카테고리<input name="category" maxlength="30" required list="cats" value="${h(r.category)}"></label><datalist id="cats">${[...new Set(db.rows.map(x=>x.category))].map(c=>`<option>${h(c)}</option>`).join('')}</datalist><label>추천 업종</label><div class="chips">${db.industries.map(i=>`<label class="tog" style="margin:0;font-weight:500"><input type="checkbox" name="ind" value="${i.id}" ${r.industries.includes(i.id)?'checked':''}> ${h(i.label)}</label>`).join('')}</div><div class="acts"><button type="button" data-close>취소</button><button class="go">저장</button></div></form>`)
 $('form',d).onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);try{await api('tpl.meta',{id:r.id,patch:{title:f.get('title'),category:f.get('category'),industries:f.getAll('ind')}});d.close();await load();list();toast('저장했습니다.')}catch(x){toast(x.message)}}
}
function create(from){
 const base=db.rows.filter(r=>r.engine===2&&r.kind!=='orig'),d=dialog(`<form class="dlg"><h2>${from?h(from.title)+' 복제':'새 견본'}</h2><p class="hint">고른 견본의 구성을 복사해서 시작합니다. 원본은 바뀌지 않습니다.</p>${from?'':`<label>바탕이 될 견본<select name="from">${base.map(r=>`<option value="${h(r.id)}">${h(r.title)}</option>`).join('')}</select></label>`}<label>견본 이름<input name="title" maxlength="40" required value="${from?h(from.title+' 복사본'):''}"></label><label>견본 ID<input name="nid" required pattern="[a-z][a-z0-9\\-]{2,38}" placeholder="예: phone-store-2"><small>영문 소문자, 숫자, 하이픈. 나중에 바꿀 수 없습니다.</small></label><div class="acts"><button type="button" data-close>취소</button><button class="go">만들기</button></div></form>`)
 $('form',d).onsubmit=async e=>{e.preventDefault();const f=e.target;try{const {id}=await api('tpl.duplicate',{id:from?.id||f.from.value,newId:f.nid.value,title:f.title.value});d.close();location.hash='#/edit/'+id}catch(x){toast(x.message)}}
}
function importPkg(){
 const d=dialog(`<form class="dlg"><h2>패키지 가져오기</h2><p class="hint">manifest, schema, defaults가 든 JSON을 등록합니다. 승인된 섹션과 스타일만 쓸 수 있고, 코드나 HTML이 들어 있으면 등록되지 않습니다. 새 코드가 필요한 견본은 저장소 검수와 빌드로 등록하세요.</p><label>JSON 파일<input type="file" name="file" accept=".json,application/json" multiple></label><label>또는 붙여넣기<textarea name="text" rows="8" spellcheck="false"></textarea></label><p class="bad" data-err></p><div class="acts"><button type="button" data-close>취소</button><button class="go">검사하고 등록</button></div></form>`)
 $('form',d).onsubmit=async e=>{e.preventDefault();const f=e.target,err=$('[data-err]',d);err.textContent='';try{
  let pkg;const files=[...f.file.files];if(files.length>1){pkg={};for(const x of files)pkg[x.name.replace(/\.json$/,'')]=JSON.parse(await x.text())}else{const t=files[0]?await files[0].text():f.text.value;try{pkg=JSON.parse(t)}catch{throw Error('JSON 형식이 아닙니다.')}}
  validatePackage(pkg,{styles:db.styles});const {id}=await api('tpl.import',{pkg});d.close();toast('등록했습니다. 확인한 뒤 배포하세요.');location.hash='#/edit/'+id}catch(x){err.textContent=x.message}}
}
// ---- 미리보기: 업종 바꾸기, 실제 고객 정보 넣어 보기, PC·모바일
async function view(pkg){
 if(pkg.kind==='orig'){ // 원본 화면 견본은 업종을 바꾸지 않고 예시 업체 정보로 그대로 보여 준다
  const d=dialog(`<header class="bar"><b>${h(pkg.title)}</b><span class="sp"></span><div class="seg"><button type="button" data-m="pc" aria-pressed="true">PC</button><button type="button" data-m="m" aria-pressed="false">모바일</button></div>${ic('x','닫기','data-close')}</header><div class="pv"><iframe sandbox="allow-scripts" title="견본 미리보기"></iframe></div>`,'full')
  $('.seg',d).onclick=e=>{const b=e.target.closest('button');if(!b)return;$('.pv',d).classList.toggle('m',b.dataset.m==='m');$$('.seg button',d).forEach(x=>x.setAttribute('aria-pressed',x===b))}
  $('iframe',d).srcdoc=await pageOf(composeOrig(pkg,{info:{shop:'업체명',phone:'02-000-0000',address:'서울 중구 세종대로 1',hours:'평일 10:00–19:00'}}),{tpl:pkg});return
 }
 const d=dialog(`<header class="bar"><b>${h(pkg.manifest.title)}</b><span class="sp"></span><select data-i aria-label="업종" style="width:auto;margin:0">${industries.map(p=>`<option value="${p.id}" ${pkg.manifest.industries?.[0]===p.id?'selected':''}>${h(p.label)}</option>`).join('')}</select><select data-c aria-label="고객 정보" style="width:auto;max-width:210px;margin:0"><option value="">예시 정보</option></select><div class="seg"><button type="button" data-m="pc" aria-pressed="true">PC</button><button type="button" data-m="m" aria-pressed="false">모바일</button></div>${ic('x','닫기','data-close')}</header><div class="pv"><iframe sandbox="allow-scripts" title="견본 미리보기"></iframe></div>`,'full')
 const draw=async()=>{try{const c=$('[data-c]',d).value,s=c?await api('tpl.sample',{id:c}):null,pack=s?matchIndustry(industries,s.industry):industries.find(p=>p.id===$('[data-i]',d).value);if(s)$('[data-i]',d).value=pack.id
  $('iframe',d).srcdoc=await pageOf(compose(pkg,pack,s?{label:s.industry,info:s.info,data:s.data,logo:s.logo}:{info:{shop:'업체명',phone:'02-000-0000',address:'서울 중구 세종대로 1',hours:'평일 10:00–19:00'}}))}catch(e){toast(e.message)}}
 $('[data-i]',d).onchange=()=>{$('[data-c]',d).value='';draw()};$('[data-c]',d).onchange=draw
 $('.seg',d).onclick=e=>{const b=e.target.closest('button');if(!b)return;$('.pv',d).classList.toggle('m',b.dataset.m==='m');$$('.seg button',d).forEach(x=>x.setAttribute('aria-pressed',x===b))}
 draw();api('tpl.customers').then(({rows})=>$('[data-c]',d)?.insertAdjacentHTML('beforeend',rows.map(r=>`<option value="${h(r.id)}">${h(r.shop)} · ${h(r.industry)}</option>`).join(''))).catch(()=>{})
}
// ---- 견본 편집
async function edit(id){
 const r=db.rows.find(x=>x.id===id);if(!r||r.source!=='custom'){location.hash='#/';return}
 let pkg=(await api('tpl.get',{id,...(r.draft?{version:'draft'}:{})})).pkg,dirty=false,open=null,ind=pkg.manifest.industries?.[0]||'phone'
 const M=()=>pkg.manifest,perm=(sid,k)=>pkg.schema.sections?.[sid]?.[k]!==false
 app.innerHTML=bar(pkg.manifest.title,'<span class="st"></span><button type="button" class="ghost" data-v>크게 보기</button><button type="button" class="ghost" data-save>임시 저장</button><button type="button" class="go" data-rel>저장하고 배포</button>')+'<main class="page" style="max-width:1400px"><div class="tw"><div id="f"></div><div><div class="tools" style="margin-bottom:10px"><select id="pi" aria-label="미리보기 업종">'+industries.map(p=>`<option value="${p.id}" ${p.id===ind?'selected':''}>${h(p.label)}</option>`).join('')+'</select></div><iframe sandbox="allow-scripts" title="미리보기"></iframe></div></div></main>'
 const F=$('#f'),frame=$('.tw iframe');let timer
 const show=()=>{clearTimeout(timer);timer=setTimeout(async()=>{try{validatePackage(structuredClone(pkg),{styles:db.styles});frame.srcdoc=await pageOf(compose(pkg,industries.find(p=>p.id===ind),{info:{shop:'업체명',phone:'02-000-0000',address:'서울 중구 세종대로 1',hours:'평일 10:00–19:00'}}));$('.st').textContent=dirty?'저장 안 됨':''}catch(e){$('.st').textContent=e.message;$('.st').classList.add('err');return}$('.st').classList.remove('err')},300)}
 const touch=redraw=>{dirty=true;if(redraw)form();show()}
 const img=(label,v,name)=>`<div class="acts" style="align-items:center"><i class="th" style="${v&&/^(img|media)/.test(v)?`background-image:url('${h(url(v))}')`:v?`background-image:url('${h(v)}')`:''}"></i><label class="btnlike sm sub">${label}<input type="file" accept="image/jpeg,image/png,image/webp" hidden data-up="${name}"></label></div>`
 function form(){
  const m=M(),S=pkg.defaults.sections,y=scrollY
  F.innerHTML=`<h2>기본</h2><label>이름<input data-k="title" maxlength="40" value="${h(m.title)}"></label><label>한 줄 설명<input data-k="summary" maxlength="80" value="${h(m.summary||'')}"></label><label>카테고리<input data-k="category" maxlength="30" value="${h(m.category)}"></label><label>스타일<select data-k="style">${db.styles.map(s=>`<option ${s===m.style?'selected':''}>${h(s)}</option>`).join('')}</select><small>디자인 코드는 검수를 거친 스타일 중에서 고릅니다.</small></label>
  <label>추천 업종</label><div class="chips">${industries.map(p=>`<button type="button" data-ind="${p.id}" aria-pressed="${!!m.industries?.includes(p.id)}">${h(p.label)}</button>`).join('')}</div>
  ${img('PC 썸네일',m.thumbs?.pc,'thumb.pc')}${img('모바일 썸네일',m.thumbs?.mobile,'thumb.mobile')}
  <label>기본 대표색<input type="color" data-t="accent" value="${pkg.defaults.theme?.accent||'#ff4a1c'}" style="width:64px;height:44px;display:block"></label><label>기본 글꼴<select data-t="font">${Object.entries(FONTS).map(([k,f])=>`<option value="${k}" ${k===(pkg.defaults.theme?.font||'plex')?'selected':''}>${f.label}</option>`).join('')}</select></label><label class="tog"><input type="checkbox" data-t="motion" ${pkg.defaults.theme?.motion!==false?'checked':''}> 움직임 효과 기본으로 켜기</label>
  <label>필수 입력 항목</label><div class="chips">${Object.entries(INFO).map(([k,f])=>`<button type="button" data-req="${k}" aria-pressed="${!!m.required?.includes(k)}" ${f.must?'disabled':''}>${f.label}</button>`).join('')}</div>
  <hr class="sep"><h2>섹션과 고객 권한</h2><p class="hint">끄면 고객 편집기에서 그 기능이 보이지 않습니다.</p>${S.map((s,i)=>{const b=blocks[s.type];return `<details class="item" data-sid="${h(s.id)}" ${open===s.id?'open':''}><summary><span>${i+1}. ${h(b.label)}${s.hide?' · 숨김':''}</span><button type="button" data-mv="${i}.-1" ${i?'':'disabled'} aria-label="위로">↑</button><button type="button" data-mv="${i}.1" ${i<S.length-1?'':'disabled'} aria-label="아래로">↓</button></summary><div class="in"><label>모양<select data-sv="${i}">${looks(m.style,s.type).map(v=>`<option ${v===s.variant?'selected':''}>${v}</option>`).join('')}</select></label><label class="tog"><input type="checkbox" data-sh="${i}" ${s.hide?'':'checked'}> 처음부터 보이기</label><div class="chips">${PERM.map(([k,l])=>`<button type="button" data-pm="${h(s.id)}.${k}" aria-pressed="${perm(s.id,k)}">${l}</button>`).join('')}</div>${Object.entries(b.fields).map(([k,f])=>{const v=s.d?.[k];if(f.type==='image')return `<label>${f.label}<select data-im="${i}.${k}"><option value="">없음</option>${PLACES.map(p=>`<option value="${p}" ${v===p?'selected':''}>${PLACE[p]}</option>`).join('')}${v&&typeof v==='object'?'<option value="own" selected>올린 사진</option>':''}</select></label>${img('사진 올리기',typeof v==='object'?v?.src:'',`sec.${i}.${k}`)}`;if(f.type==='link')return `<label>${f.label} 문구<input data-ll="${i}.${k}" maxlength="16" value="${h(v?.label||'')}"></label><label>${f.label} 연결<select data-lt="${i}.${k}">${[...Object.entries(ACTIONS),...S.filter(x=>x.type!=='hero').map(x=>['#'+x.id,blocks[x.type].label+' 섹션으로 이동'])].map(([a,l])=>`<option value="${a}" ${v?.to===a?'selected':''}>${h(l)}</option>`).join('')}</select></label>`;if(f.type==='url')return '';return `<label>${f.label} <small>최대 ${f.max}자</small><textarea rows="2" data-tx="${i}.${k}" maxlength="${f.max+40}">${h(v||'')}</textarea></label>`}).join('')}${b.once&&s.type==='hero'?'':`<div class="acts"><button type="button" class="bad" data-rm="${i}">섹션 빼기</button></div>`}</div></details>`}).join('')}
  <div class="acts"><select data-add style="width:auto;margin:0"><option value="">섹션 추가</option>${Object.entries(blocks).filter(([k,b])=>looks(m.style,k).length&&!(b.once&&S.some(s=>s.type===k))).map(([k,b])=>`<option value="${k}">${b.label}</option>`).join('')}</select></div>
  <p class="hint" style="margin-top:14px">문구에 {shop}, {label}, {action}, {items}, {cHeadline} 같은 자리표시를 쓰면 업체와 업종에 맞게 바뀝니다. 조사는 {shop|이}처럼 적습니다.</p>
  <hr class="sep"><details><summary>이미지 규격과 전체 데이터 (JSON)</summary><textarea id="raw" rows="18" spellcheck="false" style="font:13px/1.5 monospace">${h(JSON.stringify(pkg,null,1))}</textarea><div class="acts"><button type="button" data-raw>이 내용으로 바꾸기</button></div></details>`
  scrollTo(0,y)
 }
 F.addEventListener('toggle',e=>{if(e.target.dataset?.sid)open=e.target.open?e.target.dataset.sid:open===e.target.dataset.sid?null:open},true)
 const S=()=>pkg.defaults.sections,sd=i=>S()[i].d??={}
 F.oninput=e=>{const t=e.target,D=t.dataset;if(D.k&&t.tagName==='INPUT'){M()[D.k]=t.value;touch()}if(D.tx){const [i,k]=D.tx.split('.');if(t.value.trim())sd(i)[k]=t.value;else delete sd(i)[k];touch()}if(D.ll){const [i,k]=D.ll.split('.');if(t.value.trim())sd(i)[k]={label:t.value,to:sd(i)[k]?.to||'inquiry'};else delete sd(i)[k];touch()}}
 F.onchange=async e=>{
  const t=e.target,D=t.dataset
  if(D.k&&t.tagName==='SELECT'){M()[D.k]=t.value;touch()}
  if(D.t){(pkg.defaults.theme??={})[D.t]=D.t==='motion'?t.checked:t.value;touch()}
  if(D.sv!==undefined){S()[D.sv].variant=t.value;touch()}
  if(D.sh!==undefined){if(t.checked)delete S()[D.sh].hide;else S()[D.sh].hide=true;touch(true)}
  if(D.im){const [i,k]=D.im.split('.');if(t.value==='own')return;if(t.value)sd(i)[k]=t.value;else delete sd(i)[k];touch(true)}
  if(D.lt){const [i,k]=D.lt.split('.');if(sd(i)[k])sd(i)[k].to=t.value;touch()}
  if('add' in D&&t.value){const k=t.value;let n=2,id=k;while(S().some(s=>s.id===id))id=k+n++;S().splice(Math.max(1,S().length-1),0,{id,type:k,variant:looks(M().style,k)[0],d:blocks[k].fields.title?{title:blocks[k].label}:{}});open=id;touch(true)}
  if(D.up&&t.files[0]){try{toast('사진을 처리하고 있습니다.');const {value}=await addPhoto(t.files[0],{},'original'),p=D.up.split('.');if(p[0]==='thumb')(M().thumbs??={})[p[1]]=value.src;else sd(p[1])[p[2]]=value;touch(true);toast('사진을 넣었습니다.')}catch(x){toast(x.message)}}
 }
 F.onclick=e=>{
  const t=e.target.closest('button');if(!t)return;const D=t.dataset
  if(D.ind){const L=M().industries??=[];M().industries=L.includes(D.ind)?L.filter(x=>x!==D.ind):[...L,D.ind];touch(true)}
  if(D.req){const L=M().required??=[];M().required=L.includes(D.req)?L.filter(x=>x!==D.req):[...L,D.req];touch(true)}
  if(D.pm){const [sid,k]=D.pm.split('.'),o=(pkg.schema.sections??={})[sid]??={};if(o[k]===false)delete o[k];else o[k]=false;touch(true)}
  if(D.mv){e.preventDefault();const [i,n]=D.mv.split('.').map(Number),X=S();X.splice(i+n,0,...X.splice(i,1));touch(true)}
  if(D.rm){const [x]=S().splice(+D.rm,1);pkg.defaults.menu=(pkg.defaults.menu||[]).filter(m=>m.to!==x.id);delete pkg.schema.sections?.[x.id];touch(true)}
  if('raw' in D){try{const p=JSON.parse($('#raw').value);validatePackage(p,{styles:db.styles});if(p.manifest.id!==id)throw Error('견본 ID는 바꿀 수 없습니다.');pkg=p;touch(true);toast('반영했습니다.')}catch(x){toast(x.message)}}
 }
 const save=async()=>{await api('tpl.save',{pkg});dirty=false;$('.st').textContent='저장됨'}
 app.onclick=async e=>{const t=e.target.closest('.bar button');if(!t||t.closest('dialog'))return;try{if('v' in t.dataset)view(pkg);if('save' in t.dataset){await save();toast('임시 저장했습니다. 고객에게는 아직 보이지 않습니다.')}if('rel' in t.dataset){if(!await ask('저장하고 배포할까요?','새로 만드는 홈페이지부터 적용됩니다. 이미 만든 고객 홈페이지는 그대로입니다.','배포'))return;await save();await api('tpl.release',{id});toast('배포했습니다.');location.hash='#/'}}catch(x){toast(x.message)}}
 $('#pi').onchange=e=>{ind=e.target.value;show()}
 onbeforeunload=()=>dirty?'':undefined;form();show()
}
addEventListener('hashchange',()=>{onbeforeunload=null;route()});route()
