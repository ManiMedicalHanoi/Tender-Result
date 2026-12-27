/* Kiểm thử Tender Map — nhóm Nha khoa + "Gửi email ngay" (30/11/2026). Chạy: python3 -m http.server 8771 (gốc repo) rồi NODE_PATH=$(npm root -g) node tools/map_test_dent.js [thư mục ảnh] */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const mock = require('./map_mock');
const BASE = process.env.BASE || 'http://localhost:8771';
const OUT = process.argv[2] || path.join(__dirname, '.shots');
fs.mkdirSync(OUT, { recursive: true });
let fails = 0;
const ok = (c, m) => { console.log((c ? '✅ ' : '❌ ') + m); if (!c) fails++; };
async function boot(b, o) {
  const ctx = await b.newContext({ serviceWorkers: 'block', viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(t => { try { localStorage.setItem('tm_tour_v1', '1'); if (t) localStorage.setItem('tm_team', t); } catch (e) {} }, o.team || '');
  const page = await ctx.newPage(), errs = [];
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  const m = await mock.install(page, {});
  await page.addInitScript(x => { try { localStorage.setItem('mmh_tk', JSON.stringify({ tk: x.tk, exp: Date.now() + 864e5, user: { pic: x.pic, email: x.mail } })); } catch (e) {} },
    { tk: m.db.tk, pic: o.as || 'Giang', mail: (o.mail || 'mmh.product') + '@manimedicalhanoi.com' });
  await page.goto(BASE + '/map/index.html');
  await page.waitForFunction(() => window.WINMAP && WINMAP.pkgs().length > 0 && document.getElementById('load').style.display === 'none', null, { timeout: 20000 });
  return { ctx, page, errs, db: m.db };
}
(async () => {
  const b = await chromium.launch();
  let { ctx, page, errs, db } = await boot(b, {});
  await page.waitForSelector('#f-team:not([hidden]) button');
  ok(await page.evaluate(() => [...document.querySelectorAll('#f-team button')].map(x => x.textContent).join('|') === 'Ngoại & Nhãn khoa|Nha khoa' && document.querySelector('#f-team .on').textContent === 'Ngoại & Nhãn khoa'),
    'Giang: thanh trên có nút chọn nhóm Ngoại & Nhãn khoa (đang chọn) | Nha khoa');
  await Promise.all([page.waitForNavigation(), page.click('#f-team [data-v="dent"]')]);
  await page.waitForFunction(() => window.WINMAP && WINMAP.pkgs().length > 0 && document.getElementById('load').style.display === 'none', null, { timeout: 20000 });
  db = page.__db || db;
  const d1 = await page.evaluate(() => ({ team: localStorage.getItem('tm_team'), sub: document.querySelector('.brand .bt span').textContent, on: document.querySelector('#f-team .on').textContent,
    pk: WINMAP.pkgs().map(p => p.hospital + '|' + p.items.map(i => i.g + (i.mani ? '*' : '')).join(',')), pics: [...document.querySelectorAll('#f-pic button')].map(x => x.textContent).join('|') }));
  ok(d1.team === 'dent' && /Nha khoa/.test(d1.sub) && d1.on === 'Nha khoa', 'bấm Nha khoa ⇒ tải lại ở nhóm Nha khoa (tiêu đề "Nha khoa · …")');
  ok(d1.pk.length >= 3 && d1.pk.some(x => /jizai\*/.test(x) && /diaburs/.test(x)) && d1.pk.some(x => /handfile\*/.test(x)) && d1.pk.some(x => /composite/.test(x)),
    'Kết quả thầu nha khoa (wDentMap): 3 gói, nhóm SP nha khoa (JIZAI MANI, mũi khoan, trâm tay MANI, composite) — ' + d1.pk.join(' ; '));
  ok(/Cả nhóm\|Viet\|Vinh\|Phuong/.test(d1.pics), 'địa bàn nhóm Nha khoa: Cả nhóm · Viet · Vinh · Phuong');
  await page.screenshot({ path: path.join(OUT, 'dent1_ketqua.png') });
  // Theo dõi thầu nhóm Nha khoa = cơ hội thầu CRM Dental
  await page.evaluate(() => WINMAP.setF({ view: 'fu' }));
  await page.waitForFunction(() => /Răng Hàm Mặt/.test(document.getElementById('sb').textContent), null, { timeout: 10000 }).catch(() => {});
  const fuTxt = await page.evaluate(() => document.getElementById('sb').textContent);
  ok(/Răng Hàm Mặt/.test(fuTxt), 'Theo dõi thầu nhóm Nha khoa: đọc cơ hội thầu từ CRM Dental (fuList) — có BV Răng Hàm Mặt TW');
  await page.screenshot({ path: path.join(OUT, 'dent2_theodoi.png') });
  await page.click('[data-fu-new]');
  await page.waitForSelector('#fudlg:not([hidden]) .kd button');
  const kinds = await page.evaluate(() => [...document.querySelectorAll('#fudlg .kd button')].map(x => x.textContent));
  ok(kinds.length === 10 && kinds[0] === 'DIA-BURS' && kinds.includes('Composite') && kinds.includes('Dụng cụ trám bít'), 'form Thêm gói nhóm Nha khoa: 10 nhóm sản phẩm (DIA-BURS … Tẩy trắng) — ' + kinds.join(', '));
  await page.fill('#fm-fq', 'bach mai'); await page.waitForSelector('#fm-fr:not([hidden]) [data-i]', { timeout: 5000 }).catch(() => {});
  const hasR = await page.$('#fm-fr [data-i]'); if (hasR) await hasR.click();
  await page.fill('[data-ln="qty"]', '30');
  await page.click('[data-fm="save"]');
  await page.waitForFunction(() => document.getElementById('fudlg').hidden, null, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(800);
  const sv0 = (db.dentSaves || [])[0], sv = sv0 && Object.assign({}, sv0, { items: JSON.stringify(typeof sv0.items === 'string' ? JSON.parse(sv0.items) : sv0.items) });
  ok(!!sv && JSON.parse(sv.items)[0].kind === 'diaburs' && JSON.parse(sv.items)[0].code === 'DIA-BURS' && JSON.parse(sv.items)[0].qty === 30, 'lưu gói nha khoa không cần mã: gửi CRM Dental fuSave nhóm DIA-BURS × 30' + (sv ? '' : ' (chưa gửi)'));
  // Gửi email ngay (tab Gói thầu, tỉnh)
  await page.evaluate(() => WINMAP.setF({ view: 'pk' }));
  await page.evaluate(() => WINMAP.pkg.sel(WINMAP.provIx('Hà Nội')));
  await page.waitForSelector('[data-pk-now]', { timeout: 8000 });
  await page.click('[data-pk-now]');
  await page.waitForFunction(() => /Email sẽ tới hộp thư/.test(document.body.textContent), null, { timeout: 8000 }).catch(() => {});
  const nc = (db.nowCalls || [])[0], nh = (db.nowHub || [])[0];
  ok(!!nc && nc.prov === 'Hà Nội' && nc.line === 'dent' && !!nh && nh.ref === 'S0123456789', 'Gói thầu ▸ tỉnh ▸ "Gửi email ngay": soát (wNotifyNow prov + line dent) ⇒ Training Hub rhNotifyNow (ref) ⇒ báo "Email sẽ tới hộp thư"');
  await page.screenshot({ path: path.join(OUT, 'dent3_guiemail.png') });
  ok(!errs.length, 'không lỗi JS: ' + errs.slice(0, 3).join(' | '));
  await ctx.close();
  // Sales Nha khoa (Vinh) lần đầu ⇒ tự sang Nha khoa, khoá Miền Trung
  ({ ctx, page, errs, db } = await boot(b, { as: 'Vinh', mail: 'mmh.vinh' }));
  await page.waitForFunction(() => localStorage.getItem('tm_team') === 'dent' && window.WINMAP && WINMAP.scope && WINMAP.scope.locked && WINMAP.scope.locked(), null, { timeout: 15000 }).catch(() => {});
  const v = await page.evaluate(() => ({ team: localStorage.getItem('tm_team'), pic: WINMAP.scope.pic(), lock: WINMAP.scope.locked() }));
  ok(v.team === 'dent' && v.pic === 'Vinh' && v.lock, 'Vinh đăng nhập lần đầu ⇒ tự sang nhóm Nha khoa, khoá địa bàn Miền Trung');
  ok(!errs.length, 'không lỗi JS (Vinh): ' + errs.slice(0, 3).join(' | '));
  await ctx.close();
  // Gửi email ngay ở nhóm Ngoại & Nhãn khoa (chi tiết cơ sở)
  ({ ctx, page, errs, db } = await boot(b, { team: 'surg' }));
  await page.evaluate(() => WINMAP.setF({ view: 'pk' }));
  await page.evaluate(() => WINMAP.pkg.sel(WINMAP.provIx('Nghệ An')));
  await page.waitForSelector('[data-pk-now]', { timeout: 8000 });
  await page.click('[data-pk-now]'); await page.waitForTimeout(800);
  ok((db.nowCalls || [])[0] && db.nowCalls[0].line === 'surg', 'nhóm Ngoại & Nhãn khoa: Gửi email ngay gửi line = surg');
  ok(!errs.length, 'không lỗi JS (surg): ' + errs.slice(0, 3).join(' | '));
  await b.close();
  console.log(fails ? '\n' + fails + ' lỗi' : '\nTất cả đều đạt'); process.exit(fails ? 1 : 0);
})();
