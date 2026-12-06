/* Kiểm thử Tender Map v57 (06/12/2026): tiến trình 3 giai đoạn (Tiếp cận & thuyết phục · Chuyển đổi · Duy trì) · mức ưu tiên bằng chữ (thay sao) · dòng bảng Xếp hạng không vỡ.
   Gốc v56 (05/12/2026): tiến trình 8 bước theo dòng hàng (tab "Tiến trình") · biểu tượng dữ liệu từng bước gói thầu
   · tổng hợp loại SP từ KHLCNT / HSMT · NPP chào so với HSMT · bước Duy trì (6) chỉ sau kết quả · trang Xếp hạng BV.
   Chạy:  python3 -m http.server 8771 (ở gốc repo)  rồi  NODE_PATH=$(npm root -g) node tools/map_test_v57.js [thư mục ảnh] */
const { chromium, devices } = require('playwright');
const path = require('path'), fs = require('fs');
const mock = require('./map_mock');
const BASE = process.env.BASE || 'http://localhost:8771';
const OUT = process.argv[2] || path.join(__dirname, '.shots');
fs.mkdirSync(OUT, { recursive: true });
let fails = 0;
const ok = (c, m) => { console.log((c ? '✅ ' : '❌ ') + m); if (!c) fails++; };
const ROW = (id, rev, at, pic, hosp, prov, stage, stName, items, tbmt, note) => [at, id, rev, pic, '', '', hosp, prov, '', 'Gói ' + hosp, tbmt || '', '', '', items.reduce((a, x) => a + x.qty, 0), 0, stage, stName, '', note || '', JSON.stringify(items), 'r' + id + rev, 'Tender Map', '', 'Viet Ha'];
async function run(b, mobile) {
  const ctx = await b.newContext(Object.assign({ serviceWorkers: 'block' }, mobile ? Object.assign({}, devices['Pixel 7'], { deviceScaleFactor: 2 }) : { viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 2 }));
  await ctx.addInitScript(() => { try { if (!sessionStorage.getItem('t57')) { sessionStorage.setItem('t57', '1'); localStorage.setItem('tm_tour_v1', '1'); localStorage.setItem('tm_view', 'win'); ['tm_hsum_min', 'tm_v56r'].forEach(k => localStorage.removeItem(k)); } } catch (e) {} });
  const page = await ctx.newPage(), errs = [];
  page.on('pageerror', e => errs.push(e.message));
  const m = await mock.install(page, {});
  /* Theo dõi thầu: dao ở Mắt Nghệ An đang báo giá (kỳ vọng 1.200 cái) · chỉ khâu đã có kết quả 01/12 (hệ thống ghi), Sales chưa cập nhật sau đó · ghim Bạch Mai duy trì */
  m.db.fu.push(ROW('FU1', 1, '2026-11-02 09:00:00', 'Viet Ha', 'Bệnh viện Mắt Nghệ An', 'Nghệ An', 3, 'Đang xây cấu hình', [{ code: 'MSL28SH', qty: 1200, kind: 'dao' }]));
  m.db.fu.push(ROW('FU1', 2, '2026-11-20 09:00:00', 'Viet Ha', 'Bệnh viện Mắt Nghệ An', 'Nghệ An', 4, 'Đã gửi báo giá', [{ code: 'MSL28SH', qty: 1200, kind: 'dao' }]));
  m.db.fu.push(ROW('FU2', 1, '2026-11-15 09:00:00', 'Viet Ha', 'Bệnh viện Mắt Nghệ An', 'Nghệ An', 5, 'Đang dự thầu', [{ code: '1406', qty: 800, kind: 'chi' }], 'IB2600599999'));
  m.db.fu.push(ROW('FU2', 2, '2026-12-01 07:00:00', 'Hệ thống', 'Bệnh viện Mắt Nghệ An', 'Nghệ An', 7, 'Đã trúng thầu', [{ code: '1406', qty: 800, kind: 'chi' }], 'IB2600599999'));
  m.db.fu.push(ROW('FU3', 1, '2026-11-25 09:00:00', 'Viet Ha', 'Bệnh viện Bạch Mai', 'Hà Nội', 6, 'Duy trì sau trúng thầu', [{ code: 'AZ35WS', qty: 300, kind: 'ghim' }]));
  await page.addInitScript(o => { try { localStorage.setItem('mmh_tk', JSON.stringify({ tk: o.tk, exp: Date.now() + 864e5, user: { pic: 'Giang', email: 'mmh.product@manimedicalhanoi.com' } })); } catch (e) {} }, { tk: m.db.tk });
  await page.goto(BASE + '/map/index.html');
  await page.waitForFunction(() => window.WINMAP && WINMAP.pkgs().length > 0 && document.getElementById('load').style.display === 'none', null, { timeout: 20000 });
  await page.waitForTimeout(800);
  await page.evaluate(() => WINMAP.select(WINMAP.provIx('Nghệ An'))); await page.waitForTimeout(400);
  await page.evaluate(() => WINMAP.hosp('Mắt Nghệ An'));
  await page.waitForSelector('#mscx .v51c', { timeout: 15000, state: 'attached' }); await page.waitForTimeout(1600);
  /* ① tab Tiến trình */
  const T = await page.evaluate(() => { const tt = document.getElementById('v56tt'), tab = document.querySelector('.v53tabs button.on');
    const cards = [...document.querySelectorAll('#v56tt .v56c')].map(c => ({ k: c.dataset.k, cur: c.querySelector('.cur').textContent, ex: (c.querySelector('.v56ex') || {}).innerText || '', fl: (c.querySelector('.v56fl') || {}).textContent || '', c: c.querySelectorAll('.v56n.c').length, d: c.querySelectorAll('.v56n.d').length, ic: c.querySelectorAll('.v56n .v56ic').length }));
    return { tt: !!tt, tab: tab && tab.textContent, cards }; });
  ok(T.tt && T.tab === 'Tiến trình', 'chi tiết cơ sở mở tab đầu "Tiến trình"');
  const P = await page.evaluate(() => { const c = document.querySelector('#v56tt .v56c[data-k="dao"]'); return c ? { ph: [...c.querySelectorAll('.v57ph')].map(p => p.className.replace('v57ph ', '') + ':' + p.querySelector('.lb b').textContent + ':' + p.querySelectorAll('.v56n').length), here: c.querySelectorAll('.v57ph .hr').length, cur: c.querySelector('.cur').textContent, star: !!document.querySelector('#v56tt .v43st') } : null; });
  ok(P && P.ph.length === 3 && /Tiếp cận & thuyết phục:3/.test(P.ph[0]) && /Chuyển đổi:4/.test(P.ph[1]) && /Duy trì:1/.test(P.ph[2]) && P.here === 1 && /^Đang ở: /.test(P.cur) && !P.star, '3 giai đoạn (3 · 4 · 1 bước), 1 nhãn "đang ở đây", không còn sao — ' + (P ? P.ph.join(' | ') + ' · ' + P.cur : ''));
  const dao = T.cards.find(c => c.k === 'dao'), chi = T.cards.find(c => c.k === 'chi');
  ok(dao && /1\.200/.test(dao.ex) && dao.c === 1, 'dao: kỳ vọng Sales 1.200 cái, 1 bước hiện tại — ' + (dao ? dao.cur + ' · ' + dao.ex.replace(/\n/g, ' ') : 'không có'));
  ok(chi && /chưa cập nhật sau kết quả/.test(chi.fl), 'chỉ khâu: có kết quả, Sales chưa cập nhật sau kết quả — ' + (chi ? chi.cur + ' · ' + chi.fl : ''));
  ok(T.cards.some(c => c.ic > 0), 'bước hệ thống có biểu tượng dữ liệu (đã có / đang tải)');
  /* ② thẻ gói thầu: biểu tượng tab + tổng hợp loại SP + so với HSMT */
  await page.click('.v53tabs [data-dtab="goi"]'); await page.waitForTimeout(300);
  const G = await page.evaluate(() => { const c = document.querySelector('#mscx .v51c[data-b="IB2600611111"]'), c2 = document.querySelector('#mscx .v51c[data-b="IB2600599999"]');
    return { ic: c ? [...c.querySelectorAll('.v51tabs .v56ic')].map(i => i.className.replace('v56ic ', '') + ':' + i.title).join(' | ') : '', gs: c ? (c.querySelector('.v56gs') || {}).innerText || '' : '',
      lg: !!document.querySelector('#mscx .v56lg'), cmp: c2 ? [...c2.querySelectorAll('.v51pane')].map(p => (p.querySelector('.v56cmp') || {}).innerText || '').join(' ') : '' }; });
  ok(/ok:Đã đọc HSMT/.test(G.ic) && /no:/.test(G.ic), 'tab bước có biểu tượng: ' + G.ic.slice(0, 160));
  ok(/Dao/.test(G.gs) && /4\.000/.test(G.gs) && /Chỉ/.test(G.gs) && /600/.test(G.gs), 'HSMT tổng hợp theo loại: ' + G.gs.replace(/\n/g, ' · '));
  ok(G.lg, 'chú thích biểu tượng ở đầu mục Gói thầu');
  ok(/So với HSMT|HSMT/.test(G.cmp) && /1\.000/.test(G.cmp) && /88 tr/.test(G.cmp), 'gói NPP đang dự: so với HSMT (SL, giá dự thầu) — ' + G.cmp.replace(/\n/g, ' ').slice(0, 160));
  if (!mobile) { await page.click('.v53tabs [data-dtab="tt"]'); await page.waitForTimeout(300); await page.locator('.side').screenshot({ path: path.join(OUT, 'v57_tientrinh.png') }); }
  /* ③ form: bước Duy trì khoá khi gói đang báo giá; mở khi gói đã trúng */
  await page.click('.v53tabs [data-dtab="tt"]'); await page.waitForTimeout(200);
  await page.click('#v56tt .v56c[data-k="dao"] [data-p8up]'); await page.waitForTimeout(400);
  const F1 = await page.evaluate(() => { const b = document.querySelector('#fu-b [data-st="6"]'); return b ? { dis: b.disabled, t: b.title } : null; });
  ok(F1 && F1.dis, 'gói đang báo giá: nút "Duy trì sau trúng thầu" khoá (' + (F1 && F1.t) + ')');
  await page.evaluate(() => { const x = document.querySelector('[data-fm="cancel"]'); if (x) x.click(); });
  await page.click('#v56tt .v56c[data-k="chi"] [data-p8up]'); await page.waitForTimeout(400);
  const F2 = await page.evaluate(() => { const b = document.querySelector('#fu-b [data-st="6"]'); return b ? !b.disabled : false; });
  ok(F2, 'gói đã trúng: chọn được bước Duy trì');
  if (F2) { await page.click('#fu-b [data-st="6"]'); await page.waitForTimeout(200);
    const lab = await page.evaluate(() => (document.querySelector('#fu-b .lines .l') || {}).textContent || '');
    ok(/Nhu cầu thêm/.test(lab), 'Duy trì: ô SL đổi thành "Nhu cầu thêm" — ' + lab); }
  await page.evaluate(() => { const x = document.querySelector('[data-fm="cancel"]'); if (x) x.click(); });
  /* ④ trang Xếp hạng BV */
  await page.evaluate(() => WINMAP.p8.open()); await page.waitForTimeout(800);
  const R = await page.evaluate(() => { const p = document.getElementById('v56r');
    return { tabs: [...p.querySelectorAll('.v56tabs button')].map(b => b.textContent), kpi: [...p.querySelectorAll('.v56k>div')].map(d => d.innerText.replace(/\n/g, ' ')), es: [...p.querySelectorAll('.v56es .g button')].map(b => b.innerText.replace(/\n/g, ' ')),
      rows: [...p.querySelectorAll('.v56tb tbody tr')].map(r => r.innerText.replace(/\s+/g, ' ')).slice(0, 4), pv: p.querySelector('#v56q').value }; });
  ok(R.tabs.length === 5 && /Dao/.test(R.tabs[0]), 'xếp hạng: 5 dòng hàng ' + R.tabs.join(' · '));
  ok(R.es.some(t => /Dao 1\.200/.test(t)), 'kỳ vọng theo dòng hàng (Nghệ An): ' + R.es.join(' | '));
  ok(R.rows.length >= 1, 'bảng xếp hạng (tỉnh đang chọn ' + R.pv + '): ' + R.rows.join(' || '));
  if (!mobile) await page.screenshot({ path: path.join(OUT, 'v57_xephang_na.png') });
  await page.click('#v56r [data-p8pv="-1"]'); await page.waitForTimeout(400);
  const esA = await page.evaluate(() => [...document.querySelectorAll('#v56r .v56es .g button')].map(b => b.innerText.replace(/\n/g, ' ')));
  ok(esA.some(t => /Ghim 300/.test(t)), 'toàn quốc: kỳ vọng ghim 300 (Bạch Mai, Duy trì) — ' + esA.join(' | '));
  const L = await page.evaluate(() => { const p = document.getElementById('v56r'), tr = [...p.querySelectorAll('.v56tb tbody tr')];
    return { bad: tr.filter(r => getComputedStyle(r).display !== 'table-row').length, n: tr.length, stl: p.querySelectorAll('.stl').length, star: p.querySelectorAll('.v43st').length, lv: [...p.querySelectorAll('[data-p8lv]')].map(b => b.textContent).join(' | '), pr: [...p.querySelectorAll('.v56tb .v57pr')].map(x => x.textContent).slice(0, 4).join(',') }; });
  ok(L.n > 0 && !L.bad && !L.stl && !L.star && /Gấp/.test(L.lv) && !/sao/.test(L.lv), 'bảng Xếp hạng: ' + L.n + ' dòng đều 1 hàng, mức ưu tiên bằng chữ (' + L.pr + ') · nút lọc: ' + L.lv);
  const n0 = await page.evaluate(() => document.querySelectorAll('#v56tb tbody tr, #v56r .v56tb tbody tr').length);
  await page.click('#v56r [data-p8lv="5"]'); await page.waitForTimeout(300);
  const n5 = await page.evaluate(() => ({ n: document.querySelectorAll('#v56r .v56tb tbody tr').length, k: document.querySelector('#v56r .v56k b').textContent }));
  ok(n0 >= 3 && n5.n <= n0, 'toàn quốc ' + n0 + ' BV dao ⇒ chọn mức Gấp ' + n5.n + ' BV');
  await page.click('#v56r [data-p8lv="all"]'); await page.waitForTimeout(200);
  await page.fill('#v56q', 'Hà Nội'); await page.dispatchEvent('#v56q', 'change'); await page.waitForTimeout(300);
  const hn = await page.evaluate(() => [...document.querySelectorAll('#v56r .v56tb tbody tr')].map(r => r.querySelector('b').textContent));
  ok(hn.length >= 1 && hn.every(x => /Bạch Mai|Mắt Hà Nội|Hà Nội/.test(x)), 'tìm tỉnh Hà Nội ⇒ top BV Hà Nội: ' + hn.join(', '));
  if (mobile) await page.screenshot({ path: path.join(OUT, 'v57_xephang_mobile.png') }); else await page.screenshot({ path: path.join(OUT, 'v57_xephang.png') });
  await page.click('#v56r .v56tb tbody tr'); await page.waitForTimeout(1200);
  const op = await page.evaluate(() => ({ t: document.getElementById('sh-t').textContent, hid: document.getElementById('v56r').hidden, tab: (document.querySelector('.v53tabs button.on') || {}).textContent }));
  ok(op.hid && /Bạch Mai|Mắt Hà Nội/.test(op.t), 'bấm 1 dòng ⇒ đóng trang, mở bệnh viện: ' + op.t.slice(0, 40) + ' · tab ' + op.tab);
  if (mobile) { await page.evaluate(() => { WINMAP.sheet.to('full'); }); await page.waitForTimeout(400); await page.screenshot({ path: path.join(OUT, 'v57_tientrinh_mobile.png') }); }
  ok(!errs.length, 'không lỗi JS' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await ctx.close();
}
(async () => {
  const b = await chromium.launch();
  for (const mob of [false, true]) { console.log(mob ? '— điện thoại —' : '— máy tính —'); await run(b, mob); }
  await b.close(); console.log(fails ? fails + ' lỗi' : 'Tất cả đạt'); process.exit(fails ? 1 : 0);
})();
