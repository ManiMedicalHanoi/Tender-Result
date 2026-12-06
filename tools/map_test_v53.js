/* Kiểm thử Tender Map v53 (05/12/2026): Giá trị/Số lượng + VND/USD trong Bộ lọc · doanh số 1 dòng · chi tiết cơ sở chia tab · link hồ sơ ở Lịch sử
   · xếp theo dung lượng · Hoạt động ▸ Tiềm năng & hoạt động (bản đồ dung lượng + lượt Sales theo nhóm khách hàng).
   Chạy:  python3 -m http.server 8771 (ở gốc repo)  rồi  NODE_PATH=$(npm root -g) node tools/map_test_v53.js [thư mục ảnh] */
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
  await ctx.addInitScript(() => { try { if (!sessionStorage.getItem('t53')) { sessionStorage.setItem('t53', '1'); localStorage.setItem('tm_tour_v1', '1'); localStorage.setItem('tm_view', 'win'); ['tm_act_pot', 'tm_act_cov', 'tm_rv_min', 'tm_act_srt'].forEach(k => localStorage.removeItem(k)); } } catch (e) {} });
  const page = await ctx.newPage(), errs = [];
  await page.addInitScript(() => { try { if (!sessionStorage.getItem('tm_dtab')) sessionStorage.setItem('tm_dtab', 'goi'); window.__dtabKeep = 1; } catch (e) {} });   /* v58: app luôn mở tab Tiến trình khi chọn bệnh viện — bài kiểm cũ giữ tab đã chọn */   /* v56: tab mặc định Tiến trình — bài kiểm cũ xem tab Gói thầu */
  page.on('pageerror', e => errs.push(e.message));
  await page.route(/drive\.google\.com\/thumbnail/, r => r.fulfill({ status: 200, contentType: 'image/jpeg', body: PHOTO }));
  await page.route(/basemaps\.cartocdn\.com/, r => r.fulfill({ status: 200, contentType: 'image/png', body: TILE }));
  const m = await mock.install(page, {});
  await page.addInitScript(o => { try { localStorage.setItem('mmh_tk', JSON.stringify({ tk: o.tk, exp: Date.now() + 864e5, user: { pic: 'Giang', email: 'mmh.product@manimedicalhanoi.com' } })); } catch (e) {} }, { tk: m.db.tk });
  await page.goto(BASE + '/map/index.html');
  await page.waitForFunction(() => window.WINMAP && WINMAP.pkgs().length > 0 && document.getElementById('load').style.display === 'none', null, { timeout: 20000 });
  await page.waitForFunction(() => WINMAP.act.loaded(), null, { timeout: 15000 }).catch(() => {});
  if (!mobile) {
    const top = await page.evaluate(() => ({ m: !!document.querySelector('#top #f-m, #top #f-cur'), d: !!document.querySelector('#fdrw #f-m') && !!document.querySelector('#fdrw #f-cur') }));
    ok(!top.m && top.d, 'Giá trị / Số lượng, VND / USD nằm trong Bộ lọc (không còn ở thanh trên)');
    await page.waitForSelector('#rvbar .rvl', { timeout: 8000 }).catch(() => {});
    const rv = await page.evaluate(() => { const r = document.getElementById('rvbar'); return { min: r.classList.contains('rvmin'), h: r.offsetHeight, t: r.innerText.replace(/\n/g, ' ') }; });
    ok(rv.min && rv.h < 60, 'Doanh số ước tính 1 dòng (' + rv.h + ' px): ' + rv.t.slice(0, 120));
    await page.click('#rvbar .rvl'); await page.waitForTimeout(150);
    ok(await page.evaluate(() => !!document.querySelector('#rvbar table.rvt')), 'bấm ⇒ mở bảng doanh số');
    await page.click('#rvbar .rvx'); await page.waitForTimeout(150);
  }
  /* chi tiết cơ sở: tab */
  await page.evaluate(() => WINMAP.select(WINMAP.provIx('Nghệ An'))); await page.waitForTimeout(400);
  await page.evaluate(() => WINMAP.hosp('Mắt Nghệ An'));
  await page.waitForSelector('#mscx .v51c', { timeout: 15000 }); await page.waitForTimeout(900);
  const T = await page.evaluate(() => [...document.querySelectorAll('#sb .v53tabs button')].map(b => (b.classList.contains('on') ? '[' : '') + b.textContent + (b.classList.contains('on') ? ']' : '')));
  ok(T.length >= 3 && /\[Gói thầu\]/.test(T.join()), 'chi tiết cơ sở chia tab: ' + T.join(' · '));
  await page.click('#sb .v53tabs [data-dtab="ls"]'); await page.waitForTimeout(150);
  const ls = await page.evaluate(() => ({ vis: !!document.querySelector('#sb .v53pane.on[data-dtab="ls"] .hist, #sb .v53pane.on[data-dtab="ls"] .note'), goi: getComputedStyle(document.getElementById('mscx').closest('.v53pane')).display, links: document.querySelectorAll('#sb .hist .ev .v52q').length }));
  ok(ls.vis && ls.goi === 'none', 'tab Lịch sử trúng thầu: chỉ hiện lịch sử (gói đang diễn ra ẩn)');
  ok(ls.links >= 1, 'Lịch sử trúng thầu có link hồ sơ (' + ls.links + ' gói)');
  console.log('    lịch sử có link hồ sơ: ' + ls.links + ' gói · ' + await page.evaluate(() => [...document.querySelectorAll('#sb .hist .ev')].map(e => e.dataset.tb).join(',')));
  if (!mobile) await page.locator('.side').screenshot({ path: path.join(OUT, 'v53_tabs.png') });
  await page.click('#sb .v53tabs [data-dtab="goi"]');
  /* Hoạt động ▸ Tiềm năng & hoạt động (mặc định) */
  await page.evaluate(() => { WINMAP.select(-1); WINMAP.act._S.per = 'fy68'; WINMAP.setF({ view: 'act' }); }); await page.waitForTimeout(900);
  const P = await page.evaluate(() => ({ t: document.getElementById('sh-t').textContent, rows: [...document.querySelectorAll('#sb .v53mx tbody tr')].map(r => r.innerText.replace(/\s+/g, ' ')), prov: document.querySelectorAll('#sb .v53pl .r').length,
    lbl: [...document.querySelectorAll('#map .bdg text')].map(x => x.textContent).slice(0, 6), ins: (document.querySelector('#sb .v53ins') || {}).textContent || '' }));
  ok(/Tiềm năng & hoạt động/.test(P.t), 'Hoạt động mặc định mở "Tiềm năng & hoạt động"');
  P.rows.forEach(r => console.log('    ' + r));
  ok(P.rows.length >= 2, 'bảng lượt Sales theo nhóm khách hàng (sao) — ' + P.rows.length + ' nhóm');
  ok(P.prov >= 1 && P.lbl.some(x => /%$/.test(x)), 'bản đồ: tỉnh có nhãn % đã tiếp cận (' + P.lbl.join(', ') + '), ' + P.prov + ' tỉnh trong danh sách');
  console.log('    ' + P.ins);
  if (!mobile) await page.screenshot({ path: path.join(OUT, 'v53_pot.png') });
  await page.click('#sb [data-potg="st"]'); await page.waitForTimeout(200);
  const st = await page.evaluate(() => [...document.querySelectorAll('#sb .v53mx tbody tr td:first-child')].map(x => x.textContent));
  ok(st.some(x => /Đang|HĐ|NPP|KHLCNT/.test(x)), 'đổi sang theo tình trạng thầu: ' + st.join(' · '));
  await page.click('#sb .v53pl .r'); await page.waitForTimeout(600);
  const P2 = await page.evaluate(() => ({ t: document.getElementById('sh-t').textContent, n: document.querySelectorAll('#sb .it .v54ps').length }));
  ok(/Tiềm năng & hoạt động · /.test(P2.t) && P2.n >= 1, 'bấm 1 tỉnh ⇒ bệnh viện của tỉnh (có dung lượng cạnh sao): ' + P2.t);
  /* Khách đã tiếp cận + xếp theo dung lượng */
  await page.evaluate(() => WINMAP.select(-1)); await page.waitForTimeout(300);
  await page.evaluate(() => { const b = [...document.querySelectorAll('#sb [data-cov]')].find(x => /đã tiếp cận/.test(x.textContent)); b.click(); }); await page.waitForTimeout(500);
  await page.evaluate(() => { const b = document.querySelector('#sb [data-cov="all"]'); if (b) b.click(); }); await page.waitForTimeout(500);
  await page.click('#sb [data-srt="cap"]'); await page.waitForTimeout(400);
  const S = await page.evaluate(() => [...document.querySelectorAll('#sb .exp')][0] ? [...[...document.querySelectorAll('#sb .exp')][0].querySelectorAll('.it .v54ps')].map(x => x.textContent) : []);
  ok(S.length >= 2 && /Khách hàng đã tiếp cận/.test(await page.evaluate(() => document.getElementById('sh-t').textContent)), 'Khách đã tiếp cận ▸ xếp theo dung lượng: ' + S.join(' | '));
  if (!mobile) await page.locator('.side').screenshot({ path: path.join(OUT, 'v53_sort.png') });
  else { await page.evaluate(() => { const b = document.querySelector('#sb [data-pot]'); b.click(); }); await page.waitForTimeout(600); await page.evaluate(() => { WINMAP.sheet.to('full'); document.getElementById('sb').scrollTop = 0; }); await page.waitForTimeout(400); await page.screenshot({ path: path.join(OUT, 'v53_mobile.png') }); }
  ok(!errs.length, 'không lỗi JS' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await ctx.close();
}
(async () => { const b = await chromium.launch(); await run(b, false); await run(b, true); await b.close(); console.log(fails ? fails + ' lỗi' : 'Tất cả đạt'); process.exit(fails ? 1 : 0); })();
