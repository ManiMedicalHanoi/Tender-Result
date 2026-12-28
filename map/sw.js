/* Tender Map — service worker (cài app + mở nhanh + mở được khi mất mạng).
   11/11/2026 (v23, người dùng: mở app tải lâu): tệp có số phiên bản (?v=…) KHÔNG đổi nội dung theo số ⇒ lấy BẢN LƯU TRÊN MÁY ngay
   (không chờ mạng); trang index.html: mạng trước, quá 2,5 giây hoặc mất mạng ⇒ bản lưu (tải mới vẫn chạy nền cho lần sau).
   Ảnh biểu tượng: bản lưu trước rồi tải mới. Dữ liệu Apps Script (khác tên miền) KHÔNG qua đây — trang tự nhớ bản đọc gần nhất (IndexedDB).
   Phát hành bản mới = tăng ?v= trong index.html (+ CORE dưới đây) và V. Trang tự kiểm tra bản mới (app.js ▸ khối v60) ⇒ hiện "Có bản mới · Tải lại". Gỡ khẩn cấp: thay toàn bộ file bằng
   self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil(self.registration.unregister())); */
const V = 'tr-map-v96';
const CORE = ['./', './index.html', './app.css?v=66', '../i18n/lang.js?v=1', './app.js?v=96', './v71.css?v=90', './vn-geo.js?v=63', './vn-dist.js?v=63', './products.js?v=63', './csyt.js?v=63', './codes.js?v=63', './terr.js?v=1', './v43.css?v=70', './tr.css?v=64', './v66.css?v=69', './manifest.webmanifest', './app/icon-192.png'];
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).catch(() => {}));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
function put(req, r) { if (r && r.ok) { const cp = r.clone(); caches.open(V).then(c => c.put(req, cp)); } return r; }
self.addEventListener('fetch', e => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== location.origin) return;
  /* tệp có số phiên bản: bản lưu trước (không đổi theo số) */
  if (u.searchParams.has('v') && /\.(js|css)$/.test(u.pathname)) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => put(req, r))));
    return;
  }
  if (/\.(png|svg|ico)$/.test(u.pathname)) {
    e.respondWith(caches.match(req).then(hit => {
      const net = fetch(req).then(r => put(req, r)).catch(() => hit);
      return hit || net;
    }));
    return;
  }
  /* trang (index.html …): mạng trước, chờ tối đa 2,5 giây rồi dùng bản lưu; mạng về sau vẫn cập nhật bản lưu cho lần mở tới.
     v60 (07/12/2026, người dùng: "ấn refresh là phải thấy thay đổi ngay"): luôn hỏi lại máy chủ (cache:'no-cache' — bỏ qua bộ nhớ đệm 10 phút
     của trình duyệt cho GitHub Pages, máy chủ trả 304 rất nhanh nếu không đổi); người dùng BẤM TẢI LẠI ⇒ chờ mạng tới khi xong, chỉ dùng bản lưu khi mất mạng. */
  const reload = req.mode === 'navigate' && (req.cache === 'reload' || req.cache === 'no-cache');
  const net = fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }).then(r => put(req, r));
  if (reload) {
    e.respondWith(net.catch(() => caches.match(req, { ignoreSearch: true }).then(hit => hit || caches.match('./index.html')).then(hit => hit || Response.error())));
    return;
  }
  e.respondWith(new Promise(res => {
    let done = false;
    const fallback = () => caches.match(req, { ignoreSearch: true }).then(hit => hit || caches.match('./index.html'));
    const t = setTimeout(() => fallback().then(hit => { if (hit && !done) { done = true; res(hit); } }), 2500);
    net.then(r => { if (!done) { done = true; clearTimeout(t); res(r); } })
       .catch(() => fallback().then(hit => { if (!done) { done = true; clearTimeout(t); res(hit || Response.error()); } }));
  }));
  e.waitUntil(net.catch(() => {}));
});

/* 03/12/2026 — thông báo đẩy tin thầu (Training Hub RH_TenderPush.gs ⇒ workflow rh-push.yml): hiện ra màn hình; bấm ⇒ mở đúng gói / hồ sơ */
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { title: 'Tender Map', body: e.data ? e.data.text() : '' }; }
  const title = d.title || 'Tender Map · tin thầu mới';
  e.waitUntil(self.registration.showNotification(title, { body: d.body || '', tag: d.tag || 'mmh-tender', renotify: true,
    icon: './app/icon-192.png', badge: './app/icon-192.png', data: { url: d.url || './?nt=1' } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './?nt=1', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(L => {
    const same = url.indexOf(self.registration.scope) === 0;
    for (const c of L) if (same && c.url.indexOf(self.registration.scope) === 0 && 'focus' in c) { c.navigate(url).catch(() => {}); return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
