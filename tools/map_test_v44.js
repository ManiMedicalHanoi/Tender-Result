/* Kiểm thử Tender Map v44 (04/12/2026): ① khối tóm tắt — chọn sản phẩm, hãng / chủ đầu tư dẫn đầu theo KQTT mọi hãng (không còn MANI 100%)
   ② Theo dõi thầu — bấm nút "Đã trúng" / "Trượt thầu" ra đúng danh sách.
   Chạy:  python3 -m http.server 8771 (ở gốc repo)  rồi  NODE_PATH=$(npm root -g) node tools/map_test_v44.js [thư mục ảnh] */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const mock = require('./map_mock');
const BASE = process.env.BASE || 'http://localhost:8771';
const OUT = process.argv[2] || path.join(__dirname, '.shots');
fs.mkdirSync(OUT, { recursive: true });
let fails = 0;
const ok = (c, m) => { console.log((c ? '✅ ' : '❌ ') + m); if (!c) fails++; };
const fuRow = (id, hosp, prov, stage, name, tb) => ['2026-11-28 09:00:00', id, 1, 'Viet Ha', '', '', hosp, prov, '', 'Gói dao ' + id, tb || '', 'dao', 'MSL28SH 500', 500, 0, stage, name, '', '', JSON.stringify([{ code: 'MSL28SH', qty: 500, kind: 'dao' }]), 'r' + id, 'Tender Map', '', 'Viet Ha'];

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ serviceWorkers: 'block', viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(() => { try { localStorage.setItem('tm_tour_v1', '1'); } catch (e) {} });
  const page = await ctx.newPage(), errs = [];
  await page.addInitScript(() => { try { if (!sessionStorage.getItem('tm_dtab')) sessionStorage.setItem('tm_dtab', 'goi'); window.__dtabKeep = 1; } catch (e) {} });   /* v58: app luôn mở tab Tiến trình khi chọn bệnh viện — bài kiểm cũ giữ tab đã chọn */   /* v56: tab mặc định Tiến trình — bài kiểm cũ xem tab Gói thầu */
  page.on('pageerror', e => errs.push(e.message));
  const m = await mock.install(page, {});
  m.db.fu.push(fuRow('T1', 'Bệnh viện Mắt Nghệ An', 'Nghệ An', 7, 'Đã trúng thầu'), fuRow('T2', 'Bệnh viện Bạch Mai', 'Hà Nội', 8, 'Trượt thầu'), fuRow('T3', 'Bệnh viện Mắt Hà Nội', 'Hà Nội', 4, 'Đã gửi báo giá'), fuRow('T4', 'Bệnh viện Mắt Hà Nội', 'Hà Nội', 5, 'Đang dự thầu', 'IB2600099001'), fuRow('T5', 'Bệnh viện Bạch Mai', 'Hà Nội', 5, 'Đang dự thầu', 'IB2600099002'));
  await page.addInitScript(o => { try { localStorage.setItem('mmh_tk', JSON.stringify({ tk: o.tk, exp: Date.now() + 864e5, user: { pic: 'Giang', email: 'mmh.product@manimedicalhanoi.com' } })); } catch (e) {} }, { tk: m.db.tk });
  await page.goto(BASE + '/map/index.html');
  await page.waitForFunction(() => window.WINMAP && WINMAP.pkgs().length > 0 && document.getElementById('load').style.display === 'none', null, { timeout: 20000 });
  await page.waitForSelector('#sb .facts .psg button', { timeout: 15000 });
  const t1 = await page.evaluate(() => ({ g: [...document.querySelectorAll('#sb .psg button')].map(x => x.textContent), txt: document.querySelector('#sb .facts').innerText }));
  ok(t1.g.length >= 2 && /Dao/.test(t1.g[0]), 'nút chọn sản phẩm: ' + t1.g.join(' · '));
  ok(/Hãng dẫn đầu/.test(t1.txt) && /Alcon/.test(t1.txt) && !/MANI 100%/.test(t1.txt), 'hãng dẫn đầu theo KQTT mọi hãng (không còn MANI 100%)');
  ok(/Chủ đầu tư dẫn đầu/.test(t1.txt), 'có chủ đầu tư dẫn đầu');
  await page.locator('#sb .facts').screenshot({ path: path.join(OUT, 'v44_dao.png') });
  await page.click('#sb .psg button[data-psg="chi"]');
  await page.waitForTimeout(400);
  const t2 = await page.evaluate(() => document.querySelector('#sb .facts').innerText);
  ok(/Ethicon/.test(t2) && /sợi/.test(t2), 'đổi sang Chỉ khâu ⇒ hãng Ethicon, đơn vị sợi');
  await page.locator('#sb .facts').screenshot({ path: path.join(OUT, 'v44_chi.png') });
  console.log(t2);
  /* ② Theo dõi thầu */
  await page.evaluate(() => { localStorage.setItem('tm_view', 'fu'); });
  await page.reload();
  await page.waitForFunction(() => window.WINMAP && WINMAP.pkgs().length > 0 && document.getElementById('load').style.display === 'none', null, { timeout: 20000 });
  await page.waitForSelector('#sb [data-stc="7"]', { timeout: 15000 });
  await page.waitForTimeout(1500);
  const st0 = await page.evaluate(() => (document.querySelector('#sb .fust') || {}).innerText || '');
  ok(/Đã báo giá/.test(st0) && /Đang dự thầu/.test(st0) && /Biên bản mở thầu đã đọc: 2\/2/.test(st0) && /Khả thi cao 1/.test(st0) && /Khó trúng/.test(st0), 'Đang theo dõi: doanh số theo bước + khả thi theo biên bản mở thầu');
  console.log(st0);
  await page.screenshot({ path: path.join(OUT, 'v46_steps.png') });
  for (const [k, nm] of [[7, 'Đã trúng'], [8, 'Trượt']]) {
    await page.click('#sb [data-stc="' + k + '"]');
    await page.waitForTimeout(400);
    const r = await page.evaluate(() => ({ n: document.querySelectorAll('#sb .fpg .fuc').length, h: (document.querySelector('#sb h3') || {}).textContent, chip: (document.querySelector('#sb [data-stc].on b') || {}).textContent }));
    ok(r.n >= 1 && +r.chip === r.n, nm + ': nút ' + r.chip + ' ⇒ danh sách ' + r.n + ' gói (' + r.h + ')');
    const rs = await page.evaluate(() => (document.querySelector('#sb .fust') || {}).innerText || '');
    ok(/Dao/.test(rs) && /500 cái/.test(rs) && (k === 8 || /Ước tính FY/.test(rs)), nm + ': thống kê theo loại SP + doanh số' + (k === 7 ? ' + ước tính FY' : ''));
    await page.screenshot({ path: path.join(OUT, 'v44_fu' + k + '.png') });
  }
  /* ③ v45 — Hoạt động: chi tiết khách ⇒ Doanh số + Lịch sử thầu lên đầu, sao tiềm năng; Khách hàng đã tiếp cận xếp theo sao */
  await page.evaluate(() => { WINMAP.view('act'); WINMAP.act.openCode('S-001'); });
  await page.waitForFunction(() => /Bệnh viện Mắt Nghệ An/.test(document.getElementById('sh-t').textContent), null, { timeout: 8000 });
  await page.waitForTimeout(1500); await page.evaluate(() => WINMAP.act.openCode('S-001')); await page.waitForTimeout(500);
  const ac = await page.evaluate(() => { const t = document.getElementById('sb').innerText; return { st: !!document.querySelector('#sh-t .v43st'), th: t.search(/Lịch sử thầu/i), ds: t.search(/DOANH SỐ ƯỚC TÍNH|Doanh số ước tính/i), log: t.search(/Lịch sử chăm sóc/i), info: t.search(/Thông tin & vị trí/i) }; });
  ok(ac.st, 'chi tiết khách: sao tiềm năng cạnh tên');
  ok(ac.th >= 0 && ac.ds >= 0 && ac.ds < ac.log && ac.th < ac.log && ac.th < ac.info, 'Doanh số ước tính + Lịch sử thầu nằm trên cùng (' + JSON.stringify(ac) + ')');
  await page.screenshot({ path: path.join(OUT, 'v45_khach.png') });
  await page.evaluate(() => { WINMAP.select(-1); WINMAP.act.ensure(); });
  await page.click('.vsw button[data-cov="mani"]'); await page.waitForTimeout(500);
  const cv = await page.evaluate(() => ({ b: document.querySelector('.vsw button[data-cov="mani"]').textContent, t: document.getElementById('sh-t').textContent,
    s: [...document.querySelectorAll('details[data-sec="cov-un"] .it, details[data-sec="cov-ok"] .it')].map(e => { const x = e.querySelector('.v43st i'); return x ? x.textContent.length : 0; }) }));
  const srt = arr => arr.every((v, i) => !i || arr[i - 1] >= v);
  ok(/Khách hàng đã tiếp cận/.test(cv.b) && /Khách hàng đã tiếp cận/.test(cv.t), 'đổi tên: Khách hàng đã tiếp cận');
  ok(cv.s.some(v => v > 0), 'danh sách có sao tiềm năng: ' + cv.s.join(','));
  await page.screenshot({ path: path.join(OUT, 'v45_tiepcan.png') });
  ok(!errs.length, 'không lỗi JS' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close();
  console.log(fails ? fails + ' lỗi' : 'Tất cả đạt'); process.exit(fails ? 1 : 0);
})();
