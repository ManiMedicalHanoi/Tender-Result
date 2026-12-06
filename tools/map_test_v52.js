/* Kiểm thử Tender Map v52 (05/12/2026): thẻ tóm tắt bệnh viện trên bản đồ (ảnh Sales / bản đồ, dung lượng theo dòng SP, thị phần hãng, lượt gặp),
   dung lượng cạnh tên + sao ở danh sách Hoạt động, link hồ sơ theo từng bước của gói thầu.
   Chạy:  python3 -m http.server 8771 (ở gốc repo)  rồi  NODE_PATH=$(npm root -g) node tools/map_test_v52.js [thư mục ảnh]
   Ảnh giả: PHOTO=<ảnh jpg> TILE=<ô bản đồ png> (không có ⇒ ảnh trống) */
const { chromium, devices } = require('playwright');
const path = require('path'), fs = require('fs');
const mock = require('./map_mock');
const BASE = process.env.BASE || 'http://localhost:8771';
const OUT = process.argv[2] || path.join(__dirname, '.shots');
fs.mkdirSync(OUT, { recursive: true });
const PNG1 = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const PHOTO = process.env.PHOTO ? fs.readFileSync(process.env.PHOTO) : PNG1, TILE = process.env.TILE ? fs.readFileSync(process.env.TILE) : PNG1;
let fails = 0;
const ok = (c, m) => { console.log((c ? '✅ ' : '❌ ') + m); if (!c) fails++; };
async function run(b, mobile) {
  const ctx = await b.newContext(Object.assign({ serviceWorkers: 'block' }, mobile ? Object.assign({}, devices['Pixel 7'], { deviceScaleFactor: 2 }) : { viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 2 }));
  await ctx.addInitScript(() => { try { localStorage.setItem('tm_tour_v1', '1'); localStorage.setItem('tm_view', 'win'); localStorage.removeItem('tm_hsum_min'); } catch (e) {} });
  const page = await ctx.newPage(), errs = [];
  await page.addInitScript(() => { try { if (!sessionStorage.getItem('tm_dtab')) sessionStorage.setItem('tm_dtab', 'goi'); window.__dtabKeep = 1; localStorage.setItem('tm_hsum_mob', '1'); } catch (e) {} });   /* v58: app luôn mở tab Tiến trình khi chọn bệnh viện — bài kiểm cũ giữ tab đã chọn */   /* v56: tab mặc định Tiến trình — bài kiểm cũ xem tab Gói thầu */
  page.on('pageerror', e => errs.push(e.message));
  await page.route(/drive\.google\.com\/thumbnail/, r => r.fulfill({ status: 200, contentType: 'image/jpeg', body: PHOTO }));
  await page.route(/basemaps\.cartocdn\.com/, r => r.fulfill({ status: 200, contentType: 'image/png', body: TILE }));
  const m = await mock.install(page, {});
  await page.addInitScript(o => { try { localStorage.setItem('mmh_tk', JSON.stringify({ tk: o.tk, exp: Date.now() + 864e5, user: { pic: 'Giang', email: 'mmh.product@manimedicalhanoi.com' } })); } catch (e) {} }, { tk: m.db.tk });
  await page.goto(BASE + '/map/index.html');
  await page.waitForFunction(() => window.WINMAP && WINMAP.pkgs().length > 0 && document.getElementById('load').style.display === 'none', null, { timeout: 20000 });
  await page.waitForFunction(() => WINMAP.act.loaded(), null, { timeout: 15000 }).catch(() => {});
  await page.evaluate(() => WINMAP.select(WINMAP.provIx('Nghệ An'))); await page.waitForTimeout(400);
  await page.evaluate(() => WINMAP.hosp('Mắt Nghệ An'));
  await page.waitForSelector('#mscx .v51c', { timeout: 15000 });
  await page.waitForFunction(m => document.querySelector(m ? '#sb .hsum.in .hstb' : '#hsum:not([hidden]) .hstb'), mobile, { timeout: 10000 }).catch(() => {});
  await page.waitForTimeout(600);
  const R = await page.evaluate(m => { const c = document.querySelector(m ? '#sb .hsum.in' : '#hsum'); return c ? { vis: m || !c.hidden, txt: c.innerText, rows: c.querySelectorAll('.hstb tr.g').length, bars: c.querySelectorAll('.hsbar i').length,
      photo: !!c.querySelector('.hsph img[alt^="Ảnh đi địa bàn"]'), old: !!document.querySelector('#sb .v43h') } : null; }, mobile);
  ok(R && R.vis, (mobile ? 'điện thoại: thẻ tóm tắt ở đầu bảng trượt' : 'máy tính: thẻ tóm tắt nổi trên bản đồ'));
  ok(R && R.rows >= 1 && R.bars >= 1, 'bảng dung lượng theo dòng SP + thị phần hãng (' + (R ? R.rows + ' dòng, ' + R.bars + ' đoạn thị phần' : '') + ')');
  ok(R && /Nhu cầu \/ năm/i.test(R.txt) && /MANI/.test(R.txt), 'có cột Nhu cầu / năm, MANI');
  ok(R && R.photo, 'ảnh Sales chụp (ảnh đi địa bàn gần nhất)');
  ok(R && /lượt viếng thăm 12 tháng/.test(R.txt) && /lần gặp gần nhất · \d+ ngày/.test(R.txt) && /Bước tiếp theo/.test(R.txt), 'lượt gặp + lần gặp gần nhất (ngày, kết quả, bước tiếp theo)');
  ok(R && !R.old, 'bảng bên phải không còn khối "Đang cung cấp" cũ');
  /* link hồ sơ theo bước */
  const D = await page.evaluate(() => [...document.querySelectorAll('#mscx .v51c')].map(c => ({ b: c.dataset.b, docs: [...c.querySelectorAll('.v51pane.on .v52doc a')].map(a => a.textContent), q: [...c.querySelectorAll('.v52q a')].map(a => a.textContent), dots: c.querySelectorAll('.v52d').length })));
  D.forEach(d => console.log('    ' + d.b + ' · tab đang mở: ' + d.docs.join(', ') + ' · Hồ sơ: ' + d.q.join(', ') + ' · ' + d.dots + ' tab có tài liệu'));
  const kq = D.find(d => d.b === 'IB2600512222'), kh = D.find(d => d.b === 'PL2600333333');
  ok(kq && kq.docs.some(t => /Danh sách hàng hóa/.test(t)) && kq.docs.some(t => /Trang gói/.test(t)), 'tab Kết quả: link Danh sách hàng hóa + trang gói');
  ok(kq && kq.q.join() === 'Hồ sơ mời thầu,Biên bản mở thầu,Kết quả' && kq.dots === 3, 'dải Hồ sơ: HSMT · Biên bản mở thầu · Kết quả (đúng bước)');
  ok(kh && kh.docs.some(t => /Quyết định phê duyệt KHLCNT/.test(t)), 'gói kế hoạch: link Quyết định phê duyệt KHLCNT (đoán theo tên khi chưa có phần s)');
  await page.click('#mscx .v51c[data-b="IB2600512222"] [data-v51tab$="|1"]'); await page.waitForTimeout(150);
  const tb = await page.evaluate(() => [...document.querySelectorAll('#mscx .v51c[data-b="IB2600512222"] .v51pane.on .v52doc a')].map(a => a.textContent));
  ok(tb.some(t => /HSMT/.test(t)), 'bấm tab Mời thầu ⇒ link HSMT: ' + tb.join(', '));
  if (!mobile) {
    await page.screenshot({ path: path.join(OUT, 'v52_desktop.png') });
    await page.locator('#hsum').screenshot({ path: path.join(OUT, 'v52_card.png') });
    await page.locator('#mscx .v51c[data-b="IB2600512222"]').screenshot({ path: path.join(OUT, 'v52_docs.png') });
    /* thu gọn / mở lại / đóng */
    await page.click('#hsum [data-hsum="min"]'); await page.waitForTimeout(100);
    ok(await page.evaluate(() => document.getElementById('hsum').classList.contains('min') && !!document.querySelector('#hsum .hspill')), 'thu gọn thành nút nhỏ');
    await page.click('#hsum [data-hsum="max"]'); await page.waitForTimeout(100);
    await page.click('#hsum [data-hsum="x"]'); await page.waitForTimeout(100);
    ok(await page.evaluate(() => document.getElementById('hsum').hidden), 'bấm × ⇒ ẩn thẻ');
    /* cơ sở chưa có ảnh ⇒ bản đồ */
    await page.evaluate(() => WINMAP.select(WINMAP.provIx('Hà Nội'))); await page.waitForTimeout(300);
    await page.evaluate(() => WINMAP.hosp('Mắt Hà Nội')); await page.waitForTimeout(700);
    const mp = await page.evaluate(() => { const c = document.getElementById('hsum'); return c && !c.hidden ? (c.querySelector('.hsph.map') ? 'map' : c.querySelector('.hsph.mini') ? 'mini' : c.querySelector('.hsph img') ? 'photo' : 'none') : 'hidden'; });
    ok(mp === 'map' || mp === 'mini', 'chưa có ảnh Sales ⇒ ảnh bản đồ (' + mp + ')');
    await page.locator('#hsum').screenshot({ path: path.join(OUT, 'v52_card_map.png') }).catch(() => {});
    await page.evaluate(() => WINMAP.select(-1)); await page.waitForTimeout(300);
    ok(await page.evaluate(() => document.getElementById('hsum').hidden), 'bỏ chọn bệnh viện ⇒ thẻ ẩn');
    /* Hoạt động ▸ Khách hàng đã tiếp cận: dung lượng cạnh sao */
    await page.evaluate(() => { localStorage.setItem('tm_act_cov', 'all'); WINMAP.setF({ view: 'act' }); }); await page.waitForTimeout(800);
    await page.evaluate(() => { const b = [...document.querySelectorAll('#sb [data-cov]')].find(x => /đã tiếp cận/.test(x.textContent)); if (b) b.click(); }); await page.waitForTimeout(500);
    await page.evaluate(() => { const b = document.querySelector('#sb [data-cov="all"]'); if (b) b.click(); }); await page.waitForTimeout(600);
    const cq = await page.evaluate(() => [...document.querySelectorAll('#sb .v54ps')].slice(0, 4).map(x => x.closest('.it,li').querySelector('.a,.nm').innerText));
    console.log('    ' + cq.join(' | '));
    ok(cq.length > 0, 'Hoạt động: dung lượng thị trường cạnh tên + sao (' + cq.length + ' dòng)');
    await page.locator('#sb').screenshot({ path: path.join(OUT, 'v52_act.png') });
  } else { await page.evaluate(() => { document.getElementById('sb').scrollTop = 0; WINMAP.sheet.to('full'); }); await page.waitForTimeout(400); await page.screenshot({ path: path.join(OUT, 'v52_mobile.png') }); }
  ok(!errs.length, 'không lỗi JS' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await ctx.close();
}
(async () => { const b = await chromium.launch(); await run(b, false); await run(b, true); await b.close(); console.log(fails ? fails + ' lỗi' : 'Tất cả đạt'); process.exit(fails ? 1 : 0); })();
