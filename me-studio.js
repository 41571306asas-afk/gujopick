/* 구조픽 ME 편집기 화면. me.html이 넘겨준 함수(X)로만 원래 기능을 움직인다.
   저장 형식은 me.html의 read() 그대로이고, 새로 생긴 값은 style.look 하나뿐이다. */
window.GP_ME_STUDIO=function(X){
'use strict'
const {$,esc}=X,L=window.GP_ME_LOOK,art=window.GP_ME_STICKERS||[]
if(!L)return null
const body=document.body,phone=matchMedia('(max-width:780px)')
const make=html=>{const t=document.createElement('template');t.innerHTML=html.trim();return t.content.firstElementChild}
const svg=d=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>'
const P={
 link:'M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.300l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.700l1-1',stack:'M4 5h16v5H4zM4 14h16v5H4z',at:'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM16 8v5a2.5 2.5 0 0 0 5 0v-1a9 9 0 1 0-4 7.5',
 cam:'M4 8h3.500L9 5h6l1.5 3H20v11H4zM15.5 13a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0z',image:'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M9 9h.01',images:'M8 4h12v12H8zM4 8v12h12M8 13l4-4 3 3 2-2 3 3',
 title:'M5 6V5h14v1M12 5v14M9 19h6',text:'M4 6h16M4 11h16M4 16h10',rich:'M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z',list:'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',quote:'M5 7h5v6c0 2-1 4-4 4M14 7h5v6c0 2-1 4-4 4',
 slide:'M7 5h10v14H7zM3 8v8M21 8v8',half:'M4 5h16v14H4zM12 3v18M8 10h.01M8 14h.01',line:'M4 12h16M8 7h8M8 17h8',space:'M12 4v16M8 8l4-4 4 4M8 16l4 4 4-4',me:'M15.5 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0zM5 20a7 7 0 0 1 14 0',
 play:'M4 5h16v14H4zM10 9l5 3-5 3z',film:'M4 5h16v14H4zM8 5v14M16 5v14M4 12h16',short:'M7 3h10v18H7zM11 10l4 2.5-4 2.500z',note:'M9 18V5l11-2v13M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM20 16a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z',wave:'M4 10v4M8 6v12M12 9v6M16 4v16M20 10v4',
 chat:'M4 5h16v11H11l-5 4v-4H4z',form:'M6 3h12v18H6zM9 8h6M9 12h6M9 16h3',mail:'M3 6h18v12H3zM3 7l9 6 9-6',poll:'M5 20V10M12 20V4M19 20v-7',pen:'M4 20l1-5L16 4l4 4L9 19z',horn:'M4 10v4h4l9 5V5l-9 5zM20 10v4',ask:'M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18zM9.5 9.500a2.5 2.5 0 1 1 3.5 2.300c-.7.4-1 .9-1 1.700M12 16.700h.01',call:'M5 4h4l2 5-2.5 1.500a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A15 15 0 0 1 4 5a1 1 0 0 1 1-1z',talk:'M12 4c5 0 9 3 9 7s-4 7-9 7l-5 3 1-4c-3-1-5-3-5-6 0-4 4-7 9-7z',
 card:'M3 6h18v12H3zM10 11a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM5.5 15.500a2.5 2.5 0 0 1 5 0M14 10h4M14 14h3',copy:'M9 9h11v11H9zM5 15H4V4h11v1',find:'M16 10.500a5.5 5.5 0 1 1-11 0 5.5 5.5 0 0 1 11 0zM15 15l5 5',
 bag:'M5 8h14l1 12H4zM9 8V7a3 3 0 0 1 6 0v1',down:'M12 4v11M7 10l5 5 5-5M4 20h16',cap:'M2 9l10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5M22 9v6',gift:'M12 20C6 16 3 12 4 8.5 5 5 10 5 12 8.5 14 5 19 5 20 8.5 21 12 18 16 12 20z',cal:'M4 5h16v15H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4',crown:'M4 18l-1-10 5 4 4-7 4 7 5-4-1 10z',globe:'M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',menu:'M5 4h14v16H5zM8 8h5M16 8h.01M8 12h5M16 12h.01M8 16h5M16 16h.01',tag:'M4 4h8l8 8-8 8-8-8zM8 8h.01',ad:'M3 6h18v12H3zM7 15l2-6 2 6M7.7 13h2.600M14 9v6h1.500a3 3 0 0 0 0-6z',shop:'M4 10v10h16V10M3 10l2-6h14l2 6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0zM10 20v-5h4v5',
 pin:'M12 21c-4-5-7-8-7-11a7 7 0 0 1 14 0c0 3-3 6-7 11zM14.5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z',clock:'M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18zM12 7v5l3 2',timer:'M12 21a8 8 0 1 1 0-16 8 8 0 0 1 0 16zM12 9v4M9 2h6',day:'M4 5h16v15H4zM4 10h16M8 3v4M16 3v4M8 14h.01M12 14h.01M16 14h.01',path:'M6 4v16M6 7h.01M6 13h.01M10 7h9M10 13h9M10 19h6',num:'M4 5h7v6H4zM13 5h7v6h-7zM4 13h7v6H4zM13 13h7v6h-7z',steps:'M4 19h5v-5h5V9h6',
 file:'M6 3h8l4 4v14H6zM14 3v4h4M9 13h6M9 17h4',clip:'M8 12l6-6a3 3 0 0 1 4 4l-8 8a5 5 0 0 1-7-7l8-8',four:'M6 3h12v18H6zM9 6h6v5H9zM9 13h6v5H9z',spin:'M4 12a8 8 0 0 1 14-5l2 2M20 5v4h-4M20 12a8 8 0 0 1-14 5l-2-2M4 19v-4h4',
 gear:'M12 15.200a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.400zM19 12l2-1-1.5-4-2.3.5-1.4-1.300L16 4h-4.200l-.8 2.2-1.8.8L7 6 4 9l1.3 2v2L4 15l2.5 3.5 2.2-.8 1.8 1L11 21h4l.6-2.3 1.5-1.2 2.4.3L21 14z',plus:'M12 5v14M5 12h14',save:'M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6',edit:'M4 20h4L19 9l-4-4L4 16z',share:'M12 15V3M7 8l5-5 5 5M5 12v8h14v-8',open:'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',trash:'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13',turn:'M8 16L16 8M10 8h6v6M14 16H8v-6',spark:'M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM19 16v5M16.5 18.500h5',hist:'M4 12a8 8 0 1 0 3-6L4 9M4 4v5h5M12 8v5l3 2',wand:'M5 19L16 8M14 4v3M20 10h-3M19 5l-2 2M8 5v2M5 8h2',chev:'M7 10l5 5 5-5',bell:'M6 17V11a6 6 0 0 1 12 0v6l1.5 2h-15zM10 21h4',money:'M3 6h18v12H3zM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM6 9h.01M18 15h.01',sheet:'M4 4h16v16H4zM4 10h16M4 15h16M10 4v16',chart:'M4 19V5M4 19h16M8 15l4-4 3 2 5-6',team:'M12 8a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM3 19a6 6 0 0 1 12 0M15 5.500a3 3 0 0 1 0 5.500M17 14a6 6 0 0 1 4 5'
}
/* 블록: [색 묶음, 아이콘, 한 줄 설명, 비어 있을 때 할 일] */
const K={
 link:['link','link','주소 하나를 버튼으로','연결할 주소와 문구를 넣어 주세요'],group:['link','stack','여러 링크를 한 묶음으로','링크를 하나 이상 넣어 주세요'],sns:['link','at','채널 아이콘 한 줄','채널 주소를 넣어 주세요'],social:['link','cam','내 계정으로 연결','아이디를 넣어 주세요'],imageLink:['link','image','사진을 누르면 이동','사진과 주소를 넣어 주세요'],
 about:['basic','me','소개글과 태그','소개글이나 태그를 적어 주세요'],title:['basic','title','구간을 나누는 큰 글자','제목을 적어 주세요'],text:['basic','text','자유롭게 쓰는 글','내용을 적어 주세요'],rich:['basic','rich','굵게, 형광펜, 밑줄','내용을 적어 주세요'],list:['basic','list','체크, 번호 목록','항목을 적어 주세요'],quote:['basic','quote','강조하고 싶은 한마디','문구를 적어 주세요'],line:['basic','line','얇은 선 하나',''],space:['basic','space','블록 사이 띄우기','높이를 정해 주세요'],
 photo:['media','image','사진 한 장 크게','사진을 올려 주세요'],gallery:['media','images','사진 여러 장','사진을 올려 주세요'],slider:['media','slide','옆으로 넘기는 사진','사진을 올려 주세요'],beforeAfter:['media','half','전후를 밀어서 비교','전후 사진을 올려 주세요'],
 video:['media','play','유튜브 영상 재생','유튜브 주소를 넣어 주세요'],clips:['media','film','영상 여러 개','영상 주소를 넣어 주세요'],tiktok:['media','short','틱톡 영상 재생','틱톡 영상 주소를 넣어 주세요'],vimeo:['media','play','비메오 영상 재생','비메오 주소를 넣어 주세요'],movie:['media','film','영상 파일 주소 재생','영상 주소를 넣어 주세요'],musicList:['media','note','듣고 싶은 곡 모음','곡과 주소를 넣어 주세요'],spotify:['media','note','곡, 앨범 바로 듣기','스포티파이 주소를 넣어 주세요'],soundcloud:['media','wave','음원 바로 듣기','사운드클라우드 주소를 넣어 주세요'],audio:['media','wave','음원 파일 재생','음원 주소를 넣어 주세요'],
 inquiry:['talk','chat','손님 문의 받기','문의 제목을 적어 주세요'],application:['talk','form','참가, 상담 신청 받기','신청 제목을 적어 주세요'],subscribe:['talk','mail','이메일, 번호 모으기','제목을 적어 주세요'],poll:['talk','poll','의견 투표 받기','선택지를 두 개 이상 넣어 주세요'],guest:['talk','pen','방문자가 남기는 글','제목을 적어 주세요'],notice:['talk','horn','꼭 알릴 소식','공지 제목과 내용을 적어 주세요'],faq:['talk','ask','접었다 펴는 답변','질문과 답변을 적어 주세요'],contact:['talk','call','전화, 문자 버튼','전화번호를 넣어 주세요'],mail:['talk','mail','메일 쓰기 버튼','이메일 주소를 넣어 주세요'],kakao:['talk','talk','채널, 오픈채팅 연결','카카오톡 주소를 넣어 주세요'],vcard:['talk','card','휴대폰에 번호 저장','이름과 전화번호를 넣어 주세요'],copytext:['talk','copy','계좌, 코드 복사','복사할 내용을 넣어 주세요'],pageSearch:['talk','find','페이지 안에서 찾기','안내 문구를 적어 주세요'],
 goods:['sell','bag','주문 요청 받기','상품 이름을 적어 주세요'],digital:['sell','down','파일, 전자책 판매','자료 이름을 적어 주세요'],vod:['sell','cap','강의 신청 받기','강의 이름을 적어 주세요'],reservation:['sell','cal','날짜, 시간, 정원 관리','예약 제목을 적어 주세요'],tip:['sell','gift','응원과 후원 받기','제목을 적어 주세요'],membership:['sell','crown','매달 받는 정기 결제','금액과 결제 주소를 넣어 주세요'],globalShop:['sell','globe','달러, 엔화로 판매','가격과 결제 주소를 넣어 주세요'],menuList:['sell','menu','메뉴와 가격표','메뉴를 하나 이상 넣어 주세요'],affiliate:['sell','tag','추천 상품과 광고 고지','주소와 고지 문구를 넣어 주세요'],sponsor:['sell','ad','광고 배너 자리','사진, 주소, 표시 문구를 넣어 주세요'],
 location:['info','pin','지도와 길찾기','주소를 넣어 주세요'],hours:['info','clock','요일별 여는 시간','요일과 시간을 넣어 주세요'],calendar:['info','day','내 캘린더에 추가','날짜를 정해 주세요'],countdown:['info','timer','마감까지 남은 시간','마감 시각을 정해 주세요'],timeline:['info','path','경력과 이력','시기와 내용을 적어 주세요'],steps:['info','steps','순서대로 안내','단계를 적어 주세요'],statsBox:['info','num','성과를 숫자로','항목과 숫자를 넣어 주세요'],profileCard:['info','card','팀원, 강사 소개','이름과 사진을 넣어 주세요'],
 storefront:['file','shop','내 스토어로 연결','스마트스토어 주소를 넣어 주세요'],attachment:['file','clip','파일 주소 연결','파일 주소를 넣어 주세요'],pdfShare:['file','file','PDF 바로 받기','PDF를 올려 주세요'],fourFrame:['file','four','구조픽 네컷 사진','네컷 사진을 올려 주세요'],spinCard:['file','spin','360도 도는 내 캐릭터','미니 프로필 이름을 넣어 주세요']
}
const groups=[['자주 쓰는 블록','link group sns photo inquiry reservation'],['링크','link group sns social imageLink'],['글과 정리','about title text rich list quote line space'],['사진과 영상','photo gallery slider beforeAfter video clips tiktok vimeo movie musicList spotify soundcloud audio'],['문의와 소통','inquiry application subscribe poll guest notice faq contact mail kakao vcard copytext pageSearch'],['판매와 예약','goods digital vod reservation tip membership globalShop menuList affiliate sponsor'],['매장과 일정','location hours calendar countdown timeline steps statsBox profileCard'],['파일과 연결','storefront attachment pdfShare fourFrame spinCard']]
const tile=(k,cls='')=>{const m=K[k]||['basic','plus'];return '<span class="bIcon t-'+m[0]+' '+cls+'">'+svg(P[m[1]])+'</span>'}
const icon=(tone,key)=>'<span class="bIcon t-'+tone+'">'+svg(P[key])+'</span>'

/* ---------- 화면 틀 ---------- */
body.classList.add('meS2')
const studio=$('studio'),edit=$('edit'),stage=$('stage'),dash=$('dashboard'),nav=$('meNav')
const side=make('<div id="side"></div>'),rail=make('<nav id="rail" aria-label="내 페이지"></nav>')
studio.prepend(rail,stage);studio.append(side);side.append(nav,edit,dash)
edit.hidden=false
stage.append(make('<div id="phoneFoot"></div>'))
$('preview').textContent='미리보기'

/* 프로필을 블록 목록 맨 위 카드로 */
const card=make('<div id="profCard"></div>')
$('base').before(card);card.append($('meProfile'),$('base'))
const helpers=make('<div id="helpers" role="group" aria-label="빠르게 시작하기"></div>')
card.before(helpers)
helpers.innerHTML='<button type="button" data-h="quickME">'+svg(P.wand)+'상호·업종으로 초안</button><a href="/me/cases">'+svg(P.stack)+'템플릿 36종</a><button type="button" data-h="moveME">'+svg(P.link)+'리틀리에서 가져오기</button><button type="button" data-h="composeMe">'+svg(P.image)+'사진에 맞춰 자동 구성</button><button type="button" data-h="aiPage">'+svg(P.spark)+'AI 초안</button>'
helpers.onclick=e=>{const h=e.target.closest('[data-h]')?.dataset.h;if(h)$(h).click()}
const [secMe,secGal,secIg]=$('base').querySelectorAll(':scope>section')
const field=id=>$(id).closest('label')
const heroPick='<div class="lab">사진 배치</div><div class="opts" style="--n:5">'+Object.entries(L.heroes).map(([k,t])=>'<button type="button" data-set="look.hero" data-v="'+k+'"><span class="ho h-'+k+'">'+(k==='text'?'':k==='cover'?'<b></b><b></b>':'<b></b>')+'<u></u><u></u></span>'+t+'</button>').join('')+'</div>'
{
 const old=[...secMe.children],portrait=$('portrait'),coverLabel=document.querySelector('label[for=cover]'),cover=$('cover')
 const box=make('<div>'+heroPick+'<div class="pfTop"><div></div></div></div>')
 const photo=make('<label class="pfPhoto" for="cover" title="사진 바꾸기"><i>'+svg(P.cam)+'</i></label>')
 photo.prepend(portrait);box.querySelector('.pfTop').prepend(photo)
 const actions=box.querySelector('.pfTop>div')
 coverLabel.className='soloBtn';coverLabel.innerHTML=svg(P.image)+'대표 사진 고르기'
 const place=make('<button type="button" class="soloBtn">사진 위치 맞추기</button>');place.onclick=X.artRoom
 const btns=make('<div class="rowBtns"></div>');btns.append(coverLabel,place)
 actions.append(btns,make('<small>본인 사진이나 써도 되는 사진만 올려 주세요. 15MB 이하</small>'))
 const names=make('<div class="cols"></div>'),info=make('<div class="cols"></div>')
 $('en').required=false;$('en').placeholder='비워도 돼요';$('job').placeholder='예) 포토그래퍼';$('city').placeholder='예) 서울 연남동'
 const relabel=(id,t)=>{const l=field(id);l.firstChild.textContent=t;return l}
 names.append(relabel('name','이름 · 상호'),relabel('en','영문 이름 (선택)'))
 info.append(relabel('job','하는 일 · 업종'),relabel('city','활동 지역 (선택)'))
 const pocketAbout=make('<div class="pocket" data-for="about"></div>')
 pocketAbout.append($('bio').previousElementSibling,$('bio'),field('tags'),make('<small>쉼표로 나누면 태그가 돼요.</small>'))
 const pocketGal=make('<div class="pocket" data-for="gallery"></div>');pocketGal.append(...secGal.children)
 pocketGal.querySelector('h2').outerHTML='<label style="margin:0">사진 최대 6장</label>'
 pocketGal.querySelector('small').textContent='올린 사진을 누르면 빠져요.'
 const pocketIg=make('<div class="pocket" data-for="social"></div>');pocketIg.append(field('ig'))
 const parking=make('<div id="parking"></div>');parking.append(pocketAbout,pocketGal,pocketIg)
 const store=make('<div hidden></div>');store.append(...old.filter(n=>n.parentElement===secMe))
 secMe.append(box,cover,names,info,store,parking)
 secGal.remove();secIg.remove()
}
const pockets=Object.fromEntries([...document.querySelectorAll('.pocket')].map(p=>[p.dataset.for,p]))
$('addMore').innerHTML=svg(P.plus).replace('<svg','<svg width="20" height="20"')+'블록 추가'
let profile=false
function openProfile(v=true){profile=v;$('base').hidden=!v;card.classList.toggle('open',v)}
$('meProfile').onclick=()=>{const v=!profile;if(v){X.opened='';X.deck()}openProfile(v);X.refresh();if(v)screen.scrollTop=0}

/* ---------- 디자인 탭 ---------- */
// [이름, 바탕, 글자, 버튼, 모양, 둥글기, 나머지]
const looks=[
 ['깨끗한 흰색','#ffffff','#14181f','#14181f','soft',14,{tone:'point',shade:'soft',depth:3}],
 ['구조픽 블루','#f1f5ff','#10204a','#2457ec','pill',40,{}],
 ['별빛 밤',0,0,0,'pill',40,{scene:'star',tone:'point'}],
 ['벚꽃 바람',0,0,0,'pill',40,{scene:'blossom',font:'batang'}],
 ['오로라',0,0,0,'soft',14,{scene:'aurora',tone:'point',fx:'ring'}],
 ['여름 바다',0,0,0,'soft',20,{scene:'sea',font:'dodum'}],
 ['필름 일기','#f7f1e6','#42332e','#b1492f','outline',4,{font:'myeongjo'},{frame:'print'}],
 ['노을 구름',0,0,0,'pill',40,{scene:'sunset',font:'myeongjo'}],
 ['크림 카페','#f5efdf','#3b2a1c','#1f5647','soft',10,{font:'batang'}],
 ['레몬 팝','#fff06a','#17181c','#17181c','square',0,{font:'blackhan',shade:'solid',depth:5,tone:'point'}],
 ['도시 야경',0,0,0,'soft',8,{scene:'city',tone:'point'}],
 ['민트 노트','#eefaf4','#12382d','#0f8a63','soft',14,{font:'jua'},{grain:'grid'}],
 ['라일락','#f8f4ff','#2b2350','#5b4be0','pill',40,{shade:'soft',depth:4},{bg:'wash',tint:'#cfdcff'}],
 ['블랙 포스터','#111215','#ffffff','#d3ff65','soft',6,{font:'dohyeon'}],
 ['비눗방울',0,0,0,'pill',40,{scene:'bubble',font:'dodum'}],
 ['손글씨 편지','#fffdf7','#3a3340','#ffc9d4','soft',22,{font:'gaegu',shade:'press',depth:3}],
 ['축하해요',0,0,0,'pill',40,{scene:'confetti',font:'jua',fx:'hop'}],
 ['첫눈',0,0,0,'soft',14,{scene:'snow',tone:'point'}]
]
const papers=['#ffffff','#f4f6f9','#fff7e8','#fdecf0','#e9f2ff','#e8f7ef','#f1ecff','#17181c']
const inks=['#14181f','#2457ec','#6a3df0','#ff4f7b','#ff7a2f','#ffd43b','#12a36d','#a9e4ff']
const btn=(path,v,inner,cls='')=>'<button type="button" class="'+cls+'" data-set="'+path+'" data-v="'+v+'">'+inner+'</button>'
const opts=(n,html,cls='')=>'<div class="opts '+cls+'" style="--n:'+n+'">'+html+'</div>'
const swatch=(key,list,name)=>'<div class="swatches" data-colors="'+key+'">'+list.map(c=>'<button type="button" data-color="'+c+'" style="background:'+c+'" aria-label="'+name+' '+c+'"></button>').join('')+'<label title="직접 고르기"><input type="color" aria-label="'+name+' 직접 고르기"></label></div>'
const seg=(path,o)=>opts(Object.keys(o).length,Object.entries(o).map(([k,t])=>btn(path,k,t)).join(''),'seg')
const dz=make('<div id="dz"></div>')
dz.innerHTML=
'<div class="card"><h3>추천 디자인<small>누르면 바로 바뀌어요</small></h3><div class="looks" id="looks"></div><div class="rowBtns" style="margin-top:8px"><button type="button" class="soloBtn" id="fromPhoto">'+svg(P.spark)+'내 사진 색으로 맞추기</button><button type="button" class="soloBtn" id="resetLook">처음 모양으로</button></div></div>'+
'<div class="card"><h3>배경</h3>'+opts(5,[['paper','단색','background:#dfe5ee'],['wash','그라데이션','background:linear-gradient(160deg,#fff,#9db8ff)'],['aura','빛 번짐','background:radial-gradient(circle at 80% 15%,#ffb7cf,transparent 60%),radial-gradient(circle at 10% 90%,#b5ccff,#fff 70%)'],['scene','움직이는 배경','background:linear-gradient(#141b45,#3a2f66)'],['picture','내 사진','background:linear-gradient(#bfe3ff 55%,#7cc08d 55%)']].map(([k,t,s])=>btn('bg',k,'<span class="bgk" style="'+s+'"></span>'+t)).join(''),'six')+
 '<div class="skies" id="skies" hidden></div>'+
 '<div class="sub" id="photoBg" hidden><div class="rowBtns"><label class="soloBtn pickFile">'+svg(P.image)+'사진 고르기<input type="file" id="bgFile" accept="image/jpeg,image/png,image/webp"></label><button type="button" class="soloBtn" id="bgMove">위치 맞추기</button></div><div class="lab">사진 진하기<output id="opOut"></output></div><input type="range" id="opIn" min="10" max="85" aria-label="사진 진하기"></div>'+
 '<div id="paperBox"><div class="lab">배경색</div>'+swatch('paper',papers,'배경색')+'<div id="tintBox" hidden><div class="lab">번지는 색</div>'+swatch('tint',['#dbe6ff','#ffd9e4','#ffe4bd','#cdf3e0','#e4d6ff','#c9ecf7','#ffd0c2','#3a2f66'],'번지는 색')+'</div></div>'+
 '<div class="lab">무늬</div>'+seg('extra.grain',{none:'없음',dots:'도트',grid:'모눈'})+'</div>'+
'<div class="card"><h3>버튼</h3><div class="lab">색</div>'+swatch('pop',inks,'버튼색')+
 '<div class="lab">색을 넣을 버튼</div>'+seg('look.tone',{all:'모든 버튼',point:'강조한 버튼만'})+
 '<div class="lab">모양</div>'+opts(5,[['soft','둥근 네모'],['pill','캡슐'],['square','네모'],['outline','테두리'],['line','줄 목록']].map(([k,t])=>btn('style.shape',k,'<span class="shp '+k+'"></span>'+t)).join(''))+
 '<div id="radBox"><div class="lab">둥글기<output id="radOut"></output></div><input type="range" id="radIn" min="0" max="32" aria-label="버튼 둥글기"></div>'+
 '<div class="lab">그림자</div>'+opts(4,Object.entries(L.shades).map(([k,t])=>btn('look.shade',k,'<span class="shp sd-'+k+'"></span>'+t)).join(''))+
 '<div id="depBox"><div class="lab">그림자 두께<output id="depOut"></output></div><input type="range" id="depIn" min="1" max="12" aria-label="그림자 두께"></div>'+
 '<div class="lab">움직임</div>'+opts(6,Object.entries(L.fx).map(([k,t])=>btn('look.fx',k,'<span class="fxBox '+k+'"></span>'+t)).join(''),'six')+'<p class="hint">링크 블록에서 ‘강조’를 켠 버튼이 움직여요. 강조한 버튼이 없으면 첫 번째 버튼이 움직여요.</p>'+
 '<div class="lab">버튼 글자색</div><div class="opts seg" style="--n:2"><button type="button" id="txtAuto">자동으로 맞추기</button><label class="pickFile" id="txtOwn">직접 고르기<input type="color" id="txtIn" aria-label="버튼 글자색"></label></div></div>'+
'<div class="card"><h3>스티커<small>휴대폰 화면에서 끌어서 옮겨요</small></h3><div class="chips" id="stCats"></div><div class="stickers" id="stList"></div><p class="hint" id="stHint"></p></div>'+
'<div class="card"><h3>글꼴</h3><div class="chips" id="fCats"></div><div class="faces" id="fList"></div><div class="lab">이름 크기</div>'+seg('style.size',{sm:'작게',md:'보통',lg:'크게'})+'<div class="lab">글자색</div>'+swatch('ink',['#14181f','#3b2a1c','#10204a','#12382d','#4a2333','#5b6475','#ffffff'],'글자색')+'</div>'+
'<div class="card"><h3>화면 구성</h3><div class="lab">글 정렬</div>'+seg('style.align',{left:'왼쪽',center:'가운데',right:'오른쪽'})+'<div class="lab">블록 간격</div>'+seg('style.gap',{tight:'좁게',normal:'보통',wide:'넓게'})+'<div class="lab">갤러리 배치</div>'+opts(6,Object.entries({'1':'한 줄','2':'두 줄','3':'세 줄',strip:'옆으로',mosaic:'크게 하나',stack:'원본 비율'}).map(([k,t])=>btn('style.grid',k,t)).join(''),'seg six')+'<div class="lab">사진 모서리</div>'+seg('extra.frame',{plain:'기본',round:'둥글게',print:'인화지',arch:'아치'})+'</div>'
{
 const old=[...$('design').children],brand=old.find(n=>n.matches('.meConfig'))
 const more=make('<details class="card" id="dzMore"><summary>더 세밀하게</summary></details>')
 $('design').prepend(dz)
 if(brand){const b=make('<div class="card"><h3>브랜드</h3></div>');[...brand.children].filter(n=>n.tagName!=='SUMMARY').forEach(n=>b.append(n));brand.remove();dz.append(b)}
 dz.append(more);old.filter(n=>n!==brand).forEach(n=>more.append(n))
}
const st=()=>X.style,look=()=>st().look||(st().look={}),extra=()=>st().extra||(st().extra={})
function commit(fn){X.pushUndo();fn();X.syncStyle();X.refresh();X.pushUndo();paintDesign()}
function live(fn){fn();X.refresh();paintDesign()}
const dark=hex=>!L.light(hex)
const mode=()=>st().look?.scene?'scene':st().extra?.bg||'paper'
function setScene(id){const s=L.scenes[id];look().scene=id;Object.assign(st(),{paper:s[1],ink:s[2],pop:s[3]});delete look().btnText;extra().bg='paper'}
function setPath(path,v){
 const [root,key]=path.split('.')
 if(path==='bg'){
  if(v==='scene')return setScene(st().look?.scene||'star')
  if(v==='picture'&&!st().extra?.picture)return $('bgFile').click()
  const was=st().look?.scene;delete look().scene
  if(was)Object.assign(st(),{paper:'#ffffff',ink:'#14181f',pop:'#2457ec'})
  extra().bg=v;if(v!=='paper'&&!extra().tint)extra().tint='#dbe6ff'
  if(v==='picture'&&!st().artwork)st().artwork=X.artDefaults(st())
  return
 }
 if(root==='style'){
  st()[key]=v
  if(key==='shape'){if(v==='line')delete look().radius;else look().radius={pill:40,square:0,outline:look().radius>32?14:look().radius??14,soft:look().radius>32||!look().radius?14:look().radius}[v]}
 }
 if(root==='look'){look()[key]=v;if(key==='shade'&&!look().depth)look().depth=4;if((key==='shade'||key==='fx')&&st().extra?.motion)extra().motion='static';if(key==='hero')st().artwork={...(st().artwork||X.artDefaults(st())),phone:true}}
 if(root==='extra')extra()[key]=v
}
function getPath(path){
 if(path==='bg')return mode()
 const [root,key]=path.split('.'),s=st()
 if(root==='style')return s[key]
 if(root==='look')return s.look?.[key]??({tone:'all',shade:'none',fx:'none',hero:s.look?'full':''})[key]
 return s.extra?.[key]??({grain:'none',frame:'plain'})[key]
}
side.addEventListener('click',e=>{
 const b=e.target.closest('[data-set]');if(b){commit(()=>setPath(b.dataset.set,b.dataset.v));if(b.dataset.set==='look.hero')screen.scrollTop=0;return}
 const c=e.target.closest('[data-color]');if(c)commit(()=>setColor(c.parentElement.dataset.colors,c.dataset.color))
})
function setColor(key,v){
 if(key==='tint'){extra().tint=v;return}
 st()[key]=v
 if(key==='paper'){delete look().scene;st().ink=dark(v)?'#ffffff':'#14181f'}
 if(key==='pop')delete look().btnText
}
dz.querySelectorAll('[data-colors] input').forEach(i=>{const k=i.closest('[data-colors]').dataset.colors;i.oninput=e=>{e.stopPropagation();live(()=>setColor(k,i.value))};i.onchange=()=>{X.syncStyle();X.pushUndo()}})
const slide=(id,fn)=>{$(id).oninput=e=>{e.stopPropagation();live(()=>fn(+$(id).value))};$(id).onchange=()=>X.pushUndo()}
slide('radIn',v=>look().radius=v);slide('depIn',v=>look().depth=v);slide('opIn',v=>extra().opacity=v)
$('txtAuto').onclick=()=>commit(()=>{delete look().btnText})
$('txtIn').oninput=e=>{e.stopPropagation();live(()=>look().btnText=$('txtIn').value)};$('txtIn').onchange=()=>X.pushUndo()
$('bgMove').onclick=X.artRoom
$('bgFile').onclick=e=>e.stopPropagation()
$('bgFile').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return
 try{const src=await X.shrink(f,false);commit(()=>{delete look().scene;Object.assign(extra(),{bg:'picture',picture:src,opacity:extra().opacity||60});st().artwork={...(st().artwork||X.artDefaults(st())),back:{x:50,y:30,z:100}}})}
 catch{X.toast('15MB 이하 JPG, PNG, WebP 사진을 골라 주세요.')}
}
$('fromPhoto').onclick=async()=>{X.pushUndo();try{delete look().scene;delete look().btnText;await X.dxExtract();X.pushUndo();paintDesign()}catch{X.toast('사진을 읽지 못했어요. 다른 사진으로 해 보세요.')}}
$('resetLook').onclick=()=>commit(()=>{const o=st();X.style={...X.freshStyle(),icon:o.icon,badge:o.badge,hideBadge:o.hideBadge,artwork:o.artwork?{...o.artwork,phone:true}:undefined};if(!X.style.artwork)delete X.style.artwork})
function useLook(r){
 const [,paper,ink,pop,shape,radius,lk,ex]=r,o=st()
 const next={...X.defaults,size:o.size,gap:o.gap,grid:o.grid,position:o.position,align:'center',shape,paper,ink,pop,look:{hero:o.look?.hero||'full',radius,...lk},extra:{bg:'paper',grain:'none',frame:'plain',...ex}}
 if(o.extra?.mark==='logo'&&o.extra.logo)Object.assign(next.extra,{mark:'logo',logo:o.extra.logo,markSize:o.extra.markSize||'medium'})
 for(const k of ['icon','badge','hideBadge','artwork'])if(o[k])next[k]=o[k]
 if(next.artwork)next.artwork={...next.artwork,phone:true}
 X.style=next;if(lk.scene)setScene(lk.scene)
}
let built=false
function buildDesign(){
 if(built)return;built=true
 looks.forEach((r,i)=>{
  const [name,paper,ink,pop,shape,radius,lk,ex={}]=r,s=lk.scene&&L.scenes[lk.scene]
  const bg=paper||s[1],fg=ink||s[2],bt=pop||s[3],bar=lk.tone==='point'
  const b=make('<button type="button" data-look="'+i+'"><span class="mini" style="color:'+fg+';background:'+(ex.bg==='wash'?'linear-gradient(145deg,'+bg+','+ex.tint+')':bg)+(ex.grain==='grid'?';background-image:linear-gradient(#0001 1px,transparent 1px),linear-gradient(90deg,#0001 1px,transparent 1px);background-size:11px 11px':'')+'">'+(s?'<canvas></canvas>':'')+'<u></u><em>안녕하세요</em>'+[0,1,2].map(n=>{const on=!bar||n===0;return '<s style="border-radius:'+Math.min(9,radius*.55)+'px;'+(shape==='outline'?'border:1.5px solid '+bt:'background:'+(on?bt:s?'#ffffff3d':'#fff'))+(lk.shade==='solid'?';border:1px solid '+fg+';box-shadow:2.500px 2.500px 0 '+fg:!on&&!s?';box-shadow:0 1px 4px #0002':'')+'"></s>'}).join('')+'</span>'+name+'</button>')
  $('looks').append(b)
  if(s)L.thumb(b.querySelector('canvas'),lk.scene)
  if(lk.font)b.querySelector('em').style.fontFamily=L.fontCSS(lk.font,'안녕하세요')
  b.onclick=()=>commit(()=>useLook(r))
 })
 stickerTab('전체');fontTab('추천')
}
function buildSkies(){
 if($('skies').children.length)return
 for(const [id,s] of Object.entries(L.scenes)){
  const b=make('<button type="button" data-sky="'+id+'"><canvas></canvas>'+s[0]+'</button>');$('skies').append(b);L.thumb(b.querySelector('canvas'),id)
  b.onclick=()=>commit(()=>setScene(id))
 }
}
function chips(box,list,on,fn){box.innerHTML=list.map(c=>'<button type="button" aria-pressed="'+(c===on)+'">'+c+'</button>').join('');[...box.children].forEach((b,i)=>b.onclick=()=>fn(list[i]))}
const src=s=>'data:image/svg+xml,'+encodeURIComponent(s)
function stickerTab(cat){
 chips($('stCats'),['전체',...new Set(art.map(a=>a[0]))],cat,stickerTab)
 $('stList').innerHTML=art.map((a,i)=>cat==='전체'||a[0]===cat?'<button type="button" data-st="'+i+'" title="'+a[1]+'"><img alt="'+a[1]+'" src="'+src(a[2])+'"></button>':'').join('')+'<label class="pickFile">'+svg(P.plus)+'내 스티커<input type="file" id="stFile" accept="image/png,image/webp,image/jpeg"></label>'
 $('stList').onclick=e=>{const b=e.target.closest('[data-st]');if(b)raster(art[b.dataset.st][2]).then(addSticker).catch(()=>X.toast('스티커를 불러오지 못했어요.'))}
 $('stFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{addSticker({src:await X.dxLogo(f),w:1,h:1})}catch{X.toast('15MB 이하 PNG, JPG, WebP 이미지를 골라 주세요.')}}
}
async function raster(text){
 const i=new Image();i.src=src(text);await i.decode()
 const c=document.createElement('canvas'),k=300/Math.max(i.naturalWidth,i.naturalHeight);c.width=i.naturalWidth*k;c.height=i.naturalHeight*k
 c.getContext('2d').drawImage(i,0,0,c.width,c.height)
 let out=c.toDataURL('image/webp',.92);if(out.length>65000||!out.startsWith('data:image/webp'))out=c.toDataURL('image/png')
 if(out.length>65000){const d=document.createElement('canvas');d.width=c.width/2;d.height=c.height/2;d.getContext('2d').drawImage(c,0,0,d.width,d.height);out=d.toDataURL('image/png')}
 return {src:out}
}
function fontTab(cat){
 chips($('fCats'),['추천',...new Set(L.fonts.map(f=>f[1]))],cat,fontTab);$('fList').dataset.cat=cat
 const best=['noto','dodum','myeongjo','batang','jua','gaegu','dohyeon','pen']
 const list=L.fonts.filter(f=>cat==='추천'?best.includes(f[0]):f[1]===cat)
 $('fList').innerHTML='<button type="button" data-font=""><span style="font-weight:600">안녕하세요</span><small>기본 글꼴</small></button>'+list.map(f=>'<button type="button" data-font="'+f[0]+'"><span>안녕하세요</span><small>'+f[3]+'</small></button>').join('')
 for(const b of $('fList').children){const id=b.dataset.font;if(id)b.firstChild.style.fontFamily=L.fontCSS(id,'안녕하세요');b.onclick=()=>commit(()=>{if(id)look().font=id;else delete look().font})}
 paintDesign()
}
function paintDesign(){
 const s=st(),x=s.look||{},m=mode()
 side.querySelectorAll('[data-set]').forEach(b=>b.setAttribute('aria-pressed',String(getPath(b.dataset.set))===b.dataset.v))
 if(!built)return
 const cur={paper:s.paper||'#faf9f6',ink:s.ink||'#171815',pop:s.pop||'#274fff',tint:s.extra?.tint||'#dbe6ff'}
 dz.querySelectorAll('[data-colors]').forEach(box=>{
  const v=cur[box.dataset.colors].toLowerCase(),own=box.querySelector('label');let hit=false
  box.querySelectorAll('[data-color]').forEach(b=>{const on=b.dataset.color===v;hit||=on;b.setAttribute('aria-pressed',on)})
  own.setAttribute('aria-pressed',!hit);own.style.setProperty('--now',v);own.firstElementChild.value=v
 })
 $('skies').hidden=m!=='scene';if(m==='scene')buildSkies()
 $('skies').querySelectorAll('[data-sky]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.sky===x.scene))
 $('photoBg').hidden=m!=='picture';$('paperBox').hidden=m==='scene';$('tintBox').hidden=!['wash','aura'].includes(m)
 $('opIn').value=s.extra?.opacity||30;$('opOut').textContent=$('opIn').value+'%'
 $('radBox').hidden=!['soft','outline'].includes(s.shape);$('radIn').value=x.radius??14;$('radOut').textContent=$('radIn').value
 $('depBox').hidden=!x.shade||x.shade==='none';$('depIn').value=x.depth||4;$('depOut').textContent=$('depIn').value
 $('txtAuto').setAttribute('aria-pressed',!x.btnText);$('txtOwn').setAttribute('aria-pressed',!!x.btnText);if(x.btnText)$('txtIn').value=x.btnText
 $('fList').querySelectorAll('[data-font]').forEach(b=>b.setAttribute('aria-pressed',(x.font||'')===b.dataset.font))
 $('looks').querySelectorAll('[data-look]').forEach(b=>{const r=looks[b.dataset.look],l=r[6];b.setAttribute('aria-pressed',l.scene?l.scene===x.scene&&(l.font||'')===(x.font||''):!x.scene&&r[1]===s.paper&&r[3]===s.pop&&(l.font||'')===(x.font||''))})
 const n=s.artwork?.stickers?.length||0;$('stHint').textContent=n?'지금 '+n+'개 붙였어요. 최대 8개까지 붙일 수 있어요. 눌러서 크기를 바꾸거나 지울 수 있어요.':'고르면 휴대폰 화면에 붙어요. 최대 8개까지 붙일 수 있어요.'
}

/* ---------- 스티커를 미리보기에서 직접 옮기기 ---------- */
let picked=-1,move=null
const screen=$('screen'),site=()=>screen.querySelector('.site')
const stickers=()=>st().artwork?.stickers||[]
function anchor(px,py,p){
 const root=site(),zones=[root.querySelector('.hero'),...root.querySelectorAll('[data-block]')]
 const host=zones.find(z=>{const r=z.getBoundingClientRect();return r.height&&py>=r.top&&py<=r.bottom})||root
 const h=host.getBoundingClientRect(),o=root.getBoundingClientRect(),c=v=>Math.max(0,Math.min(100,Math.round(v*100)/100))
 p.anchor=host===root?'':host.dataset.block||'hero';p.x=c((px-o.left)/o.width*100);p.y=c((py-h.top)/h.height*100)
}
function addSticker(d){
 const a=st().artwork||(st().artwork=X.artDefaults(st()))
 if(a.stickers.length>=8)return X.toast('스티커는 8개까지 붙일 수 있어요. 하나를 지우고 붙여 주세요.')
 X.pushUndo()
 const r=screen.getBoundingClientRect(),n=a.stickers.length,p={src:d.src,z:30,r:0,x:50,y:50,anchor:''}
 if(r.width)anchor(r.left+r.width*(.3+.4*((n*.37)%1)),r.top+r.height*(.3+.35*((n*.53)%1)),p);else Object.assign(p,{anchor:'hero',x:26+(n*23)%50,y:30+(n*19)%45})
 a.stickers.push(p);picked=n;X.refresh();X.pushUndo();paintDesign()
}
function box(){
 site()?.querySelector('.stBox')?.remove()
 if(picked<0||body.classList.contains('full'))return
 const n=site()?.querySelector('[data-art="'+picked+'"]'),p=stickers()[picked];if(!n||!p)return
 const root=site(),o=root.getBoundingClientRect(),k=o.width/root.offsetWidth||1,h=n.parentElement.getBoundingClientRect()
 const b=make('<div class="stBox"><button type="button" class="del" aria-label="스티커 지우기">'+svg('M6 6l12 12M18 6L6 18')+'</button><button type="button" class="turn" aria-label="크기와 각도 바꾸기">'+svg(P.turn)+'</button></div>')
 const place=()=>Object.assign(b.style,{width:n.offsetWidth+'px',height:n.offsetHeight+'px',left:((h.left-o.left)/k+n.offsetLeft)+'px',top:((h.top-o.top)/k+n.offsetTop)+'px',transform:n.style.transform})
 place();if(!n.offsetHeight&&n.tagName==='IMG')n.onload=place
 root.append(b)
}
screen.addEventListener('pointerdown',e=>{
 if(body.classList.contains('full')||e.button)return
 const turn=e.target.closest('.stBox .turn'),n=e.target.closest('.artDecal')
 if(!turn&&!n)return
 e.preventDefault();e.stopPropagation()
 if(n&&picked!==+n.dataset.art){picked=+n.dataset.art;box()}
 const p=stickers()[picked];if(!p)return
 const el=site().querySelector('[data-art="'+picked+'"]'),r=el.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2
 X.pushUndo()
 move={id:e.pointerId,turn:!!turn,p,cx,cy,dx:e.clientX-cx,dy:e.clientY-cy,z:p.z,r:p.r,len:Math.hypot(e.clientX-cx,e.clientY-cy),ang:Math.atan2(e.clientY-cy,e.clientX-cx)}
 screen.setPointerCapture(e.pointerId)
},true)
screen.addEventListener('pointermove',e=>{
 if(!move||move.id!==e.pointerId)return
 const {p}=move;move.did=true
 if(move.turn){
  p.z=Math.max(6,Math.min(90,Math.round(move.z*Math.hypot(e.clientX-move.cx,e.clientY-move.cy)/Math.max(8,move.len)*10)/10))
  let a=move.r+(Math.atan2(e.clientY-move.cy,e.clientX-move.cx)-move.ang)*180/Math.PI;a=((a+180)%360+360)%360-180;p.r=Math.abs(a)<4?0:Math.round(a)
 }else anchor(e.clientX-move.dx,e.clientY-move.dy,p)
 const el=site().querySelector('[data-art="'+picked+'"]'),host=p.anchor==='hero'?site().querySelector('.hero'):p.anchor?site().querySelector('[data-block="'+p.anchor+'"]'):site()
 if(host&&el.parentElement!==host){host.classList.add('artAnchor');host.append(el)}
 Object.assign(el.style,{left:p.x+'%',top:p.y+'%',width:p.z+'%',fontSize:p.z+'cqw',transform:'translate(-50%,-50%) rotate('+p.r+'deg)'})
 box()
},true)
const drop=e=>{if(!move||move.id!==e.pointerId)return;move=null;X.refresh();X.pushUndo()}
screen.addEventListener('pointerup',drop,true);screen.addEventListener('pointercancel',drop,true)

/* ---------- 미리보기를 누르면 그 블록이 열린다 ---------- */
screen.addEventListener('click',e=>{
 if(body.classList.contains('full'))return
 if(e.target.closest('.meNav'))return
 e.preventDefault();e.stopPropagation()
 if(e.target.closest('.stBox .del')){X.pushUndo();stickers().splice(picked,1);picked=-1;X.refresh();X.pushUndo();return paintDesign()}
 if(e.target.closest('.artDecal,.stBox'))return
 if(picked>=0){picked=-1;box()}
 const block=e.target.closest('[data-block]')
 if(block)return open(block.dataset.block)
 if(e.target.closest('.hero')){if(!dash.hidden)location.hash='edit';X.panel('base');card.scrollIntoView({block:'nearest'})}
},true)
function open(id){
 const b=X.blocks.find(b=>b.id===id||b.kind===id);if(!b)return
 if(!dash.hidden)location.hash='edit'
 X.opened=b.id;profile=false;X.panel('layout');X.deck();X.refresh()
 $('deck').querySelector('.open')?.scrollIntoView({block:'center',behavior:'smooth'})
}
let shown=''
function preview(root,d){
 if(!body.classList.contains('full')){
  let last=root.querySelector('.meNav')||root.querySelector('.hero')
  const page=root.dataset.page||''
  for(const b of X.sorted(d.blocks||[])){
   const node=root.querySelector('[data-block="'+b.id+'"]')
   if(node){last=node;continue}
   if(b.hidden)continue
   const g=make('<div class="info ghostBlock" data-block="'+esc(b.id)+'"><div>'+tile(b.kind)+'<span><b>'+esc(X.names[b.kind])+'</b><small>'+esc(K[b.kind]?.[3]||'내용을 넣어 주세요')+'</small></span></div></div>')
   g.hidden=(b.page||'')!==page;last.after(g);last=g
  }
 }
 const now=X.opened&&root.querySelector('[data-block="'+X.opened+'"]')
 if(now){now.classList.add('now');if(shown!==X.opened&&screen.clientHeight){const r=now.getBoundingClientRect(),s=screen.getBoundingClientRect();if(r.top<s.top+40||r.bottom>s.bottom-20)screen.scrollTop+=r.top-s.top-s.height*.3}}
 shown=X.opened
 if(picked>=stickers().length)picked=-1
 box()
}

/* ---------- 블록 목록 ---------- */
function deck(){
 for(const p of Object.values(pockets))if(p.parentElement!==$('parking'))$('parking').append(p)
 const units=[...$('deck').children]
 units.forEach((el,i)=>{
  const b=X.blocks[i],row=el.firstChild,fold=row.querySelector('.fold')
  fold.before(make(tile(b.kind)))
  const label=b.label&&b.label!==X.names[b.kind]?b.label.slice(0,28):''
  fold.innerHTML=esc(X.names[b.kind])+(label?'<em>'+esc(label)+'</em>':'')
  const more=row.querySelector('[data-act=more]')
  if(b.page)more.before(make('<span class="warnDot" style="color:#5a6478;background:#eef1f5">'+esc(b.page)+'</span>'))
  const menu=el.querySelector('.meMore .row')
  if(menu&&!menu.querySelector('.pinIt')){
   const pin=make('<button type="button" class="pinIt">'+(b.pin?'맨 위 고정 풀기':'맨 위에 고정')+'</button>'),time=make('<button type="button">'+(b.from||b.until?'보이는 기간 바꾸기':'보이는 기간 정하기')+'</button>')
   pin.onclick=()=>row.querySelector('[data-act=star]').click();time.onclick=()=>row.querySelector('[data-act=time]').click();menu.prepend(pin,time)
  }
  const add=make('<button type="button" class="gapAdd">+ 여기에 추가</button>');add.onclick=()=>palette(i+1);el.append(add)
  const jump=el.querySelector('.jump')
  if(jump&&pockets[b.kind]){const p=pockets[b.kind];jump.replaceWith(p)}
 })
 if(X.opened)openProfile(false)
}
function palette(at){
 if(X.blocks.length>=60)return X.toast('한 페이지에 60개까지 넣을 수 있어요.')
 X.modal('블록 추가','<div class="libTop"><div class="libFind">'+svg(P.find)+'<input aria-label="블록 찾기" placeholder="예약, 지도, 음악처럼 찾아보세요" id="findBlock"></div></div><div id="options"></div>')
 $('modal').classList.add('library')
 const show=()=>{
  const q=$('findBlock').value.toLowerCase().replace(/\s/g,'')
  const cell=k=>{const used=X.single(k)&&X.blocks.some(b=>b.kind===k);return '<button type="button" data-kind="'+k+'" '+(used?'disabled':'')+'>'+tile(k)+'<span><b>'+esc(X.names[k])+'</b><small>'+(used?'이미 넣었어요':esc(K[k]?.[2]||''))+'</small></span></button>'}
  const outer=[['smart','file','shop','스마트스토어 상품 불러오기','상품을 골라 한 번에'],['coupang','file','tag','쿠팡 링크 바꾸기','내 파트너스 링크로']].filter(a=>!q||a[3].replace(/\s/g,'').includes(q)).map(a=>'<button type="button" data-outer="'+a[0]+'">'+icon(a[1],a[2])+'<span><b>'+a[3]+'</b><small>'+a[4]+'</small></span></button>').join('')
  $('options').innerHTML=(q?groups.slice(1):groups).map(([t,ks],i,all)=>{
   const html=ks.split(' ').filter(k=>!q||[k,t,X.names[k],K[k]?.[2]].join('').toLowerCase().replace(/\s/g,'').includes(q)).map(cell).join('')+(i===all.length-1?outer:'')
   return html?'<div class="libGroup">'+t+'</div><div class="libGrid">'+html+'</div>':''
  }).join('')||'<p class="hint" style="text-align:center;padding:40px 0">맞는 블록이 없어요. 다른 말로 찾아보세요.</p>'
 }
 $('options').onclick=e=>{
  const o=e.target.closest('[data-outer]')?.dataset.outer;if(o)return X.sellerImport(o==='smart')
  const k=e.target.closest('[data-kind]')?.dataset.kind;if(!k)return
  const b=X.unit(k,{data:{}});if(k==='guest')b.label='방명록'
  openProfile(false);X.insertPaletteBlock(b,at)
 }
 $('findBlock').oninput=e=>{e.stopPropagation();show()};show()
 if(!phone.matches)$('findBlock').focus()
}

/* ---------- 상태 맞추기 ---------- */
let foot='',timer
function sync(){
 const onDash=!dash.hidden
 if(onDash&&picked>=0){picked=-1;box()}
 body.dataset.view=onDash?X.dashView:X.activeTab
 body.classList.toggle('dz',!onDash&&X.activeTab==='design')
 if(!onDash&&X.activeTab==='publish')for(const b of nav.children)b.setAttribute('aria-current','false')
 clearTimeout(timer);timer=setTimeout(status,160)
 const p=$('meProfile');p.hidden=false
 p.querySelector('small').textContent=X.photo||$('name').value?'':'사진과 이름을 넣어 주세요'
}
function status(){
 const dirty=!X.initial&&!!X.rev&&X.snapshot()!==X.saved
 body.classList.toggle('dirty',dirty);body.classList.toggle('clean',!!X.rev&&X.published&&!dirty)
 const h=$('handle').value,next=[dirty,X.known,h,X.published,X.rev].join('|')
 if(next!==foot){
  foot=next
  const url='gujopick.com/@'
  $('phoneFoot').innerHTML=dirty?'<button type="button" class="save" data-f="save">변경사항 저장</button>':
   X.published?'<div class="addr"><b>'+url+esc(X.known)+'</b><button type="button" data-f="edit" aria-label="주소와 공개 설정">'+svg(P.gear)+'</button><button type="button" data-f="copy" aria-label="주소 복사">'+svg(P.copy)+'</button><button type="button" data-f="share" aria-label="공유하기">'+svg(P.share)+'</button><button type="button" data-f="open" aria-label="새 창에서 열기">'+svg(P.open)+'</button></div>':
   '<div class="addr"><b>'+url+esc(h||'내주소')+'</b><button type="button" data-f="edit" style="width:auto;padding:0 12px;color:#2457ec;font-size:13.5px">'+(h?'주소 바꾸기':'주소 정하기')+'</button></div>'
 }
 const mine=X.sites.length?X.sites:[{handle:X.known}]
 const key=mine.map(s=>s.handle).join()+X.known+(X.photo?X.photo.length:0)+X.siteRole+X.activeTab+dash.hidden
 if(rail.dataset.key!==key){
  rail.dataset.key=key
  const list=X.known||!X.sites.length?mine:[{handle:''},...mine]
  rail.innerHTML='<button type="button" data-r="set" aria-current="'+(dash.hidden&&X.activeTab==='publish')+'"><i>'+svg(P.gear)+'</i>설정</button>'+list.slice(0,8).map(s=>{const on=(s.handle||'')===X.known;return '<button type="button" data-r="go" data-h="'+esc(s.handle||'')+'" aria-current="'+(on&&!(dash.hidden&&X.activeTab==='publish'))+'"><i>'+(on&&X.photo?'<img alt="" src="'+esc(X.photo)+'">':esc((s.handle||'새').slice(0,1).toUpperCase()))+'</i><span>'+esc(s.handle||'새 페이지')+'</span></button>'}).join('')+
   (X.logged?'<button type="button" class="new" data-r="new"><i>'+svg(P.plus)+'</i>페이지 추가</button>':'')+(X.known&&X.siteRole==='owner'?'<button type="button" data-r="dup"><i>'+svg(P.copy)+'</i>복제</button><button type="button" data-r="hist"><i>'+svg(P.hist)+'</i>이전 버전</button>':'')
 }
}
$('phoneFoot').onclick=e=>{
 const f=e.target.closest('[data-f]')?.dataset.f,url=location.origin+'/@'+encodeURIComponent(X.known)
 if(f==='save')X.publish();if(f==='edit')settings();if(f==='copy')X.copy(url);if(f==='share')X.share(url);if(f==='open')window.open(url,'_blank','noopener')
}
function settings(){if(!dash.hidden)location.hash='edit';X.panel('publish');scrollTo(0,0)}
rail.onclick=e=>{
 const b=e.target.closest('[data-r]');if(!b)return
 const r=b.dataset.r
 if(r==='set')return settings()
 if(r==='new')return X.changeSite('',false,false)
 if(r==='dup')return X.changeSite('',true,false)
 if(r==='hist')return $('versions').click()
 if(b.dataset.h===X.known){if(!dash.hidden)location.hash='edit';return X.panel('layout')}
 X.changeSite(b.dataset.h,false,!dash.hidden)
}
function panel(id){
 const page=id==='layout'||id==='base'
 $('layout').hidden=!page;card.hidden=helpers.hidden=!page
 if(id==='base'){if(X.opened){X.opened='';X.deck()}openProfile(true)}else if(page)openProfile(profile&&!X.opened)
 picked=-1;box()
 if(id==='design'){buildDesign();paintDesign()}
 paintDesign()
}
$('publish').querySelector('h2').textContent='주소와 공개'

/* ---------- 분석, 관리, 마케팅 ---------- */
const guestBox=make('<div id="guestBox" hidden></div>');dash.append(guestBox)
const kinds=['inquiry','reservation','goods','application','subscribe','digital','vod','tip','poll','guest']
const hub=[
 ['자동 발송',[['인스타그램 댓글 자동 DM','talk','chat','댓글에 맞춰 DM을 보내요. Meta 심사 전이라 초안까지 저장돼요'],['새 접수 알림톡','talk','bell','주문, 문의가 오면 내 카카오톡으로 알려줘요'],['발송 관리','talk','mail','구독자에게 메일을 예약해요']]],
 ['주소와 연결',[['내 구조픽 주소','link','link','공개한 주소를 복사하고 열어봐요'],['개인 도메인 연결','link','globe','가지고 있는 도메인을 붙여요'],['Google Sheets','file','sheet','접수 현황을 시트로 자동 정리해요'],['상품 연동','file','shop','스마트스토어, 쿠팡 상품을 가져와요'],['광고 측정 ID','file','chart','구글, 메타, 틱톡 측정을 연결해요']]],
 ['판매와 정산',[['결제 확인과 자료 전달','sell','money','결제가 되면 자료를 자동으로 열어줘요'],['멤버십 정기결제','sell','crown','매달 결제와 구독 상태를 봐요'],['해외 결제 확인','sell','globe','달러, 엔화 결제를 따로 집계해요'],['광고주 및 정산','sell','ad','광고 계약과 입금을 기록해요'],['광고 매칭','sell','horn','내 페이지와 맞는 광고 공고를 봐요'],['정산 확인 목록','sell','list','확인할 정산만 모아 봐요']]],
 ['구조픽 ME',[['내 서비스 구독','basic','card','이용 상태와 결제를 확인해요']]]
]
const order=new Map(hub.flatMap(([g,a],i)=>a.map((r,j)=>[r[0],[i*20+j+1,...r.slice(1)]])))
function guest(on=true){
 guestBox.hidden=!on
 for(const n of [$('metricPanel'),$('ownerTools'),dash.querySelector('.tabs')])n.style.display=on?'none':''
 if(!on)return
 const v=X.dashView,go='<button type="button" class="btn" data-in>'+'로그인하고 시작하기</button>'
 if(v==='stats')guestBox.innerHTML='<div class="kpiZero"><div>방문자<b>0</b></div><div>조회수<b>0</b></div><div>링크 클릭<b>0</b></div></div><div class="empty"><h3>누가, 어디서, 무엇을 눌렀는지</h3><p>페이지를 공개하면 방문자, 유입 경로, 많이 누른 링크를 날짜별로 볼 수 있어요.</p>'+go+'</div>'
 else if(v==='growth')guestBox.innerHTML='<div class="empty"><h3>한 번 설정하면 알아서 돌아가요</h3><p>로그인하면 아래 기능을 내 페이지에 연결할 수 있어요.</p>'+go+'</div>'+hub.slice(0,3).map(([g,a])=>'<div class="grp">'+g+'</div>'+a.map(r=>'<div class="panel fold"><div class="foldHead off">'+icon(r[1],r[2])+'<span><b>'+r[0]+'</b><small>'+r[3]+'</small></span></div></div>').join('')).join('')
 else guestBox.innerHTML='<div class="empty"><h3>손님이 남긴 내용을 한곳에서</h3><p>문의, 예약, 주문이 들어오면 여기에 모여요. 확인하고 답하고 상태를 바꿀 수 있어요.</p>'+go+'</div><div class="kinds">'+kinds.map(k=>'<button type="button" class="off" tabindex="-1">'+tile(k)+esc(X.businessNames[k])+'<b class="zero">0</b></button>').join('')+'</div>'
 guestBox.querySelector('[data-in]').onclick=()=>{X.entered=true;X.login()}
}
function inbox(wrap,rows,type){
 const old=wrap.querySelector('.kinds')
 const grid=make('<div class="kinds" role="group" aria-label="접수 종류"></div>')
 const paint=()=>{
  grid.innerHTML=kinds.map(k=>{const a=rows.filter(r=>r.kind===k),n=a.filter(r=>r.status==='new').length;return '<button type="button" data-k="'+k+'" aria-pressed="'+(type?.value===k)+'">'+tile(k)+esc(X.businessNames[k])+'<b class="'+(a.length?'':'zero')+'">'+a.length+(n?'<sup>새 '+n+'</sup>':'')+'</b></button>'}).join('')
 }
 grid.onclick=e=>{const k=e.target.closest('[data-k]')?.dataset.k;if(!k||!type)return;type.value=type.value===k?'':k;type.onchange();paint()}
 if(type)type.addEventListener('change',()=>setTimeout(paint))
 paint();old?old.replaceWith(grid):wrap.prepend(grid)
}
const opened=new Set()
function folds(){
 for(const work of $('ownerTools').querySelectorAll('.meWork')){
  if(!work.querySelector('.grp'))hub.forEach(([g],i)=>{const t=make('<div class="grp">'+g+'</div>');t.style.order=i*20;work.append(t)})
  for(const sec of work.querySelectorAll('.panel:not(.fold)')){
   if(sec.parentElement.closest('.panel'))continue
   const h=sec.querySelector(':scope>h2'),sum=sec.querySelector(':scope>details>summary')
   let name=(h||sum)?.textContent.replace('선택','').trim();if(!name)continue
   const meta=order.get(name)||[99,'basic','gear',''],pill=sec.querySelector(':scope>.mePill')?.textContent||''
   const on=/사용 중|연결됨|설정됨|발급됨|저장됨|기본 제공/.test(pill)
   sec.classList.add('fold');sec.style.order=meta[0]
   const head=make('<button type="button" class="foldHead" aria-expanded="false">'+icon(meta[1],meta[2])+'<span><b>'+esc(name)+'</b><small>'+esc(meta[3])+'</small></span>'+(pill&&!/구조픽 ME|USD|원화/.test(pill)?'<i class="'+(on?'on':'')+'">'+esc(pill)+'</i>':'')+svg(P.chev)+'</button>')
   h?.classList.add('dup');sec.prepend(head)
   if(sum){sum.hidden=true;sum.parentElement.open=true}
   const set=v=>{sec.classList.toggle('open',v);head.setAttribute('aria-expanded',v);v?opened.add(name):opened.delete(name)}
   if(opened.has(name))set(true)
   head.onclick=()=>set(!sec.classList.contains('open'))
   if($('igReply')&&sec.contains($('igReply')))dm(sec)
   if($('igResult')?.textContent&&sec.contains($('igResult')))set(true)
  }
 }
}
function dm(sec){
 const parts=[...sec.children].filter(n=>!n.matches('.foldHead,.mePill,h2')),intro=parts.shift()
 const cut1=parts.findIndex(n=>n.contains($('rules'))),cut2=parts.findIndex(n=>n.contains($('igPublic')))
 if(cut1<0||cut2<0)return
 const demo=make('<div class="dmDemo" aria-label="자동 DM 미리보기"></div>');intro.after(demo)
 const step=(n,t,list)=>{const s=make('<div class="step"><div class="stepT"><i>'+n+'</i>'+t+'</div></div>');s.append(...list);sec.append(s)}
 step(1,'어느 계정에서 보낼까요',parts.slice(0,cut1));step(2,'어떤 댓글에 답할까요',parts.slice(cut1,cut2));step(3,'무엇을 보낼까요',parts.slice(cut2))
 const paint=()=>{
  const key=$('igAll').checked?'좋아요! 정보 부탁드려요':$('igKey').value.trim()||'예약',pub=$('igPublic').value.trim(),msg=$('igReply').value.trim()
  demo.innerHTML='<small>게시물 댓글</small><p class="you">'+esc(key)+'</p>'+(pub?'<p class="me">'+esc(pub)+'</p>':'')+'<small class="r">바로 도착하는 DM</small><p class="me">'+esc(msg||'보낼 내용을 적어 주세요')+'</p>'
 }
 sec.addEventListener('input',paint);sec.addEventListener('change',()=>setTimeout(paint));setTimeout(paint)
}
new MutationObserver(folds).observe($('ownerTools'),{childList:true,subtree:true})
addEventListener('keydown',e=>{
 if(!(e.ctrlKey||e.metaKey)||body.classList.contains('full')||e.target.closest?.('input,textarea,[contenteditable]'))return
 if(e.key.toLowerCase()==='z'){e.preventDefault();$(e.shiftKey?'redoBtn':'undoBtn').click();paintDesign()}
})
const missing=X.sets.flatMap(s=>s[1].split(' ')).filter(k=>!K[k]||!groups.some(g=>g[1].split(' ').includes(k)));if(missing.length)console.error('블록 설명 없음: '+missing.join())
return {sync,panel,deck,palette,preview,guest,inbox,open}
}
