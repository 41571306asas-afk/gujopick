function design(o){
 const type=o.industry||'',name=esc(o.shop)
 const [a,b,features]=/카페|베이커리|디저트/.test(type)?['cafe-space-7hs6xd2a','cafe-latte-w2q1c3r3',['대표 메뉴','공간 소개','오시는 길']]:
 /필라테스|헬스|운동/.test(type)?['pilates-main-h7pve6ta','pilates-duet-v8f2xxxh',['프로그램','강사진','체험 예약']]:
 /식당|한식|음식/.test(type)?['rest-main-0h76fjj8','rest-bibimbap-c2w2msma',['메뉴','매장 안내','단체 예약']]:
 /미용|헤어/.test(type)?['hair-main-f5w61w1r','hair-main-f5w61w1r',['스타일','디자이너','방문 예약']]:
 ['company-hero-9459z6v8','company-space-9wryx396',['서비스','회사 소개','문의하기']]
 return '<div class="draftGrid">'+o.drafts.map((d,i)=>{
 const img='<img alt="" src="/assets/'+(i?b:a)+'.jpg" style="width:100%;height:155px;object-fit:cover;border-radius:12px;margin:12px 0">'
 const nav=features.map(t=>'<small>'+t+'</small>').join('')
 return '<article class="draft '+d.layout+'"><small>시안 '+(i+1)+' · '+(i?'문의 중심':'소개 중심')+'</small>'+(i?'':img)+'<h2>'+name+'</h2><p>'+esc(d.caption)+'</p><b>'+esc(d.action)+'</b>'+(i?img:'')+'<div style="display:flex;justify-content:space-between;gap:6px;margin-top:14px">'+nav+'</div></article>'
 }).join('')+'</div><p class="muted">구성 검토용 시안입니다. 사진은 예시이며 신청 자료로 교체됩니다.</p>'
}
