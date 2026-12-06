/* Kiểm thử v47b (05/12/2026): nút "Theo dõi cả tỉnh" hiện ở mọi chế độ khi chọn 1 tỉnh ⇒ wWatch {prov}.
   Chạy: python3 -m http.server 8771 (gốc repo) rồi NODE_PATH=$(npm root -g) node tools/map_test_v47b.js [thư mục ảnh] */
const { chromium, devices } = require('playwright');
const path = require('path'), fs = require('fs');
const mock = require('./map_mock');
const BASE = process.env.BASE || 'http://localhost:8771', OUT = process.argv[2] || path.join(__dirname, '.shots');
fs.mkdirSync(OUT, { recursive: true });
let fails = 0; const ok = (c, m) => { console.log((c ? '✅ ' : '❌ ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext(Object.assign({ serviceWorkers: 'block' }, devices['Pixel 7']));
  await ctx.addInitScript(() => { try { localStorage.setItem('tm_tour_v1', '1'); localStorage.setItem('tm_view', 'fu'); } catch (e) {} });
  const page = await ctx.newPage(), errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.addInitScript(() => { try { if (!sessionStorage.getItem('tm_dtab')) sessionStorage.setItem('tm_dtab', 'goi'); window.__dtabKeep = 1; } catch (e) {} });   /* v58: app luôn mở tab Tiến trình khi chọn bệnh viện — bài kiểm cũ giữ tab đã chọn */   /* v56: tab mặc định Tiến trình — bài kiểm cũ xem tab Gói thầu */
  const m = await mock.install(page, {});
  m.db.pkMe = null;
  await page.addInitScript(o => { localStorage.setItem('mmh_tk', JSON.stringify({ tk: o.tk, exp: Date.now() + 864e5, user: { pic: 'Giang', email: 'mmh.product@manimedicalhanoi.com' } })); }, { tk: m.db.tk });
  await page.goto(BASE + '/map/index.html');
  await page.waitForFunction(() => window.WINMAP && WINMAP.pkgs().length > 0 && document.getElementById('load').style.display === 'none', null, { timeout: 20000 });
  for (const v of ['fu', 'win', 'act']) {
    await page.evaluate(v => { WINMAP.setF({ view: v }); WINMAP.select(WINMAP.provIx('Thanh Hóa')); }, v);
    await page.waitForSelector('#sb .pkwb [data-pkw]', { timeout: 8000 }).catch(() => {});
    const t = await page.evaluate(() => (document.querySelector('#sb .pkwb') || {}).innerText || '');
    ok(/Theo dõi cả tỉnh Thanh Hóa/.test(t), 'chế độ ' + v + ': có nút Theo dõi cả tỉnh');
    if (v === 'fu') await page.screenshot({ path: path.join(OUT, 'v47b_fu.png') });
  }
  await page.click('#sb .pkwb [data-pkw="1"]');
  await page.waitForFunction(() => /Đang theo dõi cả tỉnh/.test((document.querySelector('#sb .pkwb') || {}).innerText || ''), null, { timeout: 8000 }).catch(() => {});
  const c = m.db.watchCalls.filter(x => x.prov);
  ok(c.length && c[c.length - 1].prov === 'Thanh Hóa' && c[c.length - 1].on === '1', 'bấm ⇒ wWatch prov=Thanh Hóa');
  ok(/Đang theo dõi cả tỉnh Thanh Hóa/.test(await page.evaluate(() => (document.querySelector('#sb .pkwb') || {}).innerText || '')), 'hiện trạng thái Đang theo dõi');
  ok(!errs.length, 'không lỗi JS' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close(); console.log(fails ? fails + ' lỗi' : 'Tất cả đạt'); process.exit(fails ? 1 : 0);
})();
