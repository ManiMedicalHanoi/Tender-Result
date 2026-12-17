/* Kiểm thử Tender Map v66 (14/12/2026): tab "Cần follow up" mặc định ở giữa (mức gấp · tiền / năm · tình trạng Sales), tìm thông minh, bản đồ thu nhỏ,
   bấm tỉnh ⇒ danh sách cùng tỉnh, bỏ nút Tổng hợp Sales / Xếp hạng BV.
   Chạy:  python3 -m http.server 8771 (ở gốc repo)  rồi  NODE_PATH=$(npm root -g) node tools/map_test_v66.js [thư mục ảnh] */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const mock = require('./map_mock');
const BASE = process.env.BASE || 'http://localhost:8771';
const OUT = process.argv[2] || path.join(__dirname, '.shots');
fs.mkdirSync(OUT, { recursive: true });
let fails = 0;
const ok = (c, m) => { console.log((c ? '✅ ' : '❌ ') + m); if (!c) fails++; };

async function boot(b, ctxOpt, mopt) {
  const ctx = await b.newContext(Object.assign({ serviceWorkers: 'block' }, ctxOpt));
  await ctx.addInitScript(() => { try { localStorage.setItem('tm_tour_v1', '1'); localStorage.setItem('tm_view', 'win'); } catch (e) {} });
  const page = await ctx.newPage(), errs = [];
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  const m = await mock.install(page, mopt);
  await page.addInitScript(o => { try { localStorage.setItem('mmh_tk', JSON.stringify({ tk: o.tk, exp: Date.now() + 864e5, user: { pic: o.pic, email: o.mail } })); } catch (e) {} },
    { tk: m.db.tk, pic: (mopt && mopt.as) || 'Giang', mail: ((mopt && mopt.mail) || 'mmh.product') + '@manimedicalhanoi.com' });
  await page.goto(BASE + '/map/index.html');
  await page.waitForFunction(() => window.WINMAP && WINMAP.pkgs().length > 0 && document.getElementById('load').style.display === 'none', null, { timeout: 20000 });
  return { ctx, page, errs, db: m.db };
}

(async () => {
  const b = await chromium.launch();
  for (const vp of [{ width: 1500, height: 920, tag: 'd' }, { width: 390, height: 844, tag: 'm' }]) {
    const { ctx, page, errs } = await boot(b, { viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 1 });
    await page.waitForSelector('#sb .v66r', { timeout: 15000 }).catch(() => {});
    const s0 = await page.evaluate(() => ({ tab: (document.querySelector('#sb .stabs .tab.on') || {}).textContent, n: document.querySelectorAll('#sb .v66r').length,
      btn: ['v43-btn', 'v56-btn'].map(id => { const e = document.getElementById(id); return e ? getComputedStyle(e).display : 'none'; }),
      tiles: [...document.querySelectorAll('#sb .v66t')].map(t => t.textContent.replace(/\s+/g, ' ').trim()),
      first: (document.querySelector('#sb .v66r') || {}).textContent }));
    ok(/Cần follow up/.test(s0.tab || '') && s0.n > 0, `[${vp.tag}] tab mặc định "${s0.tab}" · ${s0.n} cơ sở · đầu: ${(s0.first || '').replace(/\s+/g, ' ').slice(0, 90)}`);
    ok(s0.btn.every(x => x === 'none'), `[${vp.tag}] ẩn nút Tổng hợp Sales / Xếp hạng BV (${s0.btn.join(',')})`);
    ok(s0.tiles.length === 4 && /Theo dõi KQ/.test(s0.tiles[1]), `[${vp.tag}] 4 ô mức (v69: + Theo dõi KQ): ${s0.tiles.join(' | ')}`);
    await page.screenshot({ path: path.join(OUT, `v66_${vp.tag}0.png`) });
    if (vp.tag === 'd') {
      const mw = await page.evaluate(() => { const m = document.querySelector('.mapcard').getBoundingClientRect(), s = document.querySelector('.side').getBoundingClientRect(); return [Math.round(s.width), Math.round(m.width)]; });
      ok(mw[0] > mw[1] * 1.8, `bản đồ thu nhỏ: giữa ${mw[0]}px · bản đồ ${mw[1]}px`);
      await page.fill('#v66q', 'bv mat');
      await page.waitForTimeout(500);
      const q = await page.evaluate(() => [...document.querySelectorAll('#sb .v66r .nm')].map(e => e.textContent));
      ok(q.length > 0 && q.every(t => /mắt/i.test(t)), `tìm "bv mat" ⇒ ${q.length} cơ sở (${q.slice(0, 3).join('; ')})`);
      await page.screenshot({ path: path.join(OUT, 'v66_d1.png') });
      await page.fill('#v66q', 'ha noi'); await page.waitForTimeout(500);
      const sg = await page.$$eval('#v66sg button', l => l.map(x => x.textContent));
      ok(sg.some(t => /Hà Nội/.test(t)), 'gợi ý tỉnh khi gõ "ha noi": ' + sg.join(' | '));
      if (sg.length) { await page.click('#v66sg button'); await page.waitForTimeout(800); }
      const pv = await page.evaluate(() => ({ t: document.getElementById('sh-t').textContent, n: document.querySelectorAll('#sb .v66r').length, cap: (document.querySelector('#sb .v66cap') || {}).textContent }));
      ok(/Hà Nội/.test(pv.t), `chọn tỉnh ⇒ "${pv.t}" · ${pv.n} cơ sở · ${pv.cap || ''}`);
      await page.screenshot({ path: path.join(OUT, 'v66_d2.png') });
      const r = await page.$('#sb .v66r'); if (r) { await r.click(); await page.waitForTimeout(900); }
      const h = await page.evaluate(() => document.getElementById('sh-t').textContent);
      ok(!!r && !/Hà Nội$/.test(h), 'bấm 1 cơ sở ⇒ mở chi tiết: ' + h);
      await page.screenshot({ path: path.join(OUT, 'v66_d3.png') });
    }
    if (vp.tag === 'd') {   /* nhóm Nha khoa */
      await page.click('#f-team [data-v="dent"]').catch(() => {});
      await page.waitForFunction(() => localStorage.getItem('tm_team') === 'dent' && WINMAP.pkgs().length > 0, null, { timeout: 20000 }).catch(() => {});
      await page.waitForSelector('#sb .v66r', { timeout: 15000 }).catch(() => {});
      const dn = await page.evaluate(() => ({ tab: (document.querySelector('#sb .stabs .tab.on') || {}).textContent, n: document.querySelectorAll('#sb .v66r').length, g: [...document.querySelectorAll('#sb .v66f [data-v66g]')].map(b => b.textContent) }));
      ok(/Cần follow up/.test(dn.tab || '') && dn.n > 0, `Nha khoa: ${dn.n} cơ sở · dòng hàng ${dn.g.join(', ')}`);
      await page.screenshot({ path: path.join(OUT, 'v66_d4.png') });
    }
    ok(!errs.length, `[${vp.tag}] không lỗi JS ${errs.slice(0, 3).join(' | ')}`);
    await ctx.close();
  }
  await b.close();
  console.log(fails ? `\n${fails} lỗi` : '\nTất cả đạt'); process.exit(fails ? 1 : 0);
})();
