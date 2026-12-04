// 只快取外殼（圖示、頁面），資料一律即時從 app 讀取
const C = 'bbm-shell-v6', FILES = ['./', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});

// 收到推播：去 app 拿這則通知的內容，再顯示出來（一定要顯示，iPhone 才不會關掉推播權限）
self.addEventListener('push', e => {
  e.waitUntil((async () => {
    let n = null;
    try {
      const c = await caches.open('bbm-meta'), id = await (await c.match('/sub')).text(), app = await (await c.match('/app')).text();
      const r = await fetch(app + '?notif=' + encodeURIComponent(id), { cache: 'no-store' });
      n = (await r.json()).n;
    } catch (x) {}
    await self.registration.showNotification(n ? n.t : 'BBM羽球社', {
      body: n ? n.b : '有新通知，點開看看', icon: 'icon-192.png', badge: 'icon-192.png',
      tag: n ? 'bbm-' + n.ts : 'bbm', data: { u: (n && n.u) || './' }
    });
  })());
});
// 點通知：打開 BBM
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => {
    for (const w of ws) if ('focus' in w) return w.focus();
    return clients.openWindow('./');
  }));
});
