import {original,read,hall} from './showroom.mjs'
import {slotsFor,counts} from './frame-copy.mjs'
import {parseHTML} from 'linkedom'
import fs from 'node:fs'
import {runInNewContext} from 'node:vm'
export function makeFrames(path){
 fs.writeFileSync(path+'/industry-motion.js',read('dealer/vendor/three-kit.r186.js')+'\n;'+read('studio/industry-motion.js'))
 const source=read(path+'/assets/index-e56e1dsf.js'),libs={}
 const literals=source.slice(source.indexOf('var gg='),source.indexOf('var Gg='))
 if(!literals.startsWith('var gg=')||!literals.includes('var $g='))throw Error('Review Three / Meshopt bundle')
 runInNewContext(literals,libs,{timeout:1000,contextCodeGeneration:{strings:false,wasm:false}})
 fs.writeFileSync(path+'/velora-libs.js',libs.gg+'\n;\n'+libs.$g)
 const asset=name=>{
  const file=fs.readdirSync(path+'/assets').find(x=>x.startsWith('supercar-'+name+'-')&&/\.(mp4|glb)$/.test(x))
  if(!file)throw Error('Missing '+name)
  return '/assets/'+file
 }
 const media={hero:asset('hero-landscape'),heroP:asset('hero-portrait'),city:asset('city-landscape'),cityP:asset('city-portrait'),drive:asset('cockpit-landscape'),driveP:asset('cockpit-portrait')}
 const runtime=fs.readFileSync('studio/frame-runtime.js','utf8')
 const files=fs.readdirSync('pension').filter(x=>/^\d\d-.*\.html$/.test(x)).sort()
 if(files.length!==10)throw Error('Check pension catalog')
 files.push('fashion14.html','stay/index.html','bike/index.html','dealer/index.html','forge13.html','supercar')
 files.forEach((file,i)=>{
  const {document:d}=parseHTML(original(i<10?'pension/'+file:file,path))
  const id=String(i+1).padStart(2,'0'),slots=slotsFor(i)
  let code=[...d.querySelectorAll('script')].at(-1).textContent
  const css=i===13?read('dealer/css/dealer.css').replace('../fonts/ArchivoBlack.ttf','data:font/ttf;base64,'+fs.readFileSync('dealer/fonts/ArchivoBlack.ttf').toString('base64')):i>=14?[...d.querySelectorAll('style')].map(x=>x.textContent).join('\n').replace(/url\([^)]*\)/g,'none'):d.querySelector('style').textContent
  if(i>=13){
   for(const el of d.querySelectorAll('source'))el.remove()
   for(const el of d.querySelectorAll('video,[style]')){el.removeAttribute('poster');el.removeAttribute('src');if(el.getAttribute('style')?.includes('url('))el.removeAttribute('style')}
  }
  for(const el of d.querySelectorAll('script,style'))el.remove()
  let index=0,photo=0
  function walk(el){
   if(el.localName==='svg')return
   for(const x of el.childNodes){
    if(x.nodeType===3&&x.textContent.trim()){
     const v=slots[index++]
     if(v)x.textContent='{{'+v+'}}'
     else if(i>=13||/[가-힣]/.test(x.textContent))x.textContent=''
    }else walk(x)
   }
  }
  walk(d.body)
  if(index!==counts[i])throw Error('Review changed frame slots '+id+' '+index)
  for(const x of d.querySelectorAll('*')){
   for(const a of [...x.attributes])if(a.name==='srcset'||a.name==='title'||/^on/i.test(a.name)||a.name==='placeholder'||/^https?:/.test(a.value))x.removeAttribute(a.name)
   if(x.localName==='img'){x.removeAttribute('src');x.alt='';x.dataset.pic=String(photo++)}
   if(x.hasAttribute('data-count')){x.removeAttribute('data-count');x.dataset.gpCount=''}
   if(x.hasAttribute('data-text'))x.dataset.text=x.textContent
   if(x.hasAttribute('data-dot'))x.dataset.dot=String([...d.querySelectorAll('[data-dot]')].indexOf(x)+1).padStart(2,'0')
   if(x.hasAttribute('data-title'))x.dataset.title='{{N}}'
   if(x.hasAttribute('aria-label')&&/[가-힣]/.test(x.getAttribute('aria-label')))x.removeAttribute('aria-label')
  }
  // Keep the original navigation, slides, dates and scrolling. No sample booking or totals.
  const beforeCalc=({'03':'guests=Math.max(1,guests);guestsEl.textContent=guests;', '04':'gpChoice=state.room;', '05':'gpChoice=Math.max(0,Object.values(ROOMS).indexOf(state.room));','08':'gpChoice=Math.max(0,Object.keys(ROOMS).indexOf(String(selectedRoom())));','09':'guests=Math.max(1,guests);document.getElementById("guestVal").textContent=guests;','10':'guests=Math.max(1,guests);document.getElementById("guestVal").textContent=guests;gpChoice=Math.max(0,Object.keys(ROOMS).indexOf(String(currentRoom)));'})[id]||''
  code=code.replace(/function calc\(\)\s*\{/,'function calc(){'+beforeCalc+'return gpSync();').replace(/https?:\/\/[^'"\s]+/g,'')
   .replace(/(var|const) ROOMS\s*=\s*(\[.*?\]|\{.*?\})\s*;/s,'$1 ROOMS=gpRooms($2);')
   .replace(/var DAY = \[.*?\];/s,'var DAY=gpDay;')
   .replace(/const items = \[.*?\];/s,'const items=["01","02","03"];')
   .replaceAll('선택된 객실','선택됨').replaceAll('이 객실로 계산하기','선택하기').replaceAll('이 객실 선택','선택하기')
   .replace(/o.textContent=r.name\+.*?;/,'o.textContent=gpItem(i).name;')
   .replaceAll('1박 기준','안내').replaceAll('1박 · 기준 ${r.base}명','안내').replaceAll('${fmt(r.price)}원','${r.display}').replaceAll('${fmt(r.price)}','${r.display}').replaceAll('<span class="won">원</span>','')
  if(id==='02')code=code.replace(/var OPTIONS=\[.*?\];/s,`var OPTIONS=gpList.slice(3).map((x,i)=>({id:'gp'+i,name:gpEscape(x.name),desc:gpEscape(x.desc),price:gpAmount(x.price),perNight:false}));`).replace('state.guests-r.base)*30000*n','state.guests-r.base)*r.gpExtra*n').replace('[3,4,11,18,25].forEach','[].forEach').replace(/function update\(\)\{/, 'function update(){state.guests=+document.getElementById("guests").value;renderRooms();renderOptions();document.querySelectorAll("#optList input").forEach((v,j)=>v.dataset.gpFee=OPTIONS[j].price);gpCalendar(state);return;').replace(/el.innerHTML=.*?;\s*el.querySelector/s,'gpCard(el,i,c,state.room===i);el.querySelector')
  if(id==='11')code=code.replace(/const items=.*?;let i=/s,'const items=gpList.map((x,k)=>[x.name,x.price,gpPic(k)]);let i=').replace('name.textContent','document.getElementById("name").textContent').replace('d.innerHTML='+String.fromCharCode(96)+'<img src="${x[2]}" alt="${x[0]}">'+String.fromCharCode(96),'const img=document.createElement("img");img.src=x[2];img.alt=x[0];d.append(img)').replace('render();\n','render();\n')
  if(id==='12')code=code.replace(/won=d=>.*?;\nconst cal=/, `won=d=>gpAmount([5,6].includes(d.getDay())?gpItem(0).extra[0]:0)||gpAmount(gpItem(0).price),full=d=>(gpItem(0).extra[1]||'').split(',').map(x=>x.trim()).includes([d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-'));
const cal=`).replace("won(d)/1e4+'만'", "won(d)?(won(d)%10000===0?won(d)/10000+'만':won(d).toLocaleString('ko-KR')):'문의'").replace(/\$\('at'\).innerHTML=pick.*?;\$\('send'\)/,"$('at').textContent=pick?d.toLocaleDateString('ko-KR')+' · '+(won(d)?'1박 '+won(d).toLocaleString('ko-KR')+'원':'요금 문의'):'날짜를 선택해 주세요.';$('send')").replace(/\$\('send'\).onclick=.*?\n/,"$('send').onclick=()=>gpContacts.open=true;\n").replace("$('sunset').textContent=hm(set)","$('sunset').textContent=gpData.T")
  if(id==='13')code=code.replace(/const BIKES=\[.*?const KIND=.*?;/s,`const detailed=gpList.some(v=>v.extra.some(Boolean))&&/바이크|오토바이|이륜차|모터사이클/.test(pBiz.industry),ROWS=detailed?['냉간 시동','앞 포크','프레임','타이어 남은 양','브레이크 패드','체인','사고·수리 기록','외관']:['항목','설명','가격','문의','시간','휴무','주소','상호'],BIKES=gpList.map(v=>{
   const [year,km,cc,inspection]=v.extra,checks=(inspection||'').split(',').map(x=>x.trim())
   const desc=detailed?[year&&year+'년',km&&km+'km',cc&&cc+'cc'].filter(Boolean).join(' · '):gpData.I
   return [gpEscape(v.name),gpEscape(desc||gpData.I),Number(km)||0,Number(cc)||0,gpEscape(v.price),gpEscape(v.desc),(detailed?ROWS.map((_,j)=>checks[j]||'미입력'):[v.name,v.desc,v.price,gpData.P,gpData.T,gpData.R,gpData.L,gpData.N]).map(gpEscape)]
  }),KIND=detailed?[['전체',()=>1],['125cc 이하',b=>b[3]>0&&b[3]<=125],['126–400cc',b=>b[3]>125&&b[3]<=400],['400cc 초과',b=>b[3]>400]]:[['전체',()=>1],['가격 표시',b=>/[0-9]/.test(b[4])],['문의',b=>!/[0-9]/.test(b[4])]];`)
   .replace("cur=+d.see;sheet()", "cur=Number(d.see)%BIKES.length;sheet()").replace("book(+d.ride)", "book(Number(d.ride)%BIKES.length)")
   .replace('if(!await ride(me))return;', 'if(/바이크|오토바이|이륜차|모터사이클/.test(pBiz.industry)&&!await ride(me))return;')
   .replaceAll('`img/ride-', '`/bike/img/ride-').replaceAll('`img/${n}.webp`','`/bike/img/${n}.webp`')
   .replaceAll('img/moto-${i}.webp','${gpEscape(gpPic(i))}').replaceAll('img/moto-${cur}.webp','${gpPic(cur)}')
   .replaceAll('${b[1]}년 · ${b[2].toLocaleString()}km · ${b[3]}cc','${b[1]}').replaceAll('${b[1]}년','${b[1]}').replaceAll('${b[4]}만 원','${b[4]}')
   .replaceAll('검수표','${detailed?"검수표":"상세 정보"}').replaceAll('시승 예약</button>','${detailed?"시승 예약":"방문 문의"}</button>').replace('const WAY=[','const WAY=[')
   .replace(/const WAY=\[.*?;\s*\$\('hexs'\)/s,"const WAY=[['안내',gpData.L,[[72,310],[190,310],[190,150],[190,90],[204,90]],[[0,'위치',gpEscape(gpData.L)],[2,'이용 시간',gpEscape(gpData.T)],[4,'전화',gpEscape(gpData.P)]]]];$('hexs')")
   .replace("'서울 중랑구 구조로 27, 1층'",'gpData.L').replace('견본이라 실제 주소는 아니에요.','').replace("on?'지금 영업 중':'지금은 닫혀 있어요'",'gpData.T')
   .replace(/\$\('send'\).textContent=\[.*?;/,"$('send').textContent=gpData.Q;")
  if(id==='12')code=code.replace(/\$\('ct'\).textContent=.*?;\$\('cl'\).textContent=.*?;/,"$('ct').textContent=gpData.T;$('cl').textContent=gpData.N;")
  if(id==='13')code="document.documentElement.classList.add('js');"+code

  if(i===13)code=hall()
  if(i===14)code=read('studio/forge-bind.js').replace('/* DRAW */',read(file).split('\n').slice(99,117).join('\n').replace('idx=n','idx=n;v.dataset.scene=n;v.poster=gpPic(n)'))
  if(i===15){
   const lines=original(file,path).split('\n')
   code=read('studio/velora-bind.js').replace('/* ORIGINAL */',()=>[...lines.slice(836,855),...lines.slice(1091,1232),...lines.slice(1320,1326)].join('\n'))
  }
  if(i===14||i===15){
   const car=i===15?original(file,path).split('/* ================= 3D STUDIO')[1].split('*/').slice(1).join('*/').split('</script>')[0].replace(String.raw`].join("\\n")`,String.raw`].join("\n")`).replace('assets/huracan-evo.glb',asset('huracan-evo')):''
   code+='\n;'+read('studio/vehicle.js').replace('/*SOURCES*/',()=>JSON.stringify(media)).replace('/*CAR3D*/',()=>car)
  }
  const output='(()=>{const gpFrame='+JSON.stringify({id,css,html:d.body.innerHTML})+';\n'+runtime+'\n;(()=>{\n'+code+'\n})();gpSync();})();'
  fs.writeFileSync(path+'/frame-'+id+'.js',output)
 })
}
