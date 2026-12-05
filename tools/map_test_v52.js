/* Kiểm thử Tender Map v52 (05/12/2026): trang Hoạt động Sales — thẻ "Gói thầu theo giai đoạn" (kế hoạch · mời thầu · mở thầu · kết quả, bấm xem danh sách),
   doanh số có thêm tầng "Thị trường còn lại" (dung lượng 1 năm − 4 tầng) + dòng "7 ngày qua Sales cập nhật kỳ vọng".
   Chạy:  python3 -m http.server 8771 (ở gốc repo)  rồi  NODE_PATH=$(npm root -g) node tools/map_test_v52.js [thư mục ảnh] */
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
  page.on('pageerror', e => errs.push(e.message));
  const m = await mock.install(page, {});
  await page.addInitScript(o => { try { localStorage.setItem('mmh_tk', JSON.stringify({ tk: o.tk, exp: Date.now() + 864e5, user: { pic: 'Giang', email: 'mmh.product@manimedicalhanoi.com' } })); } catch (e) {} }, { tk: m.db.tk });
  await page.goto(BASE + '/map/index.html');
  await page.waitForFunction(() => window.WINMAP && WINMAP.pkgs().length > 0 && document.getElementById('load').style.display === 'none', null, { timeout: 20000 });
  await page.click('#v43-btn');
  await page.waitForSelector('#v43p .v52st button', { timeout: 15000 });
  const st = await page.$$eval('#v43p .v52st button', L => L.map(x => x.innerText.replace(/\n/g, ' ')));
  console.log('    ' + st.join(' | '));
  ok(st.length === 4 && /^1\s*7\s*Kế hoạch/.test(st[0]) && /12\s*Đã có kết quả/.test(st[3]) && /MANI \/ NPP trúng 5/.test(st[3]), '4 ô giai đoạn, cả nhóm: 7 · 5 · 3 · 12');
  const rev = await page.$eval('#v43p .v43rt', e => e.innerText.replace(/\n/g, ' '));
  ok(/Thị trường còn lại/.test(rev), 'doanh số có tầng Thị trường còn lại — ' + rev.slice(0, 220));
  const wk = await page.$eval('#v43p .v52wk', e => e.innerText.replace(/\n/g, ' ')).catch(() => '');
  ok(/7 ngày qua: Sales cập nhật 4 dòng kỳ vọng ở 3 bệnh viện/.test(wk) && /Dao nhãn khoa 600 cái/.test(wk), 'dòng 7 ngày qua: ' + wk);
  if (!mobile) await page.locator('#v43p .v43grid > div > .v43card').first().screenshot({ path: path.join(OUT, 'v52_rev.png') }), await page.locator('#v43p .v52').screenshot({ path: path.join(OUT, 'v52_stages.png') });
  else await page.screenshot({ path: path.join(OUT, 'v52_mobile.png') });
  /* chọn 1 Sales ⇒ số theo PIC */
  if (!mobile) {
    await page.click('#v43p [data-v43pic="Viet Ha"]'); await page.waitForTimeout(200);
    const s2 = await page.$$eval('#v43p .v52st b', L => L.map(x => x.textContent));
    ok(s2.join(',') === '4,3,2,7', 'Viet Ha: 4 · 3 · 2 · 7 (' + s2.join(',') + ')');
    const wk2 = await page.$eval('#v43p .v52wk', e => e.innerText.replace(/\n/g, ' ')).catch(() => '');
    ok(/Viet Ha cập nhật 2 dòng/.test(wk2), 'dòng 7 ngày qua theo PIC: ' + wk2);
    await page.click('#v43p [data-v52st="kq"]'); await page.waitForTimeout(200);
    const li = await page.$$eval('#v43p .v43list .v43r', L => L.map(x => x.innerText.replace(/\n/g, ' · ')));
    ok(li.length === 6 && li.every(t => /MANI \/ NPP trúng/.test(t)), 'bấm Đã có kết quả ⇒ danh sách gói của Viet Ha (' + li.length + '): ' + (li[0] || ''));
    const href = await page.$eval('#v43p .v43list a.v43r', a => a.getAttribute('href'));
    ok(/^\?v=pk&pk=IB/.test(href), 'mỗi gói mở thẳng trang Gói thầu: ' + href);
    await page.locator('#v43p .v43pb').screenshot({ path: path.join(OUT, 'v52_list.png') });
    await page.click('#v43p [data-v43back]'); await page.waitForSelector('#v43p .v52st');
    ok(true, 'Quay lại về trang Hoạt động Sales');
  }
  ok(!errs.length, 'không lỗi JS' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await ctx.close();
}
(async () => { const b = await chromium.launch(); await run(b, false); await run(b, true); await b.close(); console.log(fails ? fails + ' lỗi' : 'Tất cả đạt'); process.exit(fails ? 1 : 0); })();
