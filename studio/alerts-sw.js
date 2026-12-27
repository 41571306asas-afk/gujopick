self.addEventListener('push',e=>e.waitUntil(self.registration.showNotification('구조픽',{body:'새 진행 내역이 있습니다. 로그인 후 확인해 주세요.',tag:'gp-updates'})))
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.openWindow('/projects.html'))})
