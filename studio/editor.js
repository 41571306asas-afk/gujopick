const previews=new WeakMap(),adjustments=new WeakMap(),photoRuns=new WeakMap()
function studioProfile(f,b,o,strict){
 const treatment={...o?.profile?.treatment,...adjustments.get(f)}
 for(const k of slots)if(b['remove'+k]&&!f.elements[k].files.length)delete treatment[k]
 const kit=kitSpec(f)
 return business({...b,treatment,kit,design:kit?kitSnapshot(f):undefined},strict)
}
function editor(o){
 const p=o?.profile||{},editing=!!o,labels=['로고','대표 · 상품 1','상품 2','상품 3','상품 4','상품 5','매장','담당자 1','담당자 2','담당자 3']
 return '<details class="builder"><summary>'+(editing?'홈페이지 직접 수정':'홈페이지 직접 만들기 · 1시간 무료')+'</summary><p>어떤 시안을 고르든, 내 회사에 맞게. 디자인과 업종은 따로 선택하세요.</p><form data-action="'+(editing?'selfEdit':'selfPublish')+'"><div class="editorGrid"><div><label>01　디자인 선택<select name="template">'+styles.map(([key,name,category],i)=>enabled.includes(key)&&(!db.available||db.available.includes(key)||p.template===key)?'<option value="'+key+'" '+(key===(p.template||'hair')?'selected':'')+'>'+(i+1)+'. '+h(name)+' · '+h(category)+'</option>':'').join('')+kitChoices(p)+'</select></label>'+kitToolbar()+'<label>배경색 · 비우면 견본 기본색<input name="background" placeholder="#ffffff" pattern="#[a-fA-F0-9]{6}" maxlength="7" value="'+h(p.background||'')+'"></label><input type="color" data-background aria-label="배경색 고르기" value="'+h(p.background||'#ffffff')+'" style="height:44px"><small>영상과 사진 배경은 원본을 유지합니다.</small><label data-media hidden>자동차 영상과 3D 연출<select name="mediaMode"><option value="auto">업종에 따라 선택</option><option value="original" '+(p.mediaMode==='original'?'selected':'')+'>견본 차량 연출 사용 · 예시 표시</option><option value="company" '+(p.mediaMode==='company'?'selected':'')+'>내 상품 연출</option></select></label><p data-shop-note hidden>의류 견본의 주문은 체험용입니다. 상품은 한 줄에 상품명 | 가격(숫자) | 설명 | 분류 순서로 입력하세요. 사진과 상품을 생략하면 예시가 보입니다.</p><h3>02　업체 정보</h3><small>상호명·사업자번호는 최초 게시 후 고정됩니다. 이 화면의 모든 입력값은 공개됩니다.</small>'+
 bizFields.map(([k,label,len],i)=>'<label>'+label+(i<5?' *':'')+(['intro','items','team','highlights'].includes(k)?'<textarea name="'+k+'" maxlength="'+len+'">'+h(p[k])+'</textarea>':'<input maxlength="'+len+'" name="'+k+'" value="'+h(p[k])+'" '+(editing&&['registration','shop'].includes(k)?'readonly ':'')+(i<5?'required':'')+'>')+'</label>').join('')+
 '<h3>03　사진 배치</h3><p>상품 사진은 단색 배경을 자동으로 지우고 색감과 밝기를 보정합니다. 경계가 불분명하면 배경을 유지합니다. 게시 후 원본으로 되돌리려면 사진을 다시 올려주세요.</p><small>직접 사용할 권리가 있는 사진만 선택하세요. 빈 칸은 등록한 상품 사진을 순서대로 재사용합니다.</small>'+
 slots.map((k,i)=>'<label>'+labels[i]+'<input type="file" name="'+k+'" accept="image/jpeg,image/png,image/webp"></label>'+(i>=1&&i<=5?'<select aria-label="'+labels[i]+' 처리 방식" data-adjust="'+k+'"><option value="auto">자동 보정 · 배경 분리</option><option value="tone">보정만 적용</option><option value="original">원본 구도와 색 유지</option></select><small data-note="'+k+'" role="status"></small>':'')+(o?.images[k]?'<label><input type="checkbox" name="remove'+k+'"> 현재 사진 삭제</label>':'')).join('')+
 '</div><div class="stickyPreview"><strong>실시간 미리보기</strong><small data-motion></small><iframe sandbox="allow-scripts" title="선택한 원본 시안"></iframe><button type="button" data-expand="1">크게 보기</button><p data-error role="alert"></p></div></div>'+
 consent('업체 정보와 사진을 인터넷에 공개하며 게시 권한이 있습니다.')+'<p>사업자번호당 최초 1시간 무료 · 입금 확인 후 정식 운영 · 제작비 99,000원 · 자동 결제 없음</p><button type="submit">'+(editing?'변경 내용 게시':'무료 홈페이지 게시')+'</button></form></details>'
}
function projectSite(o,a){
 let x=work({...o,draft:null,design:null,delivered:null},a)
 if(o.status==='취소됨')return ''
 const url=o.publicKey?'/site/'+o.publicKey:'/api/projects?trial='+o.trial.key
 if(o.paid)x+='<p>정식 운영 · '+go(url,'홈페이지 열기')+'</p>'
 x+='<input aria-label="공유 주소" readonly value="'+h(location.origin+url)+'">'
 if(o.site)x+=a?'':'<p><a href="/maker.html#/edit/'+h(o.site)+'">홈페이지 수정하기 →</a></p>'
 else if(!a&&o.design)x+=editor(o)
 if(o.paid){
  if(o.custom)x+='<p>'+h(o.custom.host)+' · '+(o.custom.active?'연결됨':'소유 확인 대기')+'</p>'
  if(!o.custom?.active){
   if(!a)x+=fold('내 도메인 연결',form('requestDomain','연결 신청',text('domain','이미 소유한 도메인',o.custom?.host||'')+'<small>도메인 구매는 포함되지 않습니다.</small>'))
   if(o.custom)x+='<p>DNS TXT 레코드 · _gujopick.'+h(o.custom.host)+'<br>값 · '+h(o.custom.token)+'</p>'+(a?'':form('verifyDomain','소유 확인 및 연결','<small>테스트에서는 실제 DNS를 변경하지 않습니다.</small>'))
  }
 }
 return x
}
function ownerOfForm(f){return db.rows[f.closest('article')?.dataset.i]}
function paint(f){
 const o=ownerOfForm(f),b=Object.fromEntries(new FormData(f)),pics={}
 const state=previews.get(f)||{}
 f.querySelector('[data-motion]').textContent=kitSpec(f)?'':Object.keys(state).length||o?.images?.cover?'등록한 제품 사진에 맞춰 색상과 움직임을 적용합니다.':b.template==='dealer-3d'?'3D 전시관에 업종별 모형과 등록 사진을 배치합니다.':['detailing','supercar','bike','cinematic'].includes(b.template)?'업종별 모형과 등록 사진으로 영상을 만듭니다. 모형은 실물과 다를 수 있습니다.':''
 for(const k of slots){
  if(state[k])pics[k]=state[k]
  else if(!b['remove'+k]&&o?.images[k])pics[k]='/api/projects?trial='+o.trial.key+'&asset='+k
 }
 const profile=studioProfile(f,b,o,false)
 const page=businessPage(profile,pics,'',!o?.paid)
 f.querySelector('iframe').srcdoc=profile.kit?page.replace('</body>',()=>`<script>document.onclick=e=>{e.preventDefault();parent.postMessage({kitEdit:e.target.closest('[data-edit]')?.dataset.edit},'*')}</script></body>`):page
}
async function readPicture(input){
 const f=input.form,k=input.name,file=input.files[0]
 const state=previews.get(f)||{};previews.set(f,state);delete state[k]
 const error=f.querySelector('[data-error]'),note=f.querySelector('[data-note="'+k+'"]')
 const info=adjustments.get(f)||{};adjustments.set(f,info);delete info[k]
 const run={};photoRuns.set(input,run)
 error.textContent=''
 if(note)note.textContent=file?'처리 중…':''
 try{
  if(file){
   const mode=f.querySelector('[data-adjust="'+k+'"]')?.value||(k==='logo'?'logo':'original')
   const {src,color,cut}=await studioPhoto(file,mode)
   if(run!==photoRuns.get(input))return
   state[k]=src;info[k]={color,cut}
   if(note)note.textContent=mode==='original'?'원본 색 유지':cut?'배경 분리 · 보정 완료':'배경 유지 · 보정 완료'
  }
 }catch(e){if(run!==photoRuns.get(input))return;input.value='';error.textContent=e.message;if(note)note.textContent=''}
 paint(f)
}
async function selfPayload(f,b,o){
 const profile=studioProfile(f,b,o,true),images={...o?.images},data=previews.get(f)||{}
 for(const k of slots){
  if(b['remove'+k])delete images[k]
  if(!f.elements[k].files.length)continue
  if(!data[k])throw Error('사진을 처리하고 있어요. 잠시 후 다시 시도하세요.')
  const response=await fetch('/api/studio',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'file',src:data[k]})})
  const result=await response.json()
  if(!response.ok||!result.key)throw Error(result.error||'사진 업로드 실패')
  images[k]=result.key
 }
 return {profile,images,consent:b.consent}
}
root.addEventListener('toggle',e=>{if(e.target.matches('.builder[open]')){const f=e.target.querySelector('form');kitRecord(f,false);paint(f)}},true)
root.addEventListener('input',e=>{
 const f=e.target.closest('.builder form')
 if(!f)return
 if(e.target.type==='file')return
 if(e.target.hasAttribute('data-background'))f.elements.background.value=e.target.value
 if(e.target.name==='background'&&/^#[a-f0-9]{6}$/i.test(e.target.value))f.querySelector('[data-background]').value=e.target.value
 if(e.target.name==='template'){
  const p=ownerOfForm(f)?.profile
  kitControls(f,p?.template===f.elements.template.value?p.design:null)
 }
 kitRecord(f)
 clearTimeout(f.paintTimer);f.paintTimer=setTimeout(()=>paint(f),300)
})
root.addEventListener('change',e=>{if(e.target.matches('.builder input[type=file]'))readPicture(e.target);if(e.target.dataset.adjust)readPicture(e.target.form.elements[e.target.dataset.adjust])})
root.addEventListener('click',e=>{
 if(e.target.dataset.expand){
  const f=e.target.form;paint(f)
  sheet.innerHTML='<button type="button">닫기</button> <button type="button" data-width="390">모바일</button> <button type="button" data-width="1440">PC</button><div style="overflow:auto"><iframe sandbox="allow-scripts" title="크게 보기" style="display:block;width:100%;height:75vh;border:0;margin:auto"></iframe></div>'
  sheet.style.maxWidth='95vw'
  sheet.addEventListener('close',()=>sheet.style.removeProperty('max-width'),{once:true})
  for(const btn of sheet.querySelectorAll('[data-width]'))btn.onclick=()=>{sheet.querySelector('iframe').style.width=btn.dataset.width+'px'}
  sheet.querySelector('button').onclick=()=>sheet.close()
  sheet.querySelector('iframe').srcdoc=f.querySelector('iframe').srcdoc.replace(/<script>document.onclick=e=>.*?<\/script>/,'')
  sheet.showModal()
 }
})

const kitLab=!!document.querySelector('[data-kit-lab]'),kitHistory=new WeakMap()
function kitAvailable(p){
 const rows=(db.catalog||[]).filter(r=>r.status==='live')
 if(p.kit&&!rows.some(r=>r.key===p.template))rows.push({spec:p.kit,key:p.template})
 return rows
}
function kitChoices(p){
 return kitAvailable(p).map(r=>'<option value="'+h(r.key)+'" '+(p.template===r.key?'selected':'')+'>'+h(r.spec.name+' · '+r.spec.category+' v'+r.key.split('@')[1])+'</option>').join('')
}
const kitBtn=(op,label)=>'<button type="button" data-kit="'+op+'">'+label+'</button> '
function kitToolbar(){
 return '<div class="kitBar">'+kitBtn('undo','실행 취소')+kitBtn('redo','다시 실행')+kitBtn('restore','임시본 열기')+kitBtn('reset','초기화')+'<small data-saved>이 탭에 입력 문구와 디자인 임시 저장 · 사진 제외</small><div data-options></div></div>'
}
function kitKey(f){return 'gp:kit1:'+db.email+':'+(ownerOfForm(f)?.receipt||'new')}
function kitSpec(f){return kitAvailable(ownerOfForm(f)?.profile||{}).find(r=>r.key===f.elements.template.value)?.spec}
function kitControls(f,design){
 lineEditor(f)
 f.querySelector('[data-media]').hidden=!['supercar','detailing'].includes(f.elements.template.value)
 f.querySelector('[data-shop-note]').hidden=!Object.hasOwn(wearKeys,f.elements.template.value)
 const k=kitSpec(f),box=f.querySelector('[data-options]')
 box.innerHTML=''
 if(!k)return
 const d=kitDesign(k,design)
 const select=(name,title,choices)=>'<label>'+title+'<select name="'+name+'">'+Object.entries(choices).map(([v,t])=>'<option value="'+v+'" '+(d[name]===v?'selected':'')+'>'+t+'</option>').join('')+'</select></label>'
 box.innerHTML='<h3>디자인 설정</h3><small>미리보기에서 문구나 사진을 누르면 해당 항목으로 이동합니다.</small><label>강조색<input type="color" style="height:46px" name="color" value="'+d.color+'"></label>'+select('font','글꼴',{sans:'고딕',serif:'명조'})+select('motion','등장 효과',{rise:'위로',zoom:'확대',none:'없음'})+'<label>버튼 문구<input name="button" maxlength="24" placeholder="업종에 맞춰 자동 설정" value="'+h(d.button)+'"></label>'+select('link','연결할 곳 · 미입력 시 전화',{phone:'전화',place:'플레이스',kakao:'카카오톡',instagram:'인스타그램'})+'<input type="hidden" name="sections" value="'+d.sections.join(',')+'"><h3>화면 순서</h3><small>자료가 없는 영역은 자동으로 숨겨집니다.</small>'+[...d.sections,...Object.keys(kitNames).filter(t=>!d.sections.includes(t))].map(t=>{
 const i=d.sections.indexOf(t)
 return '<div class="kitRow"><strong>'+kitNames[t]+'</strong>'+(k.locked.includes(t)?'고정':i<0?kitBtn('add-'+t,'추가'):(i>1?kitBtn('up-'+t,'↑'):'')+(i<d.sections.length-2?kitBtn('down-'+t,'↓'):'')+kitBtn('hide-'+t,'숨기기'))+'</div>'
 }).join('')
}
function kitValues(f){
 return Object.fromEntries([...new FormData(f)].filter(([k,v])=>typeof v==='string'&&k!=='consent'&&!k.startsWith('remove')))
}
function kitSnapshot(f){
 const b=kitValues(f)
 if(b.sections)b.sections=b.sections.split(',')
 return b
}
function kitRecord(f,save=true){
 let state=kitHistory.get(f)
 if(!state){
  const p=ownerOfForm(f)?.profile
  kitControls(f,p?.template===f.elements.template.value?p.design:null)
  state={past:[],future:[],start:kitSnapshot(f)}
  kitHistory.set(f,state)
 }
 const curr=kitSnapshot(f)
 if(JSON.stringify(state.curr)===JSON.stringify(curr))return
 if(state.curr){state.past.push(state.curr);state.past=state.past.slice(-40);state.future=[]}
 state.curr=curr
 if(save)kitSave(f,curr)
}
function kitSave(f,data){
 const notice=f.querySelector('[data-saved]')
 try{sessionStorage.setItem(kitKey(f),JSON.stringify(data));notice.textContent='이 탭에 임시 저장됨 · 사진 제외'}catch{notice.textContent='임시 저장 불가 · 탭을 닫지 마세요.'}
}
function kitApply(f,data){
 if(!data||![...f.elements.template.options].some(o=>o.value===data.template))throw Error('복구할 임시본 또는 견본이 없습니다.')
 f.elements.template.value=data.template
 f.elements.mediaMode.value=data.mediaMode||'auto'
 f.elements.background.value=data.background||''
 f.querySelector('[data-background]').value=data.background||'#ffffff'
 kitControls(f,data)
 for(const [key] of bizFields)if(!f.elements[key].readOnly)f.elements[key].value=data[key]||''
 paint(f)
}
root.addEventListener('click',e=>{
 const op=e.target.dataset.kit,f=e.target.form
 if(!op||!f)return
 const state=kitHistory.get(f)
 try{
 if(op==='undo'||op==='redo'){
  const [from,to]=op==='undo'?[state.past,state.future]:[state.future,state.past]
  if(!from.length)return
  to.push(state.curr);state.curr=from.pop();kitApply(f,state.curr);kitSave(f,state.curr);return
 }
 if(op==='restore'||op==='reset')kitApply(f,op==='restore'?JSON.parse(sessionStorage.getItem(kitKey(f))):state.start)
 else{
  const [act,key]=op.split('-'),d=kitSnapshot(f),arr=d.sections,i=arr.indexOf(key)
  if(act==='add')arr.splice(-1,0,key)
  else if(act==='hide')arr.splice(i,1)
  else arr.splice(i+(act==='up'?-1:1),0,...arr.splice(i,1))
  kitControls(f,d);paint(f)
 }
 kitRecord(f)
 }catch(err){f.querySelector('[data-error]').textContent=err.message}
})
window.addEventListener('message',e=>{
 const key=e.data?.kitEdit
 if(![...bizFields.map(x=>x[0]),...slots,'button'].includes(key))return
 for(const frame of root.querySelectorAll('.builder iframe'))if(frame.contentWindow===e.source){
  const input=frame.closest('form').elements[key]
  input?.focus();input?.scrollIntoView({block:'center'})
 }
})
function kitManager(){
 return '<details id="catalog"><summary>견본 관리 · '+db.catalog.length+'개 버전</summary><p>JSON을 검토한 뒤 초안으로 저장하세요. 고객에게는 공개한 버전만 보입니다.</p><label>견본 불러오기<input type="file" accept=".json" id="kitFile"></label><textarea id="kitCode" aria-label="견본 JSON" rows="12">'+h(JSON.stringify(kitExample,null,2))+'</textarea><label>정렬 순서<input id="kitRank" type="number" min="0" max="9999" value="100"></label><label>미리볼 업종<input id="kitIndustry" value="카페"></label>'+kitBtn('preview','검사 및 미리보기')+kitBtn('save','새 버전 저장')+kitBtn('export','JSON 내려받기')+'<p id="kitNotice" role="status"></p><iframe hidden sandbox title="등록 미리보기" style="width:100%;height:450px;border:0"></iframe>'+db.catalog.map(r=>'<div data-rev="'+h(r.key)+'"><h3>'+h(r.spec.name+' · '+r.key+' · '+({draft:'초안',live:'공개',hidden:'숨김',archived:'보관'})[r.status]+' · 순서 '+r.rank)+'</h3>'+[['open','불러오기'],['clone','복제'],['live','공개'],['hidden','숨기기'],['archived','보관'],['rank','위 순서 적용']].map(x=>kitBtn(...x)).join('')+'</div>').join('')+'</details>'
}
root.addEventListener('change',async e=>{
 if(e.target.id!=='kitFile')return
 try{const file=e.target.files[0];if(!file||file.size>16384)throw Error('16KB 이하 JSON 파일을 선택하세요.')
 $('#kitCode').value=JSON.stringify(kitParse(JSON.parse(await file.text())),null,2);$('#kitNotice').textContent='규격 검사 통과'}catch(err){$('#kitNotice').textContent=err.message}
})
root.addEventListener('click',async e=>{
 const mode=e.target.dataset.kit
 if(!mode||!e.target.closest('#catalog')||busy)return
 try{
 const row=db.catalog.find(r=>r.key===e.target.closest('[data-rev]')?.dataset.rev)
 const spec=row?{...row.spec}:kitParse(JSON.parse($('#kitCode').value))
 if(mode==='clone'||mode==='open'){
  if(mode==='clone')spec.id=spec.id.slice(0,30)+'-'+crypto.randomUUID().slice(0,6)
  $('#kitCode').value=JSON.stringify(spec,null,2);$('#kitRank').value=row.rank
  $('#kitCode').focus();return
 }
 if(mode==='export'){
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(spec,null,2)],{type:'application/json'}));a.download=spec.id+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);return
 }
 if(mode==='preview'){
  const frame=$('#catalog iframe');frame.hidden=false;frame.srcdoc=kitSample(spec,$('#kitIndustry').value)
  $('#kitNotice').textContent='규격 검사 통과 · 예시 데이터';return
 }
 const latest=db.catalog.filter(r=>r.spec.id===spec.id).sort((a,b)=>b.rev-a.rev)[0]
 if(!confirm(spec.name+' · '+e.target.textContent+' 진행할까요?'))return
 busy=true
 await api({action:'catalog',token:crypto.randomUUID(),spec,mode,base:latest?.rev||0,stamp:latest?.stamp||0,key:row?.key,rank:Number($('#kitRank').value)})
 await load();$('#catalog').open=true;$('#kitNotice').textContent='저장 완료'
 }catch(err){($('#kitNotice')||msg).textContent=err.message}finally{busy=false}
})
function kitSample(spec,industry){
 return businessPage(business({template:'kit-'+spec.id+'@1',kit:spec,shop:'샘플 스튜디오',industry,tagline:industry+' 상담',items:'첫 번째 항목\n두 번째 항목',intro:'고객이 입력한 소개가 이곳에 표시됩니다.'},false),{cover:'/assets/cafe-main-nq5npgc7.jpg'})
}
function kitDemo(){
 db={email:'preview-demo',rows:[],catalog:[],admin:false}
 root.innerHTML='<section><h2>구조픽 · 견본 실습</h2><p>테스트 전용 · 게시 및 서버 저장 없음. 실제 개인정보는 입력하지 마세요.</p><label>견본 JSON 교체<input type="file" accept=".json" id="labFile"></label><div id="labBuilder"></div></section>'
 function show(spec){
  const key='kit-'+spec.id+'@1'
  db.catalog=[{key,spec,status:'live'}]
  $('#labBuilder').innerHTML=editor(null)
  const f=$('#labBuilder form')
  f.onsubmit=e=>{e.preventDefault();e.stopPropagation()}
  f.closest('details').querySelector('summary').textContent=spec.name+' · 미리보기 편집'
  f.querySelector('button[type=submit]').remove()
  f.querySelector('.editorGrid').nextElementSibling?.remove()
  const grid=f.querySelector('.editorGrid');f.replaceChildren(grid)
  for(const [k,v] of Object.entries({template:key,shop:'예시 상점',industry:'카페',tagline:'오늘은 조금 천천히',items:'필터 커피 | 오늘의 원두\n카페 라테 | 우유와 에스프레소',intro:'조용히 커피를 즐기는 동네 카페입니다.'}))f.elements[k].value=v
  previews.set(f,{cover:'/assets/cafe-main-nq5npgc7.jpg'})
  f.closest('details').open=true
 }
 show(kitExample)
 $('#labFile').onchange=async e=>{try{const file=e.target.files[0];if(file.size>16384)throw Error('16KB 이하 파일을 선택하세요.');show(kitParse(JSON.parse(await file.text())));msg.textContent=''}catch(err){msg.textContent=err.message}}
 $('#refresh').onclick=()=>location.reload()
}

// Keep older, line-based profiles editable without migrating existing orders.
function lineEditor(f){
 const area=f.elements.items,t=f.elements.template.value
 let panel=f.querySelector('[data-lines]')
 if(!panel){
  panel=document.createElement('details');panel.dataset.lines=''
  area.closest('label').after(panel)
 }
 const stay=/^pension-/.test(t)
 f.elements.highlights.closest('label').hidden=!['pension-01','pension-05','pension-09'].includes(t)
 const fields=t==='stay'?['숙소명','평일 1박','설명','금·토 1박','마감일 (YYYY-MM-DD, 쉼표 구분)']:
 t==='bike'?['모델','가격','설명','연식 (숫자)','주행거리 (km)','배기량 (cc)','냉간 시동, 앞 포크, 프레임, 타이어, 브레이크, 체인, 사고 기록, 외관 (쉼표 구분)']:
 stay?['객실명','평일 1박','설명','금·토 1박','기준 인원','최대 인원','초과 1인 1박']:
 Object.hasOwn(wearKeys,t)?['상품명','정가','설명','분류','사이즈 (쉼표 구분)','색상 (쉼표 구분)','할인율 %']:
 t==='dealer-3d'?['상품명','가격','설명','도장 색상','전시장 벽 색상 (#RRGGBB)','3D 모델 ID']:
 t==='car'?['차량명','가격 (원)','설명','차종','연식','주행거리','연료','엔진·미션·하체·외관·실내 점수 (쉼표 구분)']:null
 panel.hidden=!fields
 if(!fields)return
 const lines=area.value.split('\n')
 const row=(s,i)=>'<fieldset style="min-width:0"><legend>'+(stay&&i>=3?'추가 옵션 '+(i-2):'항목 '+(i+1))+'</legend>'+fields.map((key,j)=>'<label>'+key+'<input data-col="'+j+'" value="'+h(s.split('|')[j]?.trim()||'')+'"></label>').join('')+'<button type="button" data-minus>항목 삭제</button></fieldset>'
 panel.innerHTML='<summary>항목별로 편집하기</summary><small>'+(stay?'금요일과 토요일에 주말 요금을 적용합니다. 4번째 줄부터 추가 옵션 금액을 입력하세요.':t==='dealer-3d'?'블랙, 화이트, 티타늄, 실버, 레드, 오렌지, 그린, 블루를 지원합니다.':'선택 정보는 비워도 됩니다.')+'</small><div>'+lines.map(row).join('')+'</div><button type="button" data-more>항목 추가</button>'
 const box=panel.querySelector('div')
 const sync=()=>{
  const value=[...box.children].map(r=>[...r.querySelectorAll('input')].map(i=>i.value.replaceAll('|',' ').trim()).join(' | ').replace(/( \| )+$/,'')).join('\n')
  area.value=value
  area.setCustomValidity(value.length>area.maxLength?'전체 항목 길이를 줄여 주세요.':'')
 }
 panel.oninput=sync
 panel.onclick=e=>{
  if(e.target.matches('[data-more]'))box.insertAdjacentHTML('beforeend',row('',box.children.length))
  if(e.target.matches('[data-minus]')){e.target.closest('fieldset').remove();sync();lineEditor(f);kitRecord(f);paint(f)}
 }
}
root.addEventListener('input',e=>{
 if(e.target.matches('.builder textarea[name=items]')){e.target.setCustomValidity('');lineEditor(e.target.form)}
})
