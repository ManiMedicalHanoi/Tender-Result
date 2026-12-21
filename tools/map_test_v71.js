/* Kiểm thử Tender Map v71 (22/12/2026, người dùng): Existing · Renew · New · Đang dự thầu (bảng bên + khối doanh số bên trái), hợp đồng hết hạn 12 tháng tới,
   nhúng trong Tender Result: 1 chế độ xem, chọn nhóm sản phẩm từ Tender Result (postMessage {tm:'prod'}), bỏ nút trùng. (Thay map_test_v66 / v69 — giao diện cũ.)
   Chạy:  python3 -m http.server 8771 (ở gốc repo)  rồi  NODE_PATH=$(npm root -g) node tools/map_test_v71.js [thư mục ảnh] */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const mock = require('./map_mock');
const BASE = process.env.BASE || 'http://localhost:8771';
const OUT = process.argv[2] || path.join(__dirname, '.shots');
fs.mkdirSync(OUT, { recursive: true });
let fails = 0;
const ok = (c, m) => { console.log((c ? '✅ ' : '❌ ') + m); if (!c) fails++; };
async function boot(b, vp, q) {
  const ctx = await b.newContext({ serviceWorkers: 'block', viewport: vp, deviceScaleFactor: 1 });
  await ctx.addInitScript(() => { try { localStorage.setItem('tm_tour_v1', '1'); } catch (e) {} });
  const page = await ctx.newPage(), errs = [];
  page.on('pageerror', e => errs.push(e.message));
  const m = await mock.install(page, {});
  await page.addInitScript(o => { try { localStorage.setItem('mmh_tk', JSON.stringify({ tk: o.tk, exp: Date.now() + 864e5, user: { pic: 'Giang', email: 'mmh.product@manimedicalhanoi.com' } })); } catch (e) {} }, { tk: m.db.tk });
  await page.goto(BASE + '/map/index.html' + (q || ''));
  await page.waitForFunction(() => window.WINMAP && WINMAP.pkgs().length > 0 && document.getElementById('load').style.display === 'none', null, { timeout: 20000 });
  await page.waitForSelector('#sb .v71t', { timeout: 15000 });
  return { ctx, page, errs };
}
(async () => {
  const b = await chromium.launch();
  /* ① Tender Map riêng: vẫn đủ 3 chế độ, bảng bên 4 mục */
  let { ctx, page, errs } = await boot(b, { width: 1500, height: 920 });
  ok(await page.$eval('#f-view', e => getComputedStyle(e).display === 'none') && await page.evaluate(() => WINMAP.F.view === 'win'), 'Tender Map riêng: 1 chế độ xem (bỏ Cơ hội Sales · Hoạt động Sales)');
  const T = await page.$$eval('#sb .v71t .l', l => l.map(x => x.textContent));
  ok(T.join('|') === 'Existing · đang cung cấp|Renew · thầu lại hàng MANI|New · hãng khác đang giữ|Đang dự thầu', 'bảng bên 4 mục: ' + T.join(' | '));
  ok(await page.$eval('.mapui', e => getComputedStyle(e).display === 'none'), 'bỏ nút phóng to / thu nhỏ');
  const L = await page.$eval('#rvbar', e => ({ g: [...e.querySelectorAll('.v71g .v71h>span')].map(x => x.textContent), x: !!e.querySelector('.v71x .v71b') }));
  ok(L.g.length === 3 && /Existing/.test(L.g[0]) && /Renew/.test(L.g[1]) && /New/.test(L.g[2]) && L.x, 'khối doanh số bên trái: ' + L.g.join(' · ') + (L.x ? ' + hợp đồng hết hạn 12 tháng tới' : ''));
  for (const k of ['E', 'R', 'N', 'D']) { await page.click(`#sb [data-v71s="${k}"]`); await page.waitForTimeout(300);
    const s = await page.$eval('#sb', e => ({ on: (e.querySelector('.v71t.on .l') || {}).textContent, n: e.querySelectorAll('.v66r').length, tb: e.querySelectorAll('.v71tb').length }));
    ok(s.n > 0 || s.tb > 0, `mục ${k}: ${s.on} · ${s.n} dòng${s.tb ? ' · ' + s.tb + ' bảng (miền / tỉnh)' : ''}`); }
  await page.click('#sb [data-v71s="N"]'); await page.waitForTimeout(200);
  const before = await page.$$eval('#sb .v66r', l => l.length);
  await page.click('#sb [data-v71b="n"]'); await page.waitForTimeout(200);
  const after = await page.$$eval('#sb .v66r .sx.no', l => l.length), rows = await page.$$eval('#sb .v66r', l => l.length);
  ok(rows <= before && after === rows, `New ▸ Cần follow up: ${rows}/${before} dòng, đều "Chưa cập nhật"`);
  await page.click('#rvbar [data-v71seg="R"]'); await page.waitForTimeout(300);
  ok(await page.$eval('#sb .v71t.on .l', e => /Renew/.test(e.textContent)), 'bấm Renew ở khối bên trái ⇒ mở mục Renew ở bảng bên');
  await page.screenshot({ path: path.join(OUT, 'v71_d.png') });
  ok(!errs.length, 'không lỗi trang: ' + errs.join(' | '));
  await ctx.close();
  /* ② nhúng trong Tender Result */
  ({ ctx, page, errs } = await boot(b, { width: 1440, height: 900 }, '?embed=1&team=surg&g=MK-DAO'));
  const E = await page.evaluate(() => ['f-view', 'news', 'reload', 'uchip'].map(id => { const e = document.getElementById(id); return !e || getComputedStyle(e).display === 'none'; }));
  ok(E.every(Boolean), 'nhúng: ẩn chế độ xem, Thông báo, Đọc lại dữ liệu, tên người dùng (đã có ở Tender Result)');
  const kinds = async () => page.evaluate(() => WINMAP.fa4().map(WINMAP.vnd).join('|'));
  const dao = await kinds();
  await page.evaluate(() => window.postMessage({ tm: 'prod', g: '*mat', name: 'Tất cả nhãn khoa' }, location.origin)); await page.waitForTimeout(600);
  const all = await kinds();
  await page.evaluate(() => window.postMessage({ tm: 'prod', g: 'MK-CHI', name: 'Chỉ khâu nhãn khoa' }, location.origin)); await page.waitForTimeout(600);
  const chi = await kinds();
  ok(dao !== all && chi !== all, `chọn nhóm sản phẩm ở Tender Result ⇒ số đổi theo: Dao ${dao} · Tất cả ${all} · Chỉ khâu ${chi}`);
  await page.screenshot({ path: path.join(OUT, 'v71_embed.png') });
  ok(!errs.length, 'không lỗi trang (nhúng): ' + errs.join(' | '));
  await ctx.close();
  await b.close();
  console.log(fails ? `\n${fails} lỗi` : '\nTất cả đạt'); process.exit(fails ? 1 : 0);
})();
