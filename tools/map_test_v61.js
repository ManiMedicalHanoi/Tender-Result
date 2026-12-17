/* Kiểm thử Tender Map v61 (10/12/2026, người dùng — Sở Y tế Quảng Ngãi IB2600565515): gói có kết quả, phần chứa hàng dao KHÔNG có nhà thầu trúng
   ⇒ thẻ Dao ghi "không trúng: trượt cả lô, không nhà thầu nào trúng" + lý do + "chờ thầu lại, tiếp tục theo dõi" (không ghi "NPP của MMH không trúng").
   Chạy:  python3 -m http.server 8771 (ở gốc repo)  rồi  NODE_PATH=$(npm root -g) node tools/map_test_v61.js [thư mục ảnh] */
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
  const ctx = await b.newContext({ serviceWorkers: 'block', viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(() => { try { if (!sessionStorage.getItem('t61')) { sessionStorage.setItem('t61', '1'); localStorage.setItem('tm_tour_v1', '1'); localStorage.setItem('tm_view', 'win'); localStorage.setItem('tm_team', 'surg'); } } catch (e) {} });
  const page = await ctx.newPage(), errs = [];
  page.on('pageerror', e => errs.push(e.message));
  const m = await mock.install(page, {});
  /* gói dao IB2600512222: có kết quả nhưng phần dao không ai trúng — bỏ hàng trúng + NPP trúng */
  m.db.facHook = o => { o.pipe.forEach(e => { if (e.b === 'IB2600611111') { e.tb.date = '2026-09-01'; e.date = '2026-09-01'; }   /* v69: gói mới bắt đầu sau gói đã có kết quả = chu kỳ mới ⇒ để gói này cũ hơn, giữ kịch bản kết quả */
    if (e.b === 'IB2600512222') { e.win = []; e.npp = []; e.kq.winner = ''; e.kq.win = 0; } }); if (o.book) { o.book.win = []; o.book.npp = []; } return o; };
  m.db.mkfHook = R => R.forEach(r => { if (r[1] === 'Bệnh viện Mắt Nghệ An' && /Dao/.test(r[5])) { r[6] = 'D'; r[21] = 0; } });   /* kho: hãng khác giữ, MANI không cung cấp (như Sở Y tế Quảng Ngãi) */
  m.db.bidHook = p => ({ ok: true, bid: { IB2600512222: { n: 3, lots: { PP2600427996: { n: 1, w: 1, nm: 'Chỉ phẫu thuật', min: 1, npp: [], top: [] }, PP2600427997: { n: 1, w: 0, nm: 'Thuỷ tinh thể (các loại)', why: 'Không đạt kỹ thuật', min: 1, npp: [], top: [] } } }, IB2600599999: { n: 0, lots: {} } } });
  await page.addInitScript(o => { try { localStorage.setItem('mmh_tk', JSON.stringify({ tk: o.tk, exp: Date.now() + 864e5, user: { pic: 'Giang', email: 'mmh.product@manimedicalhanoi.com' } })); } catch (e) {} }, { tk: m.db.tk });
  await page.goto(BASE + '/map/index.html');
  await page.waitForFunction(() => window.WINMAP && WINMAP.pkgs().length > 0 && document.getElementById('load').style.display === 'none', null, { timeout: 20000 });
  await page.waitForTimeout(800);
  await page.evaluate(() => WINMAP.select(WINMAP.provIx('Nghệ An'))); await page.waitForTimeout(400);
  await page.evaluate(() => WINMAP.hosp('Mắt Nghệ An'));
  await page.waitForSelector('#mscx .v51c', { timeout: 15000, state: 'attached' }); await page.waitForTimeout(2500);
  await page.click('#v56tt [data-p8sel="dao"]'); await page.waitForTimeout(800);
  const D = await page.evaluate(() => { const c = document.querySelector('#v56tt .v56c[data-k="dao"]'); return c ? { cur: c.querySelector('.cur').textContent, fl: (c.querySelector('.v56fl') || {}).textContent || '' } : null; });
  ok(D && /trượt cả lô, không nhà thầu nào trúng/.test(D.cur) && !/NPP của MMH không trúng/.test(D.cur), 'dòng trạng thái: ' + (D && D.cur));
  ok(D && /Thuỷ tinh thể/.test(D.fl) && /Không đạt kỹ thuật/.test(D.fl) && /chờ thầu lại, tiếp tục theo dõi/i.test(D.fl), 'ghi chú: ' + (D && D.fl));
  await (await page.$('#v56tt')).screenshot({ path: path.join(OUT, 'v61_nowin.png') });
  ok(!errs.length, 'không lỗi JS' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close();
  console.log(fails ? '❌ ' + fails + ' lỗi' : '✅ Tất cả đạt'); process.exit(fails ? 1 : 0);
})();
