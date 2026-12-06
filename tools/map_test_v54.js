/* Kiểm thử Tender Map v54 (05/12/2026): thị phần theo MỌI gói còn hiệu lực · sao theo từng sản phẩm (ghi rõ loại SP) · địa bàn khác cùng tỉnh
   · Theo dõi khi cần chọn tên chủ đầu tư · kết quả ghi rõ hàng MANI / hãng khác · Tiềm năng & hoạt động lọc theo sản phẩm.
   Chạy:  python3 -m http.server 8771 (ở gốc repo)  rồi  NODE_PATH=$(npm root -g) node tools/map_test_v54.js [thư mục ảnh] */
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
  await ctx.addInitScript(() => { try { if (!sessionStorage.getItem('t54')) { sessionStorage.setItem('t54', '1'); localStorage.setItem('tm_tour_v1', '1'); localStorage.setItem('tm_view', 'win'); ['tm_hsum_min', 'tm_near_min', 'tm_near_g', 'tm_pot_pg'].forEach(k => localStorage.removeItem(k)); } } catch (e) {} });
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
  await page.waitForSelector('#mscx .v51c', { timeout: 15000 }); await page.waitForTimeout(900);
  const card = mobile ? '#sb .hsum.in' : '#hsum';
  const R = await page.evaluate(c => { const x = document.querySelector(c); const chi = [...x.querySelectorAll('.hstb tr.g')].find(t => /Chỉ khâu/.test(t.textContent)), bar = chi && chi.nextElementSibling;
    return { hd: [...x.querySelectorAll('.hshd .v54p b')].map(b => b.textContent), title: [...document.querySelectorAll('#sh-t .v54p b')].map(b => b.textContent),
      chi: chi ? chi.innerText.replace(/\s+/g, ' ') : '', bar: bar ? [...bar.querySelectorAll('.hsbar i')].map(i => i.title).join(' | ') : '', cap: bar ? bar.querySelector('.mt').innerText : '' }; }, card);
  ok(R.hd.length >= 2 && R.hd.includes('Chỉ') && R.hd.includes('Dao'), 'sao theo từng SP ở thẻ: ' + R.hd.join(' · '));
  ok(R.title.length >= 2, 'tiêu đề cơ sở bảng bên: sao theo SP ' + R.title.join(' · '));
  ok(/2\.000/.test(R.chi) && /35%/.test(R.chi) && /3 gói/.test(R.chi), 'chỉ khâu: đang hiệu lực 2.000 (3 gói), MANI 35% — ' + R.chi);
  ok(/CPT/.test(R.bar) && /MANI/.test(R.bar) && /đang hiệu lực/.test(R.cap), 'thị phần theo mọi gói còn hiệu lực: ' + R.bar);
  /* kết quả: tách MANI / hãng khác */
  const kq = await page.evaluate(() => (document.querySelector('#mscx .v51c[data-b="IB2600512222"] .v51pane.on') || {}).innerText || '');
  ok(/MANI trúng/.test(kq) && /Dao mổ phaco 2\.8 mm/.test(kq) && /không phải hàng MANI/.test(kq) && /hãng Kim Đô/.test(kq), 'tab Kết quả ghi tên mặt hàng, tách MANI / hãng khác: ' + kq.replace(/\n/g, ' · ').slice(0, 200));
  /* địa bàn khác cùng tỉnh */
  const N = await page.evaluate(m => { const x = document.querySelector(m ? '#sb .hsum.in .hnear' : '#hnear'); return x && (m || !x.hidden) ? { rows: [...x.querySelectorAll('.hnr .n')].map(n => n.textContent), tabs: [...x.querySelectorAll('.hnt button')].map(b => b.textContent) } : null; }, mobile);
  ok(N && N.rows.length >= 1, 'địa bàn khác ở Nghệ An: ' + (N ? N.tabs.join(' · ') + ' ⇒ ' + N.rows.join(', ') : 'không hiện'));
  if (!mobile) await page.screenshot({ path: path.join(OUT, 'v54_desktop.png') });
  await page.click((mobile ? '#sb .hsum.in' : '#hnear') + ' .hnr'); await page.waitForTimeout(900);
  ok(/Hữu nghị/.test(await page.evaluate(() => document.getElementById('sh-t').textContent)), 'bấm 1 địa bàn trong danh sách ⇒ mở bệnh viện đó');
  /* Theo dõi ⇒ cần chọn tên chủ đầu tư */
  await page.waitForTimeout(800);
  await page.click('#hwq [data-hw]'); await page.waitForTimeout(900);
  const W = await page.evaluate(() => ({ want: !!document.querySelector('#mscx .mcand.want'), n: document.querySelectorAll('#mscx .mcand [data-msc-set]').length, vis: (() => { const e = document.querySelector('#mscx .mcand'); return !!e && e.offsetParent !== null; })() }));
  ok(W.want && W.n === 2 && W.vis, 'bấm Theo dõi ⇒ hiện (tô vàng) danh sách tên chủ đầu tư để chọn: ' + W.n + ' tên');
  if (!mobile) await page.locator('.side').screenshot({ path: path.join(OUT, 'v54_watch.png') });
  /* Tiềm năng & hoạt động: lọc theo sản phẩm */
  await page.evaluate(() => { WINMAP.select(-1); WINMAP.act._S.per = 'fy68'; WINMAP.setF({ view: 'act' }); }); await page.waitForTimeout(900);
  const t0 = await page.evaluate(() => document.querySelector('#sb .kpi b').textContent);
  await page.click('#sb [data-potp="chi"]'); await page.waitForTimeout(500);
  const t1 = await page.evaluate(() => ({ v: document.querySelector('#sb .kpi b').textContent, on: (document.querySelector('#sb [data-potp].on') || {}).textContent, h: document.querySelector('#sb .v53mx th').textContent }));
  ok(t1.on === 'Chỉ khâu' && t1.v !== t0, 'Tiềm năng & hoạt động ▸ chọn Chỉ khâu: dung lượng ' + t0 + ' ⇒ ' + t1.v + ' (' + t1.h + ')');
  if (mobile) { await page.evaluate(() => { WINMAP.sheet.to('full'); document.getElementById('sb').scrollTop = 0; }); await page.waitForTimeout(300); await page.screenshot({ path: path.join(OUT, 'v54_mobile.png') }); }
  else await page.screenshot({ path: path.join(OUT, 'v54_pot.png') });
  ok(!errs.length, 'không lỗi JS' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await ctx.close();
}
(async () => { const b = await chromium.launch(); await run(b, false); await run(b, true); await b.close(); console.log(fails ? fails + ' lỗi' : 'Tất cả đạt'); process.exit(fails ? 1 : 0); })();
