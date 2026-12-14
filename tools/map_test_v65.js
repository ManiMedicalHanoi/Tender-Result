/* Kiểm thử Tender Map v65 (14/12/2026, người dùng): bảng "Việc ưu tiên của Sales" ở chế độ Theo dõi thầu — theo tỉnh, bấm tỉnh ⇒ từng cơ sở.
   Chạy:  python3 -m http.server 8771 (ở gốc repo)  rồi  NODE_PATH=$(npm root -g) node tools/map_test_v65.js [thư mục ảnh] */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const mock = require('./map_mock');
const BASE = process.env.BASE || 'http://localhost:8771';
const OUT = process.argv[2] || path.join(__dirname, '.shots');
fs.mkdirSync(OUT, { recursive: true });
let fails = 0;
const ok = (c, m) => { console.log((c ? '✅ ' : '❌ ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch();
  for (const vp of [{ width: 1440, height: 1000 }, { width: 390, height: 844 }]) {
    const ctx = await b.newContext({ serviceWorkers: 'block', viewport: vp, deviceScaleFactor: 1 });
    await ctx.addInitScript(() => { try { if (!sessionStorage.getItem('t65')) { sessionStorage.setItem('t65', '1'); localStorage.setItem('tm_tour_v1', '1'); localStorage.setItem('tm_view', 'fu'); localStorage.setItem('tm_team', 'surg'); } } catch (e) {} });
    const page = await ctx.newPage(), errs = [];
    page.on('pageerror', e => errs.push(e.message));
    const m = await mock.install(page, {});
    await page.addInitScript(o => { try { localStorage.setItem('mmh_tk', JSON.stringify({ tk: o.tk, exp: Date.now() + 864e5, user: { pic: 'Giang', email: 'mmh.product@manimedicalhanoi.com' } })); } catch (e) {} }, { tk: m.db.tk });
    await page.goto(BASE + '/map/index.html');
    await page.waitForFunction(() => window.WINMAP && WINMAP.pkgs().length > 0 && document.getElementById('load').style.display === 'none', null, { timeout: 20000 });
    await page.waitForTimeout(3000);
    const r = await page.evaluate(() => { const s = document.querySelector('[data-sec="fu-prio"]'); return s ? { t: s.querySelector('summary').textContent, rows: s.querySelectorAll('tr.click').length, k: [...s.querySelectorAll('.prk .kpi b')].map(x => x.textContent) } : null; });
    ok(r && r.rows > 0, vp.width + ' bảng ưu tiên: ' + JSON.stringify(r));
    if (r && r.rows) {
      if (vp.width > 800) await (await page.$('[data-sec="fu-prio"]')).screenshot({ path: path.join(OUT, 'v65_prov.png') });
      await page.click('[data-sec="fu-prio"] tr.click'); await page.waitForTimeout(1200);
      const h = await page.evaluate(() => { const s = document.querySelector('[data-sec="fu-prio"]'); return s ? { n: s.querySelectorAll('.exp .it').length, tags: [...s.querySelectorAll('.prw')].slice(0, 6).map(x => x.textContent) } : null; });
      ok(h && h.n > 0, vp.width + ' theo cơ sở: ' + JSON.stringify(h));
      if (vp.width > 800) await (await page.$('[data-sec="fu-prio"]')).screenshot({ path: path.join(OUT, 'v65_hosp.png') });
      else await page.screenshot({ path: path.join(OUT, 'v65_mobile.png') });
    }
    ok(!errs.length, vp.width + ' không lỗi JS' + (errs.length ? ': ' + errs.join(' | ') : ''));
    await ctx.close();
  }
  await b.close();
  console.log(fails ? '❌ ' + fails + ' lỗi' : '✅ Tất cả đạt'); process.exit(fails ? 1 : 0);
})();
