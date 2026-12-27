import {styles,businessPage,business,wearKeys} from './self.mjs'
import fs from 'node:fs'
export function preview(dir,source){
 const write=(name,body)=>fs.writeFileSync(dir+'/'+name,body)
 const images={}
 ;['cover','second','third','fourth','fifth'].forEach((k,i)=>{
  const color=['#78593d','#234960','#625e67','#476b66','#603a40'][i]
  images[k]='/sample-device-'+i+'.svg'
  write(images[k].slice(1),`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1100"><defs><linearGradient id="light" x2=".8" y2="1"><stop stop-color="#fff" stop-opacity=".66"/><stop offset=".55" stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#000" stop-opacity=".58"/></linearGradient><radialGradient id="lens"><stop stop-color="#152138"/><stop offset=".36" stop-color="#435679"/><stop offset=".43" stop-color="#090909"/><stop offset=".94" stop-color="#1a1a1a"/><stop offset="1" stop-color="#bbb"/></radialGradient></defs><path fill="${color}" d="M0 0h1000v1100H0z"/><path fill="url(#light)" d="M0 0h1000v1100H0z"/><g transform="rotate(${i%2?16:-18} 500 550)"><rect x="322" y="191" width="390" height="792" rx="67" fill="#000" opacity=".24"/><rect x="300" y="150" width="390" height="792" rx="67" fill="${color}" stroke="#222" stroke-width="9"/><rect x="300" y="150" width="390" height="792" rx="67" fill="url(#light)" stroke="#fff" stroke-opacity=".6" stroke-width="3"/><rect x="321" y="170" width="184" height="200" rx="49" fill="url(#light)"/><g fill="url(#lens)"><circle cx="372" cy="222" r="43"/><circle cx="372" cy="315" r="43"/><circle cx="458" cy="268" r="43"/></g><circle cx="456" cy="197" r="14" fill="#fff4dc"/></g></svg>`)
 })
 const base={shop:'전자마켓',industry:'중고폰 매입',representative:'시험대표',phone:'000-0000-0000',registration:'0000000000',address:'인천광역시',hours:'평일 10시 – 18시',closed:'주말',tagline:'내 폰의 가치, 상태부터 꼼꼼하게',intro:'기종과 용량, 액정 상태를 알려주세요. 기기별 매입 조건과 준비할 내용을 안내합니다.',items:'아이폰 | 상태별 견적 | 배터리 성능과 저장 용량을 확인해 주세요.\n갤럭시 | 상태별 견적 | 화면 잔상과 외관 상태를 알려주세요.\n폴더블 | 상태별 견적 | 힌지와 내부 화면을 확인해 주세요.',team:'전자마켓 | 매입 상담 | 기종별 견적 안내'}
 for(const [template] of styles)write('demo-'+template+'.html',businessPage(business({...base,template,...(wearKeys[template]?{shop:'예시 옷장',industry:'의류',tagline:'지금 입기 좋은 옷',intro:'의류 쇼핑몰 체험',items:''}:{})}),wearKeys[template]?{}:images))
 write('demo-original.js',source.split('var Xg=document.querySelector("[data-generated-space-root]")')[0].replace('window.websiteActions(Rp,FR,()=>Jt)','{}')+`\nQd(document.querySelector('[data-generated-space-root]')).render(s(yR,{sample:Ce.find(x=>x.id==='hair'),onApply:()=>{},onBack:()=>scrollTo(0,0)}))`)
 write('demo-original.html',businessPage({...base,template:'hair'},images).replace('/customer-layout.js','/demo-original.js'))
 write('self-demo.html',`<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width,initial-scale=1"><title>구조픽 시안 비교</title><style>*{box-sizing:border-box}body{margin:0;display:flex;flex-direction:column;height:100dvh;font:14px system-ui}header{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:10px;background:#162436;color:white}button,select{font:inherit;max-width:48vw;border:none;border-radius:8px;padding:8px;background:white;color:#162436}iframe{width:100%;flex:1;border:0}</style><header><b>전자마켓 · 중고폰 매입 적용 예시</b><small>가상 정보와 예시 이미지</small><select aria-label="시안 선택">${styles.map(([k,n])=>'<option value="'+k+'" '+(k==='hair'?'selected':'')+'>'+n+'</option>').join('')}</select><button>미용실 원본 보기</button></header><iframe title="선택한 시안" sandbox="allow-scripts" src="/demo-hair.html"></iframe><script>const s=document.querySelector('select'),b=document.querySelector('button'),f=document.querySelector('iframe');function show(original){f.src='/demo-'+(original?'original':s.value)+'.html';b.textContent=original?'업체 적용 보기':'미용실 원본 보기'}s.onchange=()=>show(false);b.onclick=()=>{s.value='hair';show(!f.src.endsWith('original.html'))}</script></html>`)
 const samples=[
  ['phone','전자마켓','중고폰 매입','아이폰','갤럭시'],
  ['cup','오후커피','카페','플랫 화이트','카페라테'],
  ['dryer','온헤어','미용실','커트','스타일링'],
  ['laptop','데스크랩','노트북 판매','노트북','맥북'],
  ['beauty','아뜰리에','네일','젤 컬러','케어'],
  ['fitness','리듬','피트니스','개인 운동','그룹 수업'],
  ['food','계절밥상집','한식당','오늘의 한 상','점심 특선'],
  ['house','해솔','펜션','독채','테라스룸'],
  ['car','모노 오토','자동차','차량 상담','시승 문의'],
  ['bag','무드','패션','데일리백','미니백'],
  ['camera','스튜디오 봄','사진 촬영','프로필','가족사진'],
  ['brand','봄길','상담 서비스','방문 상담','온라인 상담']
 ]
 const motionStyles=['supercar','detailing','dealer-3d','cinematic','bike']
 for(const [key,shop,industry,a,b] of samples)for(const template of motionStyles){
  const profile=business({...base,shop,industry,items:a+' | 문의 | '+industry+' 상담\n'+b+' | 문의 | '+industry+' 안내',template,tagline:shop+' · '+industry,intro:a+' 및 '+b+' 문의를 받습니다.',team:''})
  write('motion-'+template+'-'+key+'.html',businessPage(profile,{}))
 }
 write('motion-demo.html',`<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><meta name="viewport" content="width=device-width,initial-scale=1"><title>구조픽 · 업종별 영상과 3D</title>
 <style>*{box-sizing:border-box}body{margin:0;background:#11151d;color:white;height:100dvh;display:flex;flex-direction:column;font:14px/1.5 system-ui}header{display:flex;align-items:center;padding:12px 4%;gap:10px;flex-wrap:wrap}b{margin-right:auto}select{border-radius:9px;padding:8px 12px;border:1px solid #435065;background:#202737;color:white;font:inherit;min-width:120px}small{color:#c2cee1}iframe{flex:1;width:100%;min-height:0;border:0}@media(max-width:620px){select{flex:1;max-width:49%}header{padding:8px 12px;gap:6px}}</style>
 <header><b>구조픽 · 영상과 3D</b><small>가상 업체와 예시 모형</small>
 <select id="style" aria-label="견본">${motionStyles.map((v,i)=>'<option value="'+v+'">'+['회전 스튜디오','스크롤 영상','3D 전시관','시네마틱','오프닝 영상'][i]+'</option>').join('')}</select>
 <select id="kind" aria-label="업종">${samples.map(([v,,label])=>'<option value="'+v+'">'+label+'</option>').join('')}</select></header>
 <iframe sandbox="allow-scripts" allow="autoplay" title="업종 적용 화면"></iframe>
 <script>const [design,kind]=document.querySelectorAll('select'),frame=document.querySelector('iframe');function render(){frame.src='/motion-'+design.value+'-'+kind.value+'.html'}design.onchange=kind.onchange=render;render()</script></html>`)
}
