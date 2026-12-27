const {profile:gpCompany,images:gpPics,trial:gpTrial}=JSON.parse(document.querySelector('#gp-payload').textContent)
const gpDesign=Ce.find(v=>v.id===gpCompany.template)
const gpMobile=/휴대폰|스마트폰|중고폰|핸드폰|아이폰/.test(gpCompany.industry)
const gpAction=gpCompany.action?gpCompany.action:gpMobile?'중고폰 매입 상담':/구매|판매|쇼핑/.test(gpCompany.industry)?'구매 문의':/예약|미용|뷰티|숙박|식당|네일/.test(gpCompany.industry)?'예약 문의':'상담 문의'
const gpCollection=gpMobile?'취급 기종':gpCompany.industry+' 안내'
const gpLegal='대표 '+gpCompany.representative+' · 사업자등록번호 '+gpCompany.registration+(gpCompany.email?' · '+gpCompany.email:'')
const gpTel='tel:'+gpCompany.phone.replace(/\D/g,'')
const gpMap=gpCompany.place||(gpCompany.address?'https://map.naver.com/p/search/'+encodeURIComponent(gpCompany.address):'')
function gpCall(){location.href=gpTel}
function gpSecond(){location.href=gpCompany.kakao||gpMap||gpCompany.instagram||gpTel}
function gpTop(){return s('div',{className:'fixed inset-x-0 top-0 z-50 bg-white text-neutral-900 flex items-center justify-between gap-3 px-5',style:{height:56},children:[
 gpPics.logo?s('img',{src:gpPics.logo,alt:gpCompany.shop,style:{maxWidth:125,height:44,objectFit:'contain'}}):s('b',{children:gpCompany.shop}),
 s('a',{href:gpTel,children:gpTrial?'구조픽 · 무료 체험':gpCompany.phone})]})}
function gpSocial(){
 const links=[[gpTel,gpCompany.phone],[gpMap,'오시는 길'],[gpCompany.kakao,'카카오톡'],[gpCompany.instagram,'인스타그램']]
 return s('section',{className:'bg-[#10151d] text-white',children:c('div',{className:'mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-5 px-4 py-10 sm:px-6',children:[s('h2',{className:'text-2xl font-extrabold',children:gpCompany.shop}),...links.filter(([url])=>url).map(([href,label])=>s('a',{href,rel:'noreferrer',className:'rounded-full bg-white px-6 py-3.5 font-extrabold text-[#10151d]',children:label},href))]})})
}
const gpPhotos=['cover','second','third','fourth','fifth'].map(k=>gpPics[k]).filter(Boolean)
const gpPhoto=j=>gpPhotos[j%gpPhotos.length]||gpPics.logo||'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="900" height="700"><rect width="100%" height="100%" fill="'+gpDesign.accent+'"/></svg>')
const gpLines=txt=>txt.split('\n').filter(v=>v.trim()).map(line=>line.split('|').map(v=>v.trim()))
const gpOffers=gpLines(gpCompany.items||gpCompany.industry).map(([name,price,desc,group,...details],i)=>({details,name,price:price||'문의',desc:desc||'',photo:gpPhoto(i),photoAlt:name,alt:name,group:group||gpCompany.industry}))
function gpInspection(v){
 const scores=(v.details[3]||'').split(',')
 return ['엔진','미션','하체','외관','실내'].flatMap((label,i)=>/^([0-9]{1,2}|100)$/.test(scores[i]?.trim())?[{label,score:Number(scores[i])}]:[])
}
function gpPrice(item,count){
 const m=item.price.replace(/[,\s]/g,'').match(/^(\d{1,10})(만)?원?$/)
 if(!m)return item.price
 const price=Number(m[1])*(m[2]?10000:1)
 return Math.round(count>=36?price/count:price*count).toLocaleString('ko-KR')+'원'
}
const gpStaff=gpLines(gpCompany.team||gpCompany.representative+'|대표|'+gpCompany.phone).map(([name,role,desc],i)=>({name,role,desc,photo:gpPics['staff'+(i+1)]||gpPics.logo||gpPhoto(i),alt:name}))
const gpSteps=(gpMobile?[['기종 확인','모델명과 저장 용량을 알려주세요.'],['상태 확인','화면과 본체 상태, 수리 이력을 알려주세요.'],['매입 상담','가격과 거래 방법을 문의하세요.']]:[['항목 선택',gpCollection],['문의',gpCompany.phone],['이용 안내',gpCompany.hours||gpCompany.shop]]).map(([title,desc])=>({title,desc}))
const gpInfo=gpSteps.map(v=>({tag:v.title,text:v.desc,who:v.title}))
const gpCounts=[{to:gpOffers.length,label:"항목",suffix:""},{to:gpStaff.length,label:"담당자",suffix:"명"}]
const gpSample={...gpDesign,cardAction:gpAction,name:gpCompany.shop,category:gpCompany.industry,headline:gpCompany.tagline||gpCompany.shop,sub:gpCompany.intro||(gpCompany.tagline?gpCompany.shop:gpCompany.industry),about:gpCompany.intro||gpCompany.industry,aboutTitle:gpCompany.shop,
 photo:gpPhoto(0),detailPhoto:gpPhoto(1),spacePhoto:gpPics.space||gpPhoto(2),photoAlt:gpCompany.shop,spaceAlt:gpCompany.shop,detailAlt:gpCompany.industry,menu:gpCompany.template==="car"?gpOffers.map(v=>({...v,meta:[v.details[0]||'—',v.details[1]||'—',v.details[2]||'—'],detail:v.desc})):gpOffers,
 menuTitle:gpMobile?'중고폰 매입 안내':gpCompany.industry+' · 가격 안내',menuSub:gpMobile?'기종과 용량, 기기 상태에 따라 매입 금액이 달라질 수 있습니다.':gpCompany.tagline||gpCompany.industry,
 gallery:Array.from({length:Math.max(gpOffers.length,gpPhotos.length)},(_,i)=>gpOffers[i]||{name:gpCompany.industry,alt:gpCompany.industry,photo:gpPhoto(i)}),
 team:gpStaff,features:[{title:'문의',desc:gpCompany.phone},{title:'영업시간',desc:gpCompany.hours||'전화 문의'},{title:'위치',desc:gpCompany.address||'전화 문의'}],
 address:gpCompany.address||'문의',hours:gpCompany.hours||'문의',closed:gpCompany.closed||'문의',cta:gpAction,quote:{eyebrow:gpCompany.shop,title:gpAction,desc:gpCompany.hours||gpCompany.phone,cta:'전화 문의',subCta:gpCompany.kakao?'카카오톡':gpMap?'오시는 길':gpCompany.instagram?'인스타그램':'전화 문의',steps:gpSteps}}
Qd(document.querySelector('[data-generated-space-root]')).render(s(yR,{sample:gpSample,onBack:()=>scrollTo(0,0),onApply:gpCall}))
