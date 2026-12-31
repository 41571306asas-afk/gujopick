/* 구조픽 ME 편집기 화면. me.html이 넘겨준 함수(X)로만 원래 기능을 움직인다.
   시안 두 개를 보고 고른 뒤, 가운데 휴대폰에서 누른 곳을 바로 고친다.
   저장 형식은 me.html의 read() 그대로이고, 새로 생긴 값은 style.look 하나뿐이다. */
window.GP_ME_STUDIO=function(X){
'use strict'
const {$,esc}=X,L=window.GP_ME_LOOK,art=window.GP_ME_STICKERS||[]
if(!L)return null
const body=document.body
const make=html=>{const t=document.createElement('template');t.innerHTML=html.trim();return t.content.firstElementChild}
const svg=d=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>'
const P={
 link:'M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.300l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.700l1-1',stack:'M4 5h16v5H4zM4 14h16v5H4z',at:'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM16 8v5a2.5 2.5 0 0 0 5 0v-1a9 9 0 1 0-4 7.5',
 cam:'M4 8h3.500L9 5h6l1.5 3H20v11H4zM15.5 13a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0z',image:'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M9 9h.01',images:'M8 4h12v12H8zM4 8v12h12M8 13l4-4 3 3 2-2 3 3',
 title:'M5 6V5h14v1M12 5v14M9 19h6',text:'M4 6h16M4 11h16M4 16h10',rich:'M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z',list:'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',quote:'M5 7h5v6c0 2-1 4-4 4M14 7h5v6c0 2-1 4-4 4',
 slide:'M7 5h10v14H7zM3 8v8M21 8v8',half:'M4 5h16v14H4zM12 3v18M8 10h.01M8 14h.01',line:'M4 12h16M8 7h8M8 17h8',space:'M12 4v16M8 8l4-4 4 4M8 16l4 4 4-4',me:'M15.5 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0zM5 20a7 7 0 0 1 14 0',
 play:'M4 5h16v14H4zM10 9l5 3-5 3z',film:'M4 5h16v14H4zM8 5v14M16 5v14M4 12h16',short:'M7 3h10v18H7zM11 10l4 2.5-4 2.5z',note:'M9 18V5l11-2v13M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM20 16a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z',wave:'M4 10v4M8 6v12M12 9v6M16 4v16M20 10v4',
 chat:'M4 5h16v11H11l-5 4v-4H4z',form:'M6 3h12v18H6zM9 8h6M9 12h6M9 16h3',mail:'M3 6h18v12H3zM3 7l9 6 9-6',poll:'M5 20V10M12 20V4M19 20v-7',pen:'M4 20l1-5L16 4l4 4L9 19z',horn:'M4 10v4h4l9 5V5l-9 5zM20 10v4',ask:'M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.300c-.7.4-1 .9-1 1.700M12 16.700h.01',call:'M5 4h4l2 5-2.5 1.500a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A15 15 0 0 1 4 5a1 1 0 0 1 1-1z',talk:'M12 4c5 0 9 3 9 7s-4 7-9 7l-5 3 1-4c-3-1-5-3-5-6 0-4 4-7 9-7z',
 card:'M3 6h18v12H3zM10 11a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM5.5 15.500a2.5 2.5 0 0 1 5 0M14 10h4M14 14h3',copy:'M9 9h11v11H9zM5 15H4V4h11v1',find:'M16 10.500a5.5 5.5 0 1 1-11 0 5.5 5.5 0 0 1 11 0zM15 15l5 5',
 bag:'M5 8h14l1 12H4zM9 8V7a3 3 0 0 1 6 0v1',down:'M12 4v11M7 10l5 5 5-5M4 20h16',cap:'M2 9l10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5M22 9v6',gift:'M12 20C6 16 3 12 4 8.5 5 5 10 5 12 8.5 14 5 19 5 20 8.5 21 12 18 16 12 20z',cal:'M4 5h16v15H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4',crown:'M4 18l-1-10 5 4 4-7 4 7 5-4-1 10z',globe:'M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',menu:'M5 4h14v16H5zM8 8h5M16 8h.01M8 12h5M16 12h.01M8 16h5M16 16h.01',tag:'M4 4h8l8 8-8 8-8-8zM8 8h.01',ad:'M3 6h18v12H3zM7 15l2-6 2 6M7.7 13h2.600M14 9v6h1.500a3 3 0 0 0 0-6z',shop:'M4 10v10h16V10M3 10l2-6h14l2 6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0zM10 20v-5h4v5',
 pin:'M12 21c-4-5-7-8-7-11a7 7 0 0 1 14 0c0 3-3 6-7 11zM14.5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z',clock:'M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18zM12 7v5l3 2',timer:'M12 21a8 8 0 1 1 0-16 8 8 0 0 1 0 16zM12 9v4M9 2h6',day:'M4 5h16v15H4zM4 10h16M8 3v4M16 3v4M8 14h.01M12 14h.01M16 14h.01',path:'M6 4v16M6 7h.01M6 13h.01M10 7h9M10 13h9M10 19h6',num:'M4 5h7v6H4zM13 5h7v6h-7zM4 13h7v6H4zM13 13h7v6h-7z',steps:'M4 19h5v-5h5V9h6',
 up:'M6 15l6-6 6 6',down2:'M6 9l6 6 6-6',eye:'M2 12c3-5 6-7 10-7s7 2 10 7c-3 5-6 7-10 7s-7-2-10-7zM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',two:'M4 4h6v16H4zM14 4h6v16h-6z',bar:'M3 8h18v8H3zM8 12h8',smile:'M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18zM8.5 14c2 2.5 5 2.5 7 0M9 9.5h.01M15 9.5h.01',
 file:'M6 3h8l4 4v14H6zM14 3v4h4M9 13h6M9 17h4',clip:'M8 12l6-6a3 3 0 0 1 4 4l-8 8a5 5 0 0 1-7-7l8-8',four:'M6 3h12v18H6zM9 6h6v5H9zM9 13h6v5H9z',spin:'M4 12a8 8 0 0 1 14-5l2 2M20 5v4h-4M20 12a8 8 0 0 1-14 5l-2-2M4 19v-4h4',
 gear:'M12 15.200a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.400zM19 12l2-1-1.5-4-2.3.5-1.4-1.300L16 4h-4.200l-.8 2.2-1.8.8L7 6 4 9l1.3 2v2L4 15l2.5 3.5 2.2-.8 1.8 1L11 21h4l.6-2.3 1.5-1.2 2.4.3L21 14z',plus:'M12 5v14M5 12h14',save:'M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6',edit:'M4 20h4L19 9l-4-4L4 16z',share:'M12 15V3M7 8l5-5 5 5M5 12v8h14v-8',open:'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',trash:'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13',turn:'M8 16L16 8M10 8h6v6M14 16H8v-6',spark:'M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM19 16v5M16.5 18.500h5',hist:'M4 12a8 8 0 1 0 3-6L4 9M4 4v5h5M12 8v5l3 2',wand:'M5 19L16 8M14 4v3M20 10h-3M19 5l-2 2M8 5v2M5 8h2',chev:'M7 10l5 5 5-5',bell:'M6 17V11a6 6 0 0 1 12 0v6l1.5 2h-15zM10 21h4',money:'M3 6h18v12H3zM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM6 9h.01M18 15h.01',sheet:'M4 4h16v16H4zM4 10h16M4 15h16M10 4v16',chart:'M4 19V5M4 19h16M8 15l4-4 3 2 5-6',team:'M12 8a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM3 19a6 6 0 0 1 12 0M15 5.500a3 3 0 0 1 0 5.500M17 14a6 6 0 0 1 4 5'
}
/* 블록: [색 묶음, 아이콘, 한 줄 설명, 비어 있을 때 할 일] */
const K={
 link:['link','link','주소 하나를 버튼으로','연결할 주소와 문구를 넣어 주세요'],group:['link','stack','여러 링크를 한 묶음으로','링크를 하나 이상 넣어 주세요'],sns:['link','at','채널 아이콘 한 줄','채널 주소를 넣어 주세요'],social:['link','cam','내 계정으로 연결','아이디를 넣어 주세요'],imageLink:['link','image','사진을 누르면 이동','사진과 주소를 넣어 주세요'],
 about:['basic','me','소개글과 태그','소개글이나 태그를 적어 주세요'],title:['basic','title','구간을 나누는 큰 글자','제목을 적어 주세요'],text:['basic','text','자유롭게 쓰는 글','내용을 적어 주세요'],rich:['basic','rich','굵게, 형광펜, 밑줄','내용을 적어 주세요'],list:['basic','list','체크, 번호 목록','항목을 적어 주세요'],quote:['basic','quote','강조하고 싶은 한마디','문구를 적어 주세요'],line:['basic','line','얇은 선 하나',''],space:['basic','space','블록 사이 띄우기','높이를 정해 주세요'],
 photo:['media','image','사진 한 장 크게','사진을 올려 주세요'],gallery:['media','images','사진 여러 장','사진을 올려 주세요'],slider:['media','slide','옆으로 넘기는 사진','사진을 올려 주세요'],beforeAfter:['media','half','전후를 밀어서 비교','전후 사진을 올려 주세요'],
 video:['media','play','유튜브 영상 재생','유튜브 주소를 넣어 주세요'],clips:['media','film','영상 여러 개','영상 주소를 넣어 주세요'],tiktok:['media','short','틱톡 영상 재생','틱톡 영상 주소를 넣어 주세요'],vimeo:['media','play','비메오 영상 재생','비메오 주소를 넣어 주세요'],movie:['media','film','영상 파일 주소 재생','영상 주소를 넣어 주세요'],musicList:['media','note','듣고 싶은 곡 모음','곡과 주소를 넣어 주세요'],spotify:['media','note','곡, 앨범 바로 듣기','스포티파이 주소를 넣어 주세요'],soundcloud:['media','wave','음원 바로 듣기','사운드클라우드 주소를 넣어 주세요'],audio:['media','wave','음원 파일 재생','음원 주소를 넣어 주세요'],
 inquiry:['talk','chat','손님 문의 받기','문의 제목을 적어 주세요'],application:['talk','form','참가, 상담 신청 받기','신청 제목을 적어 주세요'],subscribe:['talk','mail','이메일, 번호 모으기','제목을 적어 주세요'],poll:['talk','poll','의견 투표 받기','선택지를 두 개 이상 넣어 주세요'],guest:['talk','pen','방문자가 남기는 글','제목을 적어 주세요'],notice:['talk','horn','꼭 알릴 소식','공지 제목과 내용을 적어 주세요'],faq:['talk','ask','접었다 펴는 답변','질문과 답변을 적어 주세요'],contact:['talk','call','전화, 문자 버튼','전화번호를 넣어 주세요'],mail:['talk','mail','메일 쓰기 버튼','이메일 주소를 넣어 주세요'],kakao:['talk','talk','채널, 오픈채팅 연결','카카오톡 주소를 넣어 주세요'],vcard:['talk','card','휴대폰에 번호 저장','이름과 전화번호를 넣어 주세요'],copytext:['talk','copy','주소, 코드 복사','복사할 내용을 넣어 주세요'],pageSearch:['talk','find','페이지 안에서 찾기','안내 문구를 적어 주세요'],
 goods:['sell','bag','주문 요청 받기','상품 이름을 적어 주세요'],digital:['sell','down','파일, 전자책 판매','자료 이름을 적어 주세요'],vod:['sell','cap','강의 신청 받기','강의 이름을 적어 주세요'],reservation:['sell','cal','날짜, 시간, 정원 관리','예약 제목을 적어 주세요'],tip:['sell','gift','응원과 후원 받기','제목을 적어 주세요'],menuList:['sell','menu','메뉴와 가격표','메뉴를 하나 이상 넣어 주세요'],affiliate:['sell','tag','추천 상품과 광고 고지','주소와 고지 문구를 넣어 주세요'],sponsor:['sell','ad','광고 배너 자리','사진, 주소, 표시 문구를 넣어 주세요'],
 location:['info','pin','지도와 길찾기','주소를 넣어 주세요'],hours:['info','clock','요일별 여는 시간','요일과 시간을 넣어 주세요'],calendar:['info','day','내 캘린더에 추가','날짜를 정해 주세요'],countdown:['info','timer','마감까지 남은 시간','마감 시각을 정해 주세요'],timeline:['info','path','경력과 이력','시기와 내용을 적어 주세요'],steps:['info','steps','순서대로 안내','단계를 적어 주세요'],statsBox:['info','num','성과를 숫자로','항목과 숫자를 넣어 주세요'],profileCard:['info','card','팀원, 강사 소개','이름과 사진을 넣어 주세요'],
 storefront:['file','shop','내 스토어로 연결','스마트스토어 주소를 넣어 주세요'],attachment:['file','clip','파일 주소 연결','파일 주소를 넣어 주세요'],pdfShare:['file','file','PDF 바로 받기','PDF를 올려 주세요'],fourFrame:['file','four','구조픽 네컷 사진','네컷 사진을 올려 주세요'],spinCard:['file','spin','360도 도는 내 캐릭터','미니 프로필 이름을 넣어 주세요']
}
const groups=[['자주 쓰는 블록','link group sns photo inquiry reservation'],['링크','link group sns social imageLink'],['글과 정리','about title text rich list quote line space'],['사진과 영상','photo gallery slider beforeAfter video clips tiktok vimeo movie musicList spotify soundcloud audio'],['문의와 소통','inquiry application subscribe poll guest notice faq contact mail kakao vcard copytext pageSearch'],['판매와 예약','goods digital vod reservation tip menuList affiliate sponsor'],['매장과 일정','location hours calendar countdown timeline steps statsBox profileCard'],['파일과 연결','storefront attachment pdfShare fourFrame spinCard']]
/* 그림: 3D로 뽑은 아이콘(assets/ic1)과 서비스별 진짜 로고(assets/ic1/sns). 위의 선 그림은 단추 안의 작은 표시에만 쓴다 */
const sameAs={cam:'sns/instagram',short:'sns/tiktok',talk:'sns/kakaotalk',sheet:'sns/sheets',gift:'heart',num:'blocks',bar:'button'}
const kindPic={imageLink:'imagego',video:'sns/youtube',vimeo:'sns/vimeo',spotify:'sns/spotify',soundcloud:'sns/soundcloud',clips:'clips',subscribe:'news',storefront:'sns/naver',statsBox:'trophy'}
const pic3=n=>'<img src="/assets/ic1/'+n+(n.startsWith('sns/')?'.svg':'.webp')+'" width="144" height="144" alt="" loading="lazy" decoding="async" draggable="false">'
const tile=(k,cls='')=>'<span class="bIcon '+cls+'">'+pic3(kindPic[k]||sameAs[K[k]?.[1]]||K[k]?.[1]||'plus')+'</span>'
const icon=key=>'<span class="bIcon">'+pic3(sameAs[key]||key)+'</span>'

/* ---------- 화면 틀: 왼쪽 도구 네모칸 · 가운데 휴대폰 · 오른쪽 편집창 ---------- */
body.classList.add('meS2')
$('meClassic')?.remove()
const studio=$('studio'),edit=$('edit'),stage=$('stage'),dash=$('dashboard'),nav=$('meNav'),head=document.querySelector('body>header'),form=$('builder')
const dock=make('<nav id="dock" aria-label="꾸미기 도구"></nav>'),fly=make('<section id="fly" aria-label="도구 설정"></section>'),side=make('<section id="side" aria-label="선택한 부분 편집"></section>')
const sheet=make('<section id="sheet" hidden aria-label="페이지 주소와 설정"></section>'),plan=make('<div id="plan"></div>'),pill=make('<div id="pill" hidden role="toolbar" aria-label="고른 블록 옮기기"></div>')
studio.prepend(dock);studio.append(stage,dash)
edit.hidden=false
form.append(fly,side,sheet)
stage.append(pill)
head.querySelector('.logo').innerHTML='<img src="/brand/mark.webp?v=1" width="30" height="30" alt=""><span>구조픽<i>ME</i></span>'
const chip=make('<button type="button" id="chip" aria-expanded="false"></button>')
head.querySelector('.logo').after(chip,nav)
nav.querySelector('[data-target=stats]').before(nav.querySelector('[data-target=inbox]'))
for(const [k,t] of [['layout','만들기'],['inbox','손님'],['stats','성과']])nav.querySelector('[data-target='+k+']').textContent=t
$('preview').textContent='크게 보기'

/* 프로필 편집창 */
const card=make('<div id="profCard" hidden></div>')
card.append($('meProfile'),$('base'));side.append(card,$('layout'),plan)
$('meProfile').onclick=()=>select('')
const [secMe,secGal,secIg]=$('base').querySelectorAll(':scope>section')
const field=id=>$(id).closest('label')
{
 const old=[...secMe.children],portrait=$('portrait'),coverLabel=document.querySelector('label[for=cover]'),cover=$('cover')
 const box=make('<div><div class="pfTop"><div></div></div></div>')
 const photo=make('<label class="pfPhoto" for="cover" title="사진 바꾸기"><i>'+svg(P.cam)+'</i></label>')
 photo.prepend(portrait);box.querySelector('.pfTop').prepend(photo)
 const actions=box.querySelector('.pfTop>div')
 coverLabel.className='soloBtn';coverLabel.innerHTML='사진 바꾸기'
 const place=make('<button type="button" class="soloBtn">위치 맞추기</button>');place.onclick=X.artRoom
 const btns=make('<div class="rowBtns"></div>');btns.append(coverLabel,place)
 actions.append(btns,make('<small>써도 되는 사진만, 15MB 이하</small>'))
 const info=make('<div class="cols"></div>')
 $('en').required=false;$('en').placeholder='비워도 돼요';$('name').placeholder='예) 오월살롱';$('job').placeholder='예) 성수동 헤어숍';$('city').placeholder='예) 서울 연남동'
 const relabel=(id,t)=>{const l=field(id);l.firstChild.textContent=t;return l}
 const lead=relabel('name','대표문구'),line=relabel('job','세부문구')
 info.append(relabel('city','지역 (선택)'),relabel('en','영문 이름 (선택)'))
 const pocketAbout=make('<div class="pocket" data-for="about"></div>')
 pocketAbout.append($('bio').previousElementSibling,$('bio'),field('tags'),make('<small>쉼표로 나누면 태그가 돼요.</small>'))
 const pocketGal=make('<div class="pocket" data-for="gallery"></div>');pocketGal.append(...secGal.children)
 pocketGal.querySelector('h2').outerHTML='<label style="margin:0">사진 최대 6장</label>'
 pocketGal.querySelector('small').textContent='올린 사진을 누르면 빠져요.'
 const pocketIg=make('<div class="pocket" data-for="social"></div>');pocketIg.append(field('ig'))
 const parking=make('<div id="parking"></div>');parking.append(pocketAbout,pocketGal,pocketIg)
 const store=make('<div hidden></div>');store.append(...old.filter(n=>n.parentElement===secMe))
 const deal=make('<div id="offerBox"><div class="swRow"><span><b>협업 제안 받기</b><small>이름 아래에 단추가 생기고, 받은 제안은 ‘손님’에 모여요.</small></span><button type="button" class="meToggle" role="switch" id="offerOn" aria-label="협업 제안 받기"><i></i></button></div><div id="offerWho"><div class="opts seg" style="--n:2"><button type="button" data-who="all">누구나</button><button type="button" data-who="biz">사업자만</button></div><p class="hint"></p></div></div>')
 secMe.append(box,cover,lead,line,info,deal,store,parking)
 secGal.remove();secIg.remove()
}
const pockets=Object.fromEntries([...document.querySelectorAll('.pocket')].map(p=>[p.dataset.for,p]))
fly.append($('design'));$('design').hidden=false

/* 주소와 설정 (위쪽 주소를 누르면 열림) */
sheet.append(make('<div id="pagesBox"></div>'),$('publish'));$('publish').hidden=false
$('publish').querySelector('h2').textContent='주소와 공개'
function openSheet(v){sheet.hidden=!v;chip.setAttribute('aria-expanded',v);if(v){if(!dash.hidden)location.hash='edit';status(true)}}
chip.onclick=()=>openSheet(sheet.hidden)
document.addEventListener('pointerdown',e=>{if(!sheet.hidden&&!e.target.closest('#sheet,#chip,dialog'))openSheet(false)})

/* ---------- 꾸미기 도구 ---------- */
const heroPick='<div class="lab">사진 배치</div><div class="opts" style="--n:3">'+Object.entries(L.heroes).map(([k,t])=>'<button type="button" data-set="look.hero" data-v="'+k+'"><span class="ho h-'+k+'">'+(k==='text'?'':k==='cover'?'<b></b><b></b>':'<b></b>')+'<u></u><u></u></span>'+t+'</button>').join('')+'</div>'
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
 ['첫눈',0,0,0,'soft',14,{scene:'snow',tone:'point'}],
 ['깔끔한 카드','#f4f6f9','#14181f','#2457ec','soft',18,{tone:'point'}]
] // 시안(me-drafts.js)이 번호로 고른다. 새 분위기는 맨 뒤에 넣는다
const shelf=[0,looks.length-1,...looks.keys()].filter((v,i,a)=>a.indexOf(v)===i)
const papers=['#ffffff','#f4f6f9','#fff7e8','#fdecf0','#e9f2ff','#e8f7ef','#f1ecff','#17181c']
const inks=['#14181f','#2457ec','#6a3df0','#ff4f7b','#ff7a2f','#ffd43b','#12a36d','#a9e4ff']
const btn=(path,v,inner,cls='')=>'<button type="button" class="'+cls+'" data-set="'+path+'" data-v="'+v+'">'+inner+'</button>'
const opts=(n,html,cls='')=>'<div class="opts '+cls+'" style="--n:'+n+'">'+html+'</div>'
const swatch=(key,list,name)=>'<div class="swatches" data-colors="'+key+'">'+list.map(c=>'<button type="button" data-color="'+c+'" style="background:'+c+'" aria-label="'+name+' '+c+'"></button>').join('')+'<label title="직접 고르기"><input type="color" aria-label="'+name+' 직접 고르기"></label></div>'
const seg=(path,o)=>opts(Object.keys(o).length,Object.entries(o).map(([k,t])=>btn(path,k,t)).join(''),'seg')
const dz=make('<div id="dz"></div>')
dz.innerHTML=
'<div class="card" data-tool="mood"><h3>분위기<i>페이지 전체</i></h3><div class="looks" id="looks"></div><div class="rowBtns" style="margin-top:8px"><button type="button" class="soloBtn" id="fromPhoto">'+svg(P.spark)+'내 사진 색으로 맞추기</button><button type="button" class="soloBtn" id="resetLook">처음 모양으로</button></div></div>'+
'<div class="card" data-tool="bg"><h3>배경<i>페이지 전체</i></h3>'+opts(5,[['paper','단색','background:#dfe5ee'],['wash','그라데이션','background:linear-gradient(160deg,#fff,#9db8ff)'],['aura','빛 번짐','background:radial-gradient(circle at 80% 15%,#ffb7cf,transparent 60%),radial-gradient(circle at 10% 90%,#b5ccff,#fff 70%)'],['scene','움직이는 배경','background:linear-gradient(#141b45,#3a2f66)'],['picture','내 사진','background:linear-gradient(#bfe3ff 55%,#7cc08d 55%)']].map(([k,t,s])=>btn('bg',k,'<span class="bgk" style="'+s+'"></span>'+t)).join(''),'six')+
 '<div class="skies" id="skies" hidden></div>'+
 '<div class="sub" id="photoBg" hidden><div class="rowBtns"><label class="soloBtn pickFile">'+svg(P.image)+'사진 고르기<input type="file" id="bgFile" accept="image/jpeg,image/png,image/webp"></label><button type="button" class="soloBtn" id="bgMove">위치 맞추기</button></div><div class="lab">사진 진하기<output id="opOut"></output></div><input type="range" id="opIn" min="10" max="85" aria-label="사진 진하기"></div>'+
 '<div id="paperBox"><div class="lab">배경색</div>'+swatch('paper',papers,'배경색')+'<div id="tintBox" hidden><div class="lab">번지는 색</div>'+swatch('tint',['#dbe6ff','#ffd9e4','#ffe4bd','#cdf3e0','#e4d6ff','#c9ecf7','#ffd0c2','#3a2f66'],'번지는 색')+'</div></div>'+
 '<div class="lab">무늬</div>'+seg('extra.grain',{none:'없음',dots:'도트',grid:'모눈'})+'</div>'+
'<div class="card" data-tool="btn"><h3>버튼</h3><div class="scope"></div><div class="lab">색</div>'+swatch('pop',inks,'버튼색')+
 '<div data-all><div class="lab">색을 넣을 버튼</div>'+seg('look.tone',{all:'모든 버튼',point:'강조한 버튼만'})+'</div>'+
 '<div class="lab">모양</div>'+opts(5,[['soft','둥근 네모'],['pill','캡슐'],['square','네모'],['outline','테두리'],['line','줄 목록']].map(([k,t])=>btn('style.shape',k,'<span class="shp '+k+'"></span>'+t)).join(''))+
 '<div id="radBox"><div class="lab">둥글기<output id="radOut"></output></div><input type="range" id="radIn" min="0" max="32" aria-label="버튼 둥글기"></div>'+
 '<div class="lab">그림자</div>'+opts(4,Object.entries(L.shades).map(([k,t])=>btn('look.shade',k,'<span class="shp sd-'+k+'"></span>'+t)).join(''))+
 '<div id="depBox"><div class="lab">그림자 두께<output id="depOut"></output></div><input type="range" id="depIn" min="1" max="12" aria-label="그림자 두께"></div>'+
 '<div class="lab">움직임</div>'+opts(6,Object.entries(L.fx).map(([k,t])=>btn('look.fx',k,'<span class="fxBox '+k+'"></span>'+t)).join(''),'six')+'<p class="hint" data-all>링크 블록에서 ‘강조’를 켠 버튼이 움직여요. 강조한 버튼이 없으면 첫 번째 버튼이 움직여요.</p>'+
 '<div class="lab">버튼 글자색</div><div class="opts seg" style="--n:2"><button type="button" id="txtAuto">자동으로 맞추기</button><label class="pickFile" id="txtOwn">직접 고르기<input type="color" id="txtIn" aria-label="버튼 글자색"></label></div></div>'+
'<div class="card" data-tool="sticker"><h3>스티커</h3><div class="chips" id="stCats"></div><div class="stickers" id="stList"></div><p class="hint" id="stHint"></p></div>'+
'<div class="card" data-tool="font"><h3>글꼴</h3><div class="scope"></div><div class="chips" id="fCats"></div><div class="faces" id="fList"></div><div data-all="name"><div class="lab">이름 크기</div>'+seg('style.size',{sm:'작게',md:'보통',lg:'크게'})+'</div><div class="lab">글자색</div>'+swatch('ink',['#14181f','#3b2a1c','#10204a','#12382d','#4a2333','#5b6475','#ffffff'],'글자색')+'</div>'+
'<div class="card" data-tool="act"><h3>연출<i>페이지 전체</i></h3><div class="actNow" id="actNow" hidden></div><div class="acts" id="actList"></div><div id="actShots"></div><div id="actSet"></div><div id="actNeed"></div><p class="plan" id="actPlan"></p></div>'+
'<div class="card" data-tool="shape"><h3>배치<i>페이지 전체</i></h3>'+heroPick+'<div class="lab">글 정렬</div>'+seg('style.align',{left:'왼쪽',center:'가운데',right:'오른쪽'})+'<div class="lab">블록 간격</div>'+seg('style.gap',{tight:'좁게',normal:'보통',wide:'넓게'})+'<div class="lab">갤러리 배치</div>'+opts(6,Object.entries({'1':'한 줄','2':'두 줄','3':'세 줄',strip:'옆으로',mosaic:'크게 하나',stack:'원본 비율'}).map(([k,t])=>btn('style.grid',k,t)).join(''),'seg six')+'<div class="lab">사진 모서리</div>'+seg('extra.frame',{plain:'기본',round:'둥글게',print:'인화지',arch:'아치'})+'</div>'
{
 const old=[...$('design').children],brand=old.find(n=>n.matches('.meConfig'))
 const more=make('<details class="card" id="dzMore" data-tool="brand"><summary>더 세밀하게</summary></details>')
 $('design').prepend(dz)
 if(brand){const b=make('<div class="card" data-tool="brand"><h3>브랜드</h3></div>');[...brand.children].filter(n=>n.tagName!=='SUMMARY').forEach(n=>b.append(n));brand.remove();dz.append(b)}
 dz.append(more);old.filter(n=>n!==brand).forEach(n=>more.append(n))
}
let current='',insertAt=null
const st=()=>X.style,look=()=>st().look||(st().look={tone:'keep'}),extra=()=>st().extra||(st().extra={})
function commit(fn){X.pushUndo();fn();X.syncStyle();X.refresh();X.pushUndo();paintDesign()}
function live(fn){fn();X.refresh();paintDesign()}
const dark=hex=>!L.light(hex)
/* 고른 블록 하나에만 적용하기. 값은 look.only[블록 id]에 담는다 */
let aim='',lastAim='',wide=false
const ones={'style.shape':'shape','look.shade':'shade','look.fx':'fx',pop:'btn',ink:'ink',radius:'radius',depth:'depth',btnText:'btnText',font:'font'}
const aimId=()=>X.opened||(profile?'me':'')||aim
const aimNode=()=>{const id=aimId(),r=site();return id&&r?L.blockIn(r,id):null}
const canSolo=()=>{const n=aimNode();return !!n&&(current==='font'||current==='btn'&&aimId()!=='me'&&L.buttonsIn(n).length>0)}
const solo=()=>!wide&&canSolo()
const own=()=>{const o=look().only||(look().only={});return o[aimId()]||(o[aimId()]={})}
function setOne(path,v){
 const k=ones[path];if(!k||!solo())return false
 const o=own();o[k]=v
 if(k==='btn')delete o.btnText
 if(k==='shade'&&!o.depth)o.depth=st().look?.depth||4
 if(k==='shape'){const r=o.radius??st().look?.radius??14;if(v==='line')delete o.radius;else o.radius={pill:40,square:0,outline:r>32?14:r,soft:r>32||!r?14:r}[v]}
 return true
}
function paintScope(){
 const id=aimId();if(id!==lastAim){lastAim=id;wide=false}
 const b=X.blocks.find(b=>b.id===id),can=canSolo(),name=id==='me'?'프로필':b?X.names[b.kind]:'',mine=can&&!!st().look?.only?.[id]
 for(const box of dz.querySelectorAll('.scope')){
  box.innerHTML=can?'<div class="opts seg" style="--n:2"><button type="button" data-wide="" aria-pressed="'+!wide+'">이 블록만</button><button type="button" data-wide="1" aria-pressed="'+wide+'">페이지 전체</button></div><p class="hint">'+(wide?'페이지의 모든 '+(current==='font'?'글자가':'버튼이')+' 함께 바뀌어요.':'<b>'+esc(name)+'</b>만 바뀌어요.'+(mine?' <button type="button" data-same>전체와 똑같이</button>':''))+'</p>'
   :'<p class="hint">'+(name&&current==='btn'?'이 부분에는 버튼이 없어서 페이지 전체에 적용돼요.':'페이지 전체에 적용돼요. 하나만 바꾸려면 휴대폰에서 그 블록을 먼저 눌러 주세요.')+'</p>'
 }
 dz.querySelectorAll('[data-all]').forEach(n=>n.hidden=solo()&&!(n.dataset.all==='name'&&id==='me'))
}
dz.addEventListener('click',e=>{
 const w=e.target.closest('[data-wide]');if(w){wide=!!w.dataset.wide;return paintDesign()}
 if(e.target.closest('[data-same]'))commit(()=>{delete look().only[aimId()]})
})
/* 협업 제안: 문의 블록 하나를 이름 아래 단추로 보여 준다 */
const dealId=()=>st().look?.offer?.id||''
const visible=()=>X.blocks.filter(b=>b.id!==dealId())
function setDeal(who){
 X.pushUndo()
 let b=X.blocks.find(b=>b.id===dealId())
 if(who){
  if(!b){if(X.blocks.length>=(X.premium?.level?60:30))return X.toast('블록 한도에 도달했어요. 무료 30개 · 유료 60개');b=X.unit('inquiry',{label:'협업 제안',data:window.GP_ME_DRAFTS.offerData(who)});X.blocks.push(b)}
  b.data={...b.data,extra:window.GP_ME_DRAFTS.offerData(who).extra};look().offer={id:b.id,who}
 }else{if(b)X.blocks.splice(X.blocks.indexOf(b),1);delete look().offer}
 X.deck();X.refresh();X.pushUndo();paintDeal()
}
function paintDeal(){
 const o=st().look?.offer,on=!!o&&X.blocks.some(b=>b.id===o.id)
 $('offerOn').setAttribute('aria-checked',on);$('offerWho').hidden=!on
 $('offerWho').querySelectorAll('[data-who]').forEach(b=>b.setAttribute('aria-pressed',on&&b.dataset.who===o.who))
 $('offerWho').querySelector('.hint').textContent=on&&o.who==='biz'?'회사 이름과 사업자등록번호를 적어야 보낼 수 있어요. 번호 형식만 확인하고, 실제 등록 여부는 조회하지 않아요.':'이름과 연락처, 제안 내용을 받아요.'
}
$('offerOn').onclick=()=>setDeal(st().look?.offer?'':'all')
$('offerWho').onclick=e=>{const w=e.target.closest('[data-who]')?.dataset.who;if(w)setDeal(w)}
const mode=()=>st().look?.scene?'scene':st().extra?.bg||'paper'
function setScene(id){const s=L.scenes[id];look().scene=id;if(look().tone==='keep')delete look().tone;Object.assign(st(),{paper:s[1],ink:s[2],pop:s[3]});delete look().btnText;extra().bg='paper'}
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
 const mine=ones[path];if(mine&&solo()){const v=st().look?.only?.[aimId()]?.[mine];if(v!==undefined)return v}
 if(path==='bg')return mode()
 const [root,key]=path.split('.'),s=st()
 if(root==='style')return s[key]
 if(path==='look.tone'&&s.look?.tone==='flat')return 'all'
 if(root==='look')return s.look?.[key]??({tone:'all',shade:'none',fx:'none',hero:s.look?'full':''})[key]
 return s.extra?.[key]??({grain:'none',frame:'plain'})[key]
}
form.addEventListener('click',e=>{
 const b=e.target.closest('[data-set]');if(b){commit(()=>setOne(b.dataset.set,b.dataset.v)||setPath(b.dataset.set,b.dataset.v));if(b.dataset.set==='look.hero')screen.scrollTop=0;return}
 const c=e.target.closest('[data-color]');if(c)commit(()=>setOne(c.parentElement.dataset.colors,c.dataset.color)||setColor(c.parentElement.dataset.colors,c.dataset.color))
})
function setColor(key,v){
 if(key==='tint'){extra().tint=v;return}
 st()[key]=v
 if(key==='paper'){delete look().scene;st().ink=dark(v)?'#ffffff':'#14181f'}
 if(key==='pop'){delete look().btnText;if(look().tone==='keep')look().tone='flat'}
}
dz.querySelectorAll('[data-colors] input').forEach(i=>{const k=i.closest('[data-colors]').dataset.colors;i.oninput=e=>{e.stopPropagation();live(()=>setOne(k,i.value)||setColor(k,i.value))};i.onchange=()=>{X.syncStyle();X.pushUndo()}})
const slide=(id,fn)=>{$(id).oninput=e=>{e.stopPropagation();live(()=>fn(+$(id).value))};$(id).onchange=()=>X.pushUndo()}
slide('radIn',v=>setOne('radius',v)||(look().radius=v));slide('depIn',v=>setOne('depth',v)||(look().depth=v));slide('opIn',v=>extra().opacity=v)
$('txtAuto').onclick=()=>commit(()=>{if(solo())delete own().btnText;else delete look().btnText})
$('txtIn').oninput=e=>{e.stopPropagation();live(()=>setOne('btnText',$('txtIn').value)||(look().btnText=$('txtIn').value,look().tone==='keep'&&(look().tone='flat')))};$('txtIn').onchange=()=>X.pushUndo()
$('bgMove').onclick=X.artRoom
$('bgFile').onclick=e=>e.stopPropagation()
$('bgFile').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return
 try{const src=await X.shrink(f,false);commit(()=>{delete look().scene;Object.assign(extra(),{bg:'picture',picture:src,opacity:extra().opacity||60});st().artwork={...(st().artwork||X.artDefaults(st())),back:{x:50,y:30,z:100}}})}
 catch{X.toast('15MB 이하 JPG, PNG, WebP 사진을 골라 주세요.')}
}
$('fromPhoto').onclick=async()=>{X.pushUndo();try{delete look().scene;delete look().btnText;await X.dxExtract();X.pushUndo();paintDesign()}catch{X.toast('사진을 읽지 못했어요. 다른 사진으로 해 보세요.')}}
$('resetLook').onclick=()=>commit(()=>useLook(looks[0]))
function useLook(r){
 const [,paper,ink,pop,shape,radius,lk,ex]=r,o=st()
 const next={...X.defaults,size:o.size,gap:o.gap,grid:o.grid,position:o.position,align:'center',shape,paper,ink,pop,look:{hero:o.look?.hero||'full',radius,...lk},extra:{bg:'paper',grain:'none',frame:'plain',...ex}}
 if(o.extra?.mark==='logo'&&o.extra.logo)Object.assign(next.extra,{mark:'logo',logo:o.extra.logo,markSize:o.extra.markSize||'medium'})
 for(const k of ['icon','badge','hideBadge','artwork'])if(o[k])next[k]=o[k]
 if(next.artwork)next.artwork={...next.artwork,phone:true}
 if(o.look?.offer)next.look.offer=o.look.offer
 X.style=next;if(lk.scene)setScene(lk.scene)
}
let built=false
function buildDesign(){
 if(built)return;built=true
 shelf.forEach(i=>{const r=looks[i]
  const [name,paper,ink,pop,shape,radius,lk,ex={}]=r,s=lk.scene&&L.scenes[lk.scene]
  const bg=paper||s[1],fg=ink||s[2],bt=pop||s[3],bar=lk.tone==='point'
  const b=make('<button type="button" data-look="'+i+'"><span class="mini" style="color:'+fg+';background:'+(ex.bg==='wash'?'linear-gradient(145deg,'+bg+','+ex.tint+')':bg)+(ex.grain==='grid'?';background-image:linear-gradient(#0001 1px,transparent 1px),linear-gradient(90deg,#0001 1px,transparent 1px);background-size:11px 11px':'')+'">'+(s?'<canvas></canvas>':'')+'<u></u><em>안녕하세요</em>'+[0,1,2].map(n=>{const on=!bar||n===0;return '<s style="border-radius:'+Math.min(9,radius*.55)+'px;'+(shape==='outline'?'border:1.5px solid '+bt:'background:'+(on?bt:s?'#ffffff3d':'#fff'))+(lk.shade==='solid'?';border:1px solid '+fg+';box-shadow:2.500px 2.500px 0 '+fg:!on&&!s?';box-shadow:0 1px 4px #0002':'')+'"></s>'}).join('')+'</span>'+name+'</button>')
  $('looks').append(b)
  if(s)L.thumb(b.querySelector('canvas'),lk.scene)
  if(lk.font)b.querySelector('em').style.fontFamily=L.fontCSS(lk.font,'안녕하세요')
  b.onclick=()=>commit(()=>useLook(r))
 })
 stickerTab('전체');fontTab('추천')
 paintDesign()
}
function buildSkies(){
 if($('skies').children.length)return
 for(const [id,s] of Object.entries(L.scenes)){
  const b=make('<button type="button" data-sky="'+id+'"><canvas></canvas>'+s[0]+(freeSky.has(id)?'':'<i class="pay p1">플러스</i>')+'</button>');$('skies').append(b);L.thumb(b.querySelector('canvas'),id)
  b.onclick=()=>commit(()=>setScene(id))
 }
}
const freeSky=new Set(['star','aurora','firefly']) // 무료에서 공개되는 움직이는 배경
// 추천 시안은 무료 회원에게 유료 배경을 입혀 주지 않는다. 분위기가 비슷한 무료 모습으로 바꾼다(looks 번호)
const calm=i=>(X.premium?.level||0)||!looks[i][6].scene||freeSky.has(looks[i][6].scene)?i:({3:6,5:11,7:6,10:13,14:12,16:9,17:0}[i]??0)
function chips(box,list,on,fn){box.innerHTML=list.map(c=>'<button type="button" aria-pressed="'+(c===on)+'">'+c+'</button>').join('');[...box.children].forEach((b,i)=>b.onclick=()=>fn(list[i]))}
const src=s=>'data:image/svg+xml,'+encodeURIComponent(s)
function stickerTab(cat){
 chips($('stCats'),['전체',...new Set(art.map(a=>a[0]))],cat,stickerTab)
 $('stList').innerHTML=art.map((a,i)=>cat==='전체'||a[0]===cat?'<button type="button" data-st="'+i+'" title="'+a[1]+'"><img alt="'+a[1]+'" src="'+src(a[2])+'">'+(a[0]==='포인트'?'':'<i class="pay p1">플러스</i>')+'</button>':'').join('')+'<label class="pickFile"><i class="pay p1">플러스</i>'+svg(P.plus)+'내 스티커<input type="file" id="stFile" accept="image/png,image/webp,image/jpeg"></label>'
 $('stList').onclick=e=>{const b=e.target.closest('[data-st]');if(b)raster(art[b.dataset.st][2]).then(d=>addSticker({...d,kit:art[b.dataset.st][0]==='포인트'?'point':''})).catch(()=>X.toast('스티커를 불러오지 못했어요.'))}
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
 for(const b of $('fList').children){const id=b.dataset.font;if(id)b.firstChild.style.fontFamily=L.fontCSS(id,'안녕하세요');b.onclick=()=>commit(()=>{if(setOne('font',id||'base'))return;if(id)look().font=id;else delete look().font})}
 paintDesign()
}
function paintDesign(){
 const s=st(),x=s.look||{},m=mode()
 form.querySelectorAll('[data-set]').forEach(b=>b.setAttribute('aria-pressed',String(getPath(b.dataset.set))===b.dataset.v))
 if(!built)return
 paintScope()
 const mine=solo()?x.only?.[aimId()]||{}:{},now={...x,...mine},shapeNow=getPath('style.shape')
 form.querySelectorAll('[data-set]').forEach(b=>b.setAttribute('aria-pressed',String(getPath(b.dataset.set))===b.dataset.v))
 const cur={paper:s.paper||'#faf9f6',ink:mine.ink||s.ink||'#171815',pop:mine.btn||s.pop||'#274fff',tint:s.extra?.tint||'#dbe6ff'}
 dz.querySelectorAll('[data-colors]').forEach(box=>{
  const v=cur[box.dataset.colors].toLowerCase(),own=box.querySelector('label');let hit=false
  box.querySelectorAll('[data-color]').forEach(b=>{const on=b.dataset.color===v;hit||=on;b.setAttribute('aria-pressed',on)})
  own.setAttribute('aria-pressed',!hit);own.style.setProperty('--now',v);own.firstElementChild.value=v
 })
 $('skies').hidden=m!=='scene';if(m==='scene')buildSkies()
 $('skies').querySelectorAll('[data-sky]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.sky===x.scene))
 $('photoBg').hidden=m!=='picture';$('paperBox').hidden=m==='scene';$('tintBox').hidden=!['wash','aura'].includes(m)
 $('opIn').value=s.extra?.opacity||30;$('opOut').textContent=$('opIn').value+'%'
 $('radBox').hidden=!['soft','outline'].includes(shapeNow);$('radIn').value=now.radius??14;$('radOut').textContent=$('radIn').value
 $('depBox').hidden=!now.shade||now.shade==='none';$('depIn').value=now.depth||4;$('depOut').textContent=$('depIn').value
 $('txtAuto').setAttribute('aria-pressed',!now.btnText);$('txtOwn').setAttribute('aria-pressed',!!now.btnText);if(now.btnText)$('txtIn').value=now.btnText
 $('fList').querySelectorAll('[data-font]').forEach(b=>b.setAttribute('aria-pressed',(now.font==='base'?'':now.font||'')===b.dataset.font))
 $('looks').querySelectorAll('[data-look]').forEach(b=>{const r=looks[b.dataset.look],l=r[6];b.setAttribute('aria-pressed',l.scene?l.scene===x.scene&&(l.font||'')===(x.font||''):!x.scene&&r[1]===s.paper&&r[3]===s.pop&&(l.font||'')===(x.font||''))})
 const n=s.artwork?.stickers?.length||0;$('stHint').textContent=n?'지금 '+n+'개 붙였어요. 최대 8개까지 붙일 수 있어요. 눌러서 크기를 바꾸거나 지울 수 있어요.':'누르면 휴대폰에 붙고, 끌어서 옮길 수 있어요. 최대 8개예요.'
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
 const r=screen.getBoundingClientRect(),n=a.stickers.length,p={src:d.src,z:30,r:0,x:50,y:50,anchor:'',...(d.kit?{kit:d.kit}:{})}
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

/* ---------- 고르기: 휴대폰에서 누른 곳이 오른쪽 편집창에 열린다 ---------- */
let profile=false,shown=''
const small=matchMedia('(max-width:900px)')
const node=()=>profile?site()?.querySelector('.hero'):X.opened?site()?.querySelector('[data-block="'+X.opened+'"]'):null
const has=()=>profile||X.blocks.some(b=>b.id===X.opened)
// id: 블록 id, 'me'(프로필), ''(선택 풀기)
function select(id,focus,keep){
 body.classList.remove('onPage');if(typing)finish();aim=''
 profile=id==='me';X.opened=id&&!profile?id:''
 if(!dash.hidden)location.hash='edit'
 X.deck();X.refresh();arrange(!keep);if(current==='btn'||current==='font')paintDesign()
 if(id==='me')paintDeal()
 if(focus&&!small.matches)setTimeout(()=>$(focus)?.focus?.({preventScroll:true}),30)
}
function arrange(moved){
 const on=has()
 if(!on&&X.opened)X.opened=''
 body.classList.toggle('sel',on);card.hidden=!profile;$('base').hidden=false;$('layout').hidden=!on||profile
 if(on&&small.matches)tool('')
 if(moved&&on){
  const n=node()
  if(n&&screen.clientHeight){const r=n.getBoundingClientRect(),s=screen.getBoundingClientRect(),view=small.matches&&!body.classList.contains('onPage')?s.height*.46:s.height;if(r.top<s.top+16||r.bottom>s.top+view-16)screen.scrollTo({top:screen.scrollTop+(r.top-s.top)-Math.max(16,(view-r.height)/2),behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}
 }
 place(moved)
}
// 편집창과 옮기기 단추를 고른 곳 옆에 맞춘다
function place(moved){
 const n=node(),b=stage.getBoundingClientRect()
 if(!n||small.matches||body.classList.contains('full')||!b.height){pill.hidden=true;return}
 const s=screen.getBoundingClientRect(),r=n.getBoundingClientRect(),mid=Math.max(s.top+30,Math.min(s.bottom-30,(Math.max(r.top,s.top)+Math.min(r.bottom,s.bottom))/2))
 pill.hidden=profile
 pill.style.left=(s.right-b.left+10)+'px'
 pill.style.top=Math.max(8,Math.min(b.height-pill.offsetHeight-8,mid-b.top-pill.offsetHeight/2))+'px'
 const box=profile?card:$('deck').querySelector('.open');if(!box)return
 const h=side.clientHeight,top=Math.max(0,Math.min(h-box.offsetHeight-24,mid-side.getBoundingClientRect().top-110))
 if(moved||!box.style.marginTop)box.style.marginTop=top+'px'
 side.style.setProperty('--ny',Math.max(22,Math.min(box.offsetHeight-22,mid-box.getBoundingClientRect().top))+'px')
}
screen.addEventListener('scroll',()=>place(false),{passive:true});addEventListener('resize',()=>{arrange(false);place(true)})
const unitBtn=q=>$('deck').querySelector('.open '+q)
pill.innerHTML=[['drag','끌어서 옮기기','M9 5h.01M15 5h.01M9 12h.01M15 12h.01M9 19h.01M15 19h.01'],['up','위로',P.up],['down','아래로',P.down2],['hide','숨기기',P.eye],['dup','복제',P.copy],['del','지우기',P.trash]].map(([k,t,d])=>'<button type="button" data-p="'+k+'" aria-label="'+t+'" title="'+t+'">'+svg(d)+'</button>').join('')
const act={up:'[aria-label="위로 이동"]',down:'[aria-label="아래로 이동"]',hide:'.meToggle',dup:'.duplicate',del:'[aria-label="블록 삭제"]'}
pill.onclick=e=>{
 const k=e.target.closest('[data-p]')?.dataset.p;if(!act[k])return
 const from=X.opened
 X.pushUndo();unitBtn(act[k])?.click()
 if(k==='dup'&&X.opened!==from&&st().look?.only?.[from]){st().look.only[X.opened]={...st().look.only[from]};X.refresh()}
 X.pushUndo();arrange(true)
}
/* ---------- 블록을 잡아서 옮기기 ----------
   PC는 블록을 누른 채 끌고, 휴대폰은 꾹 누른 뒤 끈다. 손잡이(⠿)는 어디서든 바로 끌린다. */
let carry=null,hold=null,quiet=0
const blocksIn=()=>[...site().querySelectorAll(':scope>[data-block]:not([hidden])')]
function grabbed(t){
 if(body.classList.contains('full')||!t.closest||typing?.host.contains(t)||t.closest('.plusHere,.plusEnd,.artDecal,.stBox,.rz,.meNav,[contenteditable]'))return null
 return t.closest('[data-block]')
}
function lift(el,x,y){
 if(typing)finish()
 el=site().querySelector('[data-block="'+el.dataset.block+'"]');if(!el||carry)return
 const s=screen.getBoundingClientRect(),r=el.getBoundingClientRect(),most=s.height*.4
 let grab=Math.max(0,Math.min(r.height,y-r.top))
 body.classList.add('dropping','moving');el.classList.add('lift')
 if(r.height>most){el.style.maxHeight=most+'px';el.classList.add('cut');grab=grab/r.height*most}
 const free=site().clientWidth-r.width
 carry={el,id:el.dataset.block,x,y,x0:x,grab,t:0,left:r.left-site().getBoundingClientRect().left,free:free>8?free:0}
 navigator.vibrate?.(12)
 const slot=make('<div class="dropSlot"></div>');site().append(slot);carry.slot=slot
 const mid=n=>n.offsetTop+n.offsetHeight/2
 const pass=(n,put)=>{const a=n.offsetTop;put();const d=a-n.offsetTop;if(d)n.animate([{transform:'translateY('+d+'px)'},{transform:'none'}],{duration:190,easing:'cubic-bezier(.2,.8,.2,1)'})}
 const run=()=>{
  if(!carry)return
  const s=screen.getBoundingClientRect(),up=s.top+70-carry.y,down=carry.y-(s.bottom-70)
  if(up>0)screen.scrollTop-=Math.min(18,up*.22);else if(down>0)screen.scrollTop+=Math.min(18,down*.22)
  // 들고 있는 블록의 앞쪽 끝이 이웃의 가운데를 넘으면 자리를 바꾼다
  const at=carry.y-site().getBoundingClientRect().top,top=at-carry.grab
  let l=blocksIn(),i=l.indexOf(el)
  while(i>0&&top<mid(l[i-1])){const n=l[i-1];pass(n,()=>el.after(n));l=blocksIn();i=l.indexOf(el)}
  while(i<l.length-1&&top+el.offsetHeight>mid(l[i+1])){const n=l[i+1];pass(n,()=>el.before(n));l=blocksIn();i=l.indexOf(el)}
  carry.t=top-el.offsetTop;Object.assign(slot.style,{top:el.offsetTop+'px',height:el.offsetHeight+'px'})
  let dx=carry.free?Math.max(-carry.left,Math.min(carry.free-carry.left,carry.x-carry.x0)):0
  if(carry.free){const p=(carry.left+dx)/carry.free*100;carry.at=p<7?0:p>93?100:Math.abs(p-50)<6?50:Math.round(p);dx=carry.at/100*carry.free-carry.left}
  el.style.transform='translate('+dx+'px,'+carry.t+'px) scale(1.02)'
  carry.frame=requestAnimationFrame(run)
 }
 run()
}
function letGo(){
 const c=carry;if(!c)return;carry=null;cancelAnimationFrame(c.frame);c.slot.remove();quiet=Date.now()
 const from=c.el.getBoundingClientRect(),order=blocksIn().map(n=>n.dataset.block)
 body.classList.remove('dropping','moving');c.el.classList.remove('lift','cut');c.el.style.transform=c.el.style.maxHeight=''
 const slid=c.free&&Math.abs(c.x-c.x0)>6&&c.at!==st().look?.only?.[c.id]?.x
 if(slid){X.pushUndo();keepSize(c.id,{x:c.at})}
 reorder(c.id,order);if(slid)X.pushUndo()
 if(X.opened&&X.opened!==c.id||!small.matches)select(c.id,'',true);else point(c.id)
 const n=aimNode();if(!n)return
 const to=n.getBoundingClientRect(),d=from.top-to.top
 n.animate([{transform:'translateY('+d+'px) scale(1.02)'},{transform:'none'}],{duration:240,easing:'cubic-bezier(.2,.8,.2,1)'})
 // 놓은 블록이 화면 끝에 걸리면 보이는 곳으로 데려온다
 const s=screen.getBoundingClientRect(),room=Math.max(24,(s.height-to.height)/2)
 if(to.top<s.top+8||to.bottom>s.bottom-8)screen.scrollTo({top:screen.scrollTop+to.top-s.top-room,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})
}
// 편집창 없이 테두리와 손잡이만 보이게 고른다 (휴대폰)
function point(id){aim=id;site().querySelectorAll('.now').forEach(n=>n.classList.remove('now'));const n=aimNode();n?.classList.add('now');grips(n);place(false)}
let tipped=false
function tip(){if(tipped)return;tipped=true;try{if(localStorage.getItem('gp-me-grab'))return;localStorage.setItem('gp-me-grab','1')}catch{return}X.toast(small.matches?'꾹 누르면 끌어서 옮기고, 파란 손잡이로 크기를 바꿔요.':'블록을 잡고 끌면 옮겨지고, 파란 손잡이로 크기를 바꿔요.')}
screen.addEventListener('dragstart',e=>e.preventDefault())
// PC: 6px 넘게 움직이면 옮기기, 그 전에 떼면 고르기
screen.addEventListener('pointerdown',e=>{
 if(e.pointerType==='touch'||e.button||move)return
 const el=grabbed(e.target);if(!el)return
 const x0=e.clientX,y0=e.clientY,now=!!e.target.closest('.gripHere');let on=now
 if(now){e.preventDefault();lift(el,x0,y0)}
 const go=v=>{if(!on){if(Math.hypot(v.clientX-x0,v.clientY-y0)<6)return;on=true;getSelection()?.removeAllRanges();lift(el,x0,y0)}if(carry){carry.x=v.clientX;carry.y=v.clientY;v.preventDefault()}}
 const end=()=>{removeEventListener('pointermove',go);removeEventListener('pointerup',end);removeEventListener('pointercancel',end);if(on)letGo()}
 addEventListener('pointermove',go);addEventListener('pointerup',end);addEventListener('pointercancel',end)
})
// 휴대폰: 0.28초 꾹 누르면 옮기기. 그 전에 움직이면 평소처럼 화면이 내려간다
screen.addEventListener('touchstart',e=>{
 clearTimeout(hold?.timer);hold=null;if(e.touches.length>1)return letGo()
 const el=grabbed(e.target);if(!el||move)return
 const {clientX:x,clientY:y}=e.touches[0]
 if(e.target.closest('.gripHere')){e.preventDefault();return lift(el,x,y)}
 hold={x,y,timer:setTimeout(()=>{hold=null;lift(el,x,y)},280)}
},{passive:false})
screen.addEventListener('touchmove',e=>{
 const p=e.touches[0]
 if(carry){e.preventDefault();carry.x=p.clientX;carry.y=p.clientY;return}
 if(hold&&Math.hypot(p.clientX-hold.x,p.clientY-hold.y)>9){clearTimeout(hold.timer);hold=null}
},{passive:false})
for(const k of ['touchend','touchcancel'])screen.addEventListener(k,e=>{clearTimeout(hold?.timer);hold=null;if(carry){e.preventDefault();letGo()}},{passive:false})
screen.addEventListener('contextmenu',e=>{if(carry||hold||small.matches&&!typing)e.preventDefault()})
// 옮기거나 크기를 바꾼 직후의 눌림은 고르기로 치지 않는다
addEventListener('click',e=>{if(Date.now()-quiet<250&&screen.contains(e.target)){e.preventDefault();e.stopPropagation()}},true)
pill.querySelector('[data-p=drag]').onpointerdown=e=>{
 const el=node();if(!el||e.button)return
 e.preventDefault();const g=e.currentTarget,r=el.getBoundingClientRect();g.setPointerCapture(e.pointerId);lift(el,e.clientX,Math.max(r.top+8,Math.min(r.bottom-8,e.clientY)))
 g.onpointermove=v=>{if(carry)carry.y=v.clientY};g.onlostpointercapture=()=>{g.onlostpointercapture=g.onpointermove=null;letGo()}
}

/* ---------- 블록 크기 ----------
   고른 블록의 오른쪽(너비)·아래(높이)·모서리(글자나 사진 전체) 손잡이를 끈다. 값은 look.only[id]의 w, h, z, x */
const pictured=new Set('photo imageLink sponsor gallery slider video vimeo movie tiktok clips fourFrame spinCard beforeAfter spotify soundcloud fourFrame line space'.split(' '))
const sizeName={w:'너비',h:'높이',z:'글자 크기'}
const kindOf=id=>X.blocks.find(b=>b.id===id)?.kind
const knobs=id=>id==='me'?['z']:kindOf(id)==='line'?['w']:kindOf(id)==='space'?['h']:pictured.has(kindOf(id))?['w','h']:['w','h','z']
const sizeAt=(id,k)=>st().look?.only?.[id]?.[k]??100
function keepSize(id,v){
 const all=look().only||(look().only={}),o={...all[id],...v}
 for(const k of ['w','h','z'])if(o[k]===100||o[k]==null)delete o[k]
 if(!o.w)delete o.x
 if(Object.keys(o).length)all[id]=o;else delete all[id]
}
const sizedNode=id=>L.blockIn(site(),id)
function grips(n){
 site()?.querySelectorAll('.rz,.rzSay').forEach(x=>x.remove())
 if(!n||body.classList.contains('full')||drawing)return
 const id=n.dataset.block||'me',k=knobs(id)
 const add=(cls,t)=>n.append(make('<button type="button" class="rz '+cls+'" tabindex="-1" aria-label="'+t+'"></button>'))
 if(k.includes('w'))add('rzW','너비 바꾸기')
 if(k.includes('h'))add('rzH','높이 바꾸기')
 if(k.includes('z')||k.includes('w')&&k.includes('h'))add('rzC','크기 바꾸기')
}
function stretch(e){
 const h=e.target.closest?.('.rz');if(!h||e.button||move)return
 e.preventDefault();e.stopPropagation();if(typing)finish()
 const n0=h.closest('[data-block],.hero'),id=n0.dataset.block||'me',way=h.classList.contains('rzW')?'w':h.classList.contains('rzH')?'h':knobs(id).includes('z')?'z':'w'
 const n=sizedNode(id);if(!n)return
 const r=n.getBoundingClientRect(),x0=e.clientX,y0=e.clientY,was={...st().look?.only?.[id]},from=was[way]??100
 const align=getComputedStyle(site()).textAlign,mid=(was.x??({left:0,right:100}[align]??50)),W=site().clientWidth
 const lone=n.querySelector('.cxShow'),grow=lone?1:mid>=93?-1:mid>7?2:1,[lo,hi]=L.sizes[way]
 const say=make('<span class="rzSay"></span>');body.append(say);body.classList.add('sizing');let v=from,did=false
 const show=p=>{say.dataset.t=(h.classList.contains('rzC')||lone&&way==='w'?'크기 ':way==='w'?'너비 ':'높이 ')+v+'%';say.style.transform='translate('+Math.min(innerWidth-96,p.clientX+14)+'px,'+(p.clientY-38)+'px)'}
 const go=p=>{
  if(p.pointerId!==e.pointerId)return
  const dx=p.clientX-x0,dy=p.clientY-y0;if(!did&&Math.hypot(dx,dy)<3)return;did=true
  let t=way==='w'?from+(lone?dx/(W*.76):dx*grow/(W*.88))*100:way==='h'?from*(1+dy/Math.max(40,r.height)):from*(1+(dx+dy)/Math.max(120,(r.width+r.height)*.7))
  t=Math.max(lo,Math.min(hi,t));for(const s of [100,50,75,25,150,200])if(Math.abs(t-s)<2.2)t=s
  t=Math.round(t);if(t!==v){if(t===100&&v!==100)navigator.vibrate?.(8);v=t;L.fit(sizedNode(id),{...was,[way]:v},site())}
  show(p)
 }
 const end=p=>{
  if(p.pointerId!==e.pointerId)return
  removeEventListener('pointermove',go);removeEventListener('pointerup',end);removeEventListener('pointercancel',end);say.remove();body.classList.remove('sizing');quiet=Date.now()
  if(!did||v===from)return
  X.pushUndo();keepSize(id,{[way]:v});X.deck();X.refresh();X.pushUndo();place(false)
 }
 show(e);addEventListener('pointermove',go);addEventListener('pointerup',end);addEventListener('pointercancel',end)
}
screen.addEventListener('pointerdown',stretch,true)
screen.addEventListener('dblclick',e=>{const h=e.target.closest('.rz');if(!h)return;e.preventDefault();e.stopPropagation();const id=h.closest('[data-block],.hero').dataset.block||'me';commit(()=>keepSize(id,{w:100,h:100,z:100}));X.deck()},true)
// 편집창의 크기 칸: 손잡이를 끌기 어려울 때 숫자로 맞춘다
function sizeBox(id){
 const k=knobs(id),box=make('<details class="szBox"><summary>크기'+(k.some(x=>sizeAt(id,x)!==100)?'<em>바꿈</em>':'')+'</summary><div>'+k.map(x=>'<label>'+(id==='me'?'사진 크기':sizeName[x])+'<output>'+sizeAt(id,x)+'%</output><input type="range" data-size="'+x+'" min="'+L.sizes[x][0]+'" max="'+(x==='w'?100:x==='h'?250:200)+'" value="'+sizeAt(id,x)+'"></label>').join('')+
  '<div class="szAt" '+(sizeAt(id,'w')<100&&kindOf(id)!=='slider'?'':'hidden')+'>'+[[0,'왼쪽'],[50,'가운데'],[100,'오른쪽']].map(([v,t])=>'<button type="button" data-at="'+v+'">'+t+'</button>').join('')+'</div><button type="button" class="szBack">원래 크기로</button></div></details>')
 if(szOpen)box.open=true;box.ontoggle=()=>szOpen=box.open
 box.oninput=e=>{e.stopPropagation();const t=e.target;t.previousElementSibling.textContent=t.value+'%';L.fit(sizedNode(id),{...st().look?.only?.[id],[t.dataset.size]:+t.value},site());place(false)}
 box.onchange=e=>{e.stopPropagation();const t=e.target;X.pushUndo();keepSize(id,{[t.dataset.size]:+t.value});X.refresh();X.pushUndo();box.querySelector('.szAt').hidden=!(sizeAt(id,'w')<100&&kindOf(id)!=='slider')}
 box.onclick=e=>{
  const at=e.target.closest('[data-at]')?.dataset.at
  if(at!=null){X.pushUndo();keepSize(id,{x:+at});X.refresh();X.pushUndo()}
  else if(e.target.closest('.szBack')){X.pushUndo();keepSize(id,{w:100,h:100,z:100});X.pushUndo();X.deck();X.refresh()}
 }
 return box
}
let szOpen=false
// 화면에 보이는 순서(ids)대로 blocks에서 id를 옮긴다
function reorder(id,ids){
 const from=X.blocks.findIndex(b=>b.id===id),k=ids.indexOf(id),next=ids[k+1],prev=ids[k-1]
 let to=next?X.blocks.findIndex(b=>b.id===next):prev?X.blocks.findIndex(b=>b.id===prev)+1:from
 if(from<to)to--
 if(to===from)return X.refresh()
 X.pushUndo();X.swap(from,to);X.pushUndo()
}

/* ---------- 휴대폰 화면의 글자를 그 자리에서 고치기 ----------
   화면의 글자와 편집창 입력칸을 값으로 짝지어, 화면에서 쓰면 입력칸에 그대로 넣는다.
   짝을 못 찾거나 단추 안의 글자면 편집창을 연다. */
let typing=null,late=0,calmer
const port=document.querySelector('meta[name=viewport]'),portWas=port?.content||''
// 작은 글자를 누르면 휴대폰이 화면을 확대한다. 쓰는 동안만 막고, 끝나면 손가락 확대를 돌려준다
function still(on){clearTimeout(calmer);if(!port||!small.matches)return;if(on)port.content=portWas+',maximum-scale=1';else calmer=setTimeout(()=>port.content=portWas,400)}
const textsIn=zone=>{const w=document.createTreeWalker(zone,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.data.trim()&&!n.parentElement.closest('.plusHere,.gripHere,.rz,style,svg')?1:2}),a=[];while(w.nextNode())a.push(w.currentNode);return a}
function caretAt(x,y){const p=document.caretPositionFromPoint?.(x,y);if(p)return [p.offsetNode,p.offset];const r=document.caretRangeFromPoint?.(x,y);return r?[r.startContainer,r.startOffset]:[]}
function locate(e){
 const zone=e.target.closest('[data-block],.hero');if(!zone)return null
 const [n,off]=caretAt(e.clientX,e.clientY);if(n?.nodeType!==3||!zone.contains(n))return null
 const r=document.createRange();r.selectNodeContents(n)
 if(![...r.getClientRects()].some(q=>e.clientX>q.left-10&&e.clientX<q.right+10&&e.clientY>q.top-7&&e.clientY<q.bottom+7))return null
 return {data:n.data,nth:textsIn(zone).filter(t=>t.data===n.data).indexOf(n),off,x:e.clientX,y:e.clientY}
}
const spare=/^[\s#↗→·✦✓✔•]*$/
// 누른 글자가 어느 입력칸의 것인지 찾는다
function pair1(at){
 const zone=node(),text=zone&&textsIn(zone).filter(t=>t.data===at.data)[at.nth];if(!text||text.parentElement.closest('.bizType,.lkOffer'))return null
 const chip=text.parentElement.closest('.chip'),tags=$('tags')
 if(chip&&chip.closest('[data-block]')&&tags.closest('.unit.open')){
  const list=tags.value.split(',').map(x=>x.trim()).filter(Boolean),i=[...chip.parentElement.querySelectorAll('.chip')].indexOf(chip)
  if(list[i]&&text.data==='#'+list[i].replace(/^#/,''))return {text,from:1,value:text.data.slice(1),input:tags,max:20,put:v=>{list[i]=v.replace(/[,#\n]/g,'').trim();tags.value=list.filter(Boolean).join(', ')}}
 }
 const scope=profile?$('base'):$('deck').querySelector('.unit.open .inner');if(!scope)return null
 if(profile&&text.data==='내 이름'&&!$('name').value)return {text,from:0,value:text.data,input:$('name'),all:true}
 const own=t=>f=>{const v=f.value.trim(),i=v?t.data.indexOf(v):-1;return i<0||!(profile||spare.test(t.data.slice(0,i)+t.data.slice(i+v.length)))?null:{text:t,from:i,value:v,input:f}}
 const boxes=[...scope.querySelectorAll('input,textarea')].filter(f=>f.tagName==='TEXTAREA'||/^(text|search|tel|email)$/.test(f.type)).filter(f=>!f.readOnly&&!f.disabled)
 const hits=boxes.map(own(text)).filter(Boolean).sort((a,b)=>b.value.length-a.value.length)
 let hit=profile?hits.find(h=>at.off>=h.from&&at.off<=h.from+h.value.length)||hits[0]:hits[0]
 if(!hit){
  // 19,900원처럼 꾸며 보여 주는 숫자는 편집창의 숫자 칸으로 보낸다
  const d=text.data.replace(/[,\s원₩$]/g,''),f=/^\d+$/.test(d)&&[...scope.querySelectorAll('input')].filter(f=>f.value.replace(/,/g,'')===d)
  return f&&f.length===1?{text,input:f[0],far:true}:null
 }
 const same=hits.filter(h=>h.value===hit.value)
 if(same.length>1){const shownAt=textsIn(zone).filter(t=>own(t)(hit.input)),k=shownAt.indexOf(text);if(shownAt.length!==same.length||k<0)return null;hit=boxes.map(own(text)).filter(h=>h?.value===hit.value)[k]}
 return hit
}
function begin(at){
 const hit=at&&pair1(at);if(!hit)return false
 if(hit.far||hit.text.parentElement.closest('button,summary')){setTimeout(()=>hit.input.focus({preventScroll:small.matches}),small.matches?0:30);hit.input.focus();hit.input.scrollIntoView({block:'center'});return true}
 X.pushUndo()
 const r=document.createRange(),host=document.createElement('gp-type');r.setStart(hit.text,hit.from);r.setEnd(hit.text,hit.from+hit.value.length);r.surroundContents(host)
 try{host.contentEditable='plaintext-only'}catch{host.contentEditable='true'}
 host.setAttribute('role','textbox');host.setAttribute('aria-label',hit.input.getAttribute('aria-label')||hit.input.closest('label')?.firstChild?.textContent?.trim()||'글자 고치기')
 const link=host.closest('a');if(link)link.draggable=false
 const many=hit.input.tagName==='TEXTAREA',max=hit.max||(hit.input.maxLength>0?hit.input.maxLength:2000)
 const me=typing={host,input:hit.input,was:hit.value}
 const read=()=>{const v=(host.children.length?host.innerText:host.textContent).replace(/\u00a0/g,' ');return (many?v.replace(/\n$/,''):v.replace(/\s*\n\s*/g,' ')).slice(0,max)}
 host.oninput=e=>{
  e.stopPropagation();if(typing!==me)return
  if(!e.isComposing&&host.textContent.length>max+1){host.textContent=read();getSelection().selectAllChildren(host);getSelection().collapseToEnd();X.toast(max+'자까지 쓸 수 있어요.')}
  if(hit.put)hit.put(read());else hit.input.value=read()
  hit.input.dispatchEvent(new Event('input',{bubbles:true}))
 }
 host.oncompositionend=()=>host.oninput(new Event('input'))
 host.onkeydown=e=>{
  e.stopPropagation()
  if(e.isComposing||e.keyCode===229)return
  if(e.key==='Escape'||e.key==='Enter'&&(!many||e.ctrlKey||e.metaKey)){e.preventDefault();if(small.matches)select('');else finish(true)}
 }
 host.onpaste=e=>{e.preventDefault();const t=e.clipboardData.getData('text/plain');document.execCommand('insertText',false,many?t:t.replace(/\s+/g,' '))}
 host.onblur=()=>{if(typing===me)finish()}
 body.classList.toggle('onPage',small.matches);still(true)
 host.focus({preventScroll:true})
 const s=getSelection(),[n,o]=hit.all?[]:caretAt(at.x,at.y)
 s.selectAllChildren(host);if(!hit.all)n&&host.contains(n)?s.collapse(n,o):s.collapseToEnd()
 return true
}
// 쓰기를 끝낸다. 누르던 중이면 화면을 바로 다시 그리지 않아야 다음 누르기가 사라지지 않는다
function finish(now){
 const t=typing;if(!t){if(now&&late)redraw();return}
 typing=null;still(false);t.host.contentEditable='false';t.input.dispatchEvent(new Event('change',{bubbles:true}));X.pushUndo()
 clearTimeout(late);if(now)redraw();else late=setTimeout(redraw,260)
}
function redraw(){clearTimeout(late);late=0;X.refresh()}
addEventListener('pointerdown',e=>{if(typing&&!typing.host.contains(e.target)&&!quick.contains(e.target))finish()},true)
/* 휴대폰: 키보드 위에 뜨는 얇은 줄 */
const quick=make('<div id="quickBar" role="toolbar" aria-label="고른 곳 고치기"><button type="button" data-w="more">세부 설정</button><button type="button" data-w="deco">꾸미기</button><button type="button" data-w="up">위로</button><button type="button" data-w="down">아래로</button><button type="button" data-w="del">지우기</button><button type="button" data-w="ok">완료</button></div>');body.append(quick)
quick.onpointerdown=e=>e.preventDefault()
quick.onclick=e=>{
 const k=e.target.closest('[data-w]')?.dataset.w;if(!k)return
 finish(true)
 if(k==='ok')return select('')
 if(k==='deco')return deco()
 if(k==='more'){body.classList.remove('onPage');return arrange(true)}
 pill.querySelector('[data-p='+k+']').click()
}
// 고른 블록만 꾸미기: 버튼이 있으면 버튼, 없으면 글꼴부터
function deco(){const n=node();tool(n&&!profile&&L.buttonsIn(n).length?'btn':'font')}
const vv=window.visualViewport
function keyboard(){
 const k=small.matches?Math.max(0,Math.round(innerHeight-vv.height-vv.offsetTop)):0,on=k>90
 body.style.setProperty('--kb',(on?k:0)+'px');body.classList.toggle('kb',on)
 if(current==='act')requestAnimationFrame(()=>{fitAct();const n=document.activeElement;if(on&&fly.contains(n))n.scrollIntoView({block:'center'})})
 if(typing&&on)requestAnimationFrame(()=>{const h=typing?.host.getBoundingClientRect(),s=screen.getBoundingClientRect();if(h&&(h.top<s.top+20||h.bottom>s.bottom-20))screen.scrollTop+=h.top-s.top-Math.max(20,(s.height-h.height)/2)})
}
if(vv){vv.addEventListener('resize',keyboard);vv.addEventListener('scroll',keyboard)}
/* 크게 보기: 누르면 그 자리에서 고치거나, 손님처럼 눌러 본다 */
let asGuest=false,told=false
const viewMode=make('<div id="viewMode" role="group" aria-label="크게 보기 방식"><button type="button" data-g="">고치기</button><button type="button" data-g="1">손님처럼 보기</button></div>')
stage.querySelector('.bar').prepend(viewMode)
const setMode=v=>{asGuest=v;body.classList.toggle('asGuest',v);for(const b of viewMode.children)b.setAttribute('aria-pressed',!!b.dataset.g===v)}
viewMode.onclick=e=>{const b=e.target.closest('[data-g]');if(b){setMode(!!b.dataset.g);showAct(!!b.dataset.g)}}
/* ---------- 연출: 내 글과 사진 그대로 움직이는 무대로 보여준다 (프리미엄) ---------- */
const acts=[['app','앱 화면'],['card','명함'],['lock','잠금화면'],['plan','도면이 집으로'],['type','글자 속으로'],['slot','슬롯머신'],['run','달리는 코스'],['globe','스노볼'],['scoop','떠먹기'],['water','수면'],['smash','격파'],['develop','폴라로이드'],['fridge','냉장고'],['candle','촛불'],['pet','쓰다듬기'],['rest','10초 쉼']]
let lastDoc=null,actOn=false,actWait=0,actFile=null,actAll=false,actTyping=false
const actKept={} // 다른 연출을 구경하고 돌아와도 적어 둔 문구가 남는다
const actView=make('<div id="actView" hidden><div class="acScreen"></div><div class="acBar"><button type="button" class="acSet">꾸미기</button><button type="button" class="acBack">연출 없이 보기</button></div></div>'),actPill=make('<button type="button" id="actPill" hidden>'+svg(P.play)+'연출 보기</button>')
stage.append(actView,actPill)
const actLoad=()=>actFile??=new Promise((ok,no)=>{if(window.GP_ME_ACTS)return ok();const s=document.createElement('script');s.src='/me-acts.js?v=8';s.onload=ok;s.onerror=()=>{actFile=null;no()};document.head.append(s)})
const actLater=()=>{clearTimeout(actWait);actWait=setTimeout(drawAct,actTyping?650:260)}
function drawAct(){
 const k=st().look?.act,box=actView.firstElementChild;if(!actOn||!k||!lastDoc)return
 actLoad().then(()=>{if(!actOn)return;box.innerHTML='';const n=document.createElement('div');box.append(n);box.scrollTop=0;window.GP_ME_ACTS.mount(n,k,lastDoc,{touch:false,go:id=>{if(!skip)editBlock(id)}})}).catch(e=>{console.error(e);X.toast('연출을 불러오지 못했어요. 다시 눌러 주세요.')})
}
const fitAct=()=>{
 if(actView.hidden)return
 const s=getComputedStyle(screen),box=actView.firstElementChild,w=screen.offsetWidth,h=screen.offsetHeight
 Object.assign(actView.style,{inset:'auto',left:screen.offsetLeft+'px',top:screen.offsetTop+'px',width:w+'px',height:h+'px',borderRadius:s.borderRadius,border:s.border})
 // 휴대폰에서 편집창이 열려 있으면 남은 자리에 첫 화면 전체를 줄여서 보여 준다
 const room=small.matches&&current==='act'?fly.getBoundingClientRect().top-screen.getBoundingClientRect().top:0,mini=room>60&&room<h-40
 actView.classList.toggle('mini',mini)
 if(!mini)return Object.assign(box.style,{width:'',height:'',transform:''})
 const k=Math.max(.2,(room-20)/h);actView.style.height=room+'px';Object.assign(box.style,{width:w+'px',height:h+'px',transform:'translateX(-50%) scale('+k+')'})
}
addEventListener('resize',fitAct);if(window.ResizeObserver){const o=new ResizeObserver(fitAct);o.observe(screen);o.observe(fly)}
function showAct(v){actOn=!!v&&!!st().look?.act;actView.hidden=!actOn;fitAct();actPill.hidden=actOn||!st().look?.act;if(actOn)drawAct();else actView.firstElementChild.innerHTML=''}
const premium=()=>X.premium?.on===true||X.premium?.level===1&&['lock','type','develop','globe'].includes(st().look?.act)
function paintActs(){
 const now=st().look?.act||'',name=acts.find(a=>a[0]===now)?.[1];actPill.hidden=actOn||!now
 $('actPlan').closest('.card').classList.toggle('on',!!now);$('actPlan').innerHTML=premium()?(X.premium.level===1?'<b>플러스 이용 중</b>':'<b>프리미엄 이용 중</b>')+(X.premium.until?new Date(X.premium.until).toLocaleDateString('ko-KR',{year:'numeric',month:'long',day:'numeric'})+'까지':''):'<b>프리미엄</b>고르고 꾸미고 미리 보는 건 누구나 할 수 있어요. 플러스는 4종, 프리미엄은 16종을 공개할 수 있어요.'
 $('actNow').hidden=!now
 $('actNow').innerHTML=now?'<img alt="" src="/assets/acts/pick-'+now+'.webp"><b>'+name+'</b><button type="button" data-k="all" aria-expanded="'+actAll+'">'+(actAll?'접기':'다른 연출')+'</button><button type="button" data-k="off">빼기</button>':''
 $('actList').hidden=!!now&&!actAll
 $('actList').innerHTML=acts.map(([k,t])=>'<button type="button" data-act="'+k+'" aria-pressed="'+(now===k)+'"><i><img alt="" loading="lazy" src="/assets/acts/pick-'+k+'.webp"></i>'+t+'</button>').join('')
 $('actShots').innerHTML=$('actNeed').innerHTML=$('actSet').innerHTML='';if(now)actLoad().then(()=>{if(st().look?.act===now){paintNeed();paintSet()}}).catch(()=>{})
}
function pickAct(k){
 const l=look();if(l.act&&l.set)actKept[l.act]=l.set
 commit(()=>{const n=look();if(k){n.act=k;if(actKept[k])n.set=structuredClone(actKept[k]);else delete n.set}else{delete n.act;delete n.set}})
 actAll=false;paintActs();if(k&&small.matches)tool('');showAct(!!k);if(!small.matches)fly.scrollTop=0;if(k)X.toast('글자나 사진을 누르면 바로 바꿀 수 있어요.')
}
// 로고: 연출과 기본 페이지가 같이 쓴다
const logoFile=make('<input type="file" id="logoFile" accept="image/png,image/webp,image/jpeg" hidden>');stage.append(logoFile)
logoFile.onchange=async()=>{const f=logoFile.files[0];logoFile.value='';if(!f)return;try{const src=await X.dxLogo(f);commit(()=>Object.assign(extra(),{mark:'logo',logo:src,markSize:extra().markSize||'medium'}));paintLogo();X.toast('로고를 넣었어요.')}catch{X.toast('15MB 이하 PNG, WebP, JPG 로고를 골라 주세요.')}}
const logoBox=make('<div class="logoIn"></div>');logoBox.onclick=e=>{const k=e.target.closest('[data-logo]')?.dataset.logo;if(k==='pick')logoFile.click();else if(k==='drop'){commit(()=>{extra().mark='none';delete extra().logo});paintLogo()}}
function paintLogo(){const v=st().extra?.logo;logoBox.innerHTML='<div class="lab">내 로고</div><div class="cutIn">'+(v?'<img alt="" src="'+esc(v)+'">':'')+'<button type="button" class="btn ghost" data-logo="pick">'+(v?'바꾸기':'로고 넣기')+'</button>'+(v?'<button type="button" class="btn ghost" data-logo="drop">빼기</button>':'')+'</div><p class="hint">배경이 없는 PNG가 가장 예뻐요. 연출에서도 이 로고를 써요.</p>'}
// 이 연출에 나오는 사진. 누르면 그 자리에서 바뀐다. 사진이 원래 있던 곳(대표 사진, 갤러리, 블록)을 찾아 거기에 넣는다
const shotFile=make('<input type="file" id="shotFile" accept="image/png,image/webp,image/jpeg" hidden>');stage.append(shotFile)
const usesLogo=['card','slot','scoop','fridge','rest'],bgShot={lock:'배경',water:'배경',smash:'배경',globe:'유리 안',pet:'주인공'}
let shotAt='',ring=''
const shotFrom=v=>{
 if(v===X.photo||v===lastDoc?.photo)return 'photo'
 const g=X.gallery.indexOf(v);if(g>=0)return 'gallery|'+g
 for(const b of X.blocks){if(b.data?.photo===v)return 'block|'+b.id;const i=(b.data?.items||[]).findIndex(t=>t.photo===v);if(i>=0)return 'block|'+b.id+'|'+i}
 return ''
}
function paintShots(){
 const now=st().look?.act,box=$('actShots');if(!now||!window.GP_ME_ACTS||!lastDoc)return box.innerHTML=''
 const A=window.GP_ME_ACTS,list=A.shots(now,lastDoc),need=A.needs(now,lastDoc),miss=need.filter(n=>!n.ok&&['photo','gallery'].includes(n.add)),album=need.some(n=>n.add==='gallery')&&!list.some(v=>shotFrom(v).startsWith('block'))
 const tile=(v,i)=>{const from=shotFrom(v);return from?'<div class="shot'+(ring===v?' ring':'')+'"><button type="button" data-shot="'+esc(from)+'" aria-label="사진 '+(i+1)+' 바꾸기"><img alt="" src="'+esc(v)+'"></button><span>'+(!i&&bgShot[now]||'사진 '+(i+1))+'</span>'+(from.startsWith('gallery')?'<button type="button" class="off" data-offshot="'+from.split('|')[1]+'" aria-label="사진 '+(i+1)+' 빼기">'+svg('M6 6l12 12M18 6L6 18')+'</button>':'')+'</div>':''}
 const logo=st().extra?.logo,add=(k,t)=>'<div class="shot"><button type="button" class="add" data-shot="'+k+'" aria-label="'+t+'">'+svg(P.plus)+'</button><span>'+t+'</span></div>'
 box.innerHTML='<div class="lab">사진<small>누르면 바뀌어요</small></div><div class="shots">'+list.map(tile).join('')+(!X.photo&&miss.some(n=>n.add==='photo')?add('photo','사진 넣기'):'')+(album&&X.gallery.length<6?add('gallery','사진 추가'):'')+(usesLogo.includes(now)?(logo?'<div class="shot'+(ring===logo?' ring':'')+'"><button type="button" class="lg" data-shot="logo" aria-label="로고 바꾸기"><img alt="" src="'+esc(logo)+'"></button><span>로고</span></div>':add('logo','로고')):'')+'</div>'+miss.map(n=>'<p class="miss">'+(n.must?'<em>꼭 필요</em>':'')+n.text+'</p>').join('')
 if(!box.querySelector('.shot'))box.innerHTML=''
}
$('actShots').onclick=e=>{
 const off=e.target.closest('[data-offshot]')?.dataset.offshot;if(off!==undefined){commit(()=>X.gallery.splice(+off,1));X.galleryView();return paintShots()}
 const k=e.target.closest('[data-shot]')?.dataset.shot;if(!k)return
 if(k==='logo')return logoFile.click()
 if(k==='photo'){return $('cover').click()}
 if(k==='gallery'){if(!X.blocks.some(b=>b.kind==='gallery'))X.blocks.push(X.unit('gallery'));return $('gallery').click()}
 shotAt=k;shotFile.click()
}
shotFile.onchange=async()=>{
 const f=shotFile.files[0],[kind,id,i]=shotAt.split('|');shotFile.value='';if(!f)return
 try{
  const v=await X.shrink(f,false)
  commit(()=>{if(kind==='gallery')X.gallery[+id]=v;else{const b=X.blocks.find(b=>b.id===id);if(b)i===undefined?b.data.photo=v:b.data.items[+i].photo=v}})
  if(kind==='gallery')X.galleryView();else X.deck();paintShots();showAct(true)
 }catch{X.toast('15MB 이하 PNG, WebP, JPG 사진을 골라 주세요.')}
}
// 사진 말고 이 연출이 가져다 쓰는 블록들. 있으면 고치고 없으면 넣는다
function editBlock(id){const b=X.blocks.find(b=>b.id===id);if(!b)return;showAct(false);select(b.id);X.toast('‘'+(b.label||X.names[b.kind])+'’ 내용을 고칠 수 있어요.')}
function paintNeed(){
 paintShots()
 const now=st().look?.act,box=$('actNeed');if(!now||!window.GP_ME_ACTS||!lastDoc)return box.innerHTML=''
 const a=window.GP_ME_ACTS.needs(now,lastDoc).filter(n=>!['photo','gallery','logo'].includes(n.add))
 box.innerHTML=a.length?'<div class="lab">연출에 나오는 내용</div>'+a.map(n=>{const have=X.blocks.some(b=>b.kind===n.add);return '<button type="button" data-add="'+n.add+'"><span><b>'+(n.must&&!n.ok?'<em>꼭 필요</em>':'')+esc(X.names[n.add])+'</b>'+n.text.replace(/ \([^)]*\)$/,'')+'</span><i>'+(n.ok?'고치기':have?'채우기':'넣기')+'</i></button>'}).join(''):''
}
$('actNeed').onclick=e=>{
 const k=e.target.closest('[data-add]')?.dataset.add;if(!k)return
 // 비슷한 다른 블록이 이미 그 자리를 채우고 있으면 그 블록을 연다
 const same={reservation:['reservation','inquiry','application'],inquiry:['inquiry','reservation','application'],application:['application','inquiry','reservation'],group:['group','link','imageLink','sns'],goods:['goods','digital','vod','menuList'],menuList:['menuList','goods']}[k]||[k]
 const ok=window.GP_ME_ACTS.needs(st().look.act,lastDoc).find(n=>n.add===k)?.ok,b=X.blocks.find(b=>b.kind===k)||ok&&X.blocks.find(b=>same.includes(b.kind)&&!b.hidden)
 if(b)return editBlock(b.id);showAct(false)
 if(X.blocks.length>=(X.premium?.level?60:30))return X.toast('블록 한도에 도달했어요. 무료 30개 · 유료 60개')
 const u=X.unit(k,{data:{}});X.insertPaletteBlock(u);select(u.id);X.toast('블록을 넣었어요. 내용을 채워 주세요.')
}
// 연출마다 바꿀 수 있는 것: me-acts.js의 표를 그대로 읽어 칸을 만든다. 색은 눈으로 보고, 글자는 자주 바꾸는 것부터
const actVal=(f)=>look().set?.[f.k]??(f.type==='t'?'':f.base)
let moreText=false
const fillOf=a=>a.length>1?'linear-gradient(135deg,'+a[0]+' 0 50%,'+a[1]+' 50%)':a[0]
function paintSet(){
 const now=st().look?.act,box=$('actSet');if(!now||!window.GP_ME_ACTS)return box.innerHTML=''
 const F=window.GP_ME_ACTS.fields(now),ink=window.GP_ME_ACTS.inks[now]||{},val=k=>actVal(F.find(f=>f.k===k))
 const dot=(k,v,on,a,t,name)=>'<button type="button" class="sw" data-aset="'+k+'" data-v="'+v+'" aria-pressed="'+on+'" aria-label="'+esc(t)+'"><i style="background:'+fillOf(a)+'"></i>'+(name?'<span>'+t+'</span>':'')+'</button>'
 const mine=(k,v,known)=>{const own=v&&!known;return '<label class="sw mine" data-on="'+!!own+'"><i style="'+(own?'background:'+v:'')+'">'+(own?'':svg(P.plus))+'</i><input type="color" data-tint="'+k+'" value="'+(v||'#2457ec')+'" aria-label="색 직접 고르기"></label>'}
 const one=f=>{
  const v=actVal(f)
  if(f.type==='c'){
   const t=typeof f.rule==='string'&&F.find(x=>x.k===f.rule),row=t?Object.entries(t.rule).map(([k,n])=>dot(t.k,k,!v&&actVal(t)===k,ink[t.k][k],n)):[dot(f.k,'',!v,ink[f.k],'처음 색'),...f.rule.map(c=>dot(f.k,c,v===c,[c],'추천 색 '+c))]
   return '<div class="lab">'+f.label+'<small>+에서 원하는 색을 골라요</small></div><div class="sws">'+row.join('')+mine(f.k,v,!t&&f.rule.includes(v))+'</div>'
  }
  if(f.type==='p'&&F.some(x=>x.type==='c'&&x.rule===f.k))return ''
  if(f.type==='p'&&ink[f.k])return '<div class="lab">'+f.label+'</div><div class="sws">'+Object.entries(f.rule).map(([k,t])=>dot(f.k,k,v===k,ink[f.k][k],t,true)).join('')+'</div>'
  if(f.type==='p')return '<div class="lab">'+f.label+'</div><div class="opts seg">'+Object.entries(f.rule).map(([k,t])=>'<button type="button" data-aset="'+f.k+'" data-v="'+k+'" aria-pressed="'+(v===k)+'">'+t+'</button>').join('')+'</div>'
  if(f.type==='n')return '<label class="rng">'+f.label+'<output>'+v+'</output><input type="range" data-num="'+f.k+'" min="'+f.rule[0]+'" max="'+f.rule[1]+'" value="'+v+'"></label>'
  if(f.type==='f')return '<label class="flag"><input type="checkbox" data-flag="'+f.k+'"'+(v?' checked':'')+'>'+f.label+'</label>'
  if(f.type==='i')return '<div class="lab">'+f.label+'</div><div class="cutIn">'+(v?'<img alt="" src="'+esc(v)+'">':'')+'<label class="btn ghost">'+(v?'바꾸기':'그림 넣기')+'<input type="file" data-file="'+f.k+'" accept="image/png,image/webp,image/jpeg" hidden></label>'+(v?'<button type="button" class="btn ghost" data-drop="'+f.k+'">빼기</button>':'')+'</div>'
  if(f.type==='d')return val('shape')!=='draw'?'':'<div class="lab">'+f.label+'</div><div class="pad"><canvas data-pad="'+f.k+'" width="520" height="520"></canvas><p>'+(v?'다시 그리면 바뀌어요':'한 번에 이어서 그려 주세요. 끝은 처음과 이어져요')+'</p></div>'
  return '<label class="txt">'+f.label+'<input type="text" data-txt="'+f.k+'" maxlength="'+f.rule+'" value="'+esc(v)+'" placeholder="'+esc(String(f.base).replaceAll('{이름}',$('name').value.trim()||'이름').replaceAll('{초}',look().set?.sec||10)||'비우면 저절로 채워져요')+'"></label>'
 }
 const T=F.filter(f=>f.type==='t'),me=(id,t)=>'<label class="txt">'+t+'<input type="text" data-me="'+id+'" maxlength="'+($(id).maxLength>0?$(id).maxLength:40)+'" value="'+esc($(id).value)+'"></label>',rest=T.slice(2)
 box.innerHTML=F.filter(f=>f.type==='c').map(one).join('')+
  '<div class="lab">글자</div>'+me('name','이름')+me('job','한 줄 소개')+T.slice(0,2).map(one).join('')+(rest.length?'<details class="more"'+(moreText?' open':'')+'><summary>다른 글자 '+rest.length+'개'+svg(P.chev)+'</summary>'+rest.map(one).join('')+'</details>':'')+
  F.filter(f=>f.type!=='t'&&f.type!=='c').map(one).join('')
 const more=box.querySelector('.more');if(more)more.ontoggle=()=>{moreText=more.open}
 const pad=box.querySelector('[data-pad]');if(pad)drawPad(pad)
}
const setAct=(k,v,fn=commit)=>fn(()=>{const s=look().set||(look().set={});if(v===undefined||v==='')delete s[k];else s[k]=v;if(!Object.keys(s).length)delete look().set})
$('actSet').onclick=e=>{const b=e.target.closest('[data-aset],[data-drop]');if(!b)return;if(b.dataset.drop)setAct(b.dataset.drop,'');else{const k=b.dataset.aset,own=window.GP_ME_ACTS.fields(st().look.act).find(f=>f.type==='c'&&f.rule===k);if(own&&look().set)delete look().set[own.k];setAct(k,b.dataset.v)}paintSet();if(!actOn)showAct(true)}
$('actSet').oninput=e=>{const d=e.target.dataset;e.stopPropagation();if(d.me){actTyping=true;$(d.me).value=e.target.value;$(d.me).dispatchEvent(new Event('input',{bubbles:true}));if(!actOn)showAct(true)}else if(d.tint){actTyping=true;setAct(d.tint,e.target.value,live);const i=e.target.parentElement.querySelector('i');i.style.background=e.target.value;i.innerHTML='';for(const n of e.target.closest('.sws').children)n.matches('.mine')?n.dataset.on='true':n.setAttribute('aria-pressed',false);if(!actOn)showAct(true)}else if(d.txt){actTyping=true;setAct(d.txt,e.target.value,live)}else if(d.num){e.target.previousElementSibling.textContent=e.target.value;setAct(d.num,+e.target.value,live)}if(!actOn&&(d.txt||d.num))showAct(true)}
$('actSet').onchange=async e=>{
 const d=e.target.dataset;e.stopPropagation();actTyping=false
 if(d.txt||d.num||d.tint||d.me)return X.pushUndo()
 if(d.flag){setAct(d.flag,e.target.checked);if(!actOn)showAct(true);return}
 if(d.file){const f=e.target.files[0];if(!f)return;try{const src=await X.dxLogo(f);setAct(d.file,src);paintSet();showAct(true)}catch{X.toast('15MB 이하 PNG, WebP, JPG 그림을 골라 주세요.')}}
}
// 코스 그리기: 손가락 자국을 고르게 줄여 0~100 칸의 점으로 남긴다
function drawPad(c){
 const g=c.getContext('2d'),n=c.width/100;let a=[],down=false
 const paint=(p,done)=>{g.clearRect(0,0,c.width,c.height);if(!p.length)return;g.lineWidth=14;g.lineCap=g.lineJoin='round';g.strokeStyle='#2350f5';g.beginPath();p.forEach((q,i)=>i?g.lineTo(q[0]*n,q[1]*n):g.moveTo(q[0]*n,q[1]*n));if(done)g.closePath();g.stroke()}
 paint(window.GP_ME_ACTS.drawn(look().set?.path)||[],true)
 const at=e=>{const r=c.getBoundingClientRect();return [(e.clientX-r.left)/r.width*100,(e.clientY-r.top)/r.height*100]}
 c.onpointerdown=e=>{down=true;a=[at(e)];c.setPointerCapture(e.pointerId);paint(a)}
 c.onpointermove=e=>{if(!down)return;const p=at(e),q=a.at(-1);if(Math.hypot(p[0]-q[0],p[1]-q[1])>1){a.push(p);paint(a)}}
 c.onpointerup=c.onpointercancel=()=>{if(!down)return;down=false
  let L=0;const D=a.map((p,i)=>L+=i?Math.hypot(p[0]-a[i-1][0],p[1]-a[i-1][1]):0);if(L<60){a=[];paint(a);return X.toast('조금 더 크게 그려 주세요.')}
  const N=Math.min(56,Math.max(14,Math.round(L/6))),x=a.map(p=>p[0]),y=a.map(p=>p[1]),x0=Math.min(...x),y0=Math.min(...y),k=80/Math.max(Math.max(...x)-x0,Math.max(...y)-y0),ox=50-(Math.max(...x)-x0)*k/2,oy=47-(Math.max(...y)-y0)*k/2,P=[]
  for(let i=0;i<N;i++){const s=L*i/N;let j=1;while(j<D.length-1&&D[j]<s)j++;const t=(s-D[j-1])/(D[j]-D[j-1]||1);P.push([a[j-1][0]+(a[j][0]-a[j-1][0])*t,a[j-1][1]+(a[j][1]-a[j-1][1])*t].map((v,q)=>Math.round(Math.max(0,Math.min(100,q?oy+(v-y0)*k:ox+(v-x0)*k)))).join(','))}
  setAct('path',P.join(' '));paintSet();showAct(true)}
}
$('actList').onclick=e=>{const b=e.target.closest('[data-act]');if(b)pickAct(b.dataset.act)}
$('actNow').onclick=e=>{const k=e.target.closest('[data-k]')?.dataset.k;if(k==='all'){actAll=!actAll;paintActs()}else if(k==='off')pickAct('')}
/* 무대에서 글자나 사진을 바로 누르면 그것을 고치는 칸을 연다. 밀거나 흔든 것은 연출을 움직인 것으로 본다 */
let from=null,skip=false
actView.addEventListener('pointerdown',e=>{from=[e.clientX,e.clientY,Date.now()];skip=false},true)
actView.addEventListener('click',e=>{
 if(!e.target.closest('.acScreen')||!window.GP_ME_ACTS)return
 if(from&&(Math.hypot(e.clientX-from[0],e.clientY-from[1])>8||Date.now()-from[2]>700)){skip=true;return}
 const now=st().look?.act,path=e.composedPath(),end=path.findIndex(n=>n.classList?.contains('gpAct')),way=path.slice(0,end<0?0:end).filter(n=>n.nodeType===1),W=window.GP_ME_ACTS.words(now,lastDoc)
 const known=[['me','name',lastDoc.name],['me','job',lastDoc.job],...window.GP_ME_ACTS.fields(now).filter(f=>f.type==='t').map(f=>['txt',f.k,W[f.k]])].filter(x=>x[2]?.trim()).sort((a,b)=>b[2].length-a[2].length)
 let hit=null,shot=''
 // 무대에는 투명한 글이나 눌리지 않는 글이 겹쳐 있어, 눈에 보이는 글자의 자리로 찾는다
 const stageEl=path[end],seen=stageEl&&document.createTreeWalker(stageEl,NodeFilter.SHOW_TEXT),near=[]
 for(let n;seen&&(n=seen.nextNode());){
  const t=n.data.replace(/\s+/g,' ').trim(),el=n.parentElement;if(!t||el.closest('style,.made')||el.checkVisibility&&!el.checkVisibility({opacityProperty:true,visibilityProperty:true,checkOpacity:true,checkVisibilityCSS:true}))continue
  const q=document.createRange();q.selectNodeContents(n);const b=q.getBoundingClientRect();if(e.clientX<b.left-10||e.clientX>b.right+10||e.clientY<b.top-8||e.clientY>b.bottom+8)continue
  const x=known.find(x=>t===x[2].trim())||known.find(x=>x[2].trim().length>1&&t.includes(x[2].trim()))||known.find(x=>t.length>3&&x[2].includes(t));if(x)near.push([Math.hypot(Math.max(b.left-e.clientX,0,e.clientX-b.right),Math.max(b.top-e.clientY,0,e.clientY-b.bottom))*1e4+b.width*b.height/1e3,x])
 }
 hit=near.sort((a,b)=>a[0]-b[0])[0]?.[1]||null
 if(!hit){const n=way.find(n=>n.getAttribute?.('aria-label'));if(n)hit=known.find(x=>x[2].trim()===n.getAttribute('aria-label'))||null;if(hit&&n.classList.contains('lg')){ring=st().extra?.logo||'';hit=null;shot=ring}}
 if(!hit&&!shot&&!way.some(n=>n.dataset?.go)){
  const n=way[0];if(now==='type'&&n?.tagName==='CANVAS')hit=['txt','word']
  else shot=(n?.tagName==='IMG'?n:n?.parentElement?.querySelector(':scope>img'))?.getAttribute('src')||''
 }
 if(!hit&&!(shot&&(shotFrom(shot)||shot===st().extra?.logo)))return
 skip=true;ring=hit?'':shot;if(current!=='act')tool('act');else if(!hit)paintShots()
 requestAnimationFrame(()=>{
  if(!hit){const t=$('actShots').querySelector('.ring');t?.scrollIntoView({block:'center',inline:'center'});return}
  const t=$('actSet').querySelector('[data-'+hit[0]+'="'+hit[1]+'"]');if(!t)return
  const more=t.closest('details');if(more)more.open=true
  if(!t.value)t.value=(hit[2]||'').slice(0,t.maxLength>0?t.maxLength:60) // 기본 문구도 지우지 않고 이어서 고칠 수 있게 넣어 준다
  t.focus({preventScroll:true});t.scrollIntoView({block:'center'});t.select()
 })
},true)
actView.querySelector('.acBack').onclick=()=>showAct(false);actView.querySelector('.acSet').onclick=()=>tool('act');actPill.onclick=()=>showAct(true)

function full(on){if(on)showAct(false);if(typing)finish();if(on){setMode(false);if(!told){told=true;X.toast('고치고 싶은 곳을 누르면 바로 고칠 수 있어요.')}}}

screen.addEventListener('click',e=>{
 const big=body.classList.contains('full');if(big&&asGuest)return
 if(e.target.closest('.meNav'))return
 e.preventDefault();e.stopPropagation()
 if(typing?.host.contains(e.target))return
 const at=locate(e)
 if(typing)finish()
 if(big){
  // 같은 자리가 같은 높이에 보이도록 편집 화면으로 옮긴다
  const z=e.target.closest('[data-block],.hero'),id=z&&(z.dataset.block||'me'),y=z?.getBoundingClientRect().top;if(!id)return
  $('expand').click();const n=id==='me'?site().querySelector('.hero'):site().querySelector('[data-block="'+id+'"]')
  if(n&&small.matches)screen.scrollTop+=n.getBoundingClientRect().top-y
  if(at){at.x=-1;at.y=-1}
  select(id);begin(at);return
 }
 if(e.target.closest('.stBox .del')){X.pushUndo();stickers().splice(picked,1);picked=-1;X.refresh();X.pushUndo();return paintDesign()}
 if(e.target.closest('.artDecal,.stBox'))return
 if(picked>=0){picked=-1;box()}
 const plus=e.target.closest('[data-plus]');if(plus)return palette(+plus.dataset.plus)
 const block=e.target.closest('[data-block]')
 if(block){const b=X.blocks.find(b=>b.id===block.dataset.block);if(b){select(b.id,'',at);return begin(at)||at&&!small.matches&&$({about:'bio',social:'ig'}[b.kind])?.focus({preventScroll:true})}}
 if(e.target.closest('.lkOffer')){select('me');return $('offerBox').scrollIntoView({block:'nearest'})}
 if(e.target.closest('.hero')){const f=e.target.closest('.subname')?'job':e.target.closest('.names')?'name':'';select('me','',at);return begin(at)||f&&!small.matches&&$(f).focus({preventScroll:true})}
 if(e.target.closest('.badge'))return tool('brand')
 select('')
},true)
stage.addEventListener('click',e=>{if(e.target===stage&&has())select('')})
addEventListener('keydown',e=>{
 if(e.key!=='Escape'||document.querySelector('dialog[open]')||body.classList.contains('full'))return
 if(!sheet.hidden)openSheet(false);else if(small.matches&&current)tool('');else if(has())select('')
})
function open(kind){const b=X.blocks.find(b=>b.id===kind||b.kind===kind);if(b)select(b.id)}

function preview(root,d){
 clearTimeout(late);late=0
 lastDoc=d;if(actOn&&!body.classList.contains('full')&&!drawing)actLater();if(current==='act')paintNeed()
 if(body.classList.contains('full')||drawing)return
 let last=root.querySelector('.meNav')||root.querySelector('.hero')
 const page=root.dataset.page||'',list=X.sorted(d.blocks||[]).filter(b=>b.id!==dealId())
 for(const b of list){
  const n=root.querySelector('[data-block="'+b.id+'"]')
  if(n){last=n;continue}
  if(b.hidden&&b.id!==X.opened)continue
  const g=make('<div class="info ghostBlock" data-block="'+esc(b.id)+'"><div>'+tile(b.kind)+'<span><b>'+esc(X.names[b.kind])+'</b><small>'+esc(b.hidden?'숨겨 둔 블록이에요':K[b.kind]?.[3]||'내용을 넣어 주세요')+'</small></span></div></div>')
  g.hidden=(b.page||'')!==page;last.after(g);last=g
 }
 // 블록 사이와 맨 아래의 넣기 단추
 for(const n of root.querySelectorAll('[data-block]')){const i=X.blocks.findIndex(b=>b.id===n.dataset.block);if(i>=0)n.append(make('<button type="button" class="plusHere" data-plus="'+(i+1)+'" tabindex="-1" aria-label="이 아래에 블록 넣기">'+svg(P.plus)+'</button>'))}
 for(const n of root.querySelectorAll('[data-block]'))n.append(make('<button type="button" class="gripHere" tabindex="-1" aria-label="끌어서 옮기기">'+svg('M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01')+'</button>'))
 last.after(make('<button type="button" class="plusEnd" data-plus="'+X.blocks.length+'">'+svg(P.plus)+'여기에 블록 넣기</button>'))
 const now=node()||(aim?aimNode():null);now?.classList.add("now");grips(now)
 if(picked>=stickers().length)picked=-1
 box()
 requestAnimationFrame(()=>place(false))
}

/* ---------- 구조도: 페이지 뼈대를 도면처럼 보여준다 ---------- */
const shape={link:'bar',social:'bar',kakao:'bar',mail:'bar',contact:'bars2',group:'bars',sns:'dots',imageLink:'photo',photo:'photo',sponsor:'photo',video:'play',vimeo:'play',movie:'play',tiktok:'play',clips:'play',spotify:'play',soundcloud:'play',audio:'play',slider:'grid',gallery:'grid',beforeAfter:'half',fourFrame:'grid',spinCard:'photo',about:'text',text:'text',rich:'text',list:'rows',quote:'text',notice:'text',title:'title',line:'line',space:'space',menuList:'rows',faq:'rows',timeline:'rows',steps:'rows',hours:'rows',musicList:'rows',statsBox:'cells',location:'map',calendar:'form',countdown:'cells'}
const wire=k=>({bar:'<i class="f"></i>',bars:'<i class="f"></i><i class="f"></i><i class="f"></i>',bars2:'<u><i class="f"></i><i class="f"></i></u>',dots:'<u class="c"><i></i><i></i><i></i><i></i></u>',photo:'<i class="p"></i>',play:'<i class="p v"></i>',grid:'<u><i class="q"></i><i class="q"></i><i class="q"></i></u>',half:'<u><i class="q"></i><i class="q x"></i></u>',text:'<i class="t"></i><i class="t"></i><i class="t s"></i>',title:'<i class="h"></i>',line:'<i class="l"></i>',space:'<i class="z"></i>',rows:'<i class="r"></i><i class="r"></i><i class="r"></i>',cells:'<u><i class="q"></i><i class="q"></i></u>',map:'<i class="p m"></i>',form:'<i class="t"></i><i class="t s"></i><i class="f b"></i>'})[shape[k]||'form']
let planQ=''
function drawPlan(){
 if(document.activeElement?.id==='planFind')return
 const many=visible().length>8;if(!many)planQ=''
 const row=(id,cls,w,name,note)=>'<button type="button" class="pl '+cls+'" data-id="'+id+'"><span class="w">'+w+'</span><span class="n">'+name+(note?'<small>'+note+'</small>':'')+'</span></button>'
 plan.innerHTML='<div class="planTop"><b>구조도</b><span>블록 '+visible().length+'개</span></div><p>'+(small.matches?'누르면 바로 고칠 수 있어요.':'누르면 편집하고, 끌면 순서가 바뀌어요.')+'</p>'+(many?'<div class="libFind">'+svg(P.find)+'<input id="planFind" aria-label="내 블록 찾기" placeholder="내 블록 찾기" value="'+esc(planQ)+'"></div>':'')+'<div class="paper">'+
  row('me','top','<i class="o"></i><i class="h"></i><i class="t s"></i>','프로필',esc($('name').value))+
  X.sorted(visible()).map(b=>row(esc(b.id),b.hidden?'off':'',wire(b.kind),esc(X.names[b.kind]),b.hidden?'숨김':esc(b.page||String(b.label||b.data?.label||'').slice(0,14).replace(X.names[b.kind],'')))).join('')+'</div>'
 if(planQ)sift()
}
function sift(){const q=planQ.replace(/\s/g,'').toLowerCase();plan.querySelectorAll('.pl:not(.top)').forEach(n=>{const b=X.blocks.find(b=>b.id===n.dataset.id);n.hidden=!!q&&![X.names[b.kind],K[b.kind]?.[2],b.label,b.page,b.text,b.url,JSON.stringify(b.data||'')].join('').replace(/\s/g,'').toLowerCase().includes(q)})}
plan.oninput=e=>{if(e.target.id==='planFind'){e.stopPropagation();planQ=e.target.value;sift()}}
plan.onpointerdown=e=>{
 const el=e.target.closest('.pl');if(!el||e.button||planQ)return
 const id=el.dataset.id,y0=e.clientY,box=el.parentElement;let moved=false
 const mid=n=>{const r=n.getBoundingClientRect();return r.top+r.height/2}
 const go=v=>{
  if(id==='me'||!moved&&Math.abs(v.clientY-y0)<6)return
  moved=true;el.classList.add('lift')
  for(let n=el.previousElementSibling;n&&n.dataset.id!=='me'&&v.clientY<mid(n);n=el.previousElementSibling)el.after(n)
  for(let n=el.nextElementSibling;n&&v.clientY>mid(n);n=el.nextElementSibling)el.before(n)
 }
 const end=()=>{
  removeEventListener('pointermove',go);removeEventListener('pointerup',end);removeEventListener('pointercancel',end)
  if(!moved)return
  plan.dataset.skip='1';setTimeout(()=>delete plan.dataset.skip,60)
  reorder(id,[...box.querySelectorAll('.pl:not(.top)')].map(n=>n.dataset.id));drawPlan()
 }
 addEventListener('pointermove',go);addEventListener('pointerup',end);addEventListener('pointercancel',end)
}
plan.onclick=e=>{const id=e.target.closest('.pl')?.dataset.id;if(id&&!plan.dataset.skip){e.preventDefault();if(small.matches)tool('');select(id)}}

/* ---------- 편집창 속 블록 ---------- */
function title(fold,b){
 const label=String(b.label||b.data?.label||'').trim(),name=X.names[b.kind]||'블록'
 fold.innerHTML=tile(b.kind)+'<span class="tx">'+esc(name)+(label&&label!==name?'<em>'+esc(label.slice(0,30))+'</em>':'')+(b.pin?'<i>고정</i>':'')+(b.from||b.until?'<i>기간</i>':'')+'</span>'
}
function deck(){
 for(const p of Object.values(pockets))if(p.parentElement!==$('parking'))$('parking').append(p)
 ;[...$('deck').children].forEach((el,i)=>{
  const b=X.blocks[i],row=el.firstChild;title(row.querySelector('.fold'),b)
  if(b.id!==X.opened)return
  const shut=row.querySelector('[data-act=fold]');shut.innerHTML=svg('M6 6l12 12M18 6L6 18');shut.setAttribute('aria-label','편집창 닫기');shut.title='닫기';shut.onclick=()=>{const id=X.opened;select('');if(small.matches){point(id);tip()}}
  row.querySelector('.fold').onclick=()=>select('')
  const jump=el.querySelector('.jump');if(jump&&pockets[b.kind])jump.replaceWith(pockets[b.kind])
  const tail=make('<div class="tail"></div>')
  for(const [k,t] of [['deco','꾸미기'],['up','위로'],['down','아래로'],['dup','복제'],['del','지우기']]){const n=make('<button type="button" data-p="'+k+'">'+t+'</button>');if(k==='dup'&&X.single(b.kind))continue;n.onclick=k==='deco'?deco:()=>pill.querySelector('[data-p='+k+']').click();tail.append(n)}
  el.append(sizeBox(b.id),tail)
 })
 if(X.opened){profile=false;if(!small.matches)tip()}
 sayWhere()
 pill.querySelector('[data-p=dup]').disabled=!!X.blocks.find(b=>b.id===X.opened&&X.single(b.kind))
 arrange(false);drawPlan()
}

/* ---------- 도구 ---------- */
const tools=[['add','블록','plus'],['mood','분위기','spark'],['bg','배경','image'],['btn','버튼','bar'],['font','글꼴','title'],['act','연출','play'],['sticker','스티커','smile'],['shape','배치','num'],['brand','브랜드','tag']]
dock.innerHTML='<div class="cells">'+tools.map(([k,t,i])=>'<button type="button" data-tool="'+k+'">'+pic3(sameAs[i]||i)+t+'</button>').join('')+'</div><button type="button" id="redo2">'+svg(P.two)+'<span>시안 다시 고르기</span></button><button type="button" id="planBtn">'+svg(P.path)+'구조도</button>'
dock.onclick=e=>{const k=e.target.closest('.cells button')?.dataset.tool;if(k){insertAt=null;tool(small.matches&&current===k?'':k)}}
$('redo2').onclick=()=>start()
$('planBtn').onclick=()=>{select('');tool(current==='plan'?'':'plan')}
const flyBox=make('<div id="addBox" class="card" data-tool="add"></div>');$('dz').prepend(flyBox)
function tool(k){
 if(k&&!dash.hidden)location.hash='edit'
 const kept=k&&small.matches&&has()?aimId():''
 if(kept){aim=kept;profile=false;X.opened='';X.deck();X.refresh()}
 if(!k)aim='';if(k!==current)wide=false
 if(k!=='act')ring=''
 current=k;body.dataset.tool=k
 if(k==='act')paintActs();else if(k&&actOn)showAct(false)
 if(k==='brand'){const c=$('dz').querySelector(':scope>[data-tool=brand] h3');if(c&&!logoBox.isConnected)c.after(logoBox);paintLogo()}
 dock.querySelectorAll('[data-tool]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tool===k));$('planBtn').setAttribute('aria-pressed',k==='plan')
 $('dz').querySelectorAll(':scope>[data-tool]').forEach(c=>c.hidden=c.dataset.tool!==k)
 if(k==='add')listBlocks();else if(k&&k!=='plan'){buildDesign();paintDesign()}
 if(k&&k!=='sticker'&&picked>=0){picked=-1;box()}
 if(small.matches){site()?.querySelector('.now')?.classList.remove('now');const n=aim&&aimNode();if(n){n.classList.add('now');const r=n.getBoundingClientRect(),s=screen.getBoundingClientRect();screen.scrollTop+=r.top-s.top-Math.max(16,(s.height*.42-r.height)/2)}}
 fly.scrollTop=0;fitAct()
}
function palette(at){
 if(X.blocks.length>=(X.premium?.level?60:30))return X.toast('블록 한도에 도달했어요. 무료 30개 · 유료 60개')
 insertAt=Number.isInteger(at)?at:null;tool('add')
 if(!small.matches)$('findBlock').focus({preventScroll:true})
}
// 새 블록이 들어갈 자리: 지금 고른 블록 바로 아래. 목록을 열어 둔 채 다른 블록을 골라도 따라간다
const spot=()=>insertAt??(X.opened?X.blocks.findIndex(b=>b.id===X.opened)+1:X.blocks.length)
function sayWhere(){
 const p=flyBox.querySelector('.where');if(!p)return
 const at=spot(),prev=X.blocks[at-1]
 p.innerHTML=(at>=X.blocks.length?'맨 아래에 들어가요.':at===0?'맨 위에 들어가요.':'<b>'+esc(X.names[prev.kind])+'</b> 아래에 들어가요.')+(small.matches?'':' 휴대폰으로 끌어도 돼요.')
}
const paidKinds=['sponsor']
function listBlocks(){
 flyBox.innerHTML='<h3>블록 넣기</h3><p class="where"></p><div class="libFind">'+svg(P.find)+'<input aria-label="블록 찾기" placeholder="예약, 지도, 음악" id="findBlock"></div><div id="options"></div>'
 const show=()=>{
  const q=$('findBlock').value.toLowerCase().replace(/\s/g,'')
  const cell=k=>{const used=X.single(k)&&X.blocks.some(b=>b.kind===k);return '<button type="button" data-kind="'+k+'" title="'+esc(K[k]?.[2]||'')+'" '+(used?'disabled':'')+'>'+tile(k)+'<b>'+esc(X.names[k])+(paidKinds.includes(k)?' <i class="pay p1">플러스</i>':'')+'</b></button>'}
  const outer=[['smart','shop','스마트스토어 불러오기'],['coupang','tag','쿠팡 링크 바꾸기']].filter(a=>!q||a[2].replace(/\s/g,'').includes(q)).map(a=>'<button type="button" data-outer="'+a[0]+'">'+icon(a[1])+'<b>'+a[2]+'</b></button>').join('')
  $('options').innerHTML=(q?groups.slice(1):groups).map(([t,ks],i,all)=>{
   const html=ks.split(' ').filter(k=>!q||[k,t,X.names[k],K[k]?.[2]].join('').toLowerCase().replace(/\s/g,'').includes(q)).map(cell).join('')+(i===all.length-1?outer:'')
   return html?'<div class="libGroup">'+t+'</div><div class="libGrid">'+html+'</div>':''
  }).join('')||'<p class="hint">맞는 블록이 없어요. 다른 말로 찾아보세요.</p>'
 }
 $('findBlock').oninput=e=>{e.stopPropagation();show()};show();sayWhere()
 const put=(k,at)=>{const b=X.unit(k,{data:{}});if(k==='guest')b.label='방명록';profile=false;X.insertPaletteBlock(b,at);insertAt=null;arrange(true);if(!small.matches)listBlocks()}
 $('options').onclick=e=>{
  if(flyBox.dataset.skip)return
  const o=e.target.closest('[data-outer]')?.dataset.outer;if(o)return X.sellerImport(o==='smart')
  const k=e.target.closest('[data-kind]')?.dataset.kind;if(k)put(k,spot())
 }
 // 휴대폰으로 끌어 넣기
 $('options').onpointerdown=e=>{
  const src=e.target.closest('[data-kind]:not(:disabled)');if(!src||e.pointerType==='touch'||e.button)return
  const x0=e.clientX,y0=e.clientY;let ghost=null,at=null
  const go=v=>{
   if(!ghost){if(Math.hypot(v.clientX-x0,v.clientY-y0)<7)return;ghost=make('<div class="dragGhost">'+src.innerHTML+'</div>');body.append(ghost);body.classList.add('dropping')}
   ghost.style.transform='translate('+(v.clientX+10)+'px,'+(v.clientY-18)+'px)'
   site().querySelectorAll('.dropAt').forEach(n=>n.classList.remove('dropAt','dropTop'))
   const s=screen.getBoundingClientRect();at=null
   if(v.clientX<s.left||v.clientX>s.right||v.clientY<s.top||v.clientY>s.bottom)return
   if(v.clientY<s.top+44)screen.scrollTop-=10;else if(v.clientY>s.bottom-44)screen.scrollTop+=10
   const all=[...site().querySelectorAll(':scope>[data-block]:not([hidden])')];at=0
   let mark=site().querySelector('.hero')
   for(const n of all){const r=n.getBoundingClientRect();if(v.clientY>r.top+r.height/2){at=X.blocks.findIndex(b=>b.id===n.dataset.block)+1;mark=n}}
   mark.classList.add('dropAt')
  }
  const end=()=>{
   removeEventListener('pointermove',go);removeEventListener('pointerup',end)
   if(!ghost)return
   ghost.remove();body.classList.remove('dropping');flyBox.dataset.skip='1';setTimeout(()=>delete flyBox.dataset.skip,60)
   site().querySelectorAll('.dropAt').forEach(n=>n.classList.remove('dropAt'))
   if(at!==null)put(src.dataset.kind,at)
  }
  addEventListener('pointermove',go);addEventListener('pointerup',end)
 }
}

/* ---------- 상태 맞추기 ---------- */
let foot='',timer,away=false,pick=null
function sync(){
 body.dataset.lv=X.premium?.level||0 // 이용권에 따라 '플러스' 표시를 숨기거나 보인다(.pay)
 const inboxTab=nav.querySelector('[data-target=inbox]'),many=X.siteRole==='owner'&&X.fresh||0;inboxTab.querySelector('.newN')?.remove();if(many)inboxTab.insertAdjacentHTML('beforeend','<b class="newN"><span class="sr">새 접수 </span>'+(many>99?'99+':many)+'</b>')
 const onDash=!dash.hidden
 if(onDash&&picked>=0){picked=-1;box()}
 if(onDash&&pick){away=true;close()}else if(!onDash&&away){away=false;if(empty())setTimeout(start)}
 body.dataset.view=onDash?X.dashView:'make'
 const on=onDash?(X.dashView==='stats'?'stats':'inbox'):'layout'
 for(const b of nav.children)b.setAttribute('aria-current',b.dataset.target===on?'page':'false')
 clearTimeout(timer);timer=setTimeout(status,160)
 $('meProfile').hidden=false;$('meProfile').innerHTML='<b>프로필</b>'+svg('M6 6l12 12M18 6L6 18')
 if(!onDash&&!has())drawPlan()
}
function status(force){
 const dirty=!X.initial&&!!X.rev&&X.snapshot()!==X.saved
 body.classList.toggle('dirty',dirty);body.classList.toggle('clean',!!X.rev&&X.published&&!dirty)
 const h=$('handle').value,next=[dirty,X.known,h,X.published,X.rev,X.sites.length,X.logged,X.photo?.length].join('|')
 if(next===foot&&force!==true)return
 foot=next
 chip.innerHTML='<span class="dotst '+(X.published?'on':'')+'"></span><b>'+esc(X.known||h?'@'+(X.known||h):'주소 정하기')+'</b>'+(dirty?'<em>저장 전</em>':X.known?'<em>'+(X.published?'공개 중':'비공개')+'</em>':'')+svg(P.chev)
 const url='https://gujo.me/'+encodeURIComponent(X.known)
 $('pagesBox').innerHTML=(X.published?'<div class="quick"><button type="button" data-q="copy">'+svg(P.copy)+'주소 복사</button><button type="button" data-q="share">'+svg(P.share)+'공유</button><button type="button" data-q="open">'+svg(P.open)+'열어보기</button></div>':'')+
  (X.logged?'<h2>내 페이지</h2><a href="/me/pricing" target="_blank" rel="noopener" style="display:block;padding:8px 0;color:#385dcc">'+['무료','플러스','프리미엄'][X.premium?.level||0]+' · 내 페이지 '+X.sites.filter(s=>s.role==='owner').length+' / '+[2,3,8][X.premium?.ownLevel||0]+' · 요금제 보기 ↗</a><div class="pages">'+(X.known?'':'<button type="button" aria-current="true"><i>새</i><span>새 페이지</span></button>')+X.sites.map(s=>'<button type="button" data-go="'+esc(s.handle)+'" aria-current="'+(s.handle===X.known)+'"><i>'+(s.handle===X.known&&X.photo?'<img alt="" src="'+esc(X.photo)+'">':esc(s.handle.slice(0,1).toUpperCase()))+'</i><span>@'+esc(s.handle)+'</span></button>').join('')+'<button type="button" data-q="new"><i>'+svg(P.plus)+'</i><span>새 페이지</span></button></div>'+
  (X.known&&X.siteRole==='owner'?'<div class="quick"><button type="button" data-q="dup">'+svg(P.copy)+'이 페이지 복제</button><button type="button" data-q="hist">'+svg(P.hist)+'이전 버전</button></div>':''):'')
 $('pagesBox').onclick=e=>{
  const b=e.target.closest('button');if(!b)return
  const q=b.dataset.q
  if(q==='copy')X.copy(url);if(q==='share')X.share(url);if(q==='open')window.open(url,'_blank','noopener')
  if(q==='new'){openSheet(false);X.changeSite('',false,false)}
  if(q==='dup'){openSheet(false);X.changeSite('',true,false)}
  if(q==='hist'){openSheet(false);$('versions').click()}
  if(b.dataset.go&&b.dataset.go!==X.known){openSheet(false);X.changeSite(b.dataset.go,false,false)}
 }
}
// 예전 코드가 여는 화면 이름을 새 자리로 잇는다
function panel(id){
 $('design').hidden=$('publish').hidden=$('base').hidden=false
 picked=-1;box()
 if(id==='publish')openSheet(true)
 else if(id==='design')tool('brand')
 else if(id==='base'){profile=true;X.opened='';X.deck();X.refresh();arrange(true)}
 else arrange(false)
}

/* ---------- 분석, 관리, 마케팅 ---------- */
const guestBox=make('<div id="guestBox" hidden></div>');dash.append(guestBox)
const kinds=['inquiry','reservation','goods','application','subscribe','digital','vod','tip','poll','guest']
const hub=[
 ['자동 발송',[['인스타그램 댓글 자동 DM','talk','cam','댓글이 달리면 준비한 DM을 보내요'],['새 접수 알림','talk','bell','문의, 예약, 주문이 오면 휴대폰으로 알려줘요'],['발송 관리','talk','mail','구독자에게 메일을 예약해요']]],
 ['주소와 연결',[['내 구조픽 주소','link','link','공개한 주소를 복사하고 열어봐요'],['개인 도메인 연결','link','globe','가지고 있는 도메인을 붙여요'],['Google Sheets','file','sheet','접수 현황을 시트로 자동 정리해요'],['상품 연동','file','shop','스마트스토어, 쿠팡 상품을 가져와요'],['광고 측정 ID','file','chart','구글, 메타, 틱톡 측정을 연결해요']]],
 ['판매와 정산',[['카드 결제와 정산','sell','money','카드 결제를 준비하고 있어요'],['광고주 및 정산','sell','ad','광고 계약과 입금을 기록해요'],['광고 매칭','sell','horn','내 페이지와 맞는 광고 공고를 봐요'],['정산 확인 목록','sell','list','확인할 정산만 모아 봐요']]],
 ['구조픽 ME',[['내 요금제','basic','card','만지는 연출 이용 상태를 확인해요']]]
]
const order=new Map(hub.flatMap(([g,a],i)=>a.map((r,j)=>[r[0],[i*20+j+1,...r.slice(1)]])))
function guest(on=true){
 guestBox.hidden=!on
 for(const n of [$('metricPanel'),$('ownerTools'),dash.querySelector('.tabs')])n.style.display=on?'none':''
 if(!on)return
 const v=X.dashView,go='<button type="button" class="btn" data-in>'+(X.logged?'페이지 만들러 가기':'로그인하고 시작하기')+'</button>'
 if(v==='stats')guestBox.innerHTML='<div class="kpiZero"><div>방문자<b>0</b></div><div>조회수<b>0</b></div><div>링크 클릭<b>0</b></div></div><div class="empty"><h3>누가, 어디서, 무엇을 눌렀는지</h3><p>페이지를 공개하면 방문자, 유입 경로, 많이 누른 링크를 날짜별로 볼 수 있어요.</p>'+go+'</div>'
 else guestBox.innerHTML='<div class="empty"><h3>손님이 남긴 내용을 한곳에서</h3><p>페이지를 공개하면 문의, 예약, 주문이 여기에 모여요.</p>'+go+'</div><div class="soon"><section><h4>받을 수 있는 접수</h4><div class="kinds">'+kinds.map(k=>'<div>'+tile(k)+esc(X.businessNames[k])+'</div>').join('')+'</div></section><section><h4>공개하면 켤 수 있어요</h4>'+hub.slice(0,3).flatMap(([,a])=>a).slice(0,6).map(r=>'<div class="foldHead off">'+icon(r[2])+'<span><b>'+r[0]+'</b><small>'+r[3]+'</small></span></div>').join('')+'</section></div>'
 guestBox.querySelector('[data-in]').onclick=()=>{if(X.logged){location.hash='edit';return}X.entered=true;X.login()}
}
function inbox(wrap,rows,type){
 const old=wrap.querySelector('.kinds')
 const grid=make('<div class="kinds" role="group" aria-label="접수 종류"></div>')
 const paint=()=>{
  grid.innerHTML=['',...kinds].map(k=>{const a=k?rows.filter(r=>r.kind===k):rows,n=a.filter(r=>r.status==='new').length;return '<button type="button" data-k="'+k+'" aria-pressed="'+((type?.value||'')===k)+'">'+(k?tile(k):icon('all')).replace(' loading="lazy" decoding="async"','')+(k?esc(X.businessNames[k]):'전체')+'<b class="'+(a.length?'':'zero')+'">'+a.length+(n?'<sup aria-label="새 접수 '+n+'건"></sup>':'')+'</b></button>'}).join('')
  const note=wrap.querySelector('.guestNote');if(note)note.hidden=type?.value!=='guest'
 }
 grid.onclick=e=>{const k=e.target.closest('[data-k]')?.dataset.k;if(k===undefined||!type)return;type.value=k;type.onchange();paint()}
 if(type)type.addEventListener('change',()=>setTimeout(paint))
 paint();old?old.replaceWith(grid):wrap.prepend(grid)
 if(type)filters(wrap,type)
}
// 흩어진 필터를 한 상자에 모은다. 자주 쓰는 처리 상태만 밖에 두고 나머지는 상세 조건으로 접는다
function filters(wrap,type){
 const box=type.closest('.panel'),status=type.nextElementSibling,find=box.querySelector('[type=search]')
 box.classList.add('ibFind');type.hidden=true
 const chips=make('<div class="ibChips" role="group" aria-label="처리 상태"></div>'),more=make('<details class="ibMore"><summary>상세 조건</summary><div></div></details>')
 const paint=()=>{chips.innerHTML=[...status.options].map(o=>'<button type="button" data-v="'+o.value+'" aria-pressed="'+(o.value===status.value)+'">'+esc(o.value?o.text:'전체')+'</button>').join('')}
 chips.onclick=e=>{const b=e.target.closest('[data-v]');if(b){status.value=b.dataset.v;status.onchange();paint()}}
 new MutationObserver(paint).observe(status,{childList:true});status.hidden=true
 find.placeholder='이름, 연락처, 주문번호로 찾기'
 box.prepend(find);find.after(chips)
 for(const n of ['고객 태그 필터','고객 그룹','배송 상태'].map(t=>wrap.querySelector('[aria-label="'+t+'"]')))if(n)more.lastElementChild.append(n)
 const day=wrap.querySelector('[aria-label="예약일"]')?.closest('label');if(day)more.lastElementChild.append(day)
 const fold=make('<div class="ibFold"></div>'),sales=wrap.querySelector('details.panel'),note=box.querySelector(':scope>small')
 if(note)more.append(note)
 fold.append(more);if(sales){sales.className='ibMore';fold.append(sales)}
 chips.after(fold);paint()
}
// 접수 한 건: 무엇을 누가 남겼는지 먼저, 할 일은 아래 한 줄로
function letter(el,r){
 el.classList.add('ib');el.dataset.status=r.status
 const top=el.querySelector('.row'),title=el.querySelector('h2'),who=title.nextElementSibling,head=make('<div class="ibHead">'+tile(r.kind)+'<div></div></div>')
 head.lastElementChild.append(title,who);head.append(top.querySelector('small'));top.replaceWith(head)
 if(!who.textContent)who.textContent=X.businessNames[r.kind]
 const acts=el.querySelector(':scope>.row'),del=acts.querySelector('.warn')
 acts.classList.add('ibActs')
 for(const b of [...el.querySelectorAll(':scope>button')])acts.insertBefore(b,del)
}
const opened=new Set(),roomy=matchMedia('(min-width:900px)')
function folds(){
 for(const work of $('ownerTools').querySelectorAll('.meWork')){
  if(!work.querySelector('.grp'))hub.forEach(([g],i)=>{const t=make('<div class="grp">'+g+'</div>');t.style.order=i*20;work.append(t)})
  for(const sec of work.querySelectorAll('.panel:not(.pFold)')){
   if(sec.parentElement.closest('.panel'))continue
   const h=sec.querySelector(':scope>h2'),sum=h?null:sec.querySelector(':scope>details>summary'),tag=sum?.querySelector('small')?.textContent||''
   let name=(h||sum)?.textContent.replace(tag,'').replace('선택','').trim();if(!name)continue
   const meta=order.get(name)||[79,'basic','gear',''],pill=sec.querySelector(':scope>.mePill')?.textContent||tag
   const on=/사용 중|연결됨|설정됨|발급됨|저장됨/.test(pill)
   sec.classList.add('pFold');sec.style.order=meta[0]
   const head=make('<button type="button" class="foldHead" aria-expanded="false">'+icon(meta[2])+'<span><b>'+esc(name)+'</b><small>'+esc(meta[3])+'</small></span>'+(pill&&!/구조픽 ME|USD|원화/.test(pill)?'<i class="'+(on?'on':'')+'">'+esc(pill)+'</i>':'')+svg(P.chev)+'</button>')
   head.style.order=meta[0]
   h?.classList.add('dup');sec.prepend(head)
   if(sum){sum.hidden=true;sum.parentElement.open=true}
   if($('igReply')&&sec.contains($('igReply')))dm(sec)
   const body=make('<div class="fBody"><h3>'+esc(name)+'</h3></div>');body.append(...[...sec.children].filter(n=>n!==head));sec.append(body)
   // 한 번에 하나만 연다. 넓은 화면에서는 오른쪽에 펼쳐져서 다시 눌러도 닫지 않는다
   const set=v=>{if(v)for(const o of work.querySelectorAll('.pFold.open'))if(o!==sec)o.fold(false);sec.classList.toggle('open',v);head.setAttribute('aria-expanded',v);v?opened.add(name):opened.delete(name)}
   sec.fold=set
   if(opened.has(name)||!opened.size&&roomy.matches&&meta[0]===21)set(true)
   head.onclick=()=>{set(roomy.matches||!sec.classList.contains('open'));const y=(roomy.matches?body:head).getBoundingClientRect().top;if(y<60)scrollTo(0,scrollY+y-90)}
   if($('igResult')?.textContent&&sec.contains($('igResult')))set(true)
  }
  hub.forEach((g,i)=>{
   const a=[...work.querySelectorAll('.pFold')].filter(n=>Math.floor(n.style.order/20)===i).sort((x,y)=>x.style.order-y.style.order)
   a.forEach((n,k)=>n.classList.toggle('last',k===a.length-1))
  })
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
  if(!demo.isConnected||!$('igAll'))return
  const key=$('igAll').checked?'좋아요! 정보 부탁드려요':$('igKey').value.trim()||'예약',pub=$('igPublic').value.trim(),msg=$('igReply').value.trim()
  demo.innerHTML='<small>게시물 댓글</small><p class="you">'+esc(key)+'</p>'+(pub?'<p class="me">'+esc(pub)+'</p>':'')+'<small class="r">바로 도착하는 DM</small><p class="me">'+esc(msg||'보낼 내용을 적어 주세요')+'</p>'
 }
 sec.addEventListener('input',paint);sec.addEventListener('change',()=>setTimeout(paint));setTimeout(paint)
}
new MutationObserver(folds).observe($('ownerTools'),{childList:true,subtree:true})
// 되돌려도 고르던 블록은 그대로 둔다. 풀리면 다음 꾸미기가 페이지 전체에 들어간다
for(const id of ['undoBtn','redoBtn']){
 const b=$(id),run=b.onclick
 b.onclick=e=>{
  const was=X.opened,me=profile;run.call(b,e)
  if(me||was&&X.blocks.some(x=>x.id===was)){profile=me;X.opened=me?'':was;X.deck();X.refresh()}
  arrange(false);paintDesign();paintDeal()
 }
}
addEventListener('keydown',e=>{
 if(!(e.ctrlKey||e.metaKey)||body.classList.contains('full')||e.target.closest?.('input,textarea,[contenteditable]'))return
 if(e.key.toLowerCase()==='z'){e.preventDefault();$(e.shiftKey?'redoBtn':'undoBtn').click();paintDesign()}
})
const missing=X.sets.flatMap(s=>s[1].split(' ')).filter(k=>!K[k]||!groups.some(g=>g[1].split(' ').includes(k)));if(missing.length)console.error('블록 설명 없음: '+missing.join())
/* ---------- 시작: 시안 두 개를 나란히 보고 고른다 ---------- */
const D=window.GP_ME_DRAFTS,mark=s=>s.length+':'+s.slice(-28)
let drawing=false,dealPick=null,turn=0,mineShot='',kindNow='',kindTap='',pair=[]
const memo={get(){try{return JSON.parse(localStorage.getItem('gp-me-example')||'[]')}catch{return []}},add(list){try{localStorage.setItem('gp-me-example',JSON.stringify([...new Set([...this.get(),...list])].slice(-60)))}catch{}}}
const fresh0=()=>empty()?null:!!st().look?.offer
const empty=()=>!X.rev&&!$('name').value.trim()&&!X.photo&&!$('job').value.trim()
function start(){
 if(!D||pick)return
 openSheet(false);if(!dash.hidden)location.hash='edit'
 mineShot=X.photo&&!memo.get().includes(mark(X.photo))?X.photo:'';kindTap='';kindNow=D.find($('job').value);turn=0;dealPick=fresh0()
 const fresh=empty()
 pick=make('<section id="pick" aria-label="시안 고르기"><div class="pkForm"><h1>두 가지 시안, <br>보고 고르세요</h1><p>적는 대로 시안이 바로 바뀌어요.</p>'+
  '<label>대표문구<input id="pkName" maxlength="25" placeholder="예) 오월살롱"></label>'+
  '<label>세부문구<input id="pkJob" maxlength="45" placeholder="예) 성수동 헤어숍"></label><details class="pkHelp"><summary>고민되면 추천 받아요'+svg(P.chev)+'</summary><p>하는 일을 고르면 어울리는 문구와 구성을 채워 드려요.</p><div class="pkChips">'+Object.entries(D.packs).filter(([,p])=>p.chip).map(([k,p])=>'<button type="button" data-k="'+k+'">'+p.chip+'</button>').join('')+'</div></details>'+
  '<div class="cols"><label>지역 (선택)<input id="pkCity" maxlength="35" placeholder="예) 서울 연남동"></label><label>인스타그램 (선택)<input id="pkIg" maxlength="30" placeholder="아이디"></label></div>'+
  '<label class="pkPhoto"><input type="file" id="pkFile" accept="image/jpeg,image/png,image/webp"><i></i><span><b>내 사진 넣기</b><small>없으면 예시 사진으로 보여 드려요</small></span></label>'+
  '<div class="swRow" id="pkDeal"><span><b>협업 제안 받기</b><small>이름 아래에 단추가 생겨요</small></span><button type="button" class="meToggle" role="switch" aria-label="협업 제안 받기"><i></i></button></div>'+
  '<div class="pkOther"><a href="/me/cases">템플릿 36종 보기</a></div></div>'+
  '<div class="pkStage"><div class="pkPair">'+[0,1].map(i=>'<article data-i="'+i+'"><div class="pkPhone"><div class="pkScreen" tabindex="0" aria-label="시안 '+'AB'[i]+' 미리보기"></div></div><div class="pkInfo"><b><em>'+'AB'[i]+'</em><span></span></b><ol></ol><button type="button" class="btn" data-take="'+i+'">이 시안으로 만들기</button></div></article>').join('')+'</div><div class="pkBtns"><button type="button" id="pkMore">'+svg(P.spin)+'다른 시안 2개 보기</button><button type="button" id="pkBlank" data-o="'+(fresh?'blank':'back')+'">'+svg(fresh?P.edit:P.turn)+(fresh?'시안 없이 처음부터 만들기':'지금 페이지로 돌아가기')+'</button></div></div></section>')
 body.append(pick);body.classList.add('picking')
 const q=s=>pick.querySelector(s)
 q('#pkName').value=$('name').value||(new URLSearchParams(location.search).get('name')||'').trim().slice(0,25);q('#pkJob').value=$('job').value;q('#pkCity').value=$('city').value;q('#pkIg').value=$('ig').value
 let wait=0
 pick.oninput=e=>{e.stopPropagation();if(e.target.type==='file')return;if(e.target.id==='pkJob')kindNow=D.find(e.target.value)||kindTap;if(e.target.id==='pkIg')e.target.value=e.target.value.replace(/^@/,'').replace(/[^A-Za-z0-9._]/g,'');clearTimeout(wait);wait=setTimeout(()=>{wait=0;show()},220)}
 q('#pkFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{mineShot=await X.shrink(f,true);emblem=await readLogo(mineShot);show()}catch{X.toast('15MB 이하 JPG, PNG, WebP 사진을 골라 주세요.')}}
 pick.onclick=e=>{
  const k=e.target.closest('[data-k]')?.dataset.k;if(k){kindNow=kindTap=k;q('#pkJob').value=D.packs[k].job;return show()}
  const o=e.target.closest('[data-o]')?.dataset.o;if(o==='blank')return blank();if(o)return close()
  const t=e.target.closest('[data-take]')?.dataset.take;if(t){if(wait){clearTimeout(wait);wait=0;show()}return take(+t)}
  if(e.target.closest('#pkDeal')){dealPick=pick.querySelector('#pkDeal .meToggle').getAttribute('aria-checked')!=='true';return show()}
  if(e.target.closest('#pkMore')){turn++;show()}
 }
 if(small.matches)q('.pkStage').append(q('.pkOther'))
 pick.onkeydown=e=>{if(e.key==='Escape'&&!fresh)close()}
 emblem=null;show();readLogo(mineShot).then(v=>{if(v&&pick){emblem=v;show()}});if(!small.matches)q('#pkName').focus()
}
// 예시를 보고 온 사람(?act=slot)은 시안을 고르자마자 그 연출이 입혀진 채로 시작한다
let wish=new URLSearchParams(location.search).get('act')||''
function close(){pick?.remove();pick=null;body.classList.remove('picking');X.refresh();arrange(false);const k=wish;wish='';if(acts.some(a=>a[0]===k)&&!st().look?.act)setTimeout(()=>{if(!small.matches)tool('act');pickAct(k)},60)}
/* 대표 사진이 로고면 크게 키우거나 흐리게 깔지 않는다. 작은 엠블럼으로 두고, 로고 색을 버튼과 바탕에 옅게 쓴다 */
let emblem=null
async function readLogo(src){
 if(!src)return null
 const i=new Image();i.src=src;try{await i.decode()}catch{return null}
 const c=document.createElement('canvas'),n=c.width=c.height=36,g=c.getContext('2d',{willReadFrequently:true}),s=Math.min(i.naturalWidth,i.naturalHeight)
 g.fillStyle='#fff';g.fillRect(0,0,n,n);g.drawImage(i,(i.naturalWidth-s)/2,(i.naturalHeight-s)/2,s,s,0,0,n,n)
 const d=g.getImageData(0,0,n,n).data,px=[];for(let y=0;y<n;y++)for(let x=0;x<n;x++){const k=(y*n+x)*4;px.push([x,y,d[k],d[k+1],d[k+2]])}
 const far=(a,b)=>Math.hypot(a[2]-b[2],a[3]-b[3],a[4]-b[4]),ring=px.filter(([x,y])=>Math.min(x,y,n-1-x,n-1-y)<2)
 const edge=[0,0,...[2,3,4].map(k=>ring.map(p=>p[k]).sort((a,b)=>a-b)[ring.length>>1])]
 const sides=[p=>p[0]<2,p=>p[0]>n-3,p=>p[1]<2,p=>p[1]>n-3].map(f=>{const a=px.filter(f);return a.filter(p=>far(p,edge)<44).length/a.length})
 if(Math.min(...sides)<.55)return null
 // 로고 색: 바탕이 진한 색이면 바탕, 아니면 그림에서 가장 선명한 색
 const vivid=p=>{const [r,g,b]=p.slice(2),hi=Math.max(r,g,b),lo=Math.min(r,g,b);return hi<50||lo>225?0:(hi-lo)/255},hexOf=p=>'#'+p.slice(2).map(v=>Math.round(v).toString(16).padStart(2,'0')).join('')
 if(vivid(edge)>.25)return {color:hexOf(edge)}
 const top=px.filter(p=>vivid(p)>.3).sort((a,b)=>vivid(b)-vivid(a)).slice(0,24)
 return {color:top.length>5?hexOf([0,0,...[2,3,4].map(k=>top.reduce((t,p)=>t+p[k],0)/top.length)]):'#14181f'}
}
const blend=(a,b,t)=>'#'+[1,3,5].map(k=>Math.round(parseInt(a.slice(k,k+2),16)*(1-t)+parseInt(b.slice(k,k+2),16)*t).toString(16).padStart(2,'0')).join('')
function branded(k,c){
 const deep=blend('#14181f',c,.16),pale=blend('#ffffff',c,.07),btn=dark(c)?c:blend(c,'#14181f',.86)
 return [
  ['','#f4f6f9','#14181f',btn,'soft',18,{tone:'point'}],['','#ffffff','#14181f',btn,'soft',16,{tone:'point',shade:'soft',depth:3}],['',pale,deep,btn,'pill',28,{tone:'point'}],
  ['',pale,deep,btn,'pill',28,{tone:'point'}],['','#ffffff','#14181f',btn,'square',0,{tone:'point'}],['','#ffffff',deep,btn,'soft',22,{tone:'point'},{bg:'wash',tint:blend('#ffffff',c,.24)}]
 ][k]
}
function styled(d){
 useLook(d.emblem>=0&&emblem?branded(d.emblem,emblem.color):looks[calm(d.look)])
 Object.assign(X.style,{grid:d.grid,align:d.align});delete X.style.artwork;X.style.look.hero=d.hero;delete X.style.look.offer;if(d.deal)X.style.look.offer={id:d.deal,who:'all'}
 return JSON.parse(JSON.stringify(X.style))
}
function show(){
 if(!pick)return
 const v=id=>pick.querySelector(id).value.trim(),me={name:v('#pkName'),job:v('#pkJob'),city:v('#pkCity'),ig:v('#pkIg'),photo:mineShot,logo:!!emblem},key=kindNow||(v('#pkJob')?'store':'creator')
 me.offer=dealPick??['creator','photo'].includes(key);pick.querySelector('#pkDeal .meToggle').setAttribute('aria-checked',me.offer)
 pick.querySelectorAll('[data-k]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===key||key==='nail'&&b.dataset.k==='beauty'||['food','sea','dish'].includes(key)&&b.dataset.k==='cafe'||key==='stay'&&b.dataset.k==='car'))
 const box=pick.querySelector('.pkPhoto i');box.innerHTML=mineShot?'<img alt="" src="'+mineShot+'">':svg(P.cam);pick.querySelector('.pkPhoto b').textContent=mineShot?'다른 사진으로 바꾸기':'내 사진 넣기'
 const keep=X.style;drawing=true
 try{
  pair=[0,1].map(i=>{const d=D.make(key,i,turn,me,X.unit);X.style=keep;d.doc.style=styled(d);return d})
  pair.forEach((d,i)=>{
   const a=pick.querySelector('[data-i="'+i+'"]'),host=a.querySelector('.pkScreen'),y=host.scrollTop
   const root=X.renderTo(host,d.doc);root.querySelectorAll('a,button,input,summary').forEach(n=>n.tabIndex=-1)
   host.scrollTop=y;host.onclick=e=>{e.preventDefault();e.stopPropagation()}
   a.querySelector('.pkInfo span').textContent=d.title
   a.querySelector('ol').innerHTML=d.flow.map(t=>'<li>'+esc(t)+'</li>').join('')
  })
 }finally{X.style=keep;drawing=false;X.refresh()}
}
// 시안을 고르지 않고 빈 첫 화면부터 만든다. 위에 적어 둔 이름, 사진, 지역은 그대로 가져간다
function blank(){
 const v=id=>pick.querySelector(id).value.trim(),had={name:v('#pkName'),job:v('#pkJob'),city:v('#pkCity'),ig:v('#pkIg')},shot=mineShot
 X.pushUndo();for(const [k,t] of Object.entries(had))$(k).value=t
 if(shot)X.photo=shot;else if(!X.photo)look().hero='text' // 남의 얼굴이 든 예시 사진 대신 글자만으로 시작한다. 사진을 올리면 큰 사진으로 바뀐다
 close();X.deck();X.refresh();X.pushUndo();select('me','name');screen.scrollTop=0
 X.toast('이름과 사진부터 넣어 보세요.')
}
async function take(i){
 const d=pair[i],b=pick.querySelector('[data-take="'+i+'"]');if(!d||b.disabled)return
 b.disabled=true;b.textContent='준비하고 있어요'
 try{
  const doc=JSON.parse(JSON.stringify(d.doc)),example=[],load=async(s,cover)=>{if(!s||s.startsWith('data:'))return s;const out=await X.hydrateImage(s,cover);example.push(mark(out));return out}
  const [photo,...rest]=await Promise.all([load(doc.photo,true),...doc.gallery.map(s=>load(s,false))])
  doc.photo=photo;doc.gallery=rest.filter(Boolean);doc.name=pick.querySelector('#pkName').value.trim()
  memo.add(example)
  const had=!empty()
  X.pushUndo();X.applyDoc(doc);X.pushUndo();close();tool(small.matches?'':'mood');screen.scrollTop=0
  X.toast('시안 '+'AB'[i]+(had?'로 바꿨어요. 되돌리기를 누르면 이전 페이지로 돌아가요.':'로 시작해요. 바꾸고 싶은 곳을 눌러 보세요.'))
 }catch{b.disabled=false;b.textContent='이 시안으로 만들기';X.toast('시안을 불러오지 못했어요. 다시 눌러 주세요.')}
}
$('quickME').onclick=start
/* 예시로 넣어 둔 사진과 메뉴가 남아 있으면 공개 전에 한 번 물어본다 */
let passed=''
let told2='';try{told2=localStorage.getItem('gp-me-gone')||''}catch{}
// 이용권이 없으면 저장이 막히는 블록. 내용을 다 채우기 전에 먼저 알려 준다
function needPlan(){
 if(!X.logged||X.premium?.level)return false
 const block=X.blocks.filter(b=>paidKinds.includes(b.kind)||b.data?.promo)
 if(block.length){
  X.modal('플러스부터 쓸 수 있는 블록이 있어요','<p>아래 블록을 빼거나 할인 코드를 지우면 바로 공개할 수 있어요.</p><div class="leftList">'+block.map(b=>'<button type="button" data-fix="'+esc(b.id)+'"><b>'+esc(b.label||X.names[b.kind])+'</b>'+(paidKinds.includes(b.kind)?esc(X.names[b.kind]):'할인 코드')+' 고치러 가기</button>').join('')+'</div><a class="btn ghost wide" href="/me/pricing" target="_blank" rel="noopener">요금제 보기</a>')
  $('dialogContent').querySelectorAll('[data-fix]').forEach(b=>b.onclick=()=>{$('modal').close();select(b.dataset.fix)})
  return true
 }
 return false
}
let plain=false // 연출 없이 공개하겠다고 한 번 답했는지
function guard(){
 if(X.logged&&st().look?.act&&!premium()&&!plain){
  const name=acts.find(a=>a[0]===st().look.act)?.[1]||'연출'
  X.modal('‘'+name+'’ 연출은 상위 이용권이 필요해요','<p>지금 공개하면 손님에게는 연출 없는 기본 페이지로 보여요. 고른 연출과 설정은 그대로 저장되고, 프리미엄을 켜는 순간 공개한 페이지에 바로 나타나요.</p><button type="button" class="btn wide" id="goPremium">프리미엄 알아보기</button><button type="button" class="btn ghost wide" id="goPlain">연출 없이 공개하기</button>')
  $('goPlain').onclick=()=>{plain=true;$('modal').close();X.publish()}
  $('goPremium').onclick=()=>window.open('/me/pricing#premium','_blank','noopener')
  return true
 }
 // 지금 이용권으로는 저장만 되고 손님에게는 안 보이는 것들. 말없이 빠지지 않게 공개 전에 알려 준다
 const lv=X.premium?.level||0
 if(X.logged&&lv<2){
  const s=st(),gone=[],cut=stickers().filter(p=>p.kit!=='point'&&!['💛','💜','⚡','🌼'].includes(p.glyph)).length
  if(!lv){
   if(s.look?.scene&&!freeSky.has(s.look.scene))gone.push('움직이는 배경 ‘'+L.scenes[s.look.scene][0]+'’')
   if(cut)gone.push('스티커 '+cut+'개')
   if(s.hideBadge)gone.push('구조픽 하단 배지 숨기기')
   if(['title','summary'].some(k=>$('cfg-'+k).value.trim()))gone.push('공유 제목과 소개 문구')
   if(['ga','meta','tt'].some(k=>$('cfg-'+k).value.trim()))gone.push('방문 분석 연결')
  }
  if(s.badge)gone.push('하단 배지 앞 문구 (프리미엄)')
  const mark=gone.join()
  if(gone.length&&told2!==mark){
   X.modal('지금 이용권에서는 손님에게 안 보여요','<p>저장은 되지만 공개한 페이지에는 나타나지 않아요. 이용권을 켜면 바로 보여요.</p><ul class="goneList">'+gone.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul><button type="button" class="btn wide" id="goneOk">그대로 공개하기</button><a class="btn ghost wide" href="/me/pricing" target="_blank" rel="noopener">요금제 보기</a>')
   $('goneOk').onclick=()=>{told2=mark;try{localStorage.setItem('gp-me-gone',mark)}catch{}$('modal').close();X.publish()}
   return true
  }
 }
 const list=memo.get(),left=[],demo=s=>list.includes(mark(s)),album=X.blocks.find(b=>b.kind==='gallery')
 // 갤러리를 지웠으면 안에 있던 예시 사진도 같이 뺀다
 if(!album)for(let i=X.gallery.length;i--;)if(demo(X.gallery[i]))X.gallery.splice(i,1)
 const shots=X.gallery.filter(demo).length
 if(X.photo&&demo(X.photo))left.push(['me','예시 대표 사진'])
 if(shots)left.push([album.id,'갤러리 예시 사진 '+shots+'장'])
 for(const b of X.blocks)if(!b.hidden&&b.kind==='menuList'){const n=(b.data?.items||[]).filter(x=>D?.sampleMenu.has(x.label)).length;if(n)left.push([b.id,'예시 메뉴 '+n+'개'])}
 const key=left.map(l=>l[1]).join()
 if(!left.length||passed===key)return false
 X.modal('공개하기 전에 확인해 주세요','<p>시안에 넣어 둔 예시가 아직 남아 있어요. 내 것으로 바꾸고 공개하는 게 좋아요.</p><div class="leftList">'+left.map(l=>'<button type="button" data-fix="'+esc(l[0])+'"><b>'+l[1]+'</b>고치러 가기</button>').join('')+'</div><button type="button" class="btn ghost wide" id="passOn">그대로 공개하기</button>')
 $('dialogContent').querySelectorAll('[data-fix]').forEach(b=>b.onclick=()=>{$('modal').close();select(b.dataset.fix)})
 $('passOn').onclick=()=>{passed=key;$('modal').close();X.publish()}
 return true
}
function ready(fresh){
 if(!fresh&&pick)close()
 // 대시보드로 바로 들어온 사람은 편집기로 넘기지 않는다
 const first=()=>{if(!dash.hidden)return;removeEventListener('hashchange',first);tool(small.matches?'':'add')}
 addEventListener('hashchange',first);first()
 status(true)
 if(fresh&&empty()&&dash.hidden&&!X.entered&&!$('modal').open){
  // 메인의 gujo.me/아이디 칸에서 적어 온 주소를 공개 단계의 주소 칸에 미리 넣는다(?at=)
  const at=(new URLSearchParams(location.search).get('at')||'').normalize('NFC').toLowerCase()
  if(!$('handle').value&&/^[a-z0-9가-힣][a-z0-9가-힣_-]{1,19}$/.test(at)){$('handle').value=at;$('handle').oninput()}
  start()
 }
}

setTimeout(()=>{if(body.dataset.tool===undefined&&dash.hidden)tool(small.matches?'':'add')},3500)
window.GP_ME_READY=true
return {typing:()=>!!typing,full,sync,panel,deck,title,palette,preview,guest,inbox,card:letter,open,start,ready,guard,needPlan,empty}
}
