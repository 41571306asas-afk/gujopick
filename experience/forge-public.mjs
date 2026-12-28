// 포지 공개 페이지에서만 시공 사례와 고객 후기 구역을 뺀다. 원본 forge13.html 은 고객 편집 견본이 함께 쓰므로 고치지 않는다.
// 실제 시공 사진과 후기를 받으면 build.mjs 의 forgePublic 호출만 지우면 된다.
export function forgePublic(html){
 const swap=(from,to)=>{if(html.split(from).length!==2)throw Error('포지 공개 페이지: 바꿀 자리를 찾지 못했습니다: '+from.slice(0,40));html=html.replace(from,()=>to)}
 const cut=(start,end,to='')=>{const a=html.indexOf(start),b=html.indexOf(end,a);if(a<0||b<0)throw Error('포지 공개 페이지: 구역을 찾지 못했습니다: '+start);html=html.slice(0,a)+to+html.slice(b)}
 cut('<section id="cases">','<section id="quote">')
 cut('<section id="reviews">','<section id="studio">')
 swap('<a href="#cases">시공 사례</a>','')
 cut('const cases=[','function times(){',"colors.push('유광 블랙');color.add(new Option('유광 블랙'))\n")
 for(const [from,to] of [['07 / ESTIMATE','06 / ESTIMATE'],['09 / THE STUDIO','07 / THE STUDIO'],['10 / FAQ','08 / FAQ'],['11 / BOOKING','09 / BOOKING'],['12 / FIND US','10 / FIND US']])swap(from,to)
 if(/caseView|reviewText|#cards|가상 고객 후기|AI로 제작한/.test(html.replace(/<style>[\s\S]*?<\/style>/g,'')))throw Error('포지 공개 페이지: 뺀 구역의 흔적이 남았습니다')
 return html
}
