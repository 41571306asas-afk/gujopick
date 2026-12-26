import React,{useEffect,useRef,useState} from 'react'
import Head from 'next/head'
import {origin,examples,clean,card,norm,valid,reserved} from './mini-shared.mjs'
import './mini.css'
const blue='text-blue-600',initial={slug:'',name:'',en:'',job:'',bio:'',instagram:'',links:[''],shop:'',industry:'',about:''}
const enabled=process.env.NEXT_PUBLIC_MINI_LIVE==='1'
async function call(body){
 const r=await fetch('/api/mini',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
 const d=await r.json().catch(()=>({error:'잠시 후 다시 시도해 주세요.'}))
 if(!r.ok||d.error)throw Error(d.error||'요청에 실패했어요.')
 return d
}
function Spin({src,name}){
 const ref=useRef(null)
 useEffect(()=>{
  const el=ref.current,layers=el.querySelectorAll('span')
  let angle=0,row=1,active=0,last=8,drag=null,velocity=0,frame=0,idle=performance.now()+3500,t=performance.now(),visible=true
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  function paint(){
   const col=((Math.round(angle)%8)+8)%8,k=row*8+col
   if(k===last)return
   active=1-active
   layers[active].style.backgroundPosition=(col/7*100)+'% '+row*50+'%'
   layers[active].style.opacity=1;layers[1-active].style.opacity=0
   last=k
  }
  function run(now){
   let dt=Math.min(42,now-t);t=now
   if(visible&&!drag&&!reduce.matches){
    if(Math.abs(velocity)>.0002){angle+=velocity*dt;velocity*=Math.exp(-dt/155)}
    else if(now>idle){row=1;angle+=dt/1250}
    paint()
   }
   frame=requestAnimationFrame(run)
  }
  const io=new IntersectionObserver(([e])=>visible=e.isIntersecting);io.observe(el)
  el.onpointerdown=e=>{if(drag)return;el.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,row,id:e.pointerId,t:performance.now()};velocity=0}
  el.onpointermove=e=>{
   if(drag?.id!==e.pointerId)return
   const now=performance.now(),delta=(e.clientX-drag.x)/Math.max(28,el.clientWidth*.21)
   angle+=delta;velocity=Math.min(.013,Math.max(-.013,delta/Math.max(10,now-drag.t)))
   row=Math.min(2,Math.max(0,drag.row+Math.round((e.clientY-drag.y)/48)))
   drag.x=e.clientX;drag.t=now;paint()
  }
  el.onlostpointercapture=()=>{if(drag&&performance.now()-drag.t>100)velocity=0;drag=null;idle=performance.now()+3200}
  el.onkeydown=e=>{if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();velocity=0;angle+=Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft');row=Math.max(0,Math.min(2,row+Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp')));idle=performance.now()+3500;paint()}
  frame=requestAnimationFrame(run)
  return()=>{io.disconnect();cancelAnimationFrame(frame);el.onpointerdown=el.onpointermove=el.onlostpointercapture=el.onkeydown=null}
 },[src])
 return <div ref={ref} className="doll" tabIndex="0" role="group" aria-label={name+' 캐릭터, 드래그하거나 화살표 키로 회전'}>{[1,0].map(k=><span key={k} style={{backgroundImage:'url("'+src+'")',opacity:k}}/>)}</div>
}
function Stage({people}){
 const title=people.map(x=>x.en).join(' + ').toUpperCase()
 return <div className={'stage '+(people.length>1?'duet':'')}><svg viewBox="0 0 800 270" role="img" aria-label={title}><text x="400" y="240" textAnchor="middle" textLength={Math.min(754,title.length*153)} lengthAdjust="spacingAndGlyphs">{title}</text></svg><div className="actors">{people.map((p,i)=><Spin key={p.atlas+i} name={p.name} src={p.atlas}/>)}</div><span className="orbit" aria-hidden="true">↔</span></div>
}
function Badge(){return <a className="badge" href="/">구조픽으로 만들었어요 <b>↗</b></a>}
function Form({invite,onPreview}){
 const live=enabled&&!['minjun','yuna'].includes(invite)
 const [owner,mode]=useState(false),[p,set]=useState(initial),[file,photo]=useState(),[url,thumb]=useState(''),[check,state]=useState({}),[email,mail]=useState(''),[code,otp]=useState(''),[sent,send]=useState(false),[busy,wait]=useState(false),[err,error]=useState(''),[elapsed,sec]=useState(0),[loading,pending]=useState(false)
 const [clock,expiry]=useState('')
 const sample=owner?examples.yuna:examples.minjun
 const slug=norm(p.slug)
 const patch=(k,v)=>set(x=>({...x,[k]:v}))
 useEffect(()=>{if(!file)return;const u=URL.createObjectURL(file);thumb(u);return()=>URL.revokeObjectURL(u)},[file])
 useEffect(()=>{
  state({})
  if(!valid(slug))return
  let ok=true
  let id=setTimeout(async()=>{try{
   let d=live?await call({op:'check',slug}):{available:!reserved.includes(slug),ideas:['2','_me','_kr'].map(t=>slug.slice(0,20-t.length)+t)}
   if(ok)state({...d,slug})
  }catch{if(ok)state({failed:true})}},220)
  return()=>{ok=false;clearTimeout(id)}
 },[slug])
 useEffect(()=>{if(!busy)return;let timer=setInterval(()=>sec(t=>t+1),1000);return()=>clearInterval(timer)},[busy])
 function field(k,label,placeholder,max,type='text'){
  return <label>{label}<input type={type} required={k!=='about'} maxLength={max} value={p[k]} onChange={e=>patch(k,e.target.value)} placeholder={placeholder}/></label>
 }
 async function submit(e){
  e.preventDefault();error('')
  try{
   const data=clean({...p,shop:owner?p.shop:'',industry:owner?p.industry:'',about:owner?p.about:''})
   if(!check.available||check.slug!==slug)throw Error('주소 사용 가능 여부를 확인해 주세요.')
   if(!live){onPreview({...data,atlas:sample.atlas});return}
   if(!file)throw Error('사진 한 장을 올려 주세요.')
   if(!sent){pending(true);const sentInfo=await call({op:'email',email});expiry(sentInfo.clock||'');otp('');send(true);return}
   sec(0);wait(true)
   const raw=await new Promise((resolve,reject)=>{const f=new FileReader();f.onload=()=>resolve(f.result.split(',')[1]);f.onerror=reject;f.readAsDataURL(file)})
   let d=await call({op:'create',email,code,photo:raw,data,invite})
   sessionStorage.setItem('mini-owner-'+slug,d.owner)
   location.assign('/p/'+d.path)
  }catch(ex){error(ex.message);wait(false)}finally{pending(false)}
 }
 if(busy)return <div className="waiting"><div className="pulse"/><h2>{elapsed<3?'사진 확인 중':elapsed<35?'캐릭터 만드는 중':'캐릭터와 공유 카드 준비 중'}</h2><p>예상 약 1분 · {elapsed}초 경과</p><p>이미지 처리 상황에 따라 더 걸릴 수 있어요.</p></div>
 return <div className="creator"><aside><div className="pin"><small>GUJOPICK &nbsp; / &nbsp; MINI PROFILE</small>
 <h1>내 이름 주소,<br/><em>뺏기기 전에</em> 선점하세요</h1>
 <p>사진 한 장으로 만드는 나만의 회전 프로필</p>
 <Stage people={[{...sample,en:p.en.trim()||sample.en}]}/>
 <div className="tip">↔　예시 캐릭터를 상하좌우로 돌려보세요</div>
 <div className="flex justify-center gap-5 mt-4 text-sm font-bold"><a href={'/p/'+sample.slug}>완성 예시 ↗</a><a href="/p/minjun+yuna">친구와 함께 ↗</a></div></div></aside>
 <form onSubmit={submit} className="panel" id="create">
 {invite&&<p className="notice">{invite.split('.')[0]}님의 초대 · 둘이 함께 서는 프로필</p>}
 <h2>내 프로필 만들기</h2>
 {!live&&<p className="notice">무료 데모 · 사진은 기기에만 남고 예시 캐릭터가 사용돼요. 주소 선점과 공개 등록은 준비 중이에요.</p>}
 <div className="switch">{['일반','사장님'].map((v,i)=><button key={v} type="button" aria-pressed={owner===!!i} onClick={()=>mode(!!i)}>{v}</button>)}</div>
 <div className="two">{field('name','이름','김민준',18)}{field('en','영문 이름','MINJUN',22)}</div>
 <label>내 프로필 주소<div className="slug"><b>gujopick.com/p/</b><input required value={p.slug} placeholder="내이름" maxLength={20} onChange={e=>patch('slug',norm(e.target.value))}/></div></label>
 <div aria-live="polite" className={'hint '+(check.available?'ok':'')}>{!slug?'한글, 영문, 숫자, 밑줄과 하이픈을 쓸 수 있어요.':!valid(slug)?'한글, 영문 또는 숫자로 시작해 주세요.':check.failed?'주소 조회가 지연되고 있어요.':check.slug!==slug?'확인 중…':check.available?(live?'사용할 수 있는 주소예요.':'데모에서 사용할 수 있는 주소예요.'):'이미 선점된 주소예요'}
 {check.available===false&&check.ideas.map(x=><button type="button" key={x} onClick={()=>patch('slug',x)}>{x}</button>)}</div>
 {field('bio','한 줄 소개','좋아하는 일을 매일 조금씩',65)}{field('job','하는 일','디자이너, 바리스타 등',36)}
 {owner&&<><div className="two">{field('shop','가게 이름','오후의 커피',40)}{field('industry','업종','카페',24)}</div>{field('about','가게 소개 (선택)','어떤 공간인지 소개해 주세요.',160)}</>}
 <label>인스타그램 아이디 (선택)<input type="text" autoCapitalize="none" autoCorrect="off" autoComplete="off" spellCheck={false} value={p.instagram} placeholder="@아이디 또는 아이디" onChange={e=>patch('instagram',e.target.value)}/></label>
 <label>기타 링크 (선택)</label>{p.links.map((v,i)=><div className="flex items-center gap-2" key={i}><input aria-label={'링크 '+(i+1)} value={v} type="url" maxLength={260} placeholder="https://example.com" onChange={e=>patch('links',p.links.map((x,j)=>i===j?e.target.value:x))}/>{i>0&&<button type="button" className="shrink-0" onClick={()=>patch('links',p.links.filter((x,j)=>i!==j))}>삭제</button>}</div>)}
 {p.links.length<3&&<button type="button" className="sub" onClick={()=>patch('links',[...p.links,''])}>＋ 링크 추가</button>}
 <label className="upload">{url?<img src={url} alt="선택한 사진"/>:<b>＋</b>}<span>{file?'사진 바꾸기':'사진 한 장 올리기'+(live?'':' (선택)')}<small>얼굴이 잘 보이는 본인 사진 · JPG, PNG, WebP · 3MB 이하</small></span><input type="file" accept="image/jpeg,image/png,image/webp" required={live} onChange={e=>{const f=e.target.files[0];if(!f)return;if(f.size>3000000||!/^image\/(jpeg|png|webp)$/.test(f.type)){e.target.value='';photo(null);thumb('');error('3MB 이하의 JPG, PNG, WebP를 골라 주세요.');return}error('');photo(f)}}/></label>
 {live&&<><label>인증 이메일<input type="email" autoComplete="email" required readOnly={sent} value={email} onChange={e=>mail(e.target.value)}/></label>
 {sent&&<>{clock&&<p className="notice">가장 최근 메일의 번호를 입력해 주세요. 한국 시간 {clock}까지 유효해요.</p>}<label>이메일 인증번호<input inputMode="numeric" required autoComplete="one-time-code" pattern="[0-9]{6}" value={code} onChange={e=>otp(e.target.value.normalize('NFKC').replace(/[^0-9]/g,'').slice(0,6))}/></label><button type="button" className="sub" onClick={()=>{send(false);otp('');error('')}}>이메일 변경 · 재발송</button></>}
 <label className="consent"><input type="checkbox" required/>본인 사진을 Google Gemini로 전송해 캐릭터를 만들고, 프로필 정보와 캐릭터를 공개하는 데 동의해요. 원본 사진은 구조픽에 저장하지 않아요.</label></>}
 {err&&<p role="alert">{err}</p>}
 <button className="primary" disabled={loading}>{live?sent?'무료 캐릭터 만들기':loading?'전송 중…':'인증번호 받기':'예시 캐릭터로 미리보기'} →</button>
 <p className="legal">{live?'인증 이메일당 1회 무료':'사진 변환과 이메일 발송은 데모에서 꺼져 있어요.'}</p>
 </form></div>
}
function ProfileQR({id}){
 const [png,setPng]=useState(''),[retry,again]=useState(0)
 const target=origin+'/p/'+id.split('+').map(encodeURIComponent).join('+')
 useEffect(()=>{
  let mounted=true
  setPng('')
  import('qrcode').then(({default:qr})=>qr.toDataURL(target,{width:1080,margin:4,errorCorrectionLevel:'M',color:{dark:'#101C34',light:'#FFFFFF'}}))
   .then(data=>{if(mounted)setPng(data)}).catch(()=>{if(mounted)setPng(null)})
  return()=>{mounted=false}
 },[target,retry])
 if(png===null)return <button type="button" onClick={()=>again(i=>i+1)}>QR 코드 다시 만들기</button>
 return <div className="profileQR">
  {png?<img width="120" height="120" src={png} alt="프로필로 연결되는 QR 코드"/>:<span role="status">QR 생성 중…</span>}
  <div><b>프로필 QR 코드</b><small>스캔하면 이 프로필이 열려요.</small>
   {png&&<a download={'gujopick-'+id+'-QR.png'} href={png}>QR 코드 저장 ↓</a>}
  </div>
 </div>
}
function Profile({people,preview,back}){
 const [note,notify]=useState(''),[images,setImages]=useState([]),[invite,setInvite]=useState('')
 const id=people.map(p=>p.slug).join('+'),pair=people.length===2,example=people.every(p=>examples[p.slug]),url=location.origin+'/p/'+id
 useEffect(()=>{
  let active=true,urls=[]
  async function render(){
   if(!preview){
    const base=example?'/mini-'+id:people[0].cards
    setImages([base+'-feed.jpg',base+'-story.jpg']);return
   }
   const pics=await Promise.all(people.map(p=>new Promise((ok,bad)=>{let im=new Image();im.onload=()=>ok(im);im.onerror=bad;im.src=p.atlas})))
   await Promise.all([document.fonts.load('20px MiniKR'),document.fonts.load('20px MiniTitle')])
   for(let story of [false,true]){
    let c=document.createElement('canvas');c.width=1080;c.height=story?1920:1080
    card(c.getContext('2d'),people,pics,story,true)
    let blob=await new Promise(resolve=>c.toBlob(resolve,'image/jpeg',.95))
    if(active)urls.push(URL.createObjectURL(blob))
   }
   if(active)setImages(urls)
  }
  render().catch(()=>notify('카드를 불러오지 못했어요. 새로고침해 주세요.'))
  return()=>{active=false;urls.forEach(u=>URL.revokeObjectURL(u))}
 },[id])
 async function copy(link){try{await navigator.clipboard.writeText(link);notify('링크를 복사했어요.')}catch{window.prompt('링크를 복사해 주세요.',link)}}
 async function share(){
  try{
   if(window.Kakao&&process.env.NEXT_PUBLIC_KAKAO_JS_KEY){
    const k=window.Kakao;if(!k.isInitialized())k.init(process.env.NEXT_PUBLIC_KAKAO_JS_KEY)
    k.Share.sendDefault({objectType:'feed',content:{title:people.map(p=>p.name).join(' + '),description:people[0].bio,imageUrl:new URL(images[0],location.href).href,link:{webUrl:url,mobileWebUrl:url}}})
   }else if(navigator.share)await navigator.share({title:'구조픽 미니 프로필',url})
   else {await copy(url);notify('복사한 링크를 카카오톡에 붙여넣어 주세요.')}
  }catch(e){if(e.name!=='AbortError')notify('링크 복사를 이용해 주세요.')}
 }
 async function together(){
  try{
   let token=example?id:(await call({op:'invite',slug:id,owner:sessionStorage.getItem('mini-owner-'+id)})).invite
   let link=location.origin+'/profile?join='+encodeURIComponent(token)
   setInvite(link);await copy(link)
  }catch(e){notify(e.message)}
 }
 async function save(i){
  try{
   const r=await fetch(images[i]);if(!r.ok)throw Error()
   let blob=await r.blob(),a=document.createElement('a')
   a.href=URL.createObjectURL(blob);a.download='gujopick-'+(i?'story':'feed')+'.jpg';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  }catch{notify('카드를 저장하지 못했어요. 다시 눌러 주세요.')}
 }
 return <article className="profile">
 {preview?<div className="notice">내 기기에서만 보는 미리보기 · 주소 미등록 <button onClick={back}>수정하기</button></div>:example?<div className="eyebrow">GUJOPICK ORIGINAL　 /　 공개 예시</div>:null}
 <Stage people={people}/>
 <div className="tip">AI로 만든 3D 캐릭터 · 드래그해서 돌려보세요</div>
 <div className={'bios '+(pair?'pair':'')}>{people.map((p,i)=><div key={i}>
 <h1>{p.name}</h1><b className={blue}>{p.job}</b><p>{p.bio}</p>
 {p.instagram&&<a className="plink igLink" href={'https://www.instagram.com/'+encodeURIComponent(p.instagram)+'/'} target="_blank" rel="nofollow noopener noreferrer ugc"><svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.4" cy="6.7" r=".6"/></svg><span>@{p.instagram}</span>↗</a>}
 {p.links.map(link=><a className="plink" key={link} href={link} target="_blank" rel="nofollow noopener noreferrer ugc">{new URL(link).hostname}　↗</a>)}
 {p.shop&&<div className="shop"><small>{p.industry}</small><h2>{p.shop}</h2><p>{p.about||p.job}</p></div>}
 {pair&&!preview&&<a className="sub" href={'/p/'+p.slug}>개인 프로필 ↗</a>}
 </div>)}</div>
 <section className="share"><h2>프로필 공유하기</h2>
 {!preview&&<div className="two"><button className="yellow" onClick={share}>{process.env.NEXT_PUBLIC_KAKAO_JS_KEY?'카카오톡 공유':'카카오톡 · 공유'}</button><button onClick={()=>copy(url)}>링크 복사</button></div>}
 <div className="two"><button onClick={()=>save(1)} disabled={!images[1]}>스토리 저장 ↓<small>1080 × 1920</small></button><button onClick={()=>save(0)} disabled={!images[0]}>피드 저장 ↓<small>1080 × 1080</small></button></div>
 {!preview&&<ProfileQR key={id} id={id}/> }
 {!preview&&!pair&&(example||sessionStorage.getItem('mini-owner-'+id))&&<button className="primary" onClick={together}>친구랑 같이 서기 ＋</button>}
 {invite&&<p className="notice">초대 링크를 친구에게 보내세요. <a href={invite}>초대 화면 열기 ↗</a>{example&&<a className="block" href={'/p/'+id+'+'+(id==='yuna'?'minjun':'yuna')}>합본 예시 보기 ↗</a>}</p>}
 <p role="status">{note}</p></section>
 {people.filter(p=>p.shop).map(p=><section className="business" key={p.slug}><h2>사장님 가게 홈페이지도<br/>이렇게 만들어드려요.</h2><p>시안 먼저 보고 마음에 들 때만 99,000원</p><small>호스팅·도메인은 선택사항이며 비용은 별도입니다.</small>
 <a className="primary" href={'/order.html?'+new URLSearchParams({miniShop:p.shop,miniIndustry:p.industry})+'#/homepage'}>무료 시안 신청하기 →</a></section>)}
 <a className="sub" href="/profile">내 미니 프로필 만들기 →</a><Badge/></article>
}
export default function Mini(){
 const [view,show]=useState(null),[invite,setInvite]=useState(''),[ready,start]=useState(false),[error,fail]=useState('')
 useEffect(()=>{
  const q=new URLSearchParams(location.search),token=q.get('join')||''
  if(token)setInvite(token)
  if(location.pathname.startsWith('/p/')){
   let id=decodeURIComponent(location.pathname.slice(3)).replace(/\/$/,'')
   if(['minjun','yuna','minjun+yuna','yuna+minjun'].includes(id))show({people:id.split('+').map(k=>examples[k])})
   else if(enabled)call({op:'get',slug:id}).then(d=>show({people:d.people})).catch(()=>fail('프로필을 찾을 수 없어요.'))
   else fail('아직 공개되지 않은 주소예요.')
  }
  if(process.env.NEXT_PUBLIC_KAKAO_JS_KEY){
   const script=document.createElement('script');script.src='https://t1.kakaocdn.net/kakao_js_sdk/2.7.4/kakao.min.js';document.head.append(script)
  }
  start(true)
 },[])
 function preview(p){
  let friend=examples[invite]
  let people=friend?[friend,{...p,atlas:friend===examples.yuna?examples.minjun.atlas:examples.yuna.atlas}]:[p]
  show({people,preview:true});window.scrollTo(0,0)
 }
 return <><Head><title>{view?view.people.map(p=>p.name).join(' + ')+' · ':''}구조픽 미니 프로필</title><meta name="viewport" content="width=device-width, initial-scale=1"/></Head>
 <header className="top"><a href="/" className="logo">구조픽<span>mini</span></a><a href={view?'/profile':'/p/minjun'}>{view?'내 프로필 만들기':'완성 예시'} ↗</a></header>
 <main>{error?<p className="notice">{error}</p>:<>
 <div hidden={!!view||!ready||typeof window!=='undefined'&&location.pathname.startsWith('/p/')}>
 <Form invite={invite} onPreview={preview}/>
 <section className="extras"><small>COMING SOON　 /　 유료 옵션 준비 중</small><h2>내 브랜드에 맞게, 더 자유롭게</h2><div className="two"><div><b>프로필 플러스</b><p>배지 제거 · 내 도메인 연결 · 내용 수정</p></div><div><b>3D 스튜디오</b><p>실제 3D 모델 파일(GLB) 제작</p></div></div></section>
 <footer>구조픽 미니 프로필　 ·　 8방향 × 3각도 이미지 회전 방식</footer></div>
 {view&&<Profile {...view} back={()=>{show(null);window.scrollTo(0,0)}}/>}</>}</main></>
}
