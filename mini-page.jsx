import React,{useEffect,useRef,useState} from 'react'
import Head from 'next/head'
import {origin,examples,clean,card,norm,valid,reserved} from './mini-shared.mjs'
import './mini.css'
const blue='text-blue-600',initial={theme:'sky',slug:'',name:'',en:'',job:'',bio:'',instagram:'',links:[''],shop:'',industry:'',about:''}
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
  const el=ref.current,canvas=el.querySelector('canvas'),ctx=canvas.getContext('2d')
  const reduce=matchMedia('(prefers-reduced-motion: reduce)'),img=new Image()
  let drag=null,goal=0,angle=0,row=1,current=8,previous=8,changed=-Infinity
  let visible=true,frame,t=performance.now(),idle=t+3500,ready=false,dirty=true
  const clamp=(x,n)=>Math.max(-n,Math.min(n,x))
  function draw(k,weight){
   const w=img.width/8,h=img.height/3
   ctx.globalAlpha=weight
   ctx.drawImage(img,(k%8)*w,Math.floor(k/8)*h,w,h,0,0,240,480)
  }
  function run(now){
   frame=requestAnimationFrame(run)
   const dt=Math.max(0,Math.min(40,now-t));t=now
   if(!visible||!ready)return
   if(!drag&&!reduce.matches&&now>idle){
    if(row!==1)row=1
    else goal++
    idle=now+1450
   }
   // Follow the hand with bounded speed. Finish one transition before starting another.
   angle=reduce.matches?goal:angle+clamp((goal-angle)*(1-Math.exp(-dt/58)),dt/120)
   const next=row*8+((Math.round(angle)%8+8)%8)
   if(next!==current&&(reduce.matches||now-changed>=88)){
    previous=current;current=next;changed=now;dirty=true
   }
   if(!dirty)return
   let f=reduce.matches?1:Math.min(1,(now-changed)/88)
   f=f*f*(3-2*f)
   ctx.clearRect(0,0,240,480)
   ctx.globalCompositeOperation='lighter'
   if(f<1)draw(previous,1-f)
   draw(current,f)
   dirty=f<1
  }
  img.onload=()=>{ready=true;canvas.style.backgroundImage='none'}
  img.src=src
  const io=new IntersectionObserver(([e])=>visible=e.isIntersecting);io.observe(el)
  el.onpointerdown=e=>{
   if(drag||e.button!==0)return
   el.setPointerCapture(e.pointerId)
   goal=angle
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,row,t:performance.now(),v:0,axis:null}
  }
  el.onpointermove=e=>{
   if(drag?.id!==e.pointerId)return
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y,now=performance.now()
   if(!drag.axis&&Math.max(Math.abs(dx),Math.abs(dy))>6)drag.axis=Math.abs(dy)>Math.abs(dx)*1.25?'y':'x'
   if(drag.axis==='y')row=1+clamp(drag.row-1+Math.round(dy/86),1)
   if(drag.axis!=='x')return
   const step=dx/Math.max(48,el.clientWidth*.32)
   goal=angle+clamp(goal+step-angle,1.6)
   drag.v=.62*drag.v+.38*clamp(step/Math.max(8,now-drag.t),.012)
   drag.x=e.clientX;drag.t=now
  }
  el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>{
   if(drag?.id!==e.pointerId)return
   const now=performance.now()
   const coast=e.type==='pointerup'&&!reduce.matches&&now-drag.t<80?drag.v*80:0
   goal=Math.round(goal+coast);drag=null;idle=now+4200
  }
  el.onkeydown=e=>{
   if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return
   e.preventDefault()
   goal=Math.round(goal)+Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft')
   row=1+clamp(row-1+Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp'),1)
   idle=performance.now()+4200
  }
  frame=requestAnimationFrame(run)
  return()=>{io.disconnect();img.onload=null;cancelAnimationFrame(frame);el.onpointerdown=el.onpointermove=el.onpointerup=el.onpointercancel=el.onlostpointercapture=el.onkeydown=null}
 },[src])
 return <div ref={ref} className="doll" tabIndex="0" role="group" aria-label={name+' 캐릭터, 드래그하거나 화살표 키로 회전'}><canvas width="240" height="480" style={{backgroundImage:'url("'+src+'")'}}/></div>
}
function Stage({people}){
 const title=people.map(x=>x.en).join(' + ').toUpperCase()
 return <div className={'stage '+(people.length>1?'duet':'')}><svg viewBox="0 0 800 270" role="img" aria-label={title}><text x="400" y="240" textAnchor="middle" textLength={Math.min(754,title.length*153)} lengthAdjust="spacingAndGlyphs">{title}</text></svg><div className="actors">{people.map((p,i)=><Spin key={p.atlas+i} name={p.name} src={p.atlas}/>)}</div><span className="orbit" aria-hidden="true">↔</span></div>
}
function Badge(){return <a className="badge" href="/">구조픽으로 만들었어요 <b>↗</b></a>}
const themes={sky:['블루','#205afa','#edf3ff'],rose:['로즈','#bd3768','#fff1f6'],mint:['민트','#05745e','#e0faf2'],night:['모노','#16243d','#e9ecf0']}
const quiz=[
 ['첫인상은 어떤 동물과 닮았어?', '강아지상','고양이상','토끼상','여우상'],
 ['제일 먼저 보이는 매력은?', '밝은 웃음','다정한 말투','남다른 센스','편안한 분위기'],
 ['같이 놀러 가면 어떤 역할일까?', '여행 설계자','분위기 메이커','인생샷 담당','맛집 탐정'],
 ['익명으로 한마디 남겨 줘', '늘 응원해','같이 놀자','덕분에 웃어','오늘도 멋져']
]
function PhotoStrip({people,stats}){
 const pair=people.length===2
 const [style,change]=useState(people[0].theme||'sky'),[image,setImage]=useState(''),[error,fail]=useState('')
 useEffect(()=>{
  let alive=true,src
  setImage('');fail('')
  async function make(){
   const pics=await Promise.all(people.map(p=>new Promise((ok,no)=>{
    const img=new Image();img.crossOrigin='anonymous';img.onload=()=>ok(img);img.onerror=no;img.src=p.atlas
   })))
   await Promise.all([document.fonts.load('32px MiniKR'),document.fonts.load('32px MiniTitle')])
   if(!alive)return
   const c=document.createElement('canvas');c.width=1080;c.height=1920
   const g=c.getContext('2d'),[,ink,tint]=themes[style]
   function box(x,y,w,h,color,r=0){g.fillStyle=color;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
   function text(s,x,y,size,color,w=940,latin=false){
    g.fillStyle=color;g.font=size+'px '+(latin?'MiniTitle':'MiniKR');g.textAlign='center';g.fillText(s,x,y,w)
   }
   function actor(i,x,y,h,col,row=1){
    const img=pics[i],w=img.width/8,r=img.height/3
    g.fillStyle='#14203a18';g.beginPath();g.ellipse(x,y-7,h*.22,11,0,0,7);g.fill()
    g.drawImage(img,w*col,r*row,w,r,x-h/4,y-h,h/2,h)
   }
   box(0,0,1080,1920,pair?ink:tint)
   const names=people.map(p=>p.en.toUpperCase()).join(' + ')
   if(pair){
    text('MINI ME   /   PHOTO CLUB',540,100,46,'white',900,true)
    text(names,540,247,139,'white',960,true)
    ;[[1,7],[0,0],[2,6],[7,1]].forEach(([a,b],i)=>{
     const x=48+i%2*504,y=308+Math.floor(i/2)*676
     box(x,y,480,652,i===1||i===2?'white':tint,24)
     g.save();g.clip()

     if(i===1){actor(0,x+105,y+870,840,a);actor(1,x+383,y+870,840,b)}
     else {actor(0,x+130,y+598,475,a,i===3?0:1);actor(1,x+351,y+598,475,b,i===3?0:1)}
     g.restore()
     box(x+18,y+18,73,61,ink,15);text('0'+(i+1),x+54,y+65,42,'white',58,true)
    })
   }else{
    text('MINI ME   /   FRIENDS PICK',540,110,46,ink,920,true)
    text(names,540,360,255,ink,990,true)
    actor(0,540,906,655,0)
    text(stats.votes+'표로 보는 나의 이미지',540,1010,60,ink)
    stats.counts.forEach((votes,i)=>{
     const winners=quiz[i].slice(1).filter((_,k)=>votes[k]===Math.max(...votes))
     box(62,1066+151*i,956,134,'white',26)
     text(['첫인상','매력','여행 역할','한마디'][i],208,1150+151*i,37,'#42526a',212)
     text(winners.join(' · '),655,1150+151*i,49,ink,626)
    })
   }
   text('gujo.me/p/'+people.map(p=>p.slug).join('+'),540,1760,39,pair?'white':ink)
   text('구조픽  ×  MINI ME',540,1850,38,pair?'white':ink)
   const blob=await new Promise(ok=>c.toBlob(ok,'image/jpeg',.95))
   if(!blob)throw Error()
   if(alive){src=URL.createObjectURL(blob);setImage(src)}
  }
  make().catch(()=>{if(alive)fail('카드 이미지를 열 수 없어요. 새로고침해 주세요.')})
  return()=>{alive=false;if(src)URL.revokeObjectURL(src)}
 },[people,stats,style])
 return <div className="film">
 <h2>{pair?'우리 둘의 네컷':'친구가 보는 나 · 결과 카드'}</h2>
 <div className="palette">{Object.entries(themes).map(([k,[label,color]])=><button key={k} aria-pressed={style===k} onClick={()=>change(k)} style={{'--dot':color}}>{label}</button>)}</div>
 {image?<><img src={image} alt={pair?'친구 네컷':'투표 결과 카드'}/><a className="primary" download={pair?'mini-four.jpg':'mini-picks.jpg'} href={image}>스토리 이미지 저장 ↓</a></>:<p>{error||'카드를 만들고 있어요…'}</p>}
 </div>
}
function Friends({people}){
 const p=people[0], [stats,set]=useState(),[choice,pick]=useState(''),[pending,wait]=useState(false),[message,say]=useState('')
 async function send(action){
  wait(true);say('')
  try{set(await call({op:'social',slug:p.slug,action}))}catch{say('연결이 지연됐어요. 다시 시도해 주세요.')}finally{wait(false)}
 }
 useEffect(()=>{send('view')},[p.slug])
 const i=choice.length
 return <section className="share friends" id="friends">
 <small>MINI ME　/　FRIENDS PICK</small>
 <h2>친구가 보는 나</h2>
 {stats&&<>
 <div className="meters"><span>오늘 <b>{stats.today}</b></span><span>누적 <b>{stats.visits}</b></span><button disabled={pending||stats.liked} onClick={()=>send('heart')}>{stats.liked?'♥':'♡'} {stats.hearts} 하트</button></div>
 <small>방문과 투표는 브라우저 기준으로 집계해요.</small>
 {!stats.voted&&<div className="quiz">
 <progress value={i} max="4"/>
 {i<4?<><b>{i+1} / 4　{quiz[i][0]}</b><div className="two">{quiz[i].slice(1).map((q,j)=><button disabled={pending} key={q} onClick={()=>pick(choice+j)}>{q}</button>)}</div></>:<>
 <p>{quiz.map((q,k)=>q[1+Number(choice[k])]).join(' · ')}</p>
 <small>답변은 항목별로 공개돼요. 제출 후에는 수정할 수 없어요.</small><button className="primary" disabled={pending} onClick={()=>send(choice)}>익명으로 투표하기</button></>}
 {i>0&&<button disabled={pending} className="previous" onClick={()=>pick(choice.slice(0,-1))}>← 이전 질문</button>}
 </div>}
 {stats.voted&&<p>투표를 남겼어요. 고마워요!</p>}
 {stats.votes>0?<details open={stats.voted}><summary>투표 결과 · {stats.votes}표</summary>
 {stats.counts.map((row,k)=><div key={k} className="votes"><b>{quiz[k][0]}</b>{row.map((n,j)=><div key={j} style={{'--pct':n/stats.votes*100+'%'}}><span>{quiz[k][j+1]}</span>{n}표</div>)}</div>)}
 <PhotoStrip people={people} stats={stats}/></details>:<p>첫 번째 투표를 기다리고 있어요.</p>}
 <button className="primary" onClick={async()=>{
 const url=location.origin+'/p/'+p.slug+'?utm_source=share&utm_medium=share&utm_campaign=vote#friends'
 try{if(navigator.share)await navigator.share({title:'나의 첫인상을 골라 줘!',url})
 else {await navigator.clipboard.writeText(url);say('투표 링크를 복사했어요.')}}catch(e){if(e.name!=='AbortError')window.prompt('투표 링크를 복사해 주세요.',url)}
 }}>친구에게 투표 부탁하기 ↗</button>
 </>}
 {message&&<p role="status">{message}<button onClick={()=>send('view')}>다시 불러오기</button></p>}
 </section>
}
function Shop({p}){
 return <div className="shop"><small>{p.industry}</small><h2>{p.shop}</h2><p>{p.about||p.job}</p>
 {p.hours&&<p>영업시간　{p.hours}</p>}
 {p.price&&<p>대표 메뉴·가격　{p.price}</p>}
 {p.address&&<p>{p.address}</p>}
 {[[p.phone&&'tel:'+p.phone,'전화하기'],[p.book,'네이버 예약'],[p.chat,'카카오톡 상담'],[p.address&&'https://map.naver.com/p/search/'+encodeURIComponent(p.address),'지도 보기']].map(([url,label])=>url?<a key={label} className="plink" href={url} target="_blank" rel="nofollow noopener noreferrer ugc">{label} ↗</a>:null)}
 </div>
}

function Form({invite,onPreview}){
 const live=enabled&&!['minjun','yuna'].includes(invite)
 const [owner,mode]=useState(false),[p,set]=useState(initial),[file,photo]=useState(),[url,thumb]=useState(''),[check,state]=useState({}),[busy,wait]=useState(false),[err,error]=useState(''),[elapsed,sec]=useState(0)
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
   sec(0);wait(true)
   const raw=await new Promise((resolve,reject)=>{const f=new FileReader();f.onload=()=>resolve(f.result.split(',')[1]);f.onerror=reject;f.readAsDataURL(file)})
   let d=await call({op:'create',consent:true,photo:raw,data,invite})
   sessionStorage.setItem('mini-owner-'+slug,d.owner)
   location.assign('/p/'+d.path)
  }catch(ex){error(ex.message);wait(false)}
 }
 if(busy)return <div className="waiting"><div className="pulse"/><h2>{elapsed<3?'사진 확인 중':elapsed<35?'캐릭터 만드는 중':'캐릭터와 공유 카드 준비 중'}</h2><p>예상 약 1분 · {elapsed}초 경과</p><p>이미지 처리 상황에 따라 더 걸릴 수 있어요.</p></div>
 return <div className="creator" data-theme={p.theme}><aside><div className="pin"><small>GUJOPICK &nbsp; / &nbsp; MINI ME</small>
 <h1>세상에 하나뿐인<br/><em>또 다른 나.</em></h1>
 <p>사진 한 장으로 미니미를 만들고 친구들을 초대하세요.</p>
 <Stage people={[{...sample,en:p.en.trim()||sample.en}]}/>
 <div className="tip">↔　예시 캐릭터를 상하좌우로 돌려보세요</div>
 <div className="flex justify-center gap-5 mt-4 text-sm font-bold"><a href={'/p/'+sample.slug}>완성 예시 ↗</a><a href="/p/minjun+yuna">친구와 함께 ↗</a></div></div></aside>
 <form onSubmit={submit} className="panel" id="create">
 <a href="/photo" style={{display:'flex',alignItems:'center',gap:14,padding:12,background:'#eff4ff',borderRadius:18,textAlign:'left'}}><img src="/booth-sample.webp" alt="" style={{width:60,borderRadius:7,transform:'rotate(-4deg)'}}/><span><b>실사 네컷 찍기 ↗</b><small>같이 찍은 한 장 또는 친구 초대로</small></span></a>
 {invite&&<p className="notice">{invite.split('.')[0]}님의 초대 · 둘이 함께 서는 프로필</p>}
 <h2>내 프로필 만들기</h2>
 {!live&&<p className="notice">무료 데모 · 사진은 기기에만 남고 예시 캐릭터가 사용돼요. 주소 선점과 공개 등록은 준비 중이에요.</p>}
 <div className="switch">{['일반','사장님'].map((v,i)=><button key={v} type="button" aria-pressed={owner===!!i} onClick={()=>mode(!!i)}>{v}</button>)}</div>
 <div className="two">{field('name','이름','김민준',18)}{field('en','영문 이름','MINJUN',22)}</div>
 <label>내 이름 주소, 뺏기기 전에 선점하세요<div className="slug"><b>gujo.me/p/</b><input required value={p.slug} placeholder="내이름" maxLength={20} onChange={e=>patch('slug',norm(e.target.value))}/></div></label>
 <div aria-live="polite" className={'hint '+(check.available?'ok':'')}>{!slug?'한글, 영문, 숫자, 밑줄과 하이픈을 쓸 수 있어요.':!valid(slug)?'한글, 영문 또는 숫자로 시작해 주세요.':check.failed?'주소 조회가 지연되고 있어요.':check.slug!==slug?'확인 중…':check.available?(live?'사용할 수 있는 주소예요.':'데모에서 사용할 수 있는 주소예요.'):'이미 선점된 주소예요'}
 {check.available===false&&check.ideas.map(x=><button type="button" key={x} onClick={()=>patch('slug',x)}>{x}</button>)}</div>
 <b>미니미 배경색</b><div className="palette">{Object.entries(themes).map(([k,[label,color]])=><button key={k} type="button" aria-pressed={p.theme===k} onClick={()=>patch('theme',k)} style={{'--dot':color}}>{label}</button>)}</div>
 {field('bio','한 줄 소개','좋아하는 일을 매일 조금씩',65)}{field('job','하는 일','디자이너, 바리스타 등',36)}
 {owner&&<><div className="two">{field('shop','가게 이름','오후의 커피',40)}{field('industry','업종','카페',24)}</div>{field('about','가게 소개 (선택)','어떤 공간인지 소개해 주세요.',160)}
 <div className="shopFields"><b>가게 명함 · 선택</b><small>작성한 항목은 누구나 볼 수 있어요. 매장용 연락처만 적어 주세요.</small>
 {Object.entries({phone:['매장 전화','02-1234-5678','tel'],address:['매장 주소','도로명과 건물 번호'],hours:['영업시간','화–일 10:00–19:00'],price:['대표 메뉴와 가격','아메리카노 4,000원'],book:['네이버 예약 링크','https://booking.naver.com/…','url'],chat:['카카오톡 상담 링크','https://pf.kakao.com/…','url']}).map(([k,[label,hint,type]])=><label key={k}>{label}<input type={type||'text'} maxLength={type==='url'?350:100} placeholder={hint} value={p[k]||''} onChange={e=>patch(k,e.target.value)}/></label>)}
 </div></>}
 <label>인스타그램 아이디 (선택)<input type="text" autoCapitalize="none" autoCorrect="off" autoComplete="off" spellCheck={false} value={p.instagram} placeholder="@아이디 또는 아이디" onChange={e=>patch('instagram',e.target.value)}/></label>
 <label>기타 링크 (선택)</label>{p.links.map((v,i)=><div className="flex items-center gap-2" key={i}><input aria-label={'링크 '+(i+1)} value={v} type="url" maxLength={260} placeholder="https://example.com" onChange={e=>patch('links',p.links.map((x,j)=>i===j?e.target.value:x))}/>{i>0&&<button type="button" className="shrink-0" onClick={()=>patch('links',p.links.filter((x,j)=>i!==j))}>삭제</button>}</div>)}
 {p.links.length<3&&<button type="button" className="sub" onClick={()=>patch('links',[...p.links,''])}>＋ 링크 추가</button>}
 <label className="upload">{url?<img src={url} alt="선택한 사진"/>:<b>＋</b>}<span>{file?'사진 바꾸기':'사진 한 장 올리기'+(live?'':' (선택)')}<small>얼굴이 잘 보이는 본인 사진 · JPG, PNG, WebP · 3MB 이하</small></span><input type="file" accept="image/jpeg,image/png,image/webp" required={live} onChange={e=>{const f=e.target.files[0];if(!f)return;if(f.size>3000000||!/^image\/(jpeg|png|webp)$/.test(f.type)){e.target.value='';photo(null);thumb('');error('3MB 이하의 JPG, PNG, WebP를 골라 주세요.');return}error('');photo(f)}}/></label>
 {live&&<>
 <label className="consent"><input type="checkbox" required/>본인 사진을 Google Gemini로 전송해 캐릭터를 만들고, 프로필 정보와 캐릭터를 공개하는 데 동의해요. 원본 사진은 구조픽에 저장하지 않아요.</label></>}
 {err&&<p role="alert">{err}</p>}
 <button className="primary" disabled={busy}>{live?'무료 캐릭터 만들기':'예시 캐릭터로 미리보기'} →</button>
 <p className="legal">{live?'이메일 없이 브라우저당 1회 무료':'데모에서는 예시 캐릭터로 미리 볼 수 있어요.'}</p>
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
function Sharing({url,people,images,copy,save,note,notify}){
 const dialog=useRef(null),[mode,setMode]=useState(''),[story,setStory]=useState(null)
 const title=people.map(p=>p.name).join(' + ')+' · 구조픽 미니 프로필'
 useEffect(()=>{
  setStory(null)
  if(!images[1]||!navigator.canShare||!navigator.share)return
  const controller=new AbortController()
  fetch(images[1],{signal:controller.signal}).then(async r=>{
   if(!r.ok)return
   const file=new File([await r.blob()],'gujopick-story.jpg',{type:'image/jpeg'})
   if(!controller.signal.aborted&&navigator.canShare({files:[file]}))setStory(file)
  }).catch(()=>{})
  return()=>controller.abort()
 },[images[1]])
 function menu(kind){
  notify('');setMode(kind)
  dialog.current.showModal()
 }
 async function send(kind){
  window.gpActivity?.(kind==='talk'?'share_talk':'share')
  notify('')
  try{
   if(kind==='talk'&&window.Kakao&&process.env.NEXT_PUBLIC_KAKAO_JS_KEY&&images[0]){
    const k=window.Kakao
    if(!k.isInitialized())k.init(process.env.NEXT_PUBLIC_KAKAO_JS_KEY)
    k.Share.sendDefault({objectType:'feed',content:{title,description:people[0].bio,imageUrl:new URL(images[0],location.href).href,link:{webUrl:url.replace('source=share','source=kakao'),mobileWebUrl:url.replace('source=share','source=kakao')}}})
    return
   }
   const payload=kind==='story'?(story?{files:[story]}:null):{title,url}
   if(!navigator.share||!payload||(navigator.canShare&&!navigator.canShare(payload)))return menu(kind)
   await navigator.share(payload)
   dialog.current.close()
  }catch(e){if(e.name!=='AbortError')menu(kind)}
 }
 return <>
 <div className="two"><button className="yellow" onClick={()=>send('talk')}>카카오톡 공유</button><button onClick={()=>copy(url)}>링크 복사</button></div>
 <div className="two"><button className="stories" onClick={()=>menu('story')}>스토리 올리기</button><button className="direct" onClick={()=>menu('dm')}>DM 보내기</button></div>
 <dialog ref={dialog} className="shareSheet" aria-labelledby="sheetTitle" onClick={e=>{if(e.target===dialog.current)dialog.current.close()}}>
 <div>
 <button className="dismiss" aria-label="닫기" onClick={()=>dialog.current.close()}>×</button>
 <h3 id="sheetTitle">{{talk:'카카오톡 공유',story:'인스타 스토리 올리기',dm:'인스타 DM 보내기'}[mode]}</h3>
 {mode==='story'?<>
 <img src={images[1]} alt="스토리 카드 미리보기"/>
 {story&&<button className="stories" onClick={()=>send('story')}>공유창에서 Instagram 선택</button>}
 <p>스토리 항목이 없으면 카드를 저장한 뒤 인스타그램에서 내 스토리에 추가해 주세요.</p>
 <button disabled={!images[1]} onClick={()=>save(1)}>스토리 카드 저장 ↓</button>
 <a href="https://www.instagram.com/" target="_blank" rel="noopener noreferrer">Instagram 열기 ↗</a>
 </>:<>
 {mode==='dm'&&navigator.share&&<button className="direct" onClick={()=>send('dm')}>공유창에서 Instagram 선택</button>}
 <p>{mode==='talk'?'여기서는 공유창을 열 수 없어요. 카카오톡 상단 메뉴의 공유 버튼을 이용하거나 Chrome 또는 Safari에서 열어 주세요.':'친구에게 이 프로필을 보내려면 링크를 복사하고 인스타그램 대화에 붙여넣어 주세요.'}</p>
 {mode==='talk'&&images[0]&&<img src={images[0]} alt="프로필 카드"/>}
 <button onClick={()=>copy(url)}>프로필 링크 복사</button>
 {mode==='dm'&&<a href="https://www.instagram.com/direct/inbox/" target="_blank" rel="noopener noreferrer">인스타그램 메시지함 열기 ↗</a>}
 </>}
 <small role="status">{note}</small>
 </div></dialog>
 </>
}
function Profile({people,preview,back,canInvite}){
 const [note,notify]=useState(''),[images,setImages]=useState([]),[invite,setInvite]=useState('')
 const id=people.map(p=>p.slug).join('+'),pair=people.length===2,example=people.every(p=>examples[p.slug]),url=location.origin+'/p/'+id+'?utm_source=share&utm_medium=share&utm_campaign=profile'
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
 async function copy(link){window.gpActivity?.('share_link');try{await navigator.clipboard.writeText(link);notify('링크를 복사했어요.')}catch{window.prompt('링크를 복사해 주세요.',link)}}
 async function together(){
  try{
   let token=example?id:(await call({op:'invite',slug:id,owner:sessionStorage.getItem('mini-owner-'+id)})).invite
   let link=location.origin+'/profile?utm_source=share&utm_medium=share&utm_campaign=pair&join='+encodeURIComponent(token)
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
 useEffect(()=>{if(location.hash==='#friends')document.getElementById('friends')?.scrollIntoView()},[id])
 return <article className="profile" data-theme={people[0].theme||'sky'}>
 {preview?<div className="notice">내 기기에서만 보는 미리보기 · 주소 미등록 <button onClick={back}>수정하기</button></div>:example?<div className="eyebrow">GUJOPICK ORIGINAL　 /　 공개 예시</div>:null}
 <Stage people={people}/>
 <div className="tip">AI로 만든 3D 캐릭터 · 드래그해서 돌려보세요</div>
 <div className={'bios '+(pair?'pair':'')}>{people.map((p,i)=><div key={i}>
 <h1>{p.name}</h1><b className={blue}>{p.job}</b><p>{p.bio}</p>
 {p.instagram&&<a className="plink igLink" href={'https://www.instagram.com/'+encodeURIComponent(p.instagram)+'/'} target="_blank" rel="nofollow noopener noreferrer ugc"><svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.4" cy="6.7" r=".6"/></svg><span>@{p.instagram}</span>↗</a>}
 {p.instagram&&<a className="plink dmOwner" href={'https://ig.me/m/'+encodeURIComponent(p.instagram)} target="_blank" rel="nofollow noopener noreferrer ugc">{p.name}님에게 DM 보내기 ↗</a>}
 {p.links.map(link=><a className="plink" key={link} href={link} target="_blank" rel="nofollow noopener noreferrer ugc">{new URL(link).hostname}　↗</a>)}
 {p.shop&&<Shop p={p}/>}
 {pair&&!preview&&<a className="sub" href={'/p/'+p.slug}>개인 프로필 ↗</a>}
 </div>)}</div>
 {pair?<section className="share"><PhotoStrip people={people}/></section>:!preview&&<Friends key={id} people={people}/>}
 <section className="share"><h2>프로필 공유하기</h2>
 {!preview&&<Sharing key={id} {...{url,people,images,copy,save,note,notify}}/>}
 <div className="two"><button onClick={()=>save(1)} disabled={!images[1]}>스토리 저장 ↓<small>1080 × 1920</small></button><button onClick={()=>save(0)} disabled={!images[0]}>피드 저장 ↓<small>1080 × 1080</small></button></div>
 {!preview&&<ProfileQR key={id} id={id}/> }
 {!preview&&!pair&&(example||canInvite||sessionStorage.getItem('mini-owner-'+id))&&<button className="primary" onClick={together}>친구랑 같이 서기 ＋ 네컷 만들기</button>}
 {invite&&<p className="notice">초대 링크를 친구에게 보내세요. <a href={invite}>초대 화면 열기 ↗</a>{example&&<a className="block" href={'/p/'+id+'+'+(id==='yuna'?'minjun':'yuna')}>합본 예시 보기 ↗</a>}</p>}
 <p role="status">{note}</p></section>
 {people.filter(p=>p.shop).map(p=><section className="business" key={p.slug}><h2>사장님 가게 홈페이지도<br/>이렇게 만들어드려요.</h2><p>시안 먼저 보고 마음에 들 때만 99,000원</p><small>호스팅·도메인은 선택사항이며 비용은 별도입니다.</small>
 <a className="primary" href={'/order.html?'+new URLSearchParams({miniShop:p.shop,miniIndustry:p.industry})+'#/homepage'}>무료 시안 신청하기 →</a></section>)}
 <a className="sub" href="/photo">친구와 실사 네컷 찍기 ↗</a><a className="sub" href="/profile">내 미니 프로필 만들기 →</a><Badge/></article>
}
export default function Mini(){
 const [view,show]=useState(null),[invite,setInvite]=useState(''),[ready,start]=useState(false),[error,fail]=useState('')
 useEffect(()=>{
  const q=new URLSearchParams(location.search),token=q.get('join')||''
  if(token)setInvite(token)
  if(location.pathname.startsWith('/p/')){
   let id=decodeURIComponent(location.pathname.slice(3)).replace(/\/$/,'')
   if(['minjun','yuna','minjun+yuna','yuna+minjun'].includes(id))show({people:id.split('+').map(k=>examples[k])})
   else if(enabled)call({op:'get',slug:id}).then(d=>show({people:d.people,canInvite:d.canInvite})).catch(()=>fail('프로필을 찾을 수 없어요.'))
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
 return <><Head><title>{view?view.people.map(p=>p.name).join(' + ')+' · 구조픽 미니 프로필':'무료 미니 프로필 만들기 · AI 캐릭터와 QR 코드 | 구조픽'}</title><meta name="viewport" content="width=device-width, initial-scale=1"/></Head>
 <header className="top"><a href="/" className="logo"><img src="/brand/mark.webp?v=1" width="28" height="28" alt="" style={{display:'inline-block',width:28,height:28,verticalAlign:-7,marginRight:6}}/>구조픽<span>MINI ME</span></a><a href={view?'/profile':'/p/minjun'}>{view?'내 프로필 만들기':'완성 예시'} ↗</a></header>
 <main>{error?<p className="notice">{error}</p>:<>
 <div hidden={!!view||!ready||typeof window!=='undefined'&&location.pathname.startsWith('/p/')}>
 <Form invite={invite} onPreview={preview}/>
 <section className="extras"><small>COMING SOON　 /　 유료 옵션 준비 중</small><h2>내 브랜드에 맞게, 더 자유롭게</h2><div className="two"><div><b>프로필 플러스</b><p>배지 제거 · 내 도메인 연결 · 내용 수정</p></div><div><b>3D 스튜디오</b><p>실제 3D 모델 파일(GLB) 제작</p></div></div></section>
 <footer>구조픽 미니 프로필　 ·　 8방향 × 3각도 이미지 회전 방식</footer></div>
 {view&&<Profile {...view} back={()=>{show(null);window.scrollTo(0,0)}}/>}</>}</main></>
}
