/* Kiểm thử Tender Map v49 (04/12/2026): trang Hoạt động Sales ▸ "Top khách 5 sao · quy mô thị trường"
   (xếp theo giá trị thị trường / năm, SL từng nhóm SP, hãng đang giữ, phần MANI, lần gặp gần nhất, % giá trị đã chăm sóc).
   Chạy:  python3 -m http.server 8771 (ở gốc repo)  rồi  NODE_PATH=$(npm root -g) node tools/map_test_v49.js [thư mục ảnh] */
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
  page.on('pageerror', e => errs.push(e.message));
  const m = await mock.install(page, {});
  await page.addInitScript(o => { try { localStorage.setItem('mmh_tk', JSON.stringify({ tk: o.tk, exp: Date.now() + 864e5, user: { pic: 'Giang', email: 'mmh.product@manimedicalhanoi.com' } })); } catch (e) {} }, { tk: m.db.tk });
  await page.goto(BASE + '/map/index.html');
  await page.waitForFunction(() => window.WINMAP && WINMAP.pkgs().length > 0 && document.getElementById('load').style.display === 'none', null, { timeout: 20000 });
  await page.click('#v43-btn');
  await page.waitForSelector('#v43p:not([hidden]) .v49 .v49tb tr.v49r', { timeout: 15000 });
  await page.waitForTimeout(1200);
  const a = await page.evaluate(() => {
    const c = document.querySelector('#v43p .v49');
    return { head: c.querySelector('.v43ct').textContent, sum: [...c.querySelectorAll('.v49sum>div')].map(x => x.innerText.replace(/\n/g, ' ')),
      rows: [...c.querySelectorAll('tr.v49r')].map(r => [...r.cells].map(td => td.innerText.replace(/\n/g, ' · '))), w: document.documentElement.scrollWidth, vw: innerWidth };
  });
  ok(/Top khách 5 sao/i.test(a.head) && a.rows.length >= 2, 'thẻ Top khách 5 sao: ' + a.rows.length + ' BV');
  a.rows.forEach(r => console.log('    ' + r.join(' | ')));
  console.log('    tổng: ' + a.sum.join(' || '));
  ok(/Bạch Mai/.test(a.rows[0][1]), 'xếp theo giá trị thị trường / năm (đầu: Bạch Mai)');
  ok(a.rows.some(r => /Dao \d/.test(r[2]) && /cái/.test(r[2])) && a.rows.some(r => /Chỉ khâu \d[\d.]* sợi/.test(r[2])), 'số lượng thị trường theo nhóm SP + đơn vị');
  ok(a.rows.every(r => /ngày|Chưa gặp/.test(r[a.rows[0].length - 1])), 'cột Chăm sóc: lần gặp gần nhất / chưa gặp');
  ok(a.sum.length === 3 && /% giá trị thị trường đã gặp/.test(a.sum[2]), 'dòng tổng: % giá trị thị trường đã chăm sóc');
  ok(a.w <= a.vw + 1, 'không tràn ngang trang');
  if (mobile) { await page.evaluate(() => document.querySelector('#v43p .v49').scrollIntoView()); await page.screenshot({ path: path.join(OUT, 'v49_mobile.png') }); }
  else await page.locator('#v43p .v49').screenshot({ path: path.join(OUT, 'v49_top5.png') });
  await page.click('#v43p [data-v43top="45"]'); await page.waitForTimeout(300);
  const n45 = await page.$$eval('#v43p .v49 tr.v49r', L => L.length);
  ok(n45 >= a.rows.length, '4–5 sao: ' + n45 + ' BV');
  await page.click('#v43p .v49 tr.v49r'); await page.waitForTimeout(800);
  ok(await page.$eval('#v43p', e => e.hidden), 'bấm 1 dòng ⇒ đóng trang, mở chi tiết bệnh viện');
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
