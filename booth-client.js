'use strict'
const $=id=>document.getElementById(id),styles=['클래식','하이앵글','빈티지','흑백']
const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('')
const hash=location.hash.slice(1),joining=hash.startsWith('join=')
const requestedMode=new URLSearchParams(location.search).get('mode')
let id=hash.split('=')[1]||random(),secret='',mode=joining?'join':['solo','invite'].includes(requestedMode)?requestedMode:'single',theme=0,tick,poll,photoURL,started=Date.now(),storyFile
function message(s=''){$('message').textContent=s}
function show(which){
 clearTimeout(poll);clearInterval(tick)
 for(const el of ['setup','wait','busy','finish','notice'])$(el).hidden=el!==which
 $('individual').hidden=which!=='finish'
 $('decor').hidden=!['busy','wait','finish'].includes(which)
 $('printer').hidden=which==='finish'
 $('editorTitle').textContent=which==='finish'?'프레임 다시 꾸미기':'기다리는 동안 프레임 꾸미기'
 if(!$('decor').hidden&&which!=='finish')drawFrame($('proof').getContext('2d'))
 $('refresh').hidden=true
 $('reset').hidden=!['finish','notice'].includes(which)
 message()
}
const modes=['single','solo','invite']
const query=new URLSearchParams(location.search)
let original=joining||hash.startsWith('room=')?query.get('face')==='original':query.get('face')!=='natural'
// Retain the original consent for links and results created before the change.
let preferredOriginal=original
if(mode==='invite'&&!hash.startsWith('room=')){
 original=false
 if(query.get('face')!=='natural'){
  query.set('face','natural')
  history.replaceState(null,'',location.pathname+'?'+query+location.hash)
 }
}
const localPrint=()=>original&&!joining&&mode!=='invite'
const archiveConsent=()=>$('archiveText').style.display!=='none'&&$('consent').checked
const route=()=>(location.hostname==='photo.gujo.me'?'/?face=':'/photo?face=')+(original?'original':'natural')+(mode==='solo'?'&mode=solo':mode==='invite'||joining?'&mode=invite':'')
// Start a new document even when only the URL fragment would change.
$('reset').onclick=e=>{
 e.preventDefault()
 clearTimeout(poll);clearInterval(tick)
 const next=new URL(route(),location.origin)
 if(joining||mode==='invite')next.searchParams.set('face','natural')
 next.searchParams.set('take',random().slice(0,12))
 location.assign(next.href)
}
function clearPhotos(){
 version++;$("go").disabled=false
 $('consent').checked=false;$('file').value='';$('preview').hidden=true
 if(photoURL)URL.revokeObjectURL(photoURL)
 $('edit').hidden=true;$('tiles').replaceChildren();shots=[]
}
function configure(){
 const local=localPrint()
 $('archiveText').style.display=original&&!local?'none':'block'
 $('archiveText').textContent='완성 사진 보관에 동의해요. 둘 다 동의해야 보관돼요. 최대 7일 보관돼요.'
 $('way').hidden=joining||mode==='invite'
 $('keep').setAttribute('aria-pressed',String(original))
 $('natural').setAttribute('aria-pressed',String(!original))
 $('choose').hidden=joining||original
 $('file').multiple=local
 $('upload').innerHTML=local?'＋ 사진 1~4장 선택<small>JPG · PNG · WebP / 장당 최대 15MB</small>':'＋ 사진 선택<small>JPG · PNG · WebP / 최대 15MB</small>'
 $('retention').textContent=local?'창을 닫기 전에 저장해 주세요.':'완성 후 1시간 동안 열 수 있어요. 기기에 저장해 주세요.'
 $('tiles').setAttribute('aria-label','사진 구도 편집')
 $('result').alt=original?'원본 네컷':'AI 실사 네컷'
 $('reset').href=route()
 $('reset').textContent=mode==='invite'||joining?'친구와 다시 찍기 · 새 초대 만들기 →':'한 번 더 찍기 →'
 $('explain').textContent=original?(local?'표정과 피부, 조명을 그대로 두고 구도만 조절해요. 사진이 4장보다 적으면 순서대로 반복해요.':'두 사람의 사진을 위아래 또는 좌우에 나란히 배치해요. 서로의 사진이 배경까지 보이니 공유해도 되는 사진만 골라 주세요.'):'AI가 원래 이목구비와 분위기를 최대한 유지하며 표정과 포즈를 조금씩 바꿔요. 상의를 입지 않은 경우 검은색 반팔 티셔츠를 입혀요. 얼굴이나 옷이 달라질 수 있어요.'
 $('warning').textContent=local?'성인 전용 · 기기에서 바로 완성돼요.':'성인 전용 · 생성량이 많으면 일찍 마감돼요.'
 if(original){
  $('privacy').textContent=local?'기기에서 편집하며 AI에 보내지 않아요. 완성 사진 축소본은 최대 7일 보관돼요.':'AI 서비스로 전송하지 않아요. 초대 사진은 암호화해 최대 30분간 대기하고 참여하면 대기 목록에서 삭제돼요. 완성본은 1시간 후 만료돼요.'
  if(local){
   $('go').textContent='원본으로 네컷 만들기 →'
   $('help').textContent=mode==='solo'?'혼자 나온 사진을 골라 주세요.':'두 사람이 함께 나온 사진을 골라 주세요.'
   $('label').textContent=mode==='solo'?'내 사진':'함께 찍은 사진'
  }
  document.querySelector('aside h1').innerHTML='사진 속 그대로,<br><em>우리의 네컷.</em>'
  document.querySelector('aside p').textContent='얼굴 보정 없이 원래 사진으로 만들어요.'
 }
 if(original&&joining)$('help').textContent='원본 그대로 초대예요. 내 사진 한 장을 올리면 두 사진을 나란히 배치해요. 아는 사람이 보낸 링크인지 확인하세요.'
 if(original&&mode==='solo')document.querySelector('aside h1').innerHTML='사진 속 그대로,<br><em>나만의 네컷.</em>'
 document.querySelector('aside small').textContent=original?'레이아웃 예시 · 실제로 올린 사진을 그대로 사용해요.':'AI 콘셉트 예시 · 선택한 한 가지 스타일로 네 컷이 나와요.'
}
for(const b of [$('keep'),$('natural')])b.onclick=()=>{
 if(joining||mode==='invite'||original===(b===$('keep')))return
 preferredOriginal=original=b===$('keep');clearPhotos();history.replaceState(null,'',route());setup()
}
let shots=[],selected=0,version=0
function selectShot(i){
 selected=i;$('zoom').value=shots[i].zoom;$('which').textContent=(i+1)+'컷 확대'
 shots.forEach((s,j)=>s.el.setAttribute('aria-pressed',String(j===i)))
}
function paint(s){
 const g=s.ctx,img=s.img
 const ratio=Math.min(684/img.width,912/img.height)*s.zoom
 const w=img.width*ratio,h=img.height*ratio
 const bound=(n,d)=>Math.max(-Math.abs(d)/2,Math.min(Math.abs(d)/2,n))
 s.x=bound(s.x,684-w);s.y=bound(s.y,912-h)
 g.fillStyle='#f2f4f8';g.fillRect(0,0,684,912)
 g.drawImage(img,(684-w)/2+s.x,(912-h)/2+s.y,w,h)
}
async function prepare(files){
 const current=++version
 $('go').disabled=true;$('tiles').replaceChildren();shots=[]
 try{
  const pics=[]
  for(const f of files){
   const img=await createImageBitmap(f)
   const k=Math.min(1,1800/Math.max(img.width,img.height))
   const g=canvas(Math.round(img.width*k),Math.round(img.height*k))
   g.drawImage(img,0,0,g.canvas.width,g.canvas.height);img.close();pics.push(g.canvas)
  }
  if(current!==version||!localPrint())return
  for(let i=0;i<4;i++){
   const ctx=canvas(684,912),el=ctx.canvas,img=pics[i%pics.length]
   const s={ctx,el,img,zoom:i<pics.length?1:[1,1.09,1.17,1.04][i],x:0,y:0}
   shots.push(s);paint(s);el.tabIndex=0;el.setAttribute('role','button');el.setAttribute('aria-label',(i+1)+'컷 선택')
   el.onfocus=()=>selectShot(i)
   let last
   el.onpointerdown=e=>{selectShot(i);el.setPointerCapture(e.pointerId);last=e}
   el.onpointermove=e=>{
    if(!last||!el.hasPointerCapture(e.pointerId))return
    s.x+=(e.clientX-last.clientX)*684/el.clientWidth;s.y+=(e.clientY-last.clientY)*912/el.clientHeight;last=e;paint(s)
   }
   el.onlostpointercapture=()=>last=null
   $('tiles').append(el)
  }
  $('edit').hidden=false;selectShot(0)
 }catch{if(current===version){$('file').value='';message('사진을 열지 못했어요. JPG나 PNG로 다시 골라 주세요.')}}
 finally{if(current===version)$('go').disabled=false}
}
$('zoom').oninput=()=>{const s=shots[selected];s.zoom=Number($('zoom').value);paint(s)}
$('fit').onclick=()=>{const s=shots[selected];s.zoom=1;s.x=s.y=0;paint(s);selectShot(selected)}
$('back').onclick=()=>{show('setup');$('edit').scrollIntoView({block:'center'})}

function intro(){
 const solo=mode==='solo'
 document.body.classList.toggle('solo',solo)
 document.querySelector('aside h1').innerHTML=solo?'오늘의 나,<br><em>혼자서도 네컷.</em>':'멀리 있어도,<br><em>우리 같이 네컷.</em>'
 document.querySelector('aside p').innerHTML=solo?'셀카 한 장으로 표정과 포즈가 다른<br>나만의 네컷을 만들어요.':'같이 찍은 한 장도, 따로 찍은 두 장도<br>AI로 한 프레임에 담아요.'
 document.querySelector('figure img').src=solo?'/booth-solo.webp':'/booth-sample.webp'
}
function setup(){
 intro()
 show('setup')
 const single=mode==='single'
 $('title').textContent=joining?'친구가 네컷에 초대했어요':'어떻게 찍을까요?'
 $('modes').hidden=$('choose').hidden=joining
 $('help').textContent=joining?'내 사진 한 장을 올리면 친구가 정한 콘셉트로 바로 촬영해요. 아는 사람이 보낸 링크인지 확인해 주세요.':mode==='solo'?'혼자 나온 사진 한 장을 골라 주세요. 정면에서 얼굴이 잘 보이면 좋아요.':single?'두 사람의 얼굴이 잘 보이는 사진을 골라 주세요.':'내 사진 한 장을 올리고 친구 한 명에게 링크를 보내세요. 초대는 30분 동안 유효해요.'
 $('label').textContent=single?'두 사람이 함께 나온 사진':'나만 나온 사진'
 $('terms').textContent=single?'두 사람 모두 사진 사용에 동의했어요. 가상 네컷 사진을 만드는 데 동의해요':mode==='solo'?'내 사진을 사용해 가상 네컷 사진을 만드는 데 동의해요':'내 사진을 사용해 가상 네컷 사진을 만들고 친구와 완성본을 함께 보는 데 동의해요'
 $('privacy').textContent='사진은 네컷 생성을 위해 OpenAI로 전송돼요. '+(mode==='invite'?'내 사진은 암호화해 최대 30분 대기 후 만료되며 친구가 참여하면 대기 목록에서 즉시 삭제돼요. ':'')+'구조픽에서 결과는 비공개로 1시간 보관해요. 만료된 데이터는 매분 정리해요.'
 $('go').textContent=mode==='invite'?'초대 링크 만들기 →':'무료로 네컷 만들기 →'
 configure()
 Array.from($('modes').children).forEach((b,i)=>b.setAttribute('aria-pressed',String(mode===modes[i])))
}
Array.from($('modes').children).forEach((el,i)=>el.onclick=()=>{if(mode===modes[i])return;mode=modes[i];original=mode==='invite'?false:preferredOriginal;history.replaceState(null,'',route());clearPhotos();setup()})
styles.forEach((s,i)=>{
 const b=document.createElement('button');b.type='button'
 b.innerHTML='<i style="background-position:'+i%2*100+'% '+Math.floor(i/2)*100+'%"></i>'+s
 b.setAttribute('aria-pressed',String(i===0))
 b.onclick=()=>{theme=i;for(const el of $('looks').children)el.setAttribute('aria-pressed',String(b===el))}
 $('looks').append(b)
})
$('file').onchange=()=>{
 message();$('preview').hidden=true
 if(photoURL)URL.revokeObjectURL(photoURL)
 if(localPrint()){
  const files=Array.from($('file').files)
  $('edit').hidden=true
  if(!files.length)return
  if(files.length>4||files.some(f=>!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>15000000)){
   clearPhotos();return message('사진은 최대 4장, 한 장당 15MB 이하로 선택해 주세요.')
  }
  return prepare(files)
 }
 const f=$('file').files[0]
 if(!f)return
 if(!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>15000000){$('file').value='';return message('15MB 이하 JPG, PNG, WebP 파일을 선택해 주세요.')}
 photoURL=URL.createObjectURL(f);$('preview').src=photoURL;$('preview').hidden=false
}
async function photo(){
 const img=$('preview');await img.decode()
 const ratio=Math.min(1,1500/Math.max(img.naturalWidth,img.naturalHeight))
 const c=document.createElement('canvas');c.width=Math.round(img.naturalWidth*ratio);c.height=Math.round(img.naturalHeight*ratio)
 const g=c.getContext('2d');g.fillStyle='white';g.fillRect(0,0,c.width,c.height);g.drawImage(img,0,0,c.width,c.height)
 return c.toDataURL('image/jpeg',.9).split(',')[1]
}
function dailyDevice(){
 try{
  const day=new Date(Date.now()+32400000).toISOString().slice(0,10)
  const [stamp,value]=(localStorage.getItem('gp-print-day')||'').split(':')
  if(day===stamp&&value)return value
  const next=random();localStorage.setItem('gp-print-day',day+':'+next);return next
 }catch{return null}
}
async function request(op,more={}){
 const res=await fetch('/api/booth',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,id,secret,original,provider:original?'local':'openai',...more}),signal:AbortSignal.timeout(175000)})
 const r=await res.json()
 if(r.error)throw Object.assign(Error(r.error),{known:res.status===400||res.status===409,used:r.code==='room_used'||r.error==='이미 참여했거나 사용된 초대예요.'})
 return r
}
function stop(reason){show('notice');$('reason').textContent=reason}
function busy(){
 show('busy')
 const update=()=>{
  const t=Math.max(0,Math.floor((Date.now()-started)/1000))
  $('phase').textContent=original?'원본 네컷 준비 중':mode==='invite'&&t<3?'초대 준비 중':t<4?'사진 확인 중':mode==='solo'?'나만의 네컷 만드는 중':'둘만의 네컷 만드는 중'
  $('timer').textContent=(original?'':'약 1~2분 · ')+t+'초 경과'
 };update();tick=setInterval(update,1000)
}
function remember(){
 sessionStorage.setItem('photo-'+id,secret)
 history.replaceState(null,'',route()+'#room='+id)
}
function recover(){
 clearInterval(tick);$('refresh').hidden=false;$('reset').hidden=false
 message('연결이 지연됐어요. 다시 확인하면 추가 촬영 없이 결과만 불러와요.')
}
async function read(){
 clearTimeout(poll)
 try{
  const r=await request('read')
  if(r.state==='waiting'&&!$('wait').hidden){poll=setTimeout(read,6000);return}
  if(r.state==='busy'&&!$('busy').hidden){poll=setTimeout(read,4000);return}
  await handle(r)
 }catch{recover()}
}
async function handle(r){
 if(r.state==='waiting'){
  show('wait')
  $('link').value='https://photo.gujo.me/?face='+(original?'original':'natural')+'&utm_source=share&utm_medium=share&utm_campaign=booth_invite#join='+id
  $('send').hidden=!navigator.share
  const clock=()=>{const s=Math.max(0,Math.ceil((Date.parse(r.expires)-Date.now())/1000));$('clock').textContent='초대 남은 시간 '+Math.floor(s/60)+'분 '+s%60+'초'}
  clock();tick=setInterval(clock,1000);poll=setTimeout(read,6000)
 }else if(r.state==='busy'){
  started=Date.now();busy();poll=setTimeout(read,4000)
 }else if(r.state==='done'){
  await finish(r.data)
 }else if(r.state==='failed')stop(r.reason||'네컷을 만들지 못했어요. 새로운 사진으로 다시 시작해 주세요.')
 else stop('촬영이 만료되었거나 이 기기에서 열 수 없어요. 새로 촬영해 주세요.')
}
$('refresh').onclick=()=>{busy();read()}
$('setup').onsubmit=async e=>{
 e.preventDefault()
 if($('setup').hidden)return
 if($('go').disabled)return
 if(localPrint()){
  if(shots.length!==4)return message('사진을 확인해 주세요.')
  $('go').disabled=true
  try{await finish(null);$('finish').scrollIntoView({block:'start'})}catch{message('네컷을 저장할 수 없어요. 다시 시도해 주세요.')}finally{$('go').disabled=false}
  return
 }
 started=Date.now();busy();$('busy').scrollIntoView({block:'start'})
 let data
 try{data=await photo()}catch{setup();message('다른 사진을 선택해 주세요.');return}
 try{
  // Each explicit shoot has its own room. Only a guest joins a pre-existing one.
  if(!joining)id=random()
  secret=random();remember()
 }catch{setup();message('브라우저 저장 공간을 허용해 주세요.');return}
 try{
  const r=await request(mode,{photo:data,theme,device:dailyDevice(),archive:archiveConsent(),consent:$('consent').checked})
  $('file').value='';$('preview').removeAttribute('src');URL.revokeObjectURL(photoURL)
  await handle(r)
 }catch(err){
  if(!err.known)return recover()
  history.replaceState(null,'',joining?'#join='+id:location.pathname+location.search)
  sessionStorage.removeItem('photo-'+id)
  if(err.used&&joining)return stop('이미 사용한 초대예요. 새 링크로 친구와 다시 찍을 수 있어요.')
  setup()
  message(err.used?'이전 촬영 번호가 겹쳤어요. 사진은 그대로 두고 만들기를 다시 눌러 주세요.':err.message)
 }
}
$('send').onclick=async()=>{try{await navigator.share({title:'우리 같이 네컷 찍자!',url:$('link').value})}catch(e){if(e.name!=='AbortError')message('링크 복사를 이용해 주세요.')}}
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('link').value);message('초대 링크를 복사했어요.')}catch{$('link').select();message('선택된 링크를 복사해 주세요.')}}
$('cancel').onclick=async()=>{clearTimeout(poll);try{const r=await request('cancel');if(r.state==='expired')stop('초대를 취소했어요.');else read()}catch{read()}}
function canvas(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h
 const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);return ctx
}
async function finish(data){
 const pic=new Image();if(data){pic.src='data:image/jpeg;base64,'+data;await pic.decode()}
 $('back').hidden=!!data
 const tiles=[];$('cuts').replaceChildren()
 for(let i=0;i<4;i++){
  const one=canvas(684,912)
  if(!data)one.drawImage(shots[i].el,0,0)
  else if(original)one.drawImage(pic,720*(i%2)+18,960*Math.floor(i/2)+24,684,912,0,0,684,912)
  else one.drawImage(pic,720*(i%2)+9,960*Math.floor(i/2)+12,702,936,0,0,684,912)
  tiles.push(one.canvas)
  const a=document.createElement('a');a.className='btn';a.href=one.canvas.toDataURL('image/jpeg',.95);a.download='GUJOPICK-'+(i+1)+'.jpg';a.textContent=(i+1)+'컷 ↓';$('cuts').append(a)
 }

 if(!data){
  const archive=archiveConsent()
  let photo
  if(archive){
   const thumb=canvas(648,864)
   tiles.forEach((tile,i)=>thumb.drawImage(tile,i%2*324,Math.floor(i/2)*432,324,432))
   photo=thumb.canvas.toDataURL('image/jpeg',.78).split(',')[1]
  }
  fetch('/api/booth',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'local',original:true,kind:mode,id:random(),device:dailyDevice(),archive,photo,consent:true})}).catch(()=>{})
 }
 photos=tiles
 renderPrint()
 show('finish')
 window.gpActivity?.('done')
}
const palette=['#ffffff','#161820','#ffcadc','#b8d9ff','#ffe798','#bcf0cf']
const faces=['bold 60px sans-serif','bold 60px serif','italic bold 60px cursive']
const frame={colors:0,stickers:0,fonts:0}
let photos,revision=0
for(const [key,labels] of Object.entries({colors:['화이트','블랙','핑크','블루','옐로','그린'],stickers:['없음','하트','별','리본'],fonts:['고딕','명조','기울임']})){
 labels.forEach((label,i)=>{
  const btn=document.createElement('button')
  btn.type='button';btn.setAttribute('aria-label',label);btn.setAttribute('aria-pressed',i===0)
  if(key==='colors'){
   btn.style.setProperty('--swatch',palette[i]);btn.style.setProperty('--ink',i===1?'white':'#182340')
  }else btn.textContent=label
  if(key==='fonts')btn.style.font=faces[i].replace('60px','13px')
  btn.onclick=()=>{
   $(key).children[frame[key]].setAttribute('aria-pressed','false')
   frame[key]=i;btn.setAttribute('aria-pressed','true');updateFrame()
  }
  $(key).append(btn)
 })
}
$('caption').oninput=updateFrame
$('date').onclick=()=>{
 $('caption').value=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(new Date()).replaceAll('-','.')
 updateFrame()
}
function updateFrame(){
 if($('finish').hidden)drawFrame($('proof').getContext('2d'))
 else renderPrint()
}
function stamp(g,x,y,angle){
 const n=frame.stickers
 if(!n)return
 g.save();g.translate(x,y);g.rotate(angle)
 const path=new Path2D(['','M0 45 C-115 -25 -25 -80 0 -30 C25 -80 115 -25 0 45Z','M0 -57 L17 -18 58 -14 27 13 36 53 0 31 -36 53 -27 13 -58 -14 -17 -18Z','M0 0 Q-82 -83 -53 14 Q-50 30 -13 10 L-38 49 -11 44 0 9 11 44 38 49 13 10 Q50 30 53 14 Q82 -83 0 0Z'][n])
 g.lineJoin='round';g.lineWidth=10;g.strokeStyle='white';g.stroke(path)
 g.fillStyle=['','#ff456b','#ffbe10','#ac75ff'][n];g.fill(path);g.restore()
}
function drawFrame(g,tiles){
 g.save();g.scale(g.canvas.width/1440,g.canvas.height/2020)
 g.fillStyle=palette[frame.colors];g.fillRect(0,0,1440,2020)
 g.textAlign='center'
 for(let i=0;i<4;i++){
  const x=24+708*(i%2),y=24+936*Math.floor(i/2)
  if(tiles)g.drawImage(tiles[i],x,y)
  else{
   g.fillStyle=['#dae4ff','#bfceff','#b5c8fc','#d6defb'][i];g.fillRect(x,y,684,912)
   g.fillStyle='#ffffffaa';g.font='bold 228px sans-serif';g.fillText('0'+(i+1),x+342,y+540)
  }
 }
 stamp(g,85,88,-.25);stamp(g,1355,1810,.24)
 const caption=$('caption').value.trim()
 g.fillStyle=frame.colors===1?'#ffffff':'#101725'
 if(caption){
  g.font=faces[frame.fonts];g.fillText(caption,720,1959,1360)
  g.font='bold 26px Arial';g.fillText('G U J O P I C K',720,2000)
 }else{
  g.font='bold 42px Arial';g.fillText('G U J O P I C K',720,1964)
 }
 g.restore()
}
function renderPrint(){
 const current=++revision,g=canvas(1440,2020)
 drawFrame(g,photos)
 $('download').href=$('result').src=g.canvas.toDataURL('image/jpeg',.95)
 const s=canvas(1080,1920);s.fillStyle='#edf2ff';s.fillRect(0,0,1080,1920);s.drawImage(g.canvas,36,253,1008,1414)
 s.fillStyle='#205afa';s.textAlign='center';s.font='bold 35px Arial';s.fillText('gujo.me/photo',540,1788)
 $('story').href=s.canvas.toDataURL('image/jpeg',.95)
 $('fallback').hidden=true
 $('instagram').disabled=$('threads').disabled=$('share').disabled=true
 s.canvas.toBlob(blob=>{
 if(current!==revision||!blob)return
 $('instagram').disabled=$('threads').disabled=$('share').disabled=false
 storyFile=new File([blob],'GUJOPICK-story.jpg',{type:'image/jpeg'})
 $('share').hidden=!(navigator.share&&navigator.canShare?.({files:[storyFile]}))
 },'image/jpeg',.95)
}
$('shareBooth').onclick=async()=>{
 const url='https://photo.gujo.me/?utm_source=share&utm_medium=share&utm_campaign=booth'
 try{await navigator.clipboard.writeText(url);$('shareNote').textContent='네컷 만들기 링크를 복사했어요. 사진은 포함되지 않아요.'}catch{window.prompt('링크를 복사하세요.',url)}
}
$('share').onclick=async()=>{try{await navigator.share({files:[storyFile]})}catch(e){if(e.name!=='AbortError')message('스토리를 저장한 뒤 공유해 주세요.')}}
for(const channel of ['instagram','threads'])$(channel).onclick=async()=>{
 const ig=channel==='instagram',name=ig?'Instagram':'Threads'
 const link=$(ig?'story':'download')
 const save=$('saveSocial');save.href=link.href;save.download=link.download
 const launch=$('openSocial')
 launch.href=ig?'https://www.instagram.com/':'https://www.threads.com/'
 launch.textContent=name+' 열기 ↗'
 $('fallback').hidden=false
 $('shareNote').textContent='공유창에서 '+name+'을 선택해 주세요. 앱이 없으면 이미지를 저장한 뒤 직접 첨부하세요.'
 try{
  const file=ig?storyFile:new File([Uint8Array.from(atob(link.href.split(',')[1]),c=>c.charCodeAt(0))],link.download,{type:'image/jpeg'})
  if(navigator.share&&navigator.canShare?.({files:[file]}))await navigator.share({files:[file]})
  else $('shareNote').textContent='이 브라우저는 사진 공유를 지원하지 않아요. 저장 후 '+name+'에서 첨부하세요.'
 }catch(e){if(e.name!=='AbortError')$('shareNote').textContent='이미지 저장 후 '+name+'에서 첨부하세요.'}
}
if(joining){
 try{secret=sessionStorage.getItem('photo-'+id)||''}catch{}
}
if(!/^[a-f0-9]{64}$/.test(id)||joining&&!hash.split('=')[1])stop('초대 주소를 확인해 주세요.')
else if(hash.startsWith('room=')||(joining&&secret)){
 try{secret=sessionStorage.getItem('photo-'+id)}catch{}
 if(secret){intro();configure();busy();read()}else stop('사진을 등록한 탭에서만 확인할 수 있어요.')
}else setup()
