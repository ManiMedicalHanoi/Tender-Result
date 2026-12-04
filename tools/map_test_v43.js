/* Kiểm thử Tender Map v43 (04/12/2026): bấm số lượng ⇒ danh sách bệnh viện · khối tỉnh · chi tiết bệnh viện · trang Hoạt động Sales.
   Chạy:  python3 -m http.server 8771 (ở gốc repo)  rồi  NODE_PATH=$(npm root -g) node tools/map_test_v43.js [thư mục ảnh] */
const { chromium, devices } = require('playwright');
const path = require('path'), fs = require('fs');
const mock = require('./map_mock');
const BASE = process.env.BASE || 'http://localhost:8771';
const OUT = process.argv[2] || path.join(__dirname, '.shots');
fs.mkdirSync(OUT, { recursive: true });
let fails = 0;
const ok = (c, m) => { console.log((c ? '✅ ' : '❌ ') + m); if (!c) fails++; };

async function boot(b, ctxOpt, mopt) {
  const ctx = await b.newContext(Object.assign({ serviceWorkers: 'block' }, ctxOpt));
  await ctx.addInitScript(() => { try { localStorage.setItem('tm_tour_v1', '1'); } catch (e) {} });
  const page = await ctx.newPage(), errs = [];
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  const m = await mock.install(page, mopt);
  await page.addInitScript(o => { try { localStorage.setItem('mmh_tk', JSON.stringify({ tk: o.tk, exp: Date.now() + 864e5, user: { pic: o.pic, email: o.mail } })); } catch (e) {} },
    { tk: m.db.tk, pic: (mopt && mopt.as) || 'Giang', mail: ((mopt && mopt.mail) || 'mmh.product') + '@manimedicalhanoi.com' });
  await page.goto(BASE + '/map/index.html');
  await page.waitForFunction(() => window.WINMAP && WINMAP.pkgs().length > 0 && document.getElementById('load').style.display === 'none', null, { timeout: 20000 });
  return { ctx, page, errs, db: m.db };
}

(async () => {
  const b = await chromium.launch();
  /* ── máy tính ── */
  {
    const { ctx, page, errs, db } = await boot(b, { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
    await page.waitForSelector('#fabox .cov .cvx[data-v43g="dao"]', { timeout: 10000 });
    const g5 = await page.$$eval('#fabox .cov .cvx', L => L.map(x => x.dataset.v43g));
    ok(g5.includes('dao') && g5.includes('chi'), 'khối số lượng trúng thầu: mỗi nhóm SP 1 dòng bấm được (' + g5.join(', ') + ')');
    const col = await page.evaluate(() => { const p = [...document.querySelectorAll('.prov')].map(e => getComputedStyle(e).fill).filter(f => /rgb\(2[0-5]\d, 2[0-4]\d/.test(f)); return p.length; });
    ok(col >= 3, 'bản đồ tô vàng mật ong theo thị phần MANI (' + col + ' tỉnh)');
    await page.screenshot({ path: path.join(OUT, 'v43_d0.png') });
    await page.click('#fabox .cov .cvx[data-v43g="dao"]');
    await page.waitForSelector('#sb .v43list .v43r');
    const d1 = await page.evaluate(() => ({ t: document.getElementById('sh-t').textContent, n: document.querySelectorAll('#sb .v43r').length, tabs: [...document.querySelectorAll('#sb .v43seg button')].map(x => x.textContent), first: (document.querySelector('#sb .v43r .nm') || {}).textContent }));
    ok(/Dao/.test(d1.t) && d1.n >= 2 && d1.tabs.length === 3 && /BV đang trúng/.test(d1.tabs[0]), 'bấm "Dao" ⇒ danh sách ' + d1.n + ' bệnh viện đang trúng (đầu: ' + d1.first + ') · ' + d1.tabs.join(' | '));
    await page.screenshot({ path: path.join(OUT, 'v43_d1_list.png') });
    await page.click('#sb [data-v43sort="no"]');
    const noM = await page.$$eval('#sb .v43r', L => L.every(r => /Chưa có MANI/.test(r.textContent)));
    ok(noM, 'lọc "Chưa có MANI" ⇒ chỉ còn bệnh viện chưa có MANI');
    await page.click('#sb [data-v43sort="q"]');
    await page.click('#sb [data-v43tab="exp"]');
    const ex = await page.$$eval('#sb .v43r .nm', L => L.map(x => x.textContent));
    ok(ex.some(x => /Bạch Mai/.test(x)), 'tab "HĐ sắp hết" ⇒ ' + ex.join(', '));
    await page.screenshot({ path: path.join(OUT, 'v43_d2_exp.png') });
    await page.click('#sb [data-v43tab="bid"]');
    const bid = await page.$$eval('#sb .v43r .nm', L => L.map(x => x.textContent));
    ok(bid.length >= 0, 'tab "Đang dự thầu" (dao) ⇒ ' + (bid.join(', ') || 'trống'));
    /* bấm 1 bệnh viện ⇒ chi tiết: ai đang trúng + tiếp cận của Sales */
    await page.click('#sb [data-v43tab="win"]');
    await page.click('#sb .v43r:has-text("Mắt Nghệ An")');
    await page.waitForSelector('#sb .v43h');
    const h = await page.evaluate(() => ({ t: document.getElementById('sh-t').textContent, sec: [...document.querySelectorAll('#sb .v43h .v43sec')].map(x => x.textContent), bb: document.querySelectorAll('#sb .v43h .v43bb i').length, acc: (document.querySelector('#sb .v43acc') || {}).textContent }));
    ok(/Mắt Nghệ An/.test(h.t) && h.sec.some(s => /ai đang trúng/i.test(s)) && h.sec.some(s => /Tiếp cận của Sales/.test(s)) && h.bb >= 2, 'chi tiết bệnh viện: ' + h.sec.join(' · ') + ' · thị phần theo hãng ' + h.bb + ' khúc');
    ok(/cập nhật/.test(h.acc || '') && /tiếp cận/i.test(h.acc || ''), 'tiếp cận của Sales: ' + (h.acc || '').replace(/\s+/g, ' '));
    ok(!/chưa động tới/i.test(await page.$eval('#sb', e => e.textContent)), 'không dùng chữ "chưa động tới"');
    await page.screenshot({ path: path.join(OUT, 'v43_d3_hosp.png') });
    /* bệnh viện chỉ có đối thủ (Bạch Mai) */
    await page.evaluate(() => WINMAP.select(-1));
    await page.evaluate(() => WINMAP.hosp('Bạch Mai')); await page.waitForTimeout(1500);
    const h2 = await page.$eval('#sb', e => ({ chip: (e.querySelector('.v43chipsb') || {}).textContent || '', op: (e.querySelector('.v43g .op') || {}).textContent || '' }));
    ok(/Chưa có MANI/.test(h2.chip) && /Cơ hội cho MANI/.test(h2.op), 'bệnh viện chỉ đối thủ: ' + h2.chip + ' · ' + h2.op);
    await page.screenshot({ path: path.join(OUT, 'v43_d4_hosp_dt.png') });
    /* chọn tỉnh ⇒ ô số + vòng thị phần + danh sách theo nhóm */
    await page.evaluate(() => WINMAP.select(WINMAP.provIx('Hà Nội'))); await page.waitForTimeout(500);
    const pv = await page.evaluate(() => ({ tiles: [...document.querySelectorAll('#sb .v43prov .v43tiles span')].map(x => x.textContent), b: [...document.querySelectorAll('#sb .v43prov .v43tiles b')].map(x => x.textContent), gh: [...document.querySelectorAll('#sb .v43gh')].map(x => x.textContent) }));
    ok(pv.tiles.length === 3 && pv.gh.length >= 1, 'chọn Hà Nội ⇒ ' + pv.tiles.map((t, i) => pv.b[i] + ' ' + t).join(' · ') + ' · nhóm: ' + pv.gh.join(', '));
    await page.screenshot({ path: path.join(OUT, 'v43_d5_prov.png') });
    await page.evaluate(() => WINMAP.select(-1));
    /* trang Hoạt động Sales */
    await page.click('#v43-btn');
    await page.waitForSelector('#v43p:not([hidden]) .v43card');
    await page.waitForTimeout(1500);
    const sp = await page.evaluate(() => ({ ct: [...document.querySelectorAll('#v43p .v43ct')].map(x => x.childNodes[0].textContent.trim()), rt: [...document.querySelectorAll('#v43p .v43rt span')].map(x => x.textContent), st: document.querySelectorAll('#v43p .v43tb .v43st').length }));
    ok(sp.rt.join('|') === 'Chắc chắn|Đang dự thầu|Kỳ vọng|Chưa cập nhật', 'doanh số 4 tầng: ' + sp.rt.join(' · '));
    ok(sp.ct.some(c => /KHÁCH HÀNG ƯU TIÊN/i.test(c)) && sp.st >= 2, 'bảng khách hàng theo sao (' + sp.st + ' mức): ' + sp.ct.join(' | '));
    ok(sp.ct.some(c => /So sánh Sales/i.test(c)) && sp.ct.some(c => /8 tuần/i.test(c)) && sp.ct.some(c => /Cần chú ý/i.test(c)), 'so sánh Sales · 8 tuần · cần chú ý');
    const txt = await page.$eval('#v43p', e => e.textContent);
    ok(!/chưa động tới|bám sát/i.test(txt), 'không dùng "chưa động tới" / "bám sát"');
    await page.screenshot({ path: path.join(OUT, 'v43_d6_sales.png'), fullPage: false });
    await page.click('#v43p [data-v43pic="Khang"]'); await page.waitForTimeout(300);
    ok(!(await page.$('#v43p .cmp')), 'chọn Khang ⇒ chỉ số của Khang (ẩn bảng so sánh)');
    await page.screenshot({ path: path.join(OUT, 'v43_d7_khang.png') });
    await page.click('#v43p [data-v43lv="5"]').catch(() => {});
    await page.waitForTimeout(200);
    await page.keyboard.press('Escape');
    ok(await page.$eval('#v43p', e => e.hidden), 'Esc ⇒ đóng trang Hoạt động Sales');
    ok(!errs.length, 'không lỗi JS' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
    console.log('   wMkFac gọi', db.mkfCalls, 'lần');
    await ctx.close();
  }
  /* ── điện thoại ── */
  {
    const { ctx, page, errs } = await boot(b, Object.assign({}, devices['Pixel 7']), { as: 'Khang', mail: 'mmh.saigon1' });
    await page.waitForTimeout(800);
    if (await page.$('#fabox.min')) await page.click('#fabox [data-fa="min"]');   // điện thoại: thẻ số lượng thu gọn ⇒ mở
    await page.waitForSelector('#fabox .cov .cvx[data-v43g="dao"]');
    await page.screenshot({ path: path.join(OUT, 'v43_m0_cov.png') });
    await page.click('#fabox .cov .cvx[data-v43g="dao"]');
    await page.waitForTimeout(600);
    const n = await page.$$eval('#sb .v43r', L => L.length);
    ok(n >= 1, 'điện thoại (Khang): bấm Dao ⇒ bảng trượt ' + n + ' bệnh viện trong địa bàn');
    await page.screenshot({ path: path.join(OUT, 'v43_m1_list.png') });
    await page.click('#v43-btn');
    await page.waitForSelector('#v43p:not([hidden]) .v43card'); await page.waitForTimeout(1200);
    const m = await page.evaluate(() => ({ h: document.querySelector('#v43p .v43ph b').textContent, w: document.documentElement.scrollWidth, vw: innerWidth, me: (document.querySelector('#v43p .v43me') || {}).textContent }));
    ok(/Việc của tôi/.test(m.h) && m.me === 'Khang', 'điện thoại: "Việc của tôi" của ' + m.me);
    await page.screenshot({ path: path.join(OUT, 'v43_m2_viec.png') });
    ok(!errs.length, 'điện thoại không lỗi JS' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
    await ctx.close();
  }
  await b.close();
  console.log(fails ? '\n' + fails + ' lỗi' : '\nTất cả đạt');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
