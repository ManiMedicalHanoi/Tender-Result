/* Kiểm thử Tender Map v51 (04/12/2026): mỗi gói 1 khung, 4 tab theo tiến độ (Kế hoạch · Mời thầu · Mở thầu · Kết quả),
   mặc định tab bước mới nhất, tab chưa tới bị khoá; mở thầu ⇒ doanh số dự kiến, kết quả ⇒ doanh số chắc chắn.
   Chạy:  python3 -m http.server 8771 (ở gốc repo)  rồi  NODE_PATH=$(npm root -g) node tools/map_test_v51.js [thư mục ảnh] */
const { chromium, devices } = require('playwright');
const path = require('path'), fs = require('fs');
const mock = require('./map_mock');
const BASE = process.env.BASE || 'http://localhost:8771';
const OUT = process.argv[2] || path.join(__dirname, '.shots');
fs.mkdirSync(OUT, { recursive: true });
let fails = 0;
const ok = (c, m) => { console.log((c ? '✅ ' : '❌ ') + m); if (!c) fails++; };
async function run(b, mobile) {
  const ctx = await b.newContext(Object.assign({ serviceWorkers: 'block' }, mobile ? Object.assign({}, devices['Pixel 7'], { deviceScaleFactor: 2 }) : { viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 2 }));
  await ctx.addInitScript(() => { try { localStorage.setItem('tm_tour_v1', '1'); localStorage.setItem('tm_view', 'win'); } catch (e) {} });
  const page = await ctx.newPage(), errs = [];
  await page.addInitScript(() => { try { if (!sessionStorage.getItem('tm_dtab')) sessionStorage.setItem('tm_dtab', 'goi'); window.__dtabKeep = 1; } catch (e) {} });   /* v58: app luôn mở tab Tiến trình khi chọn bệnh viện — bài kiểm cũ giữ tab đã chọn */   /* v56: tab mặc định Tiến trình — bài kiểm cũ xem tab Gói thầu */
  page.on('pageerror', e => errs.push(e.message));
  const m = await mock.install(page, {});
  await page.addInitScript(o => { try { localStorage.setItem('mmh_tk', JSON.stringify({ tk: o.tk, exp: Date.now() + 864e5, user: { pic: 'Giang', email: 'mmh.product@manimedicalhanoi.com' } })); } catch (e) {} }, { tk: m.db.tk });
  await page.goto(BASE + '/map/index.html');
  await page.waitForFunction(() => window.WINMAP && WINMAP.pkgs().length > 0 && document.getElementById('load').style.display === 'none', null, { timeout: 20000 });
  await page.evaluate(() => WINMAP.select(WINMAP.provIx('Nghệ An'))); await page.waitForTimeout(400);
  await page.evaluate(() => WINMAP.hosp('Mắt Nghệ An'));
  await page.waitForSelector('#mscx .v51c', { timeout: 15000 });
  await page.waitForFunction(() => /hạng/.test((document.querySelector('#mscx') || {}).textContent || ''), null, { timeout: 8000 }).catch(() => {});
  const C = await page.evaluate(() => [...document.querySelectorAll('#mscx .v51c')].map(c => ({ b: c.dataset.b, tag: c.querySelector('.v47t .mt').textContent,
    tabs: [...c.querySelectorAll('.v51tabs button')].map(x => (x.classList.contains('on') ? '[' : '') + x.textContent + (x.disabled ? '×' : '') + (x.classList.contains('on') ? ']' : '')),
    pane: (c.querySelector('.v51pane.on') || {}).innerText || '' })));
  C.forEach(c => console.log('    ' + c.tag + ' ' + c.b + ' · ' + c.tabs.join(' ')));
  const kq = C.find(c => /^Kết quả/.test(c.tag)), mo = C.find(c => /Đã mở thầu/.test(c.tag)), kh = C.find(c => /Kế hoạch/.test(c.tag));
  ok(C.every(c => c.tabs.length === 4), 'mỗi gói 4 tab');
  ok(kq && /\[4Kết quả\]/.test(kq.tabs.join()) && !kq.tabs.some(t => /×/.test(t)), 'gói có kết quả: mở sẵn tab Kết quả, 4 tab đều bấm được');
  ok(kq && /Doanh số MMH/.test(kq.pane) && /chắc chắn/.test(kq.pane), 'tab Kết quả: doanh số chắc chắn — ' + (kq ? kq.pane.replace(/\n/g, ' · ').slice(0, 160) : ''));
  ok(mo && /\[3Mở thầu\]/.test(mo.tabs.join()) && /4Kết quả×/.test(mo.tabs.join()), 'gói đã mở thầu: tab Mở thầu, tab Kết quả khoá');
  ok(mo && /hạng 2\/4/.test(mo.pane) && /Doanh số dự kiến/.test(mo.pane), 'tab Mở thầu: hạng giá + doanh số dự kiến — ' + (mo ? mo.pane.replace(/\n/g, ' · ').slice(0, 200) : ''));
  ok(kh && /\[1Kế hoạch\]/.test(kh.tabs.join()) && /2Mời thầu×/.test(kh.tabs.join()), 'gói kế hoạch: chỉ tab Kế hoạch bấm được');
  /* bấm tab Mời thầu của gói đã mở thầu */
  await page.click(`#mscx .v51c[data-b="${mo.b}"] [data-v51tab$="|1"]`); await page.waitForTimeout(150);
  const p1 = await page.evaluate(b => document.querySelector(`#mscx .v51c[data-b="${b}"] .v51pane.on`).innerText, mo.b);
  ok(/Cấu hình|Mặt hàng MANI|MANI tham dự/.test(p1), 'bấm Mời thầu ⇒ xem HSMT: ' + p1.replace(/\n/g, ' · ').slice(0, 160));
  if (!mobile) await page.locator(`#mscx .v51c[data-b="${kq.b}"]`).screenshot({ path: path.join(OUT, 'v51_kq.png') }), await page.locator(`#mscx .v51c[data-b="${mo.b}"]`).screenshot({ path: path.join(OUT, 'v51_mo_tb.png') });
  else { await page.locator(`#mscx .v51c[data-b="${mo.b}"]`).scrollIntoViewIfNeeded(); await page.screenshot({ path: path.join(OUT, 'v51_mobile.png') }); }
  ok(!errs.length, 'không lỗi JS' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await ctx.close();
}
(async () => { const b = await chromium.launch(); await run(b, false); await run(b, true); await b.close(); console.log(fails ? fails + ' lỗi' : 'Tất cả đạt'); process.exit(fails ? 1 : 0); })();
