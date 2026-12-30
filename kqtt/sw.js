/* Tender Result — service worker (cài app + mở nhanh). Tệp có ?v= lấy bản lưu trước; trang lấy mạng trước (quá 3 giây ⇒ bản lưu).
   Dữ liệu Apps Script (khác tên miền) KHÔNG qua đây — app tự nhớ bản đọc gần nhất (IndexedDB mmh_kqtt).
   Phát hành bản mới: tăng ?v= trong index.html + V dưới đây. Gỡ khẩn cấp: thay cả file bằng
   self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil(self.registration.unregister())); */
const V = 'tr-kqtt-v66';
const CORE = ['./', './index.html', '../i18n/lang.js?v=1', '../map/terr.js?v=1', './core.js?v=26', './app.js?v=56', './spec.js?v=19', './td.js?v=5', './moi/moi.js?v=11', './moi/them.js?v=11', './moi/follow.js?v=11', './moi/moi.css?v=11', './moi/xl.js?v=11', './moi/xuat.js?v=11', './moi/mani.png', './vn-geo.js?v=1', './manifest.webmanifest', './icons/icon-192.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).catch(() => {})); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
const put = (req, r) => { if (r && r.ok) { const cp = r.clone(); caches.open(V).then(c => c.put(req, cp)); } return r; };
self.addEventListener('fetch', e => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== location.origin) return;
  if (u.search.includes('v=') || /\.(png|svg|webmanifest)$/.test(u.pathname) || /\/kqtt\/(td|moi)\//.test(u.pathname)) { e.respondWith(caches.match(req).then(c => c || fetch(req).then(r => put(req, r)))); return; }
  e.respondWith(new Promise(ok => { let done = false; const t = setTimeout(() => caches.match(req).then(c => { if (c && !done) { done = true; ok(c); } }), 3000);
    fetch(req).then(r => { clearTimeout(t); put(req, r); if (!done) { done = true; ok(r); } }, () => caches.match(req).then(c => { if (!done) { done = true; ok(c || Response.error()); } })); }));
});
