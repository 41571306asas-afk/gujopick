export const topics=[
 ['홈페이지 제작','homepage-laptop','노트북에 띄운 홈페이지 시안','/maker.html#/new','홈페이지 만들어 보기'],
 ['네이버 플레이스','cafe-main','카페 매장 전경','/services/place-setup','플레이스 세팅 살펴보기'],
 ['인스타그램','insta-cake','케이크를 담은 피드 사진','/services/reels','릴스 제작 살펴보기'],
 ['광고 마케팅','company-detail','브랜드 소개 이미지','/landing-page-design','랜딩페이지 제작 보기'],
 ['디자인','logo-sketch','로고 스케치','/services/logo','로고 제작 살펴보기'],
 ['창업·자영업','bakery-space','베이커리 내부','/services/store-setup','입점 준비 알아보기'],
 ['업종별 마케팅','pilates-main','필라테스 스튜디오','/examples','업종별 견본 보기'],
 ['AI 활용','company-dev','디지털 작업 환경','/menu-photo','메뉴 사진 도구 보기'],
 ['구조픽 ME','brand-card-blue','블루 명함 디자인','/me','구조픽 ME 시작하기'],
 ['정부지원사업','company-space','업무 공간','/pricing','제작비 확인하기']
]
export const norm=s=>s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')
export const slugOK=s=>typeof s==='string'&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s)&&s.length<=34
export function valid(t){
 const str=x=>typeof x==='string'&&x.trim().length>0&&x.length<=1800
 const pairs=(p,n)=>Array.isArray(p)&&p.length>=n&&p.every(x=>Array.isArray(x)&&x.length===2&&x.every(str))
 if(!slugOK(t.slug)||!str(t.title)||!str(t.summary)||!Number.isInteger(t.topic)||!topics[t.topic]||!pairs(t.sections,3)||!pairs(t.faq,1)||!pairs(t.sources,1)||!/^\d{4}-\d\d-\d\d$/.test(t.date)||new Date(t.date).toISOString().slice(0,10)!==t.date)throw Error('가이드 필수 항목 확인: '+t.slug)
 for(const [,u] of t.sources)if(!/^\/[a-z][a-z0-9/-]*$/.test(u)&&(!/^https:\/\//.test(u)||new URL(u).username||new URL(u).password))throw Error('출처 주소 확인')
 return t
}
