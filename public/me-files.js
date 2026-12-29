// 구조픽 ME 자료 파일: 산 사람이 받고 보는 목록(buyer)과 판매자가 올리는 칸(seller)
window.GPMeFiles=(()=>{
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const base=location.hostname==='me.gujo.me'?'https://gujo.me':''
async function api(op,d={}){
 const r=await fetch(base+'/api/files',{method:'POST',credentials:base?'include':'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,...d})}),x=await r.json().catch(()=>({error:'응답을 읽지 못했어요. 잠시 후 다시 해 주세요.'}))
 if(x.error)throw Error(x.error);if(x.login)throw Error('다시 로그인해 주세요.');return x
}
const big=n=>n>=1073741824?(n/1073741824).toFixed(1)+'GB':n>=1048576?Math.round(n/1048576)+'MB':Math.max(1,Math.round(n/1024))+'KB'
const long=s=>s?[s>=3600&&Math.floor(s/3600)+'시간',s%3600>=60&&Math.floor(s%3600/60)+'분',s<600&&s%60&&s%60+'초'].filter(Boolean).join(' '):''
const media=t=>/^(video|audio)\//.test(t),plain=n=>n.replace(/\.[a-z0-9]{2,10}$/i,'')
const pic={video:'<path d="M5 5.500h14v13H5z"/><path d="m10.500 9.500 4.500 2.500-4.500 2.500z"/>',audio:'<path d="M9 17V6l9-2v11"/><circle cx="6.500" cy="17" r="2.500"/><circle cx="15.500" cy="15" r="2.500"/>',file:'<path d="M7 3.500h7l4 4v13H7zM14 3.500v4h4M10 12.500h5M10 16h5"/>'}
const icon=t=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+(pic[t.split('/')[0]]||pic.file)+'</svg>'
const css=`.gfList{display:grid;gap:0;margin-top:6px}.gfOne{display:grid;grid-template-columns:40px minmax(0,1fr) auto;gap:12px;align-items:center;padding:12px 0;border-top:1px solid #eceef2}.gfOne:first-child{border-top:0}.gfOne>svg,.gfRow>svg{width:40px;height:40px;padding:9px;border-radius:12px;background:#edf3ff;fill:none;stroke:#1f62f2;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}.gfOne b{display:block;font-weight:640;line-height:1.4;overflow-wrap:anywhere}.gfOne small{display:block;margin:0;color:#5c6573;font-size:14px}
.gfOne button{width:auto!important;min-height:42px!important;margin:0!important;padding:0 16px!important;border:0;border-radius:12px!important;background:#1f62f2;color:#fff;font:inherit;font-size:15px!important;font-weight:680;cursor:pointer}.gfOne button:hover{background:#184fc6}.gfOne button:disabled{opacity:.55}
.gfPlay{margin:12px 0 4px;border-radius:16px;overflow:hidden;background:#0d1117}.gfPlay video{display:block;width:100%;max-height:62vh}.gfPlay audio{display:block;width:100%;padding:12px;box-sizing:border-box}.gfPlay p{color:#fff;padding:12px 16px;font-size:15px;margin:0}.gfWarn{color:#b42318;font-size:15px;margin:8px 0 0}.gfWarn:empty{display:none}
.gfSell{margin:18px 0 6px;padding:16px;border-radius:16px;background:#f5f7fb;text-align:left}.gfSell>b{display:block;font-size:15px}.gfSell>small{display:block;margin:2px 0 8px;color:#5c6573}.gfRow{display:grid;grid-template-columns:34px minmax(0,1fr) auto;gap:10px;align-items:center;padding:9px 0;border-top:1px solid #e3e7ee}.gfRow>svg{width:34px;height:34px;padding:7px;background:#fff}.gfRow b{display:block;font-size:14.5px;font-weight:620;line-height:1.4;overflow-wrap:anywhere}.gfRow small{display:block;margin:0;font-size:13px;color:#5c6573}.gfRow span{display:flex;gap:2px}.gfSell .gfRow span button{width:34px!important;min-width:0!important;height:36px!important;min-height:0!important;padding:0!important;margin:0!important;border:0;border-radius:9px;background:none;color:#38414f;font-size:15px}.gfSell .gfRow span button:hover{background:#e6ebf4}.gfRow i{display:block;height:5px;border-radius:5px;background:#dfe5ef;overflow:hidden;margin-top:6px}.gfRow i::after{content:"";display:block;height:100%;width:var(--p,0%);background:#1f62f2;transition:width .2s}
.gfAdd{position:relative;display:grid!important;place-items:center;min-height:48px;margin:10px 0 0!important;border:1px dashed #9fb2d6;border-radius:13px;background:#fff;color:#1f62f2;font-weight:660!important;font-size:15px!important;cursor:pointer;text-align:center}.gfAdd.over{background:#edf3ff}.gfAdd input{position:absolute;inset:0;width:100%!important;height:100%;opacity:0;margin:0!important;cursor:pointer}`
const style=()=>{if(!document.getElementById('gfCss')){const s=document.createElement('style');s.id='gfCss';s.textContent=css;document.head.append(s)}}

// 산 사람. 자료가 없거나 저장소가 꺼져 있으면 아무것도 그리지 않고 false를 돌려준다
async function buyer(slot,token){
 let r;try{r=await api('open',{token})}catch{return false}
 if(r.off||r.none||!slot.isConnected)return false
 style()
 if(r.why){slot.innerHTML='<h2>자료</h2><p>'+esc(r.why)+'</p>';return true}
 const until=new Date(r.until).toLocaleDateString('ko-KR',{timeZone:'Asia/Seoul',year:'numeric',month:'long',day:'numeric'})
 slot.innerHTML='<h2>자료 받기</h2><small>'+until+'까지 받을 수 있어요. 자료를 연 뒤에는 환불이 어려울 수 있으니 판매자의 환불 안내를 먼저 확인하세요.</small><div class="gfPlay" hidden></div><p class="gfWarn" role="alert"></p><div class="gfList">'+r.files.map(f=>'<div class="gfOne">'+icon(f.type)+'<div><b>'+esc(plain(f.name))+'</b><small>'+[long(f.secs),big(f.size),(f.name.match(/\.([a-z0-9]+)$/i)||[])[1]?.toUpperCase()].filter(Boolean).join(' ')+'</small></div><button type="button" data-f="'+f.id+'">'+(media(f.type)?/^audio/.test(f.type)?'듣기':'보기':'받기')+'</button></div>').join('')+'</div>'
 const box=slot.querySelector('.gfPlay'),no=slot.querySelector('.gfWarn')
 const play=(f,url)=>{
  const key='gp-see:'+f.id,v=document.createElement(/^audio/.test(f.type)?'audio':'video');v.controls=true;v.playsInline=true;v.src=url;v.setAttribute('controlslist','nodownload')
  let at=0;try{at=Number(localStorage.getItem(key))||0}catch{}
  v.onloadedmetadata=()=>{if(at>5&&at<v.duration-10)v.currentTime=at}
  let last=0;v.ontimeupdate=()=>{if(Math.abs(v.currentTime-last)<4)return;last=v.currentTime;try{localStorage.setItem(key,Math.floor(last))}catch{}}
  v.onended=()=>{try{localStorage.removeItem(key)}catch{}const n=r.files.slice(r.files.indexOf(f)+1).find(x=>media(x.type));if(n)slot.querySelector('[data-f="'+n.id+'"]').focus()}
  v.onerror=()=>{no.textContent='이 기기에서 재생하지 못했어요. 다른 브라우저로 열거나 판매자에게 문의해 주세요.'}
  box.replaceChildren(v,Object.assign(document.createElement('p'),{textContent:plain(f.name)}));box.hidden=false;box.scrollIntoView({block:'nearest'});v.play().catch(()=>{})
 }
 for(const b of slot.querySelectorAll('[data-f]'))b.onclick=async()=>{
  const f=r.files.find(x=>x.id===b.dataset.f);b.disabled=true;no.textContent=''
  try{const {url}=await api('get',{token,id:f.id,view:media(f.type)});if(media(f.type))play(f,url);else location.href=url}catch(e){no.textContent=e.message}finally{b.disabled=false}
 }
 return true
}

// 판매자. 편집 화면이 다시 그려져도 올리던 것은 계속된다
const jobs=new Map();let warn=0
addEventListener('beforeunload',e=>{if(warn){e.preventDefault();e.returnValue=''}})
const now=id=>document.querySelector('[data-gpfiles="'+id+'"]')
const length=file=>new Promise(ok=>{if(!media(file.type))return ok({});const v=document.createElement('video'),url=URL.createObjectURL(file),end=x=>{clearTimeout(t);URL.revokeObjectURL(url);ok(x)},t=setTimeout(()=>end({}),8000);v.preload='metadata';v.onloadedmetadata=()=>end({secs:Number.isFinite(v.duration)?Math.max(1,Math.round(v.duration)):0,blind:/^video/.test(file.type)&&!v.videoWidth});v.onerror=()=>end({blind:true});v.src=url})
const send=(url,file,type,step)=>new Promise((ok,no)=>{const x=new XMLHttpRequest();x.open('PUT',url);x.setRequestHeader('Content-Type',type);x.upload.onprogress=e=>e.lengthComputable&&step(e.loaded/e.total);x.onload=()=>x.status<300?ok():no(Error('저장소가 파일을 받지 않았어요. 잠시 후 다시 올려 주세요.'));x.onerror=()=>no(Error('인터넷 연결이 끊겨 올리지 못했어요. 다시 올려 주세요.'));x.send(file)})
async function seller(el,{handle,block}){
 el.dataset.gpfiles=block
 let r;try{r=await api('list',{handle,block})}catch{return}
 if(r.off||now(block)!==el)return;style()
 const j=jobs.get(block)||{up:[],note:''};jobs.set(block,j);j.list=r;j.handle=handle;draw(block)
}
function draw(block){
 const el=now(block),j=jobs.get(block);if(!el||!j)return
 const {files,used,cap}=j.list,left=[...j.up]
 el.className='gfSell';el.innerHTML='<b>자료 파일</b><small>결제한 분에게 바로 열려요. PDF, EPUB, ZIP, MP4, MP3, 사진, 문서를 올릴 수 있고 하나에 2GB까지예요.</small>'+
 files.map((f,i)=>'<div class="gfRow">'+icon(f.type)+'<div><b>'+esc(f.name)+'</b><small>'+[long(f.secs),big(f.size)].filter(Boolean).join(' ')+'</small></div><span><button type="button" data-up="'+f.id+'" aria-label="'+esc(f.name)+' 위로" '+(i?'':'disabled')+'>↑</button><button type="button" data-see="'+f.id+'" aria-label="'+esc(f.name)+' 열어 보기">↗</button><button type="button" data-del="'+f.id+'" aria-label="'+esc(f.name)+' 지우기">✕</button></span></div>').join('')+
 left.map((u,i)=>'<div class="gfRow">'+icon(u.file.type)+'<div><b>'+esc(u.file.name)+'</b><small data-say="'+i+'">'+esc(u.say||'기다리는 중')+'</small><i data-bar="'+i+'" style="--p:'+Math.round((u.p||0)*100)+'%"></i></div><span></span></div>').join('')+
 '<label class="gfAdd">파일 고르기<input type="file" multiple aria-label="자료 파일 고르기" accept=".pdf,.epub,.zip,.mp4,.mov,.m4v,.webm,.mp3,.m4a,.wav,.jpg,.jpeg,.png,.webp,.txt,.csv,.hwp,.hwpx,.docx,.xlsx,.pptx,.psd,.dng,.xmp,.cube"></label><p class="gfWarn" role="alert">'+esc(j.note)+'</p><small style="margin:8px 0 0">'+big(used)+' / '+Math.round(cap/1073741824)+'GB 사용 중'+(files.length?'. 지우면 이미 산 분도 받을 수 없어요.':'')+'</small>'
 const again=async()=>{try{j.list=await api('list',{handle:j.handle,block})}catch(e){j.note=e.message}draw(block)}
 const act=async(op,d)=>{j.note='';try{await api(op,{handle:j.handle,...d})}catch(e){j.note=e.message}await again()}
 for(const b of el.querySelectorAll('[data-up]'))b.onclick=()=>act('move',{id:b.dataset.up,by:-1})
 for(const b of el.querySelectorAll('[data-del]'))b.onclick=()=>confirm('이 파일을 지울까요? 이미 산 분도 더 이상 받을 수 없어요.')&&act('drop',{id:b.dataset.del})
 for(const b of el.querySelectorAll('[data-see]'))b.onclick=async()=>{const w=open('','_blank');try{const {url}=await api('view',{handle:j.handle,id:b.dataset.see});if(w)w.location=url;else location.href=url}catch(e){w?.close();j.note=e.message;draw(block)}}
 const add=el.querySelector('.gfAdd'),pick=add.querySelector('input'),take=list=>{j.note='';for(const file of list)j.up.push({file});draw(block);if(!j.busy)run(block,again)}
 pick.onchange=()=>take([...pick.files]);add.ondragover=e=>{e.preventDefault();add.classList.add('over')};add.ondragleave=()=>add.classList.remove('over');add.ondrop=e=>{e.preventDefault();take([...e.dataTransfer.files])}
}
async function run(block,again){
 const j=jobs.get(block);j.busy=true;warn++
 while(j.up.length){
  const u=j.up[0],say=(t,p)=>{u.say=t;if(p!=null)u.p=p;const el=now(block);const s=el?.querySelector('[data-say="0"]');if(s)s.textContent=t;el?.querySelector('[data-bar="0"]')?.style.setProperty('--p',Math.round((u.p||0)*100)+'%')}
  try{
   say('확인하는 중');const m=await length(u.file);if(m.blind)j.note='‘'+u.file.name+'’은 일부 기기에서 재생되지 않을 수 있어요. 아이폰은 설정, 카메라, 포맷에서 높은 호환성으로 찍은 영상이 안전해요.'
   const s=await api('start',{handle:j.handle,block,name:u.file.name,size:u.file.size,secs:m.secs||undefined})
   await send(s.url,u.file,s.type,p=>say(big(u.file.size*p)+' / '+big(u.file.size),p));say('마무리하는 중',1);await api('done',{handle:j.handle,id:s.id})
  }catch(e){j.note=u.file.name+': '+e.message}
  j.up.shift();await again()
 }
 j.busy=false;warn--
}
return {buyer,seller}
})()
