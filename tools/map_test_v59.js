/* Kiểm thử Tender Map v59 (07/12/2026, người dùng):
   ① bước Sales (Tiếp cận & thuyết phục) chưa điền mà tiến trình đã đi qua ⇒ dấu "?" (không ✓)
   ② bước Chuyển đổi: link thẳng tài liệu gốc (HSMT, biên bản mở thầu, danh sách hàng hóa…); bước đã tới mà chưa có file ⇒ "đang tải"
   ③ số trên tab Dao / Chỉ của "Địa bàn khác" có chú thích · ④ Hoạt động Sales (lượt chăm sóc) mặc định kỳ hiện tại FY
   Chạy:  python3 -m http.server 8771 (ở gốc repo)  rồi  NODE_PATH=$(npm root -g) node tools/map_test_v59.js [thư mục ảnh] */
const { chromium, devices } = require('playwright');
const path = require('path'), fs = require('fs');
const mock = require('./map_mock');
const BASE = process.env.BASE || 'http://localhost:8771';
const OUT = process.argv[2] || path.join(__dirname, '.shots');
fs.mkdirSync(OUT, { recursive: true });
let fails = 0;
const ok = (c, m) => { console.log((c ? '✅ ' : '❌ ') + m); if (!c) fails++; };
const ROW = (id, rev, at, pic, hosp, prov, stage, stName, items, tbmt, note) => [at, id, rev, pic, '', '', hosp, prov, '', 'Gói ' + hosp, tbmt || '', '', '', items.reduce((a, x) => a + x.qty, 0), 0, stage, stName, '', note || '', JSON.stringify(items), 'r' + id + rev, 'Tender Map', '', 'Viet Ha'];
const fyNow = (() => { const d = new Date(); return (d.getMonth() >= 8 ? d.getFullYear() + 1 : d.getFullYear()) - 1959; })();
async function run(b, mobile) {
  const ctx = await b.newContext(Object.assign({ serviceWorkers: 'block' }, mobile ? Object.assign({}, devices['Pixel 7'], { deviceScaleFactor: 2 }) : { viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 2 }));
  await ctx.addInitScript(() => { try { if (!sessionStorage.getItem('t59')) { sessionStorage.setItem('t59', '1'); localStorage.setItem('tm_tour_v1', '1'); localStorage.setItem('tm_view', 'win'); localStorage.setItem('tm_team', 'surg'); ['tm_hsum_min', 'tm_v56r', 'tm_near_min'].forEach(k => localStorage.removeItem(k)); } } catch (e) {} });
  const page = await ctx.newPage(), errs = [];
  page.on('pageerror', e => errs.push(e.message));
  const m = await mock.install(page, {});
  /* ghim: Sales đã giới thiệu ⇒ cấu hình ⇒ báo giá (đủ 3 bước) · dao: không có Theo dõi thầu, gói muasamcong đã có kết quả (đủ hồ sơ) · chỉ khâu: Sales ghi thẳng "Đang dự thầu", hệ thống ghi trúng ⇒ 3 bước Tiếp cận chưa điền */
  m.db.fu.push(ROW('FU1', 1, '2026-11-02 09:00:00', 'Viet Ha', 'Bệnh viện Mắt Nghệ An', 'Nghệ An', 2, 'Đã giới thiệu tới chuyên môn', [{ code: 'AZ35WS', qty: 300, kind: 'ghim' }]));
  m.db.fu.push(ROW('FU1', 2, '2026-11-10 09:00:00', 'Viet Ha', 'Bệnh viện Mắt Nghệ An', 'Nghệ An', 3, 'Đang xây cấu hình', [{ code: 'AZ35WS', qty: 300, kind: 'ghim' }]));
  m.db.fu.push(ROW('FU1', 3, '2026-11-20 09:00:00', 'Viet Ha', 'Bệnh viện Mắt Nghệ An', 'Nghệ An', 4, 'Đã gửi báo giá', [{ code: 'AZ35WS', qty: 300, kind: 'ghim' }]));
  m.db.fu.push(ROW('FU2', 1, '2026-11-15 09:00:00', 'Viet Ha', 'Bệnh viện Mắt Nghệ An', 'Nghệ An', 5, 'Đang dự thầu', [{ code: '1406', qty: 800, kind: 'chi' }], 'IB2600599999'));
  m.db.fu.push(ROW('FU2', 2, '2026-12-01 07:00:00', 'Hệ thống', 'Bệnh viện Mắt Nghệ An', 'Nghệ An', 7, 'Đã trúng thầu', [{ code: '1406', qty: 800, kind: 'chi' }], 'IB2600599999'));
  m.db.facHook = o => { (o.pipe || []).forEach(e => { if (e.b === 'IB2600611111') { e.tb.date = '2026-09-01'; e.date = '2026-09-01'; } }); return o; };   /* v69: giữ gói dao đã có kết quả là gói hiện tại */
  await page.addInitScript(o => { try { localStorage.setItem('mmh_tk', JSON.stringify({ tk: o.tk, exp: Date.now() + 864e5, user: { pic: 'Giang', email: 'mmh.product@manimedicalhanoi.com' } })); } catch (e) {} }, { tk: m.db.tk });
  await page.goto(BASE + '/map/index.html');
  await page.waitForFunction(() => window.WINMAP && WINMAP.pkgs().length > 0 && document.getElementById('load').style.display === 'none', null, { timeout: 20000 });
  await page.waitForTimeout(800);
  await page.evaluate(() => WINMAP.select(WINMAP.provIx('Nghệ An'))); await page.waitForTimeout(400);
  await page.evaluate(() => WINMAP.hosp('Mắt Nghệ An'));
  await page.waitForSelector('#mscx .v51c', { timeout: 15000, state: 'attached' }); await page.waitForTimeout(1600);
  const card = k => page.evaluate(k => { const c = document.querySelector('#v56tt .v56c[data-k="' + k + '"]'); if (!c) return null;
    const ph = [...c.querySelectorAll('.v57ph')];
    return { cls: ph.map(p => p.className.replace('v57ph ', '')), q: ph[0].querySelectorAll('.v59q').length, dots: [...ph[0].querySelectorAll('.v56n .dot')].map(d => d.textContent),
      sm: ph[0].querySelector('.lb small').textContent, cur: c.querySelector('.cur').textContent,
      docs: ['Kế hoạch LCNT', 'Mời thầu (HSMT)', 'Mở thầu', 'Kết quả'].map(lb => { const r = [...c.querySelectorAll('.v59hs>div')].find(d => (d.querySelector('.v69sb') || d.querySelector('b')).textContent.replace('▾', '').trim() === lb);
        return r ? [...r.querySelectorAll('.v59a,.v59w,.v59na,.v69t')].map(a => (a.tagName === 'A' ? 'a:' : '') + a.textContent.trim() + (a.href ? '@' + a.href.split('/').pop() : '')).join(', ') : ''; }),
      ind: [...ph[1].querySelectorAll('.v56n')].map(n => { const x = n.querySelector('.v59ni'); return x ? (x.classList.contains('w') || x.querySelector('.v56ic.wait') ? 'w' : x.textContent) : ''; }),
      strip: (c.querySelector('.v59hs') || {}).innerText || '' }; }, k);
  /* ① chỉ khâu: Tiếp cận chưa điền ⇒ "?" */
  await page.click('#v56tt [data-p8sel="chi"]'); await page.waitForTimeout(300);
  const C = await card('chi');
  ok(C && /miss/.test(C.cls[0]) && C.q === 1 && C.dots.join('') === '???' && /chưa cập nhật/.test(C.sm), 'chỉ khâu: giai đoạn Tiếp cận chưa điền ⇒ dấu ? (' + (C && C.cls[0] + ' · ' + C.dots.join(' ') + ' · ' + C.sm) + ')');
  /* ② link hồ sơ từng bước Chuyển đổi */
  ok(C && /Đã đọc HSMT/.test(C.docs[1]) && !/đang tải/.test(C.docs[1]), 'Mời thầu (HSMT): chưa có file nhưng đã đọc HSMT ⇒ ghi "Đã đọc HSMT…" (v69: không quay mãi) — ' + (C && C.docs[1]));
  ok(C && /Đã đọc biên bản/.test(C.docs[2]), 'Mở thầu: đã đọc bảng nhà thầu ⇒ ghi số nhà thầu, không quay — ' + (C && C.docs[2]));
  ok(C && /chưa tải hồ sơ kết quả/.test(C.docs[3]), 'Kết quả: hệ thống báo trúng nhưng chưa tải file ⇒ ghi tình trạng — ' + (C && C.docs[3]));
  ok(C && /^(Gói không có kế hoạch LCNT riêng.*|chưa thấy|)$/.test(C.docs[0].replace(/, a:Trang gói.*/, '')), 'Kế hoạch LCNT: gói không có KHLCNT riêng ⇒ ghi rõ — ' + (C && C.docs[0]));
  /* ghim: đủ 3 bước Sales ⇒ không có "?" */
  await page.click('#v56tt [data-p8sel="ghim"]'); await page.waitForTimeout(300);
  const G = await card('ghim');
  ok(G && !/miss/.test(G.cls[0]) && G.q === 0, 'ghim: Sales đã ghi đủ Giới thiệu · Danh mục · Báo giá ⇒ không có dấu ? (' + (G && G.cls.join(' | ') + ' · ' + G.dots.join(' ')) + ')');
  /* dao: gói đã có kết quả ⇒ link từng bước */
  await page.click('#v56tt [data-p8sel="dao"]'); await page.waitForTimeout(300);
  const D = await card('dao');
  ok(D && /a:HSMT · YCKT@hsmt/.test(D.docs[1]) && /a:TBMT@tb/.test(D.docs[1]) && /a:BB mở thầu@bb/.test(D.docs[2]) && /a:Hàng hóa trúng/.test(D.docs[3]) && /a:QĐ kết quả@qd/.test(D.docs[3]),
    'dao (gói đã có kết quả): HSMT · YCKT, TBMT | BB mở thầu | Hàng hóa trúng (Sheet), QĐ kết quả — ' + (D && D.docs.join(' || ')));
  ok(D && D.ind.slice(1).join(',') === '2,1,2', 'nút bước hiện số tài liệu gốc: ' + (D && D.ind.join(',')));
  /* v59b: bước hiện tại "sáng trưng": đúng 1 nút bước nổi, giai đoạn khác mờ; chưa có bước ⇒ bước 1 "bắt đầu từ đây" */
  const HL = await page.evaluate(() => { const c = document.querySelector('#v56tt .v56c'); const cur = c.querySelectorAll('.v56n.c'), ph = [...c.querySelectorAll('.v57ph')];
    return { n: cur.length, op: ph.map(p => getComputedStyle(p).opacity), now: (c.querySelector('.v59now') || {}).textContent || '', anim: cur[0] ? getComputedStyle(cur[0].querySelector('.dot')).animationName : '' }; });
  ok(HL.n === 1 && HL.op.filter(o => +o === 1).length >= 1 && HL.op.some(o => +o < 1) && HL.anim === 'v59glow', 'dao: 1 bước sáng (quầng nhấp nháy), giai đoạn khác mờ — opacity ' + HL.op.join('/') + ' · ' + HL.now);
  await page.click('#v56tt [data-p8sel="hook"]'); await page.waitForTimeout(300);
  const H0 = await page.evaluate(() => { const c = document.querySelector('#v56tt .v56c[data-k="hook"]'); if (!c) return null; const n = c.querySelector('.v56n.c');
    return { cls: n ? n.className : '', dot: n ? n.querySelector('.dot').textContent : '', ph: c.querySelector('.v57ph.cur .hr') ? c.querySelector('.v57ph.cur .hr').textContent : '', cur: c.querySelector('.cur').textContent }; });
  ok(H0 && /nx/.test(H0.cls) && H0.dot === '1' && /bắt đầu từ đây/.test(H0.ph), 'hook chưa có bước (' + (H0 && H0.cur) + ') ⇒ bước 1 sáng "bắt đầu từ đây" — ' + (H0 && H0.cls + ' · ' + H0.ph));
  if (!mobile) await page.locator('#v56tt').screenshot({ path: path.join(OUT, 'v59_tientrinh_hook.png') });
  await page.click('#v56tt [data-p8sel="dao"]'); await page.waitForTimeout(300);
  if (mobile) ok(D && /Hồ sơ/i.test(D.strip) && /BB mở thầu/.test(D.strip), 'điện thoại: hồ sơ hiện thành dải dưới tiến trình — ' + (D && D.strip.replace(/\n/g, ' ')));
  if (!mobile) { await page.click('#v56tt [data-p8sel="chi"]'); await page.waitForTimeout(300); await page.locator('#v56tt').screenshot({ path: path.join(OUT, 'v59_tientrinh_chi.png') });
    await page.click('#v56tt [data-p8sel="dao"]'); await page.waitForTimeout(300); await page.locator('#v56tt').screenshot({ path: path.join(OUT, 'v59_tientrinh_dao.png') }); }
  else { await page.evaluate(() => { WINMAP.sheet.to('full'); }); await page.waitForTimeout(400); await page.locator('#v56tt').screenshot({ path: path.join(OUT, 'v59_tientrinh_mobile.png') }); }
  /* ③ số trên tab Địa bàn khác */
  if (!mobile) { const N = await page.evaluate(() => { const nb = document.getElementById('hnear'); return nb && !nb.hidden ? { t: [...nb.querySelectorAll('.hnt button')].map(b => b.title).filter(Boolean), f: (nb.querySelector('.hnf') || {}).textContent || '' } : null; });
    ok(!N || /Gấp \/ Sớm/.test(N.f), 'Địa bàn khác: chú thích số trên tab = BV Gấp / Sớm — ' + (N ? N.f + ' · ' + N.t.join(' | ') : 'không hiện ở cơ sở này')); }
  /* ④ Hoạt động Sales mặc định kỳ hiện tại */
  await page.evaluate(() => WINMAP.select(-1));
  await page.click('#f-view button[data-v="act"]');
  await page.waitForFunction(() => window.WINMAP && WINMAP.act._S.loaded && document.querySelector('#va-per .pb'), null, { timeout: 15000 });
  const per = await page.$eval('#va-per .pb', e => e.textContent.trim());
  ok(per === 'FY' + fyNow + ' đến nay', 'Hoạt động Sales (lượt chăm sóc) mặc định kỳ FY' + fyNow + ' — ' + per);
  ok(!errs.length, 'không lỗi JS' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await ctx.close();
}
(async () => {
  const b = await chromium.launch();
  for (const mob of [false, true]) { console.log(mob ? '— điện thoại —' : '— máy tính —'); await run(b, mob); }
  await b.close(); console.log(fails ? fails + ' lỗi' : 'Tất cả đạt'); process.exit(fails ? 1 : 0);
})();
