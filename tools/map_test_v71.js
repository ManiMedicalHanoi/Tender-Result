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
  /* v73: 3 gói Sales đang theo dõi (1 phòng khám tư nhân không có trong kho thầu, 1 gói hệ thống tự cập nhật) */
  [['FU-1', 'Viet Ha', 'Bệnh viện Mắt Nghệ An', 'Nghệ An', 'Dao mổ 2027', '', 3], ['FU-2', 'Khang', 'Phòng khám Mắt Tư nhân Ví Dụ', 'Hồ Chí Minh', 'Mua dao Slit', '', 12], ['FU-3', 'Viet Ha', 'Bệnh viện Mắt Trung ương', 'Hà Nội', 'Vật tư 2026', 'IB2600599999', 5]].forEach((x, i) =>
    m.db.fu.push(['2026-11-0' + (i + 1) + ' 09:00:00', x[0], 1, x[1], '', '', x[2], x[3], '', x[4], x[5], '', 'MSL28SH 500', 500, 0, x[6], '', '', '', JSON.stringify([{ kind: 'dao', code: 'MSL28SH', qty: 500 }]), 'seed' + i, 'test', '', '']));
  await page.addInitScript(o => { try { localStorage.setItem('mmh_tk', JSON.stringify({ tk: o.tk, exp: Date.now() + 864e5, user: { pic: 'Giang', email: 'mmh.product@manimedicalhanoi.com' } })); } catch (e) {} }, { tk: m.db.tk });
  await page.goto(BASE + '/map/index.html' + (q || ''));
  await page.waitForFunction(() => window.WINMAP && WINMAP.pkgs().length > 0 && document.getElementById('load').style.display === 'none', null, { timeout: 20000 });
  await page.waitForSelector('#v77 .v85k', { timeout: 15000 });
  ok(await page.$eval('.stabs .tab.on', e => e.dataset.tab === 'ov'), 'vào là mở Tổng quan');
  await page.click('.stabs [data-tab="fl"]'); await page.waitForSelector('#sb .v71t', { timeout: 15000 });
  return { ctx, page, errs };
}
(async () => {
  const b = await chromium.launch();
  /* ① Tender Map riêng: vẫn đủ 3 chế độ, bảng bên 4 mục */
  let { ctx, page, errs } = await boot(b, { width: 1500, height: 920 });
  ok(await page.$eval('#f-view', e => getComputedStyle(e).display === 'none') && await page.evaluate(() => WINMAP.F.view === 'win'), 'Tender Map riêng: 1 chế độ xem (bỏ Cơ hội Sales · Hoạt động Sales)');
  const T = await page.$$eval('#sb .v71t .l', l => l.map(x => x.textContent));
  ok(T.join('|') === 'Existing Tender · còn trên 12 tháng|MANI đến hạn thầu lại|Hãng khác đang giữ|Pending Tender', 'bảng bên 4 mục: ' + T.join(' | '));
  ok(await page.$eval('.mapui', e => getComputedStyle(e).display === 'none'), 'bỏ nút phóng to / thu nhỏ');
  const L = await page.$eval('#rvbar', e => ({ g: [...e.querySelectorAll('.v71g .v71h>span')].map(x => x.textContent), x: !e.querySelector('.v71x') }));
  ok(L.g.length === 3 && /Existing Tender/.test(L.g[0]) && /Đã ra hồ sơ/.test(L.g[1]) && /Chưa ra hồ sơ/.test(L.g[2]) && L.x, 'khối doanh số bên trái: ' + L.g.join(' · ') + (L.x ? ' (biểu đồ hết hạn đã chuyển sang Tổng quan)' : ' — biểu đồ hết hạn vẫn ở khối trái'));
  for (const k of ['E', 'R', 'N', 'D']) { await page.click(`#sb [data-v71s="${k}"]`); await page.waitForTimeout(300);
    const s = await page.$eval('#sb', e => ({ on: (e.querySelector('.v71t.on .l') || {}).textContent, n: e.querySelectorAll('.v66r').length, tb: e.querySelectorAll('.v71tb').length }));
    ok(s.n > 0 || s.tb > 0, `mục ${k}: ${s.on} · ${s.n} dòng${s.tb ? ' · ' + s.tb + ' bảng (miền / tỉnh)' : ''}`); }
  await page.click('#sb [data-v71s="N"]'); await page.waitForTimeout(200);
  const before = await page.$$eval('#sb .v66r', l => l.length);
  await page.click('#sb [data-v71b="n"]'); await page.waitForTimeout(200);
  const after = await page.$$eval('#sb .v66r .v71tg .tg.no', l => l.length), rows = await page.$$eval('#sb .v66r', l => l.length);
  ok(rows <= before && after === rows, `New ▸ Cần follow up: ${rows}/${before} dòng, đều "Chưa cập nhật"`);
  await page.click('#rvbar [data-v71seg="N"]'); await page.waitForTimeout(300);
  ok(await page.$eval('#sb .v71t.on .l', e => /Hãng khác đang giữ/.test(e.textContent)), 'bấm Chưa ra hồ sơ ở khối bên trái ⇒ mở danh sách hãng khác đang giữ ở bảng bên');
  /* v71c: hợp đồng hết hạn 12 tháng tới ở tab Tổng quan (3 tab) · mục phủ hết bệnh viện khi bấm 1 nhóm SP */
  await page.click('.stabs [data-tab="ov"]'); await page.waitForTimeout(500);
  { const v = await page.$eval('#v77', e => e.innerText.replace(/\s+/g, ' ')); ok(/tổng thị trường/i.test(v) && /Existing Tender/.test(v) && /Đã ra hồ sơ/.test(v) && /Chưa ra hồ sơ/.test(v), 'Tổng quan: tổng thị trường = 3 nhóm');
    const w = await page.evaluate(() => { const m = document.querySelector('#v88 .v88m'), c = [...m.children]; return { n: c.length, t: m.querySelectorAll('.t').length, w: Math.round(c.reduce((a, x) => a + x.offsetWidth, 0) + 3 * (c.length - 1)), W: m.offsetWidth, out: [...m.querySelectorAll('.t')].filter(t => { const r = t.getBoundingClientRect(), p = t.parentElement.getBoundingClientRect(); return r.right > p.right + 1.5 || r.bottom > p.bottom + 1.5; }).length }; }); ok(w.n >= 2 && w.t >= w.n && Math.abs(w.w - w.W) <= 24 && !w.out, 'toàn cảnh thị trường: ' + JSON.stringify(w));
    await page.click('#v88 [data-tmz]'); ok(await page.$eval('#v88z .t', e => e.offsetWidth > 0), 'phóng to toàn cảnh'); await page.keyboard.press('Escape'); ok(!(await page.$('#v88z')), 'Esc đóng toàn cảnh'); await page.click('#v88 [data-tml="p"]'); ok((await page.$$('#v88 [data-tmv]')).length > 0, 'xem theo tỉnh'); await page.click('#v88 [data-tml="h"]');
    const pc = await page.$$eval('#v77 .v85k > button > b', x => x.map(y => parseInt(y.textContent) || 0)); ok(pc.length === 3 && pc.reduce((a, b) => a + b, 0) === 100, '3 nhóm cộng đủ 100%: ' + pc.join(' + '));
    await page.click('#v77 [data-v77q="1"]'); const sl = await page.$eval('#v77 .v77t b', e => e.textContent); ok(/cái|sợi/.test(sl), 'xem theo số lượng: ' + sl);
    for (const k of ['e', 'p', 'n']) { await page.click(`#v77 [data-v77t="${k}"]`); const r = await page.evaluate(() => { const g = [...document.querySelectorAll('#v77 .v85t button')]; const n0 = document.querySelectorAll('#v77 .v77l .v71er').length; if (g[1]) g[1].click(); return { n0, tags: g.length, n1: document.querySelectorAll('#v77 .v77l .v71er').length }; }); ok(r.n0 === 0 || (r.tags > 1 && r.n1 > 0 && r.n1 <= r.n0), 'nhóm ' + k + ': ' + JSON.stringify(r)); }
    await page.click('#v77 [data-v77t="e"]'); ok((await page.$$('#v77 .v77l .v71er')).length > 0, 'bấm 1 loại thì ra danh sách bệnh viện'); await page.click('#v77 [data-v77q="0"]'); }
  const ex = await page.evaluate(() => ({ t: [...document.querySelectorAll('#v71exp [data-v71et] span')].map(e => e.textContent), c: document.querySelectorAll('#v71exp .v71ec .c').length, l: !document.querySelector('#rvbar .v71x') }));
  ok(ex.t.length === 3 && /MANI đến hạn/.test(ex.t[0]) && /hãng khác/i.test(ex.t[1]) && ex.c === 12 && ex.l, 'Tổng quan: hợp đồng hết hạn 12 tháng tới, tab ' + ex.t.join(' | ') + ' (không còn ở khối bên trái)');
  const n0 = await page.$$eval('#v71exp .v71er', l => l.length); await page.click('#v71exp [data-v71et="m"]'); await page.waitForTimeout(200);
  const n1 = await page.$$eval('#v71exp .v71er', l => l.length), allM = await page.$$eval('#v71exp .v71er', l => l.every(x => x.classList.contains('m')));
  ok(n1 <= n0 && allM, `tab MANI đang giữ: ${n1}/${n0} dòng, đều MANI`);
  /* v72: hết hạn tính theo TIỀN, 2 cách tính (giá trúng thầu · giá MMH), bỏ tab lặp */
  const mon = () => page.evaluate(() => ({ b: [...document.querySelectorAll('#v71exp .v71et b')].map(x => x.textContent), t: [...document.querySelectorAll('#v71exp .v71ec .t')].map(x => x.textContent).filter(Boolean) }));
  const w = await mon(); await page.click('#v71exp [data-v72vm="m"]'); await page.waitForTimeout(400); const mm = await mon();
  ok(w.b.every(x => /[$đ]|tr|tỷ/.test(x)) && w.t.length > 0 && w.t.every(x => /[$đ]|tr|tỷ/.test(x)) && w.b[0] !== mm.b[0], `hết hạn theo tiền: giá trúng thầu ${w.b[0]} · giá MMH ${mm.b[0]}`);
  await page.click('#v71exp [data-v72vm="w"]'); await page.waitForTimeout(300);
  const tb = await page.$$eval('.stabs [data-tab]', l => l.map(x => x.textContent)); ok(tb.join('|') === 'Tổng quan|Follow up|Sales cập nhật|Hiệu quả NPP|Dự báo số lượng', 'tab con: ' + tb.join(' | '));
  /* v73: khối doanh số chỉ còn Kỳ vọng · Đang giao hồ sơ; trang Sales cập nhật (mọi gói đang theo dõi, thêm gói, cập nhật) */
  { const l = await page.$$eval('#rvbar .v75r > div > span:not(.v76s)', x => x.map(y => { const c = y.cloneNode(true); c.querySelectorAll('.v76s').forEach(z => z.remove()); return c.textContent.replace(/ \d+ BV/, ''); })); ok(l.join('|') === 'Từ FY67|Có kết quả trong FY68|Đang mời thầu|Đang chấm thầu|Expected|Not Yet Updated', 'khối doanh số: ' + l.join(' · '));
    const sums = await page.evaluate(() => { const z = t => { const m = /\$([\d.,]+)( triệu)?/.exec(t || ''); return m ? parseFloat(m[1].replace(/\./g, '').replace(',', '.')) * (m[2] ? 1e6 : 1) : 0; }; return [...document.querySelectorAll('#rvbar .v71g')].filter(g => g.querySelector('.v75r')).map(g => [z(g.querySelector('.v71h b').textContent), [...g.querySelectorAll('.v75r b')].reduce((a, b) => a + z(b.textContent), 0)]); }); ok(sums.every(x => Math.abs(x[0] - x[1]) <= Math.max(1500, x[0] * .03)), 'tổng mỗi khối = tổng các loại: ' + JSON.stringify(sums));
    await page.click('.stabs [data-tab="sc"]'); await page.waitForTimeout(400);
    await page.click('[data-v73f="all"]'); const n = await page.$$eval('.v73r', x => x.length), nu = await page.$$eval('.v73r [data-fu-up]', x => x.length);
    ok(n > 0 && !!(await page.$('.v73hd [data-fu-new]')), `Sales cập nhật: ${n} gói, ${nu} gói có nút Cập nhật`);
    await page.screenshot({ path: path.join(OUT, 'v73_sales.png') });
    await page.click('.v73hd [data-fu-new]'); await page.waitForTimeout(400); ok(await page.evaluate(() => !document.getElementById('fudlg').hidden), 'nút + Thêm gói theo dõi mở form'); await page.keyboard.press('Escape'); await page.waitForTimeout(200);
    if (nu) { await page.click('.v73r [data-fu-up]'); await page.waitForTimeout(400); ok(await page.evaluate(() => !document.getElementById('fudlg').hidden), 'nút Cập nhật mở form đúng gói'); await page.keyboard.press('Escape'); await page.waitForTimeout(200); }
    await page.click('.stabs [data-tab="fl"]'); await page.waitForTimeout(500); await page.click('[data-v71s="N"]'); await page.waitForTimeout(300); const up = await page.$('[data-v73up]'); ok(!!up, 'Follow up: dòng Renew / New có nút Cập nhật');
    if (up) { await up.click(); await page.waitForTimeout(500); ok(await page.evaluate(() => !document.getElementById('fudlg').hidden), 'nút Cập nhật ở Follow up mở form'); await page.keyboard.press('Escape'); await page.waitForTimeout(200); }
    await page.click('.stabs [data-tab="ov"]'); await page.waitForTimeout(300); }
  await page.evaluate(() => WINMAP.select(WINMAP.provIx('Hồ Chí Minh'))); await page.waitForTimeout(500);
  const tN = await page.$eval('[data-v43pt="N"] b', e => parseInt(e.textContent, 10));
  await page.click('[data-v43pt="N"]'); await page.waitForTimeout(400); ok(await page.$$eval('.v43list .v43r', l => l.length) === tN, 'số ở ô New của tỉnh = số dòng danh sách: ' + tN);
  const dr = await page.evaluate(() => ({ t: [...document.querySelectorAll('.v71seg button')].map(b => b.textContent.replace(/^\d+/, '')), on: (document.querySelector('.v71seg button.on') || {}).textContent || '', ex: !!document.querySelector('#v71exp'), tg: [...document.querySelectorAll('.v43list .v71tg')].every(t => t.children.length === 3) && document.querySelectorAll('.v43list .v71tg').length > 0 }));
  ok(dr.t.join('|') === 'Tất cả|Existing Tender|MANI đến hạn thầu lại|Hãng khác đang giữ' && /hãng khác/i.test(dr.on) && !dr.ex && dr.tg, 'bấm ô tỉnh ⇒ Existing / Renew / New + 3 nhãn (Sales · hoạt động trong kỳ · hồ sơ thầu): ' + dr.t.join(' | '));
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
