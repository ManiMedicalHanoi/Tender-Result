/* Kiểm thử 2 ngôn ngữ (VI | EN) + chữ i giải thích nhóm bệnh viện của Tender Map.
   Chạy:  python3 -m http.server 8771 (ở gốc repo)  rồi  NODE_PATH=$(npm root -g) node tools/i18n_test.js [thư mục ảnh] */
const { chromium } = require('playwright');
const mock = require('./map_mock');
const BASE = process.env.BASE || 'http://localhost:8771', OUT = process.argv[2] || '';
let fails = 0; const ok = (c, m) => { console.log((c ? '✅ ' : '❌ ') + m); if (!c) fails++; };
const VN = /[ăâđêôơưàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]/i;
async function boot(b, vp, lang) {
  const ctx = await b.newContext({ viewport: vp, isMobile: vp.width < 700, hasTouch: vp.width < 700, serviceWorkers: 'block' }), page = await ctx.newPage(), errs = [];
  page.on('pageerror', e => errs.push(e.message)); const m = await mock.install(page, {});
  await page.addInitScript(a => { localStorage.setItem('tm_tour_v1', '1'); localStorage.setItem('mmh_tk', JSON.stringify({ tk: a, exp: Date.now() + 3e10, user: { pic: 'Giang', name: 'Giang', level: 'admin', admin: 1 } })); }, m.db.tk);
  await page.goto(BASE + '/map/index.html?lang=' + lang); await page.waitForSelector('#v77 .v85k', { timeout: 30000 }).catch(() => {}); await page.waitForTimeout(1500); return { ctx, page, errs }; }
(async () => { const b = await chromium.launch();
  const run = async lang => { const { ctx, page, errs } = await boot(b, { width: 1440, height: 950 }, lang), en = lang === 'en';
    const T = await page.$$eval('.stabs [data-tab]', l => l.map(x => x.textContent)); ok(T[0] === (en ? 'Overview' : 'Tổng quan'), lang + ': tab ' + T.join(' | '));
    const lab = await page.$$eval('.stabs [data-tab], .v71h>span, #v77 .t, #v77 .y em, .c64l, button.btn', l => l.map(x => x.textContent.trim()).filter(Boolean)); const left = lab.filter(x => VN.test(x));
    ok(en ? !left.length : left.length > 5, lang + ': ' + lab.length + ' nhãn, còn chữ Việt: ' + left.slice(0, 5).join(' | '));
    const k = await page.$$eval('.dfi', l => [...new Set(l.map(x => x.dataset.df))]); ok(['ex', 'op', 'pd', 'nt', 'cf', 'wn', 'pm', 'pc', 'du', 'fr'].every(x => k.includes(x)), lang + ': đủ chữ i cho các nhóm: ' + k.join(' '));
    for (const d of ['ex', 'pd', 'nt', 'op']) { await page.hover(`#v77 .dfi[data-df="${d}"]`); await page.waitForTimeout(250); const t = await page.evaluate(() => { const p = document.querySelector('.dfp'); if (!p) return null; const r = p.getBoundingClientRect(); return { t: p.innerText, in: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight }; }); ok(t && t.in && t.t.length > 60 && !/[{}]/.test(t.t) && VN.test(t.t) !== en, `${lang}: rê chuột "${d}" ⇒ ${t ? t.t.split('\n')[0] : 'không hiện'}`); if (OUT && d === 'pd') await page.screenshot({ path: OUT + '/i18n_' + lang + '.png' }); }
    await page.mouse.move(5, 5); await page.waitForTimeout(150); ok(!(await page.$('.dfp')), lang + ': rời chuột ⇒ khung giải thích tắt');
    const st = await page.evaluate(() => (document.querySelector('#v77 .k-p') || {}).className || ''); await page.click('#v77 .dfi[data-df="pd"]'); ok(await page.evaluate(() => (document.querySelector('#v77 .k-p') || {}).className || '') === st, lang + ': bấm chữ i không mở / đóng ô');
    await page.click(`.lgs [data-lg="${en ? 'vi' : 'en'}"]`); await page.waitForSelector('.stabs [data-tab]', { timeout: 30000 }); await page.waitForTimeout(800); ok((await page.$eval('.stabs [data-tab]', e => e.textContent)) === (en ? 'Tổng quan' : 'Overview'), lang + ': bấm nút ngôn ngữ ⇒ đổi sang ngôn ngữ kia');
    ok(!errs.length, lang + ': không lỗi trang ' + errs.join(' | ')); await ctx.close(); };
  const mob = async lang => { const { ctx, page, errs } = await boot(b, { width: 390, height: 844 }, lang); await page.evaluate(() => { const e = document.querySelector('#v77 .dfi[data-df="ex"]'); e && e.scrollIntoView({ block: 'center' }); }); await page.waitForTimeout(300);
    await page.tap('#v77 .dfi[data-df="ex"]'); await page.waitForTimeout(200); const r = await page.evaluate(() => { const p = document.querySelector('.dfp'); if (!p) return null; const x = p.getBoundingClientRect(); return { l: x.left, r: x.right, w: innerWidth }; }); ok(r && r.l >= 0 && r.r <= r.w, lang + ' điện thoại: chạm chữ i ⇒ khung nằm trong màn hình ' + JSON.stringify(r));
    ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), lang + ' điện thoại: không tràn ngang'); if (OUT) await page.screenshot({ path: OUT + '/i18n_' + lang + '_m.png' }); ok(!errs.length, lang + ' điện thoại: không lỗi trang ' + errs.join(' | ')); await ctx.close(); };
  const emb = async () => { const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' }), page = await ctx.newPage(); await mock.install(page, {}); await page.goto(BASE + '/map/index.html?embed=1&lang=en'); await page.waitForTimeout(2500); ok(!(await page.$('.lgs')), 'nhúng trong Tender Result: chỉ 1 nút ngôn ngữ (của Tender Result)'); await ctx.close(); };
  await Promise.all([run('vi'), run('en'), mob('vi'), mob('en'), emb()]); await b.close(); console.log(fails ? '\n' + fails + ' lỗi' : '\nTất cả đều đạt'); process.exit(fails ? 1 : 0); })();
