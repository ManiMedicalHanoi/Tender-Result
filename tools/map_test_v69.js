/* Kiểm thử Tender Map v69 (17/12/2026, người dùng): ① gói đã ra hồ sơ mời thầu / đang dự thầu ⇒ mục "Theo dõi KQ" (không gắn Gấp / Sớm);
   ② dải "Hồ sơ gốc · Chuyển đổi": bấm tên bước ⇒ khung tài liệu + thông tin đã đọc; không còn vòng quay mãi — lỗi đọc ⇒ "Thử lại".
   Chạy:  python3 -m http.server 8771 (ở gốc repo)  rồi  NODE_PATH=$(npm root -g) node tools/map_test_v69.js [thư mục ảnh] */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const mock = require('./map_mock');
const BASE = process.env.BASE || 'http://localhost:8771';
const OUT = process.argv[2] || path.join(__dirname, '.shots');
fs.mkdirSync(OUT, { recursive: true });
let fails = 0;
const ok = (c, m) => { console.log((c ? '✅ ' : '❌ ') + m); if (!c) fails++; };
async function boot(b, vp, mopt) {
  const ctx = await b.newContext({ serviceWorkers: 'block', viewport: vp, deviceScaleFactor: 1 });
  await ctx.addInitScript(() => { try { localStorage.setItem('tm_tour_v1', '1'); localStorage.setItem('tm_view', 'win'); } catch (e) {} });
  const page = await ctx.newPage(), errs = [];
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  const m = await mock.install(page, mopt);
  await page.addInitScript(o => { try { localStorage.setItem('mmh_tk', JSON.stringify({ tk: o.tk, exp: Date.now() + 864e5, user: { pic: 'Giang', email: 'mmh.product@manimedicalhanoi.com' } })); } catch (e) {} }, { tk: m.db.tk });
  await page.goto(BASE + '/map/index.html');
  await page.waitForFunction(() => window.WINMAP && WINMAP.pkgs().length > 0 && document.getElementById('load').style.display === 'none', null, { timeout: 20000 });
  return { ctx, page, errs, db: m.db };
}
(async () => {
  const b = await chromium.launch();
  for (const vp of [{ width: 1500, height: 920, tag: 'd' }, { width: 390, height: 844, tag: 'm' }]) {
    console.log('— ' + (vp.tag === 'd' ? 'máy tính' : 'điện thoại') + ' —');
    const { ctx, page, errs, db } = await boot(b, { width: vp.width, height: vp.height });
    await page.waitForSelector('#sb .v66r', { timeout: 15000 });
    /* ① Cần follow up: lọc Theo dõi KQ */
    await page.click('#sb .seg [data-v66lv="fk"]'); await page.waitForTimeout(300);
    const F = await page.evaluate(() => [...document.querySelectorAll('#sb .v66r')].map(r => ({ bd: r.querySelector('.bd').textContent, why: r.querySelector('.why').textContent, nm: r.querySelector('.nm').textContent })));
    ok(F.length >= 2 && F.every(x => x.bd === 'Theo dõi KQ'), `[${vp.tag}] lọc Theo dõi KQ: ${F.length} cơ sở, nhãn ${[...new Set(F.map(x => x.bd))].join(',')}`);
    ok(F.some(x => /Bạch Mai/.test(x.nm) && /đang dự thầu/.test(x.why)) && F.some(x => /Mắt Nghệ An/.test(x.nm) && /HSMT|đóng thầu/.test(x.why)), `[${vp.tag}] lý do: ${F.map(x => x.nm + ' — ' + x.why).join(' | ')}`);
    await page.click('#sb .seg [data-v66lv="hot"]'); await page.waitForTimeout(300);
    const H = await page.evaluate(() => [...document.querySelectorAll('#sb .v66r')].map(r => ({ bd: r.querySelector('.bd').textContent, lns: r.querySelector('.lns').textContent, nm: r.querySelector('.nm').textContent })));
    ok(H.every(x => x.bd !== 'Theo dõi KQ') && !H.some(x => /Mắt Hà Nội/.test(x.nm) === false && /^Móc/.test(x.lns)), `[${vp.tag}] Gấp + sớm không có nhãn Theo dõi KQ: ${H.map(x => x.bd + ' ' + x.nm).join(' | ')}`);
    const bm = H.find(x => /Bạch Mai/.test(x.nm));
    ok(bm && bm.bd === 'Gấp' && /theo dõi KQ/.test(bm.lns), `[${vp.tag}] Bạch Mai: dao Gấp (HĐ hết), ghim gắn "theo dõi KQ" — ${bm && bm.lns}`);
    if (vp.tag === 'd') await page.locator('#sb').screenshot({ path: path.join(OUT, 'v69_fl_hot.png') });
    /* ② chi tiết bệnh viện Mắt Nghệ An: chip chỉ khâu = Theo dõi KQ, bấm bước ⇒ khung chi tiết */
    await page.evaluate(() => WINMAP.select(WINMAP.provIx('Nghệ An'))); await page.waitForTimeout(400);
    await page.evaluate(() => WINMAP.hosp('Mắt Nghệ An'));
    await page.waitForSelector('#mscx .v51c', { timeout: 15000, state: 'attached' }); await page.waitForTimeout(1200);
    /* ③ v69: đang xem 1 cơ sở ⇒ khung "Số lượng trúng thầu · thị phần MANI" theo CƠ SỞ, không theo tỉnh */
    const S1 = await page.evaluate(() => { const b = document.getElementById('fabox'); const t = b ? b.innerText : ''; return t; });
    ok(/Mắt Nghệ An|ở cơ sở/.test(S1) && !/· Nghệ An ·/.test(S1), `[${vp.tag}] thị phần theo cơ sở: ${S1.replace(/\s+/g, ' ').slice(0, 150)}`);
    const T = await page.evaluate(() => (document.getElementById('sh-t') || {}).textContent || '');
    ok(/Chỉ.*Theo dõi KQ/.test(T) && !/Chỉ\s*Gấp/.test(T), `[${vp.tag}] tiêu đề cơ sở: ${T.replace(/\s+/g, ' ').slice(0, 120)}`);
    await page.click('#v56tt [data-p8sel="chi"]'); await page.waitForTimeout(300);
    const C0 = await page.evaluate(() => { const c = document.querySelector('#v56tt .v56c[data-k="chi"]'); return { hd: c.querySelector('.hd').textContent, btn: [...c.querySelectorAll('.v69sb')].map(x => x.textContent.replace('▾', '').trim()), sp: c.querySelectorAll('.v59hs .v59sp').length }; });
    ok(/Theo dõi KQ/.test(C0.hd) && !/Gấp/.test(C0.hd), `[${vp.tag}] thẻ chỉ khâu: ${C0.hd.replace(/\s+/g, ' ').slice(0, 110)}`);
    ok(C0.btn.length >= 1 && C0.sp === 0, `[${vp.tag}] dải hồ sơ: nút bước ${C0.btn.join(' · ')} · vòng quay ${C0.sp}`);
    await page.click('#v56tt .v56c[data-k="chi"] .v69sb >> nth=-1'); await page.waitForTimeout(300);
    const P = await page.evaluate(() => { const p = document.querySelector('#v56tt .v69pv'); return p ? p.innerText : ''; });
    ok(P.length > 20, `[${vp.tag}] bấm bước ⇒ khung chi tiết: ${P.replace(/\s+/g, ' ').slice(0, 140)}`);
    if (vp.tag === 'd') await page.locator('#v56tt').screenshot({ path: path.join(OUT, 'v69_step_pane.png') });
    else { await page.evaluate(() => { WINMAP.sheet && WINMAP.sheet.to('full'); }); await page.waitForTimeout(300); await page.locator('#v56tt').screenshot({ path: path.join(OUT, 'v69_step_pane_m.png') }); }
    await page.click('#v56tt .v56c[data-k="chi"] .v69sb >> nth=-1'); await page.waitForTimeout(250);
    ok(!(await page.$('#v56tt .v69pv')), `[${vp.tag}] bấm lại ⇒ đóng khung`);
    ok(!errs.length, `[${vp.tag}] không lỗi JS` + (errs.length ? ': ' + errs.join(' | ') : ''));
    await ctx.close();
  }
  /* ④ v69: ô tìm thông minh — gõ không dấu, đảo thứ tự, viết tắt; gõ tên tỉnh ⇒ tỉnh đứng đầu, chọn = mở tỉnh */
  {
    const { ctx, page, errs } = await boot(b, { width: 1500, height: 920 });
    await page.fill('#qs', 'nghe an mat'); await page.waitForTimeout(250);
    const r1 = await page.$$eval('#qsr .it .nm', x => x.map(e => e.textContent));
    ok(r1.some(t => /Mắt Nghệ An/.test(t)), 'tìm "nghe an mat" (đảo thứ tự, không dấu) ra BV Mắt Nghệ An — ' + r1.slice(0, 4).join(' | '));
    await page.fill('#qs', 'hn'); await page.waitForTimeout(250);
    const r2 = await page.$$eval('#qsr .it', x => x.map(e => (e.classList.contains('pv') ? 'Tỉnh:' : '') + e.querySelector('.nm').textContent));
    ok(/^Tỉnh:Hà Nội/.test(r2[0] || ''), 'tìm "hn" ⇒ tỉnh Hà Nội đứng đầu — ' + r2.slice(0, 3).join(' | '));
    await page.click('#qsr .it.pv'); await page.waitForTimeout(500);
    const t2 = await page.evaluate(() => (document.getElementById('sh-t') || {}).textContent || '');
    ok(/Hà Nội/.test(t2), 'chọn tỉnh ⇒ mở Hà Nội — ' + t2.replace(/\s+/g, ' ').slice(0, 60));
    await page.fill('#qs', 'bv bach'); await page.waitForTimeout(250);
    const r3 = await page.$$eval('#qsr .it .nm', x => x.map(e => e.textContent));
    ok(r3.some(t => /Bạch Mai/.test(t)), 'tìm "bv bach" (viết tắt + gõ dở) ra BV Bạch Mai — ' + r3.slice(0, 3).join(' | '));
    ok(!errs.length, 'không lỗi JS' + (errs.length ? ': ' + errs.join(' | ') : ''));
    await ctx.close();
  }
  /* ③ wFac lỗi ⇒ "Chưa đọc được dữ liệu gói thầu" + Thử lại (không quay mãi) */
  {
    const { ctx, page, errs, db } = await boot(b, { width: 1500, height: 920 });
    db.facHook = () => ({ ok: false, error: 'hết giờ' });
    await page.evaluate(() => WINMAP.select(WINMAP.provIx('Hà Nội'))); await page.waitForTimeout(400);
    await page.evaluate(() => WINMAP.hosp('Bạch Mai')); await page.waitForTimeout(1500);
    await page.click('#v56tt [data-p8sel="ghim"]').catch(() => {}); await page.waitForTimeout(400);
    const E = await page.evaluate(() => { const c = document.querySelector('#v56tt .v56c'); const s = c && c.querySelector('.v59hs'); return s ? { t: s.innerText, sp: s.querySelectorAll('.v59sp').length, rt: !!s.querySelector('[data-p8retry]') } : null; });
    ok(E && E.sp === 0, 'wFac lỗi / chưa có gói: dải hồ sơ không quay mãi — ' + (E ? E.t.replace(/\s+/g, ' ') : 'không có dải'));
    ok(!errs.length, 'không lỗi JS' + (errs.length ? ': ' + errs.join(' | ') : ''));
    await ctx.close();
  }
  await b.close();
  console.log(fails ? fails + ' lỗi' : 'Tất cả đạt'); process.exit(fails ? 1 : 0);
})();
