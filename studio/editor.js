const previews=new WeakMap(),adjustments=new WeakMap(),photoRuns=new WeakMap()
function studioLinks(){
 document.addEventListener('click',e=>{
  const a=e.target.closest?.('a[href]')
  if(!a)return
  const url=a.getAttribute('href')
  if(!url.startsWith('#'))return
  e.preventDefault()
  if(url.startsWith('#/')){location.hash=url;return}
  const dest=document.getElementById(url.slice(1))
  if(dest)dest.scrollIntoView({behavior:'smooth'})
  else if(url==='#'||url==='#top')window.scrollTo(0,0)
 },true)
}
function studioProfile(f,b,o,strict){
 const treatment={...o?.profile?.treatment,...adjustments.get(f)}
 for(const k of slots)if(b['remove'+k]&&!f.elements[k].files.length)delete treatment[k]
 const source=o?.profile||f.gpSeed
 const same=source?.industry===b.industry
 return business({...b,treatment,sector:same?source.sector:'',action:same?source.action:'',background:source?.background},strict)
}
function editor(o){
 const p=o?.profile||{},editing=!!o,labels=['로고','대표 · 상품 1','상품 2','상품 3','상품 4','상품 5','매장','담당자 1','담당자 2','담당자 3']
 return '<details class="builder"><summary>'+(editing?'홈페이지 직접 수정':'홈페이지 직접 만들기 · 1시간 무료')+'</summary><p>어떤 시안을 고르든, 내 회사에 맞게. 디자인과 업종은 따로 선택하세요.</p><form data-action="'+(editing?'selfEdit':'selfPublish')+'"><div class="editorGrid"><div><label>01　디자인 선택<select name="template">'+styles.map(([key,name,category],i)=>enabled.includes(key)?'<option value="'+key+'" '+(key===(p.template||'hair')?'selected':'')+'>'+(i+1)+'. '+h(name)+' · '+h(category)+'</option>':'').join('')+'</select></label><h3>02　업체 정보</h3><small>상호명·사업자번호는 최초 게시 후 고정됩니다. 이 화면의 모든 입력값은 공개됩니다.</small>'+
 bizFields.map(([k,label,len],i)=>'<label>'+label+(i<5?' *':'')+(['intro','items','team'].includes(k)?'<textarea name="'+k+'" maxlength="'+len+'">'+h(p[k])+'</textarea>':'<input maxlength="'+len+'" name="'+k+'" value="'+h(p[k])+'" '+(editing&&['registration','shop'].includes(k)?'readonly ':'')+(i<5?'required':'')+'>')+'</label>').join('')+
 '<h3>03　사진 배치</h3><p>상품 사진은 단색 배경을 자동으로 지우고 색감과 밝기를 보정합니다. 경계가 불분명하면 배경을 유지합니다. 게시 후 원본으로 되돌리려면 사진을 다시 올려주세요.</p><small>직접 사용할 권리가 있는 사진만 선택하세요. 빈 칸은 등록한 상품 사진을 순서대로 재사용합니다.</small>'+
 slots.map((k,i)=>'<label>'+labels[i]+'<input type="file" name="'+k+'" accept="image/jpeg,image/png,image/webp"></label>'+(i>=1&&i<=5?'<select aria-label="'+labels[i]+' 처리 방식" data-adjust="'+k+'"><option value="auto">자동 보정 · 배경 분리</option><option value="tone">보정만 적용</option><option value="original">원본 구도와 색 유지</option></select><small data-note="'+k+'" role="status"></small>':'')+(o?.images[k]?'<label><input type="checkbox" name="remove'+k+'"> 현재 사진 삭제</label>':'')).join('')+
 '</div><div class="stickyPreview"><strong>실시간 미리보기</strong><small data-motion></small><iframe sandbox="allow-scripts" title="선택한 원본 시안"></iframe><button type="button" data-expand="1">PC · 모바일 크게 보기</button><p data-error role="alert"></p></div></div>'+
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
 f.querySelector('[data-motion]').textContent=Object.keys(state).length||o?.images?.cover?'등록한 제품 사진에 맞춰 색상과 움직임을 적용합니다.':b.template==='dealer-3d'?'3D 전시관에 업종별 모형과 등록 사진을 배치합니다.':['detailing','supercar','bike','cinematic'].includes(b.template)?'업종별 모형과 등록 사진으로 영상을 만듭니다. 모형은 실물과 다를 수 있습니다.':''
 for(const k of slots){
  if(state[k])pics[k]=state[k]
  else if(!b['remove'+k]&&o?.images[k])pics[k]='/api/projects?trial='+o.trial.key+'&asset='+k
 }
 f.querySelector('iframe').srcdoc=businessPage(studioProfile(f,b,o,false),pics,'',!o?.paid).replace('</head>',()=>'<script>('+studioLinks.toString()+')()</script></head>')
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
root.addEventListener('toggle',e=>{if(e.target.matches('.builder[open]'))paint(e.target.querySelector('form'))},true)
root.addEventListener('input',e=>{
 const f=e.target.closest('.builder form')
 if(!f)return
 if(e.target.type==='file')return
 clearTimeout(f.paintTimer);f.paintTimer=setTimeout(()=>paint(f),300)
})
root.addEventListener('change',e=>{if(e.target.matches('.builder input[type=file]'))readPicture(e.target);if(e.target.dataset.adjust)readPicture(e.target.form.elements[e.target.dataset.adjust])})
root.addEventListener('click',e=>{
 if(e.target.dataset.expand){
  const f=e.target.form;paint(f)
  sheet.classList.add('wideView')
  sheet.innerHTML='<div><button type="button" data-device="1366">PC</button><button type="button" data-device="390">모바일</button><button type="button" data-close>닫기</button></div><div class="stage"><iframe sandbox="allow-scripts" title="크게 보기"></iframe></div>'
  const stage=sheet.querySelector('.stage'),frame=stage.querySelector('iframe')
  let width=innerWidth<850?390:1366
  const fit=()=>{
   const scale=Math.min(1,stage.clientWidth/width)
   if(!scale)return
   Object.assign(frame.style,{width:width+'px',height:Math.ceil(stage.clientHeight/scale)+'px',transform:'scale('+scale+')',left:Math.max(0,(stage.clientWidth-width*scale)/2)+'px'})
   for(const b of sheet.querySelectorAll('[data-device]'))b.setAttribute('aria-pressed',String(+b.dataset.device===width))
  }
  for(const b of sheet.querySelectorAll('[data-device]'))b.onclick=()=>{width=+b.dataset.device;fit()}
  sheet.querySelector('[data-close]').onclick=()=>sheet.close()
  const ro=new ResizeObserver(fit)
  sheet.addEventListener('close',()=>{ro.disconnect();sheet.classList.remove('wideView');sheet.replaceChildren()},{once:true})
  sheet.showModal()
  ro.observe(stage);fit()
  frame.srcdoc=f.querySelector('iframe').srcdoc
 }
})
