if(window.top===window){
 const link=document.createElement('a')
 link.textContent='테스트 전용 · 신청 내역과 시안 보기'
 link.href='/menu-photo#/my'
 link.style='position:fixed;bottom:6px;left:6px;font-size:12px;background:#e5efff;color:#174f9a;border-radius:16px;padding:6px 10px;z-index:100'
 document.body.append(link)
}
