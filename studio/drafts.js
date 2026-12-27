function design(o){
 const name=esc(o.shop)
 const [,a,b,,...features]=styleFor(o)
 return '<div class="draftGrid">'+o.drafts.map((d,i)=>{
 const img='<img alt="" src="/assets/'+(i?b:a)+'.jpg" style="width:100%;height:155px;object-fit:cover;border-radius:12px;margin:12px 0">'
 const nav=features.map(t=>'<small>'+t+'</small>').join('')
 return '<article class="draft '+d.layout+'"><small>시안 '+(i+1)+' · '+(i?'문의 중심':'소개 중심')+'</small>'+(i?'':img)+'<h2>'+name+'</h2><p>'+esc(d.caption)+'</p><b>'+esc(d.action)+'</b>'+(i?img:'')+'<div style="display:flex;justify-content:space-between;gap:6px;margin-top:14px">'+nav+'</div><button class="btn" style="margin-top:16px" onclick="openDesign(\''+o.receipt+'\','+i+')">크게 보기 · 편집</button></article>'
 }).join('')+'</div><p class="muted">구성 검토용 시안입니다. 사진은 예시이며 신청 자료로 교체됩니다.</p>'
}
