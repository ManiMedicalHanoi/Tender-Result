/* Kiểm thử Tender Map v47 (04/12/2026): chi tiết cơ sở GIỐNG NHAU ở mọi chế độ + "Gói thầu đang diễn ra" (mỗi gói 1 thẻ, 4 bước,
   kết quả ⇒ mở thầu ⇒ HSMT ⇒ kế hoạch), nhà thầu / hạng giá NPP (wPipe), lịch sử trúng thầu sau khối gói đang diễn ra.
   Chạy:  python3 -m http.server 8771 (ở gốc repo)  rồi  NODE_PATH=$(npm root -g) node tools/map_test_v47.js [thư mục ảnh] */
const { chromium, devices } = require('playwright');
const path = require('path'), fs = require('fs');
const mock = require('./map_mock');
const BASE = process.env.BASE || 'http://localhost:8771';
const OUT = process.argv[2] || path.join(__dirname, '.shots');
fs.mkdirSync(OUT, { recursive: true });
let fails = 0;
const ok = (c, m) => { console.log((c ? '✅ ' : '❌ ') + m); if (!c) fails++; };

async function run(mobile) {
  const b = await chromium.launch();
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
  await page.waitForSelector('#mscx .v47c', { timeout: 15000 });
  await page.waitForFunction(() => /hạng/.test((document.querySelector('#mscx') || {}).innerText || ''), null, { timeout: 8000 }).catch(() => {});
  const snap = () => page.evaluate(() => {
    const sb = document.getElementById('sb'), cards = [...sb.querySelectorAll('#mscx .v47c')].map(c => c.querySelector('.v47t').innerText.trim().slice(0, 40));
    const heads = [...sb.querySelectorAll('h3, .v43sec')].map(x => x.innerText.trim().split('\n')[0]);
    return { cards, heads, txt: sb.textContent };
  });
  const a = await snap();
  ok(a.cards.length >= 4, 'thẻ gói đang diễn ra: ' + a.cards.join(' | '));
  const R = c => /^Kết quả/.test(c) ? 0 : /^Đã mở thầu/.test(c) ? 1 : /^Đang mời thầu|^NPP đang dự/.test(c) ? 2 : 3, rk = a.cards.map(R);
  ok(/^Kết quả/.test(a.cards[0]) && rk.every((x, i) => !i || x >= rk[i - 1]) && rk.indexOf(1) >= 0 && rk.indexOf(3) >= 0, 'thứ tự: kết quả ⇒ mở thầu ⇒ mời thầu ⇒ kế hoạch');
  ok(/Cấu hình mở · MANI đáp ứng/.test(a.txt) && /Lệch MANI 1 mặt hàng/.test(a.txt), 'đánh giá cấu hình HSMT (mở / lệch)');
  ok(/Hùng Vĩ · phần PP1: hạng 2\/4/.test(a.txt) && /Cạnh tranh/.test(a.txt), 'mở thầu: hạng giá NPP + đánh giá sơ bộ (wPipe)');
  ok(/Doanh số MMH/.test(a.txt) && /Doanh số (ước tính|dự kiến)/.test(a.txt), 'doanh số: ước tính / dự kiến + chắc chắn theo kết quả');
  ok(/1 gói khác đang diễn ra/.test(a.txt), 'gói chưa thấy SP MANI gom vào mục thu gọn');
  const iG = a.heads.findIndex(h => /Gói thầu đang diễn ra/i.test(h)), iH = a.heads.findIndex(h => /Lịch sử trúng thầu/i.test(h)), iC = a.heads.findIndex(h => /Đang cung cấp/i.test(h));
  ok(iC >= 0 && iC < iG && iG < iH, 'thứ tự khối: Đang cung cấp ⇒ Gói thầu đang diễn ra ⇒ Lịch sử trúng thầu (' + a.heads.slice(0, 10).join(' · ') + ')');
  if (!mobile) await page.locator('#sb').screenshot({ path: path.join(OUT, 'v47_win.png') });
  else await page.screenshot({ path: path.join(OUT, 'v47_mobile.png'), fullPage: false });
  /* đổi chế độ ⇒ cùng nội dung */
  for (const v of ['fu', 'act', 'pk']) {
    await page.evaluate(v => { const bt = document.querySelector('#f-view [data-v="' + v + '"], #f-view button[data-view="' + v + '"]'); if (bt) bt.click(); else WINMAP.setF({ view: v }); }, v);
    await page.waitForTimeout(700);
    const x = await snap();
    ok(x.cards.slice(0,3).join("|") === a.cards.slice(0,3).join("|") && /Lịch sử trúng thầu/i.test(x.txt), 'chế độ ' + v + ': chi tiết cơ sở giữ nguyên (' + x.cards.length + ' thẻ)');
  }
  ok(!errs.length, 'không lỗi JS' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close();
}
(async () => {
  await run(false);
  await run(true);
  console.log(fails ? fails + ' lỗi' : 'Tất cả đạt');
  process.exit(fails ? 1 : 0);
})();
