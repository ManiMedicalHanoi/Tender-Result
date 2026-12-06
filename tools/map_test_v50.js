/* Kiểm thử Tender Map v49 (04/12/2026): trang Hoạt động Sales ▸ "Top khách 5 sao · quy mô thị trường"
   (xếp theo giá trị thị trường / năm, SL từng nhóm SP, hãng đang giữ, phần MANI, lần gặp gần nhất, % giá trị đã chăm sóc).
   Chạy:  python3 -m http.server 8771 (ở gốc repo)  rồi  NODE_PATH=$(npm root -g) node tools/map_test_v50.js [thư mục ảnh] */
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
  await ctx.addInitScript(() => { try { localStorage.setItem('tm_tour_v1', '1'); } catch (e) {} });
  const page = await ctx.newPage(), errs = [];
  await page.addInitScript(() => { try { if (!sessionStorage.getItem('tm_dtab')) sessionStorage.setItem('tm_dtab', 'goi'); window.__dtabKeep = 1; } catch (e) {} });   /* v58: app luôn mở tab Tiến trình khi chọn bệnh viện — bài kiểm cũ giữ tab đã chọn */   /* v56: tab mặc định Tiến trình — bài kiểm cũ xem tab Gói thầu */
  page.on('pageerror', e => errs.push(e.message));
  const m = await mock.install(page, {});
  await page.addInitScript(o => { try { localStorage.setItem('mmh_tk', JSON.stringify({ tk: o.tk, exp: Date.now() + 864e5, user: { pic: 'Giang', email: 'mmh.product@manimedicalhanoi.com' } })); } catch (e) {} }, { tk: m.db.tk });
  await page.goto(BASE + '/map/index.html');
  await page.waitForFunction(() => window.WINMAP && WINMAP.pkgs().length > 0 && document.getElementById('load').style.display === 'none', null, { timeout: 20000 });
  await page.click('#v43-btn');
  await page.waitForSelector('#v43p:not([hidden]) .v49 .v49tb tr.v49r', { timeout: 15000 });
  await page.waitForTimeout(1200);
  const read = () => page.evaluate(() => {
    const c = document.querySelector('#v43p .v49');
    return { head: c.querySelector('.v43ct').textContent, tabs: [...c.querySelectorAll('.v50tabs button')].map(x => x.textContent), sum: (c.querySelector('.v50sum') || {}).innerText || '',
      rows: [...c.querySelectorAll('tr.v49r')].map(r => [...r.cells].map(td => td.innerText.replace(/\n/g, ' · '))), w: document.documentElement.scrollWidth, vw: innerWidth };
  });
  const a = await read();
  console.log('    tabs: ' + a.tabs.join(' | ') + '\n    ' + a.sum); a.rows.forEach(r => console.log('    ' + r.join(' | ')));
  ok(/Khách hàng tiềm năng lớn nhất/i.test(a.head) && a.tabs.length >= 2 && a.rows.length >= 1, 'thẻ Khách hàng tiềm năng lớn nhất: tab nhóm SP + bảng');
  ok(/bệnh viện mua khoảng [\d.]+ (cái|sợi)/.test(a.sum) && /Sales đã gặp \d+ bệnh viện/.test(a.sum), 'câu tóm tắt dễ hiểu');
  ok(!/lũy kế|thị trường \/ năm|Giá trị/i.test(JSON.stringify(a)), 'không còn giá trị / lũy kế');
  ok(a.w <= a.vw + 1, 'không tràn ngang trang');
  if (mobile) { await page.evaluate(() => document.querySelector('#v43p .v49').scrollIntoView()); await page.screenshot({ path: path.join(OUT, 'v50_mobile.png') }); }
  else await page.locator('#v43p .v49').screenshot({ path: path.join(OUT, 'v50_top.png') });
  await page.click('#v43p .v50tabs button:not(.on)'); await page.waitForTimeout(200);
  const b2 = await read(); ok(b2.tabs.join() === a.tabs.join() && b2.rows.join() !== a.rows.join(), 'đổi nhóm SP ⇒ danh sách khác: ' + b2.rows.map(r => r[1]).join(', '));
  await page.click('#v43p [data-v43top="4"]'); await page.waitForTimeout(200);
  const c4 = await read(); ok(/4 sao/.test(c4.head + JSON.stringify(c4)), 'khách 4 sao: ' + c4.rows.map(r => r[1]).join(', '));
  if (!mobile) await page.locator('#v43p .v49').screenshot({ path: path.join(OUT, 'v50_top4.png') });
  await page.click('#v43p [data-v43top="5"]'); await page.waitForTimeout(200);
  await page.click('#v43p .v49 tr.v49r'); await page.waitForTimeout(800);
  ok(await page.$eval('#v43p', e => e.hidden), 'bấm 1 dòng ⇒ mở chi tiết bệnh viện');
  ok(!errs.length, 'không lỗi JS' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await ctx.close();
}
(async () => {
  const b = await chromium.launch();
  await run(b, false); await run(b, true);
  await b.close();
  console.log(fails ? fails + ' lỗi' : 'Tất cả đạt');
  process.exit(fails ? 1 : 0);
})();
