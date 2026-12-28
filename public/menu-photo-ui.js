// Native handlers for the original photo layouts. User data is always assigned as text.
function menuView(view,msg=''){
 const root=document.createElement('div')
 root.id='menu-view'
 root.innerHTML=menuLayouts[view].replace('<main ','<div data-content ').replace('</main>','</div>')
 const one=s=>root.querySelector(s),all=s=>Array.from(root.querySelectorAll(s))
 const go=hash=>{if(location.hash===hash)render();else location.hash=hash;window.scrollTo(0,0)}
 const member=user&&user.role!=='guest'
 const nav={'홈':'#/','구조픽 포토':'#/','사진 변환':'#/studio','사진 올리고 변환하기':'#/studio','사진 변환 신청하기':'#/studio','요금제':'#/pricing','요금 보기':'#/pricing','사용법':'#/how','마이':'#/my'}
 let example=0
 for(const btn of all('button')){
  const t=btn.textContent.trim()
  if(nav[t])btn.onclick=()=>go(nav[t])
  else if(t==='로그인'&&btn.closest('header')){
   if(member)btn.textContent='마이페이지'
   btn.onclick=()=>{if(!member)returnTo=location.hash==='#/studio'?'#/studio':'#/my';go(member?'#/my':'#/auth')}
   if(member&&user.role==='owner'){const adminBtn=btn.cloneNode();adminBtn.textContent='관리자';adminBtn.onclick=()=>go('#/admin');btn.after(adminBtn)}
  }else if(t==='이 변환으로 신청하기'){
   const feature=FEATURES[example++];btn.dataset.preset=feature.id;btn.onclick=()=>preset(feature.id)
  }else if(THEMES.includes(t)&&view==='home')btn.onclick=()=>presetTheme(t)
  else if(t.endsWith('충전 신청')){
   const plan=PLANS.find(p=>t===p.name+' 충전 신청')
   if(plan){btn.disabled=false;btn.onclick=()=>buyPlan(plan.id)}
  }
 }
 for(const input of all('.ba-slider')){
  input.oninput=()=>{
   const holder=input.parentElement
   for(const layer of holder.querySelectorAll('[style*="clip-path"]'))layer.style.clipPath=layer.tagName==='IMG'?'inset(0 '+(100-input.value)+'% 0 0)':'inset(0 0 0 '+input.value+'%)'
   holder.querySelector('[style*="left:"]').style.left=input.value+'%'
  }
 }
 if(view==='plans'&&member){const hint=all('p').find(p=>p.textContent.includes('충전하려면'));if(hint)hint.textContent='보유 크레딧 '+credits()+'장'}
 if(view==='studio')bindStudio(root,one,all,member)
 if(view==='login'||view==='join')bindPhotoAuth(root,one,all,view)
 if(msg){const notice=document.createElement('div');notice.innerHTML=msg;one('[data-content]').prepend(notice)}
 const theme=document.createElement('style');theme.textContent=menuStyle
 root.prepend(theme)
 app.replaceChildren(root)
 if(location.hash==='#/how')requestAnimationFrame(()=>one('#how')?.scrollIntoView())
}
function bindPhotoAuth(root,one,all,view){
 const tabs=all('[role=tab]')
 tabs.forEach((b,i)=>b.onclick=()=>render('',i?'join':'login'))
 const fields=all('[data-content] input')
 fields.forEach((f,i)=>f.name=['email','password','shopName','phone'][i])
 fields[0].type='email';fields[0].required=true;fields[0].autocomplete='email'
 const submit=all('[data-content] button').at(-1)
 const form=document.createElement('form')
 const block=fields[0].closest('label').parentElement
 block.before(form);form.append(block,submit)
 submit.disabled=false;submit.type='submit'
 form.onsubmit=e=>{e.preventDefault();doAuth(e,view)}
 if(db.test)form.insertAdjacentHTML('afterbegin','<p>시험 전용 · 실제 개인정보를 입력하지 마세요.</p>')
}
function bindStudio(root,one,all,member){
 const file=one('input[type=file]'),drop=file.nextElementSibling
 file.onchange=()=>addPhotos(file);drop.onclick=()=>file.click()
 drop.ondragover=e=>e.preventDefault()
 drop.ondrop=e=>{e.preventDefault();if(e.dataTransfer.files.length)addPhotos({files:e.dataTransfer.files})}
 one('section h2 span:last-child').textContent=photos.length+'/10장'
 const strip=document.createElement('div');strip.className='menu-photos';drop.after(strip)
 photos.forEach((item,i)=>{
  const tile=document.createElement('div')
  tile.innerHTML='<img alt="업로드한 사진"><button type="button" data-remove aria-label="사진 삭제">×</button><input maxlength="100" aria-label="메뉴명" placeholder="메뉴명 (선택)">'
  tile.firstChild.src=item.dataUrl;tile.children[1].onclick=()=>delPhoto(i)
  tile.lastChild.value=item.menu;tile.lastChild.oninput=e=>item.menu=e.target.value
  strip.append(tile)
 })
 const ids=['bg','cutout','bright','props','text','poster','upscale']
 const buttons=all('section[aria-label="변환 옵션"] button[aria-pressed]').slice(0,7)
 buttons.forEach((b,i)=>{
  const id=ids[i];b.dataset.opt=id;b.setAttribute('aria-pressed',String(opts.has(id)))
  if(!opts.has(id)){b.className='relative rounded-3xl p-4 text-left transition bg-[#f9fafb] ring-1 ring-black/5 hover:ring-[#d1d6db]';b.querySelector('span.absolute')?.remove()}
  b.onclick=()=>toggleOpt(id)
 })
 const boxes=buttons[0].parentElement.nextElementSibling
 Array.from(boxes.children).forEach((el,i)=>{el.hidden=!opts.has(ids[i])})
 for(const b of boxes.querySelectorAll('button')){
  const t=b.textContent.trim(),bg=THEMES.includes(t),active=t===(bg?theme:ratio)
  b.setAttribute('aria-pressed',String(active))
  b.className='rounded-full px-4 py-2.5 text-sm font-bold transition '+(active?'bg-[#191f28] text-white':'bg-white text-[#4e5968] ring-1 ring-[#e5e8eb]')
  b.onclick=()=>{if(bg)theme=t;else ratio=t;render()}
 }
 const sample=one('aside img'),box=sample.parentElement,label=sample.nextElementSibling
 if(photos.length){sample.src=photos[0].dataUrl;box.nextElementSibling.textContent='첫 번째 사진 기준 미리보기입니다. 실제 결과는 제작 후 마이페이지에서 확인하세요.'}
 label.hidden=!opts.has('bg');label.textContent='배경: '+theme
 if(opts.has('poster'))box.style.aspectRatio=['1/1','9/16','4/3','16/9'][RATIOS.indexOf(ratio)]
 const overlay=document.createElement('div');overlay.className='menu-caption';box.append(overlay)
 const slider=one('input[type=range]')
 function update(){
  slider.previousElementSibling.textContent='밝기 보정 강도 '+(bright>0?'+':'')+bright
  sample.style.filter=opts.has('bright')?'brightness('+(1+bright/100)+')':'none'
  overlay.textContent=opts.has('text')?[txt.event,txt.menu,txt.price].filter(Boolean).join('\n'):''
  overlay.style.fontFamily=['sans-serif','serif','ui-rounded,sans-serif','cursive'][FONTS.indexOf(font)]
 }
 function field(el,val,fn){el.value=val;el.oninput=()=>{fn(el.value);update()}}
 field(slider,bright,v=>bright=Number(v));field(one('[name=props]'),props,v=>props=v)
 field(one('textarea'),request,v=>request=v);field(one('select'),font,v=>font=v)
 const fields=Array.from(boxes.querySelectorAll('input')).slice(2)
 fields.forEach((el,i)=>{const k=['menu','price','event'][i];field(el,txt[k],v=>txt[k]=v)})
 update()
 const n=photos.length,short=Math.max(0,n-credits())
 const summary=all('aside span.text-right')
 const vals=[n+'장',[...opts].map(id=>FEATURES.find(f=>f.id===id).name).join(' · ')||'없음',credits()+'장',n+'장',won(short*PLANS[0].price)]
 summary.forEach((el,i)=>el.textContent=vals[i])
 if(short)summary.at(-1).previousElementSibling.textContent='1장씩 충전 시 예상액'
 const submit=one('aside button')
 submit.disabled=!n||!opts.size
 submit.onclick=()=>submitOrder()
 if(member){one('[data-content] h1 + p').textContent='사진 올리고, 원하는 변환을 고르면 끝.';submit.textContent=short?'크레딧 충전하기':'변환 신청하기'}
 submit.nextElementSibling.textContent+=' 원본과 결과물은 완료·취소 후 30일간 보관합니다. 미접수 사진은 24시간 후 삭제 대상입니다.'
}
