'use strict'
const $=id=>document.getElementById(id),styles=['클래식','하이앵글','빈티지','흑백']
const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('')
const hash=location.hash.slice(1),joining=hash.startsWith('join=')
let id=hash.split('=')[1]||random(),secret='',mode=joining?'join':new URLSearchParams(location.search).get('mode')==='solo'?'solo':'single',theme=0,tick,poll,photoURL,started=Date.now(),storyFile
function message(s=''){$('message').textContent=s}
function show(which){
 clearTimeout(poll);clearInterval(tick)
 for(const el of ['setup','wait','busy','finish','notice'])$(el).hidden=el!==which
 $('refresh').hidden=true
 $('reset').hidden=!['finish','notice'].includes(which)
 message()
}
const modes=['single','solo','invite']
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
 $('privacy').textContent='사진은 네컷 생성을 위해 Google Gemini로 전송돼요. '+(mode==='invite'?'내 사진은 암호화해 최대 30분 대기 후 만료되며 친구가 참여하면 대기 목록에서 즉시 삭제돼요. ':'')+'결과는 비공개로 1시간 보관해요. 만료된 데이터는 매분 정리해요.'
 $('go').textContent=mode==='invite'?'초대 링크 만들기 →':'무료로 네컷 만들기 →'
 Array.from($('modes').children).forEach((b,i)=>b.setAttribute('aria-pressed',String(mode===modes[i])))
}
Array.from($('modes').children).forEach((el,i)=>el.onclick=()=>{if(mode===modes[i])return;mode=modes[i];history.replaceState(null,'',mode==='solo'?'/photo?mode=solo':'/photo');$('consent').checked=false;$('file').value='';$('preview').hidden=true;setup()})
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
async function request(op,more={}){
 const res=await fetch('/api/booth',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,id,secret,...more}),signal:AbortSignal.timeout(150000)})
 const r=await res.json()
 if(r.error)throw Object.assign(Error(r.error),{known:res.status===400})
 return r
}
function stop(reason){show('notice');$('reason').textContent=reason}
function busy(){
 show('busy')
 const update=()=>{
  const t=Math.max(0,Math.floor((Date.now()-started)/1000))
  $('phase').textContent=mode==='invite'&&t<3?'초대 준비 중':t<4?'사진 확인 중':mode==='solo'?'나만의 네컷 만드는 중':'둘만의 네컷 만드는 중'
  $('timer').textContent='약 1~2분 · '+t+'초 경과'
 };update();tick=setInterval(update,1000)
}
function remember(){
 sessionStorage.setItem('photo-'+id,secret)
 history.replaceState(null,'',location.pathname+(mode==='solo'?'?mode=solo':'')+'#room='+id)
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
  $('link').value=location.origin+'/photo#join='+id
  $('send').hidden=!navigator.share
  const clock=()=>{const s=Math.max(0,Math.ceil((Date.parse(r.expires)-Date.now())/1000));$('clock').textContent='초대 남은 시간 '+Math.floor(s/60)+'분 '+s%60+'초'}
  clock();tick=setInterval(clock,1000);poll=setTimeout(read,6000)
 }else if(r.state==='busy'){
  started=Date.now();busy();poll=setTimeout(read,4000)
 }else if(r.state==='done'){
  await finish(r.data)
 }else if(r.state==='failed')stop(r.reason||'네컷을 만들지 못했어요. 새로운 사진으로 다시 시작해 주세요.')
 else stop('초대가 만료되었거나 이 기기에서 열 수 없어요.')
}
$('refresh').onclick=()=>{busy();read()}
$('setup').onsubmit=async e=>{
 e.preventDefault()
 if($('setup').hidden)return
 started=Date.now();busy()
 let data
 try{data=await photo()}catch{setup();message('다른 사진을 선택해 주세요.');return}
 try{secret=random();remember()}catch{setup();message('브라우저 저장 공간을 허용해 주세요.');return}
 try{
  const r=await request(mode,{photo:data,theme,consent:$('consent').checked})
  $('file').value='';$('preview').removeAttribute('src');URL.revokeObjectURL(photoURL)
  await handle(r)
 }catch(err){
  if(!err.known)return recover()
  history.replaceState(null,'',joining?'#join='+id:location.pathname+location.search)
  sessionStorage.removeItem('photo-'+id);setup();message(err.message)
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
 const pic=new Image();pic.src='data:image/jpeg;base64,'+data;await pic.decode()
 const g=canvas(1440,2020);$('cuts').replaceChildren()
 for(let i=0;i<4;i++){
  const one=canvas(684,912)
  one.drawImage(pic,720*(i%2)+9,960*Math.floor(i/2)+12,702,936,0,0,684,912)
  g.drawImage(one.canvas,24+708*(i%2),24+936*Math.floor(i/2))
  const a=document.createElement('a');a.className='btn';a.href=one.canvas.toDataURL('image/jpeg',.95);a.download='GUJOPICK-'+(i+1)+'.jpg';a.textContent=(i+1)+'컷 ↓';$('cuts').append(a)
 }
 g.textAlign='center';g.fillStyle='#101725';g.font='bold 42px Arial';g.fillText('G U J O P I C K',720,1964)
 $('download').href=$('result').src=g.canvas.toDataURL('image/jpeg',.95)
 const s=canvas(1080,1920);s.fillStyle='#edf2ff';s.fillRect(0,0,1080,1920);s.drawImage(g.canvas,36,253,1008,1414)
 s.fillStyle='#205afa';s.textAlign='center';s.font='bold 35px Arial';s.fillText('gujopick.com/photo',540,1788)
 $('story').href=s.canvas.toDataURL('image/jpeg',.95)
 const blob=await new Promise(ok=>s.canvas.toBlob(ok,'image/jpeg',.95))
 storyFile=new File([blob],'GUJOPICK-story.jpg',{type:'image/jpeg'})
 $('share').hidden=!(navigator.share&&navigator.canShare?.({files:[storyFile]}))
 show('finish')
}
$('share').onclick=async()=>{try{await navigator.share({files:[storyFile]})}catch(e){if(e.name!=='AbortError')message('스토리를 저장한 뒤 공유해 주세요.')}}
if(!/^[a-f0-9]{64}$/.test(id)||joining&&!hash.split('=')[1])stop('초대 주소를 확인해 주세요.')
else if(hash.startsWith('room=')){
 try{secret=sessionStorage.getItem('photo-'+id)}catch{}
 if(secret){intro();busy();read()}else stop('사진을 등록한 탭에서만 확인할 수 있어요.')
}else setup()
